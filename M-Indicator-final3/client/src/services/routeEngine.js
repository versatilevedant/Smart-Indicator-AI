/**
 * routeEngine.js
 * Core AI Commute Intelligence Engine.
 *
 * Consumes: crowdEstimator, delayPredictor, bufferCalculator, stationData
 * Produces: scored, sorted routes with full decision intelligence.
 */

import { getStation, stations } from './stationData';
import { estimateCrowd, simulateCrowdSpike } from './crowdEstimator';
import { predictDelay, simulateDelayEvent } from './delayPredictor';
import {
  calcBufferMinutes,
  missTrainDecision,
  calcReliability,
  safetyMargin,
  recommendedDeparture,
  formatTime12h,
} from './bufferCalculator';

/* ─── Haversine (km) ─── */
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ─── Helpers ─── */
const rand  = (min, max) => Math.round(min + Math.random() * (max - min));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ─── Weights ─── */
const W = {
  travel:   1.0,
  delay:    0.6,
  crowd:    0.4,
  transfer: 8.0,  // each transfer adds 8 "score points"
};

/**
 * Compute weighted score — LOWER is better.
 */
function weightedScore(travelMins, delayRisk, crowdIndex, transfers, opts = {}) {
  let score =
    W.travel   * travelMins +
    W.delay    * delayRisk +
    W.crowd    * crowdIndex +
    W.transfer * transfers;

  // Optional user prefs
  if (opts.avoidCrowded) score += crowdIndex * 0.5;
  if (opts.minimizeTransfers) score += transfers * 12;

  return +score.toFixed(1);
}

/**
 * Generate 3 scored routes between source and destination.
 *
 * @param {string} srcId   – station id
 * @param {string} dstId   – station id
 * @param {string} preferredArrival – "HH:MM"
 * @param {Object} prefs   – { avoidCrowded, minimizeTransfers }
 * @returns {{ routes, distance, error? }}
 */
export function computeRoutes(srcId, dstId, preferredArrival, prefs = {}) {
  const src = getStation(srcId);
  const dst = getStation(dstId);
  if (!src || !dst) return { routes: [], error: 'Unknown station' };

  const dist = haversine(src.lat, src.lng, dst.lat, dst.lng);
  const now = new Date();
  const hour = now.getHours();
  const isWeekend = [0, 6].includes(now.getDay());

  const TYPES = [
    { type: 'Fast',      speedFactor: 1.0, transferRange: [0, 0] },
    { type: 'Semi-Fast', speedFactor: 1.35, transferRange: [0, 1] },
    { type: 'Slow',      speedFactor: 1.8,  transferRange: [1, 2] },
  ];

  const routes = TYPES.map((cfg, idx) => {
    // Travel time
    const baseMins = Math.max(8, Math.round((dist / 40) * 60 * cfg.speedFactor));
    const travelMins = clamp(baseMins + rand(-3, 5), 5, 180);

    // Transfers
    const transfers = rand(...cfg.transferRange);

    // Crowd
    const crowdIndex = estimateCrowd(hour, {
      stationCount: rand(3, 15),
      isWeekend,
    });

    // Delay
    const { risk: delayRisk, confidence, factors } = predictDelay(hour, {
      routeType: cfg.type,
      transfers,
    });

    // Walking distance (first/last mile)
    const walkKm = +(0.2 + Math.random() * 0.8).toFixed(1);

    // Score
    const score = weightedScore(travelMins, delayRisk, crowdIndex, transfers, prefs);

    // Reliability
    const rel = calcReliability(delayRisk, crowdIndex, transfers);

    // Buffer
    const bufferMins = calcBufferMinutes(now, travelMins, preferredArrival);
    const decision = missTrainDecision(bufferMins);

    // Safety margin + departure
    const margin = safetyMargin(rel.badge);
    const departure = recommendedDeparture(preferredArrival, travelMins, margin);

    // Stations along route
    const stops = rand(3, 15);

    // Platform
    const platform = rand(1, 8);

    return {
      id: `R-${idx}`,
      type: cfg.type,
      from: src.name,
      fromShort: src.short,
      to: dst.name,
      toShort: dst.short,
      distKm: +dist.toFixed(1),
      travelMins,
      transfers,
      crowdIndex,
      delayRisk,
      delayConfidence: confidence,
      delayFactors: factors,
      walkKm,
      score,
      reliability: rel,
      bufferMins,
      decision,
      safetyMargin: margin,
      departure,
      stops,
      platform,
      preferredArrival,
      preferredArrival12h: formatTime12h(preferredArrival),
    };
  });

  // Sort by score (lower = better)
  routes.sort((a, b) => a.score - b.score);

  // Tag recommendations
  routes[0].recommended = true;
  routes.forEach((r, i) => {
    r.rank = i + 1;
    r.rankLabel = i === 0 ? 'Best Route' : i === 1 ? 'Alternative' : 'Backup';
  });

  return { routes, distance: +dist.toFixed(1) };
}

/**
 * Run a real-time adjustment tick.
 * Returns array of events that affected routes.
 */
export function runRealtimeAdjustment(routes) {
  const events = [];

  const delayEvt = simulateDelayEvent();
  if (delayEvt.delayed) {
    events.push({ type: 'delay', ...delayEvt });
  }

  const crowdEvt = simulateCrowdSpike(routes[0]?.crowdIndex ?? 50);
  if (crowdEvt.spiked) {
    events.push({ type: 'crowd', ...crowdEvt });
  }

  if (events.length === 0) return { changed: false, events: [], routes };

  // Recompute scores for affected routes
  const updated = routes.map((r) => {
    let newDelay = r.delayRisk;
    let newCrowd = r.crowdIndex;
    let newTravel = r.travelMins;

    events.forEach((e) => {
      if (e.type === 'delay') {
        newDelay = clamp(newDelay + rand(5, 15), 0, 100);
        newTravel += e.addedMins;
      }
      if (e.type === 'crowd') {
        newCrowd = e.newCrowd;
      }
    });

    const newScore = weightedScore(newTravel, newDelay, newCrowd, r.transfers);
    const newRel = calcReliability(newDelay, newCrowd, r.transfers);

    return {
      ...r,
      delayRisk: newDelay,
      crowdIndex: newCrowd,
      travelMins: newTravel,
      score: newScore,
      reliability: newRel,
    };
  });

  updated.sort((a, b) => a.score - b.score);
  updated.forEach((r, i) => {
    r.rank = i + 1;
    r.rankLabel = i === 0 ? 'Best Route' : i === 1 ? 'Alternative' : 'Backup';
    r.recommended = i === 0;
  });

  return { changed: true, events, routes: updated };
}

/**
 * Get all station options for autocomplete.
 */
export function getStationOptions() {
  const unique = new Map();
  stations.forEach((s) => {
    if (!unique.has(s.id)) unique.set(s.id, { value: s.id, label: s.name, short: s.short });
  });
  return [...unique.values()];
}
