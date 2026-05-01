/**
 * commuteService.js
 *
 * Frontend service that:
 *  1) Calls backend for first-mile / last-mile road routing
 *  2) Calculates train segment locally (no API call)
 *  3) Combines into total ETA
 *
 * Maps used ONLY for road segments. Train = sequence math.
 */

import { calcTrainSegment } from './trainRoutingService';
import { estimateCrowd } from './crowdEstimator';
import { predictDelay } from './delayPredictor';
import {
  calcBufferMinutes,
  missTrainDecision,
  calcReliability,
  safetyMargin,
  recommendedDeparture,
  formatTime12h,
} from './bufferCalculator';
import { getStation } from './stationData';

/* ─── Cost-control: daily commute route cache ─── */
const routeCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 min

function cacheKey(srcId, dstId, userLat, userLng) {
  return `${srcId}-${dstId}-${(userLat ?? 0).toFixed(4)}-${(userLng ?? 0).toFixed(4)}`;
}

/**
 * Fetch first-mile & last-mile from backend.
 * Returns { firstMile, lastMile } with distance (m), duration (s), polyline.
 */
async function fetchRoadSegments(userLat, userLng, srcStationId, dstStationId, destLat, destLng, mode = 'foot') {
  const key = cacheKey(srcStationId, dstStationId, userLat, userLng);

  // ─── Cache hit? ───
  if (routeCache.has(key)) {
    const entry = routeCache.get(key);
    if (Date.now() - entry.ts < CACHE_TTL) return entry.data;
    routeCache.delete(key);
  }

  try {
    const res = await fetch('/api/commute/first-last-mile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userLat, userLng, srcStationId, dstStationId, destLat, destLng, mode }),
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    routeCache.set(key, { ts: Date.now(), data });
    return data;
  } catch (err) {
    console.warn('Road routing API failed, using zero first/last mile:', err.message);
    return {
      firstMile: { distance: 0, duration: 0, polyline: [], source: 'error' },
      lastMile:  { distance: 0, duration: 0, polyline: [], source: 'error' },
    };
  }
}

/* ─── Weights for scoring ─── */
const W = { travel: 1.0, delay: 0.6, crowd: 0.4, transfer: 8.0 };

function weightedScore(totalMins, delayRisk, crowdIndex, transfers, prefs = {}) {
  let score = W.travel * totalMins + W.delay * delayRisk + W.crowd * crowdIndex + W.transfer * transfers;
  if (prefs.avoidCrowded) score += crowdIndex * 0.5;
  if (prefs.minimizeTransfers) score += transfers * 12;
  return +score.toFixed(1);
}

/**
 * Compute full commute routes.
 *
 * ETA = firstMileDuration + waitTime + trainTravelTime
 *       + boardingPenalty + exitPenalty + lastMileDuration
 *
 * Maps used ONLY for firstMileDuration and lastMileDuration.
 *
 * @param {Object} params
 * @param {string} params.srcId – source station id
 * @param {string} params.dstId – destination station id
 * @param {string} params.preferredArrival – "HH:MM"
 * @param {number|null} params.userLat – user GPS latitude
 * @param {number|null} params.userLng – user GPS longitude
 * @param {number|null} params.destLat – final destination lat
 * @param {number|null} params.destLng – final destination lng
 * @param {Object} params.prefs – { avoidCrowded, minimizeTransfers }
 * @returns {Promise<{ routes, distance, firstMile, lastMile }>}
 */
export async function computeCommuteRoutes({
  srcId, dstId, preferredArrival,
  userLat = null, userLng = null,
  destLat = null, destLng = null,
  prefs = {},
}) {
  const src = getStation(srcId);
  const dst = getStation(dstId);
  if (!src || !dst) return { routes: [], error: 'Unknown station' };

  const now = new Date();
  const hour = now.getHours();
  const isWeekend = [0, 6].includes(now.getDay());

  // ─── 1) First-mile & last-mile (MAP calls — only here) ───
  const { firstMile, lastMile } = await fetchRoadSegments(
    userLat, userLng, srcId, dstId, destLat, destLng
  );

  const firstMileMins = Math.round((firstMile.duration || 0) / 60);
  const lastMileMins  = Math.round((lastMile.duration || 0) / 60);

  // ─── 2) Train segments for 3 types (NO MAP CALLS) ───
  const TYPES = ['Fast', 'Semi-Fast', 'Slow'];

  const routes = TYPES.map((trainType, idx) => {
    const train = calcTrainSegment(srcId, dstId, trainType, hour);

    // Crowd — local estimation, no map API
    const crowdIndex = estimateCrowd(hour, {
      stationCount: train.stationsTravelled || 5,
      isWeekend,
    });

    // Delay — local prediction, no map API
    const { risk: delayRisk, confidence, factors } = predictDelay(hour, {
      routeType: trainType,
      transfers: train.transfers || 0,
    });

    // ─── 3) Total ETA ───
    const totalETA = firstMileMins + (train.totalTrainMins || 0) + lastMileMins;

    // Scoring
    const score = weightedScore(totalETA, delayRisk, crowdIndex, train.transfers || 0, prefs);

    // Reliability — local calc
    const rel = calcReliability(delayRisk, crowdIndex, train.transfers || 0);

    // Buffer
    const bufferMins = calcBufferMinutes(now, totalETA, preferredArrival);
    const decision = missTrainDecision(bufferMins);

    // Safety margin + departure
    const margin = safetyMargin(rel.badge);
    const departure = recommendedDeparture(preferredArrival, totalETA, margin);

    return {
      id: `R-${idx}`,
      type: trainType,
      from: src.name,
      fromShort: src.short,
      to: dst.name,
      toShort: dst.short,

      // ─── First mile (from map) ───
      firstMile: {
        distance: firstMile.distance,
        durationMins: firstMileMins,
        polyline: firstMile.polyline,
      },

      // ─── Train segment (from sequence DB) ───
      trainSegment: {
        stationsTravelled: train.stationsTravelled,
        travelMins: train.travelMins,
        waitMins: train.waitMins,
        boardingMins: train.boardingMins,
        exitMins: train.exitMins,
        transferPenalty: train.transferPenalty,
        totalTrainMins: train.totalTrainMins,
        transfers: train.transfers,
        transferStation: train.transferStation,
        line: train.line,
        path: train.trainPath,   // station coords for map polyline
      },

      // ─── Last mile (from map) ───
      lastMile: {
        distance: lastMile.distance,
        durationMins: lastMileMins,
        polyline: lastMile.polyline,
      },

      // ─── Combined ───
      totalETA,
      crowdIndex,
      delayRisk,
      delayConfidence: confidence,
      delayFactors: factors,
      score,
      reliability: rel,
      bufferMins,
      decision,
      safetyMargin: margin,
      departure,
      preferredArrival,
      preferredArrival12h: formatTime12h(preferredArrival),
      platform: Math.floor(Math.random() * 8) + 1,
    };
  });

  // Sort by score
  routes.sort((a, b) => a.score - b.score);
  routes[0].recommended = true;
  routes.forEach((r, i) => {
    r.rank = i + 1;
    r.rankLabel = i === 0 ? 'Best Route' : i === 1 ? 'Alternative' : 'Backup';
  });

  return {
    routes,
    firstMile,
    lastMile,
    srcStation: src,
    dstStation: dst,
  };
}
