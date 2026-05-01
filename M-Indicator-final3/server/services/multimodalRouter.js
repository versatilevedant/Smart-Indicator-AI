/**
 * ============================================================
 *  multimodalRouter.js
 * ============================================================
 *
 *  Path:  server/services/multimodalRouter.js
 *
 *  Purpose:
 *    Orchestrates the full multimodal routing pipeline:
 *
 *      STEP 1 → Find 3 nearest source stations      (stationFinder)
 *      STEP 2 → Find 3 nearest destination stations  (stationFinder)
 *      STEP 3 → Generate valid train routes          (trainRouteService)
 *      STEP 4 → Get OSRM road routes for first/last  (roadRoutingService)
 *      STEP 5 → Combine into totalETA and score
 *      STEP 6 → Return top 3 best routes
 *
 *  Input:
 *    { homeLat, homeLng, officeLat, officeLng, preferredArrivalTime }
 *
 *  Output:
 *    { routes: [ { sourceStation, destinationStation, firstMile,
 *        trainSegment, lastMile, totalETA, reliabilityScore,
 *        bufferDecision } ], nearestSourceStations,
 *        nearestDestStations }
 *
 *  API usage:
 *    • OSRM is called ONLY for first-mile and last-mile road legs.
 *    • Train routing is 100% local sequence-index math.
 *    • NO Google Maps, Mapbox, or paid APIs.
 *
 *  Dependencies:
 *    server/services/stationFinder.js     → getNearestStations
 *    server/services/trainRouteService.js → getValidTrainRoutes
 *    server/services/roadRoutingService.js → getRoadRoute
 *
 *  Exports:
 *    • computeMultimodalRoutes(input)
 * ============================================================
 */

import { getNearestStations }      from './stationFinder.js';
import { getValidTrainRoutes }     from './trainRouteService.js';
import { getMultiModeRoute }       from './roadRoutingService.js';
import { predictDelayProbability } from './delayPredictionService.js';

// ─────────────────────────────────────────────
//  Result cache (5 min TTL)
// ─────────────────────────────────────────────
const resultCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function buildCacheKey(input) {
  return [
    input.homeLat?.toFixed(4),
    input.homeLng?.toFixed(4),
    input.officeLat?.toFixed(4),
    input.officeLng?.toFixed(4),
    input.preferredArrivalTime,
  ].join('|');
}

function pruneResultCache() {
  const now = Date.now();
  for (const [key, entry] of resultCache) {
    if (now - entry.ts > CACHE_TTL) resultCache.delete(key);
  }
}

// ─────────────────────────────────────────────
//  Simple reliability / buffer helpers
//  (kept server-side for the multimodal endpoint)
// ─────────────────────────────────────────────

/** Reliability score 0-100 based on delay risk and transfers */
function calcReliability(delayRisk, transfers) {
  let score = 100 - delayRisk * 0.6 - transfers * 8;
  return Math.max(10, Math.min(100, Math.round(score)));
}

/** Buffer decision based on minutes remaining vs totalETA (rule-based fallback) */
function calcBufferDecision(preferredArrivalTime, totalETA) {
  if (!preferredArrivalTime) return { decision: 'unknown', bufferMins: 0 };

  const [h, m] = preferredArrivalTime.split(':').map(Number);
  const arrivalDate = new Date();
  arrivalDate.setHours(h, m, 0, 0);

  const departDate = new Date(arrivalDate.getTime() - totalETA * 60_000);
  const now = new Date();

  const bufferMins = Math.round((departDate - now) / 60_000);

  let decision;
  if (bufferMins > 15)      decision = 'safe';
  else if (bufferMins > 5)  decision = 'caution';
  else if (bufferMins > 0)  decision = 'risky';
  else                      decision = 'late';

  return { decision, bufferMins, departTime: formatTime(departDate) };
}

/**
 * ML-aware buffer decision.
 * Uses lateProbability from the model when available;
 * otherwise falls back to the rule-based calcBufferDecision.
 *
 * @param {number|null} lateProbability  – from predictDelayProbability (0-1) or null
 * @param {string}      preferredArrivalTime
 * @param {number}      totalETA
 * @returns {{ decision, bufferMins, departTime, lateProbability, usingML }}
 */
function calcSmartBufferDecision(lateProbability, preferredArrivalTime, totalETA) {
  // Always compute the time-based buffer for departTime / bufferMins
  const timeBased = calcBufferDecision(preferredArrivalTime, totalETA);

  if (lateProbability === null || lateProbability === undefined) {
    // Insufficient data → rule-based
    return { ...timeBased, lateProbability: null, usingML: false };
  }

  // ML-based decision thresholds
  let decision;
  if (lateProbability > 0.6)      decision = 'high_risk';
  else if (lateProbability > 0.3) decision = 'moderate_risk';
  else                            decision = 'safe';

  return {
    decision,
    bufferMins:      timeBased.bufferMins,
    departTime:      timeBased.departTime,
    lateProbability: Math.round(lateProbability * 100) / 100,
    usingML:         true,
  };
}

function formatTime(date) {
  const h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${((h % 12) || 12)}:${String(m).padStart(2, '0')} ${ampm}`;
}

/** Simple delay risk estimate (0-100) based on hour and transfers */
function estimateDelayRisk(hour, transfers) {
  const isPeak = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  let risk = isPeak ? 35 : 15;
  risk += transfers * 10;
  risk += Math.random() * 10; // slight variance
  return Math.min(100, Math.round(risk));
}

// ─────────────────────────────────────────────
//  MAIN FUNCTION — computeMultimodalRoutes
// ─────────────────────────────────────────────
/**
 * @param {Object} input
 * @param {number} input.homeLat               – home GPS latitude
 * @param {number} input.homeLng               – home GPS longitude
 * @param {number} input.officeLat             – office GPS latitude
 * @param {number} input.officeLng             – office GPS longitude
 * @param {string} input.preferredArrivalTime  – "HH:MM" 24-hour format
 * @param {string} [input.userId]              – optional user id for ML predictions
 *
 * @returns {Promise<{
 *   routes: Array<{
 *     sourceStation:      object,
 *     destinationStation: object,
 *     firstMile:          { distance: number, duration: number, polyline: Array },
 *     trainSegment:       { stationsTravelled: number, duration: number, ... },
 *     lastMile:           { distance: number, duration: number, polyline: Array },
 *     totalETA:           number,
 *     reliabilityScore:   number,
 *     bufferDecision:     string
 *   }>,
 *   nearestSourceStations: Array,
 *   nearestDestStations:   Array
 * }>}
 */
export async function computeMultimodalRoutes(input) {
  const { homeLat, homeLng, officeLat, officeLng, preferredArrivalTime, userId } = input;

  // ── Quick validation ──
  if (homeLat == null || homeLng == null || officeLat == null || officeLng == null) {
    return { routes: [], error: 'Missing coordinates' };
  }

  // ── Cache check ──
  pruneResultCache();
  const key = buildCacheKey(input);
  if (resultCache.has(key)) {
    return resultCache.get(key).data;
  }

  const hour = new Date().getHours();

  // ──────────────────────────────────────────
  //  STEP 1:  Find 3 nearest SOURCE stations
  // ──────────────────────────────────────────
  const nearestSrc = getNearestStations(homeLat, homeLng, 3);

  // ──────────────────────────────────────────
  //  STEP 2:  Find 3 nearest DEST stations
  // ──────────────────────────────────────────
  const nearestDst = getNearestStations(officeLat, officeLng, 3);

  // ──────────────────────────────────────────
  //  STEP 3:  Generate valid train routes
  //           (same-line direct + cross-line)
  // ──────────────────────────────────────────
  const trainRoutes = getValidTrainRoutes(nearestSrc, nearestDst, hour);

  if (trainRoutes.length === 0) {
    const result = {
      routes: [],
      error: 'No valid train routes found between these locations',
      nearestSourceStations: nearestSrc,
      nearestDestStations:   nearestDst,
    };
    return result;
  }

  // ──────────────────────────────────────────
  //  STEP 4:  Call OSRM for first & last mile
  //           (parallel per unique station pair)
  // ──────────────────────────────────────────

  // De-duplicate and pre-fetch road routes SEQUENTIALLY to avoid rate limits.
  // Valhalla public API allows ~2-3 req/sec; we space calls with internal rate limiter.
  const firstMileCache = new Map();
  const lastMileCache  = new Map();

  // Collect unique stations
  const uniqueSrcIds = new Set();
  const uniqueDstIds = new Set();
  const stationById  = new Map();
  for (const tr of trainRoutes) {
    uniqueSrcIds.add(tr.srcStation.id);
    uniqueDstIds.add(tr.dstStation.id);
    stationById.set(tr.srcStation.id, tr.srcStation);
    stationById.set(tr.dstStation.id, tr.dstStation);
  }

  // Pre-fetch first-mile routes (sequentially)
  for (const sid of uniqueSrcIds) {
    const s = stationById.get(sid);
    firstMileCache.set(sid, await getMultiModeRoute(homeLat, homeLng, s.lat, s.lng));
  }

  // Pre-fetch last-mile routes (sequentially)
  for (const sid of uniqueDstIds) {
    const s = stationById.get(sid);
    lastMileCache.set(sid, await getMultiModeRoute(s.lat, s.lng, officeLat, officeLng));
  }

  // ──────────────────────────────────────────
  //  STEP 5:  Combine everything and compute
  //           totalETA for each route
  // ──────────────────────────────────────────
  const combinedRoutes = [];

  // Process routes (road routes already fetched above)
  const routePromises = trainRoutes.map(async (tr) => {
    const firstMileMulti = firstMileCache.get(tr.srcStation.id);
    const lastMileMulti  = lastMileCache.get(tr.dstStation.id);

    const fmWalk = firstMileMulti.walk;
    const fmDrive = firstMileMulti.drive;
    const lmWalk = lastMileMulti.walk;
    const lmDrive = lastMileMulti.drive;

    const firstMileMins = fmWalk.durationMins;
    const lastMileMins  = lmWalk.durationMins;

    // totalETA = firstMileWalk + trainTotal + lastMileWalk
    const totalETA = firstMileMins + tr.totalTrainMins + lastMileMins;

    // ── ML delay prediction ──
    const mlFeatures = {
      firstMileETA: firstMileMins,
      trainETA:     tr.totalTrainMins,
      lastMileETA:  lastMileMins,
      dayOfWeek:    new Date().getDay(),
      hourOfDay:    hour,
    };
    const lateProbability = userId
      ? predictDelayProbability(userId, mlFeatures)
      : null;

    // Reliability + buffer (ML-aware)
    const delayRisk        = estimateDelayRisk(hour, tr.transfers);
    const reliabilityScore = calcReliability(delayRisk, tr.transfers);
    const buffer           = calcSmartBufferDecision(lateProbability, preferredArrivalTime, totalETA);

    return {
      sourceStation: {
        id:       tr.srcStation.id,
        name:     tr.srcStation.name,
        short:    tr.srcStation.short,
        lat:      tr.srcStation.lat,
        lng:      tr.srcStation.lng,
        line:     tr.srcStation.line,
        distance: tr.srcStation.distance,
      },
      destinationStation: {
        id:       tr.dstStation.id,
        name:     tr.dstStation.name,
        short:    tr.dstStation.short,
        lat:      tr.dstStation.lat,
        lng:      tr.dstStation.lng,
        line:     tr.dstStation.line,
        distance: tr.dstStation.distance,
      },
      firstMile: {
        distance:     fmWalk.distance,
        duration:     fmWalk.duration,
        durationMins: firstMileMins,
        polyline:     fmWalk.polyline,
        source:       fmWalk.source,
      },
      firstMileDrive: fmDrive ? {
        distance:     fmDrive.distance,
        duration:     fmDrive.duration,
        durationMins: fmDrive.durationMins,
        source:       fmDrive.source,
      } : null,
      trainSegment: {
        stationsTravelled: tr.stationCount,
        duration:          tr.totalTrainMins * 60,
        durationMins:      tr.totalTrainMins,
        travelMins:        tr.travelMins,
        waitMins:          tr.waitMins,
        boardingMins:      tr.boardingMins,
        exitMins:          tr.exitMins,
        transferPenalty:    tr.transferPenalty,
        trainType:         tr.trainType,
        line:              tr.line,
        direction:         tr.direction,
        transfers:         tr.transfers,
        transferStation:   tr.transferStation,
        path:              tr.path,
      },
      lastMile: {
        distance:     lmWalk.distance,
        duration:     lmWalk.duration,
        durationMins: lastMileMins,
        polyline:     lmWalk.polyline,
        source:       lmWalk.source,
      },
      lastMileDrive: lmDrive ? {
        distance:     lmDrive.distance,
        duration:     lmDrive.duration,
        durationMins: lmDrive.durationMins,
        source:       lmDrive.source,
      } : null,
      totalETA,
      delayRisk,
      reliabilityScore,
      bufferDecision:  buffer.decision,
      bufferMins:      buffer.bufferMins,
      departTime:      buffer.departTime,
      lateProbability: buffer.lateProbability ?? null,
      usingML:         buffer.usingML ?? false,
    };
  });

  const resolved = await Promise.all(routePromises);
  combinedRoutes.push(...resolved);

  // ──────────────────────────────────────────
  //  STEP 6:  Sort by totalETA, return top 3
  // ──────────────────────────────────────────
  combinedRoutes.sort((a, b) => a.totalETA - b.totalETA);
  const top3 = combinedRoutes.slice(0, 3);

  // Label the best route
  top3.forEach((r, i) => {
    r.rank = i + 1;
    r.rankLabel = i === 0 ? 'Best Route' : i === 1 ? 'Alternative' : 'Backup';
    r.recommended = i === 0;
  });

  const result = {
    routes:                top3,
    nearestSourceStations: nearestSrc,
    nearestDestStations:   nearestDst,
  };

  // ── Cache result ──
  resultCache.set(key, { ts: Date.now(), data: result });

  return result;
}

/**
 * formatRoutesForClient
 *
 * Transforms the raw pipeline output into a clean, user-friendly
 * response that exposes NO internal scoring, raw JSON, or lat/lng.
 *
 * @param {Object} rawResult – return value of computeMultimodalRoutes()
 * @returns {{ routes: Array<{ firstMileText, trainText, lastMileText,
 *             totalTimeText, reliability, decisionLabel, departTimeText,
 *             rankLabel, recommended }> }}
 */
export function formatRoutesForClient(rawResult) {
  if (!rawResult?.routes?.length) {
    return { routes: [], error: rawResult?.error || 'No routes found' };
  }

  const formatted = rawResult.routes.map((r) => {
    const fmKm  = (r.firstMile.distance / 1000).toFixed(1);
    const fmMin = r.firstMile.durationMins;
    const lmKm  = (r.lastMile.distance / 1000).toFixed(1);
    const lmMin = r.lastMile.durationMins;
    const stops = r.trainSegment.stationsTravelled;
    const trMin = r.trainSegment.durationMins || r.trainSegment.totalTrainMins;
    const trainTravelMin = r.trainSegment.travelMins || 0;
    const trainWaitMin   = r.trainSegment.waitMins || 0;

    // Driving info for first/last mile (when > 1km)
    const fmDrive = r.firstMileDrive;
    const lmDrive = r.lastMileDrive;

    // Human-readable decision labels (rule-based + ML)
    const decisionMap = {
      // rule-based
      safe:          'Safe to leave later',
      caution:       'Leave soon',
      risky:         'Leave now',
      late:          'You may be late!',
      unknown:       'Time unknown',
      // ML-based
      high_risk:     'High Risk — Leave Earlier',
      moderate_risk: 'Moderate Risk',
    };

    // Build station list with transfer markers for the UI
    const path = r.trainSegment.path || [];
    const transferStation = r.trainSegment.transferStation || null;
    const stationList = path.map((s) => ({
      name:       s.name,
      short:      s.short,
      line:       s.line,
      isTransfer: transferStation && s.name === transferStation,
    }));

    return {
      firstMileText:  `${fmKm} km · ${fmMin} min walk`,
      firstMileDriveText: fmDrive ? `${(fmDrive.distance/1000).toFixed(1)} km · ${fmDrive.durationMins} min drive` : null,
      trainText:      `${stops} stop${stops !== 1 ? 's' : ''} · ${trainTravelMin} min ride`,
      trainTotalText: `${trMin} min total (${trainWaitMin} min wait + ${trainTravelMin} min ride)`,
      trainType:      r.trainSegment.trainType,
      lastMileText:   `${lmKm} km · ${lmMin} min walk`,
      lastMileDriveText: lmDrive ? `${(lmDrive.distance/1000).toFixed(1)} km · ${lmDrive.durationMins} min drive` : null,
      totalTimeText:  `${r.totalETA} min`,
      totalETA:       r.totalETA,
      reliability:    r.reliabilityScore,
      decisionLabel:  decisionMap[r.bufferDecision] || r.bufferDecision,
      departTimeText: r.departTime || '—',
      lateProbability: r.lateProbability ?? null,
      usingML:         r.usingML ?? false,
      rankLabel:      r.rankLabel,
      recommended:    r.recommended,
      // Train journey detail for inline display
      line:            r.trainSegment.line,
      direction:       r.trainSegment.direction,
      transfers:       r.trainSegment.transfers,
      transferStation: transferStation,
      stationList,     // [{name, short, line, isTransfer}]
      boardStation:    r.sourceStation.name,
      alightStation:   r.destinationStation.name,
      // For the map (polylines only, no raw coords exposed)
      _mapData: {
        firstMileLine: r.firstMile.polyline  || [],
        trainPath:     r.trainSegment.path   || [],
        lastMileLine:  r.lastMile.polyline   || [],
        srcStation:    { name: r.sourceStation.name, lat: r.sourceStation.lat, lng: r.sourceStation.lng },
        dstStation:    { name: r.destinationStation.name, lat: r.destinationStation.lat, lng: r.destinationStation.lng },
      },
    };
  });

  return { routes: formatted };
}
