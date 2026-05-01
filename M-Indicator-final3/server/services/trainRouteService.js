/**
 * ============================================================
 *  trainRouteService.js
 * ============================================================
 *
 *  Generates valid train routes between candidate station pairs.
 *  Uses realistic timeMins from stationDB (actual timetable data)
 *  instead of simulated averages.
 *
 *  Supports:
 *    - Same-line direct routes  (Western, Central, Harbour)
 *    - Cross-line via Dadar     (Western ↔ Central)
 *    - Cross-line via Kurla     (Central ↔ Harbour)
 *    - Two-hop Western ↔ Harbour (via Dadar + Kurla)
 *
 *  Exports:
 *    • getValidTrainRoutes(srcStations, dstStations, hour)
 *    • getRealisticTravelMins(srcStation, dstStation)
 * ============================================================
 */

import { stations, getStation, TRANSFER_HUBS } from './stationDB.js';

// ─────────────────────────────────────────────
//  Penalties (minutes)
// ─────────────────────────────────────────────
const BOARDING_PENALTY  = 2;
const EXIT_PENALTY      = 1;

// ─────────────────────────────────────────────
//  Wait-time estimate (peak-aware)
// ─────────────────────────────────────────────
function estimateWaitTime(trainType, hour) {
  const isPeak = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  const base = { Fast: 8, 'Semi-Fast': 6, Slow: 4 };
  const wait = base[trainType] || 5;
  return isPeak ? Math.max(2, wait - 2) : wait;
}

// ─────────────────────────────────────────────
//  Realistic travel time using timeMins from DB
// ─────────────────────────────────────────────
/**
 * Get realistic travel time between two stations on the SAME line.
 * Uses the cumulative timeMins field from stationDB.
 *
 * @param {object} src - station object with timeMins
 * @param {object} dst - station object with timeMins
 * @returns {number} minutes of actual train travel
 */
export function getRealisticTravelMins(src, dst) {
  return Math.abs(dst.timeMins - src.timeMins);
}

/**
 * Fast train factor: Fast trains skip stations, but the time
 * saving is roughly 30-40% vs Slow. Semi-Fast saves ~15-20%.
 */
const SPEED_FACTOR = {
  Fast:        0.65,
  'Semi-Fast': 0.82,
  Slow:        1.0,
};

// ─────────────────────────────────────────────
//  Build ordered station path on the SAME line
// ─────────────────────────────────────────────
function buildSameLinePath(srcId, dstId) {
  const src = getStation(srcId);
  const dst = getStation(dstId);
  if (!src || !dst || src.line !== dst.line) return null;

  const lineStations = stations
    .filter((s) => s.line === src.line)
    .sort((a, b) => a.seq - b.seq);

  const si = lineStations.findIndex((s) => s.id === srcId);
  const di = lineStations.findIndex((s) => s.id === dstId);
  if (si === -1 || di === -1) return null;

  const start = Math.min(si, di);
  const end   = Math.max(si, di);
  const path  = lineStations.slice(start, end + 1);
  if (si > di) path.reverse();

  return path;
}

// ─────────────────────────────────────────────
//  Generate all valid train routes
// ─────────────────────────────────────────────
export function getValidTrainRoutes(srcStations, dstStations, hour = 9) {
  const routes = [];

  // Transfer hub lookup
  const transferMap = {};
  for (const hub of TRANSFER_HUBS) {
    const keyAB = `${hub.lineA}→${hub.lineB}`;
    const keyBA = `${hub.lineB}→${hub.lineA}`;
    if (!transferMap[keyAB]) transferMap[keyAB] = [];
    if (!transferMap[keyBA]) transferMap[keyBA] = [];
    transferMap[keyAB].push(hub);
    transferMap[keyBA].push({ lineA: hub.lineB, lineA_id: hub.lineB_id, lineB: hub.lineA, lineB_id: hub.lineA_id, penaltyMins: hub.penaltyMins });
  }

  for (const src of srcStations) {
    for (const dst of dstStations) {
      if (src.id === dst.id) continue;

      // ─── CASE 1: Same line (direct route) ───
      if (src.line === dst.line) {
        const stationCount = Math.abs(src.seq - dst.seq);
        if (stationCount === 0) continue;

        const direction = src.seq < dst.seq ? 'UP' : 'DOWN';
        const path = buildSameLinePath(src.id, dst.id);
        const baseTravelMins = getRealisticTravelMins(src, dst);

        for (const trainType of ['Fast', 'Semi-Fast', 'Slow']) {
          const factor = SPEED_FACTOR[trainType] || 1.0;
          const travelMins = Math.round(baseTravelMins * factor);
          const waitMins = estimateWaitTime(trainType, hour);

          routes.push({
            srcStation:      src,
            dstStation:      dst,
            stationCount,
            line:            src.line,
            trainType,
            travelMins,
            waitMins,
            boardingMins:    BOARDING_PENALTY,
            exitMins:        EXIT_PENALTY,
            transferPenalty: 0,
            totalTrainMins:  travelMins + waitMins + BOARDING_PENALTY + EXIT_PENALTY,
            transfers:       0,
            transferStation: null,
            path:            path || [],
            direction,
          });
        }
        continue;
      }

      // ─── CASE 2: Adjacent lines with direct transfer hub ───
      const transferKey = `${src.line}→${dst.line}`;
      const directHubs = transferMap[transferKey];

      if (directHubs && directHubs.length > 0) {
        for (const hub of directHubs) {
          const hubSrc = getStation(hub.lineA_id);
          const hubDst = getStation(hub.lineB_id);
          if (!hubSrc || !hubDst) continue;

          const seg1Travel = getRealisticTravelMins(src, hubSrc);
          const seg2Travel = getRealisticTravelMins(hubDst, dst);
          const baseTravelMins = seg1Travel + seg2Travel;

          const seg1Count = Math.abs(src.seq - hubSrc.seq);
          const seg2Count = Math.abs(hubDst.seq - dst.seq);
          const totalStations = seg1Count + seg2Count;
          if (totalStations === 0) continue;

          const path1 = buildSameLinePath(src.id, hub.lineA_id);
          const path2 = buildSameLinePath(hub.lineB_id, dst.id);
          const fullPath = path1 && path2
            ? [...path1, ...path2.slice(1)]
            : [];

          const transferName = hubSrc.name;

          for (const trainType of ['Slow', 'Semi-Fast']) {
            const factor = SPEED_FACTOR[trainType] || 1.0;
            const travelMins = Math.round(baseTravelMins * factor);
            const waitMins = estimateWaitTime(trainType, hour);

            routes.push({
              srcStation:      src,
              dstStation:      dst,
              stationCount:    totalStations,
              line:            `${src.line} → ${dst.line}`,
              trainType,
              travelMins,
              waitMins,
              boardingMins:    BOARDING_PENALTY,
              exitMins:        EXIT_PENALTY,
              transferPenalty: hub.penaltyMins,
              totalTrainMins:  travelMins + waitMins + BOARDING_PENALTY + EXIT_PENALTY + hub.penaltyMins,
              transfers:       1,
              transferStation: transferName,
              path:            fullPath,
              direction:       'TRANSFER',
            });
          }
        }
        continue;
      }

      // ─── CASE 3: Non-adjacent lines (2-hop transfer) ───
      // Western ↔ Harbour: go via Dadar (W↔C) then Kurla (C↔H)
      if ((src.line === 'Western' && dst.line === 'Harbour') ||
          (src.line === 'Harbour' && dst.line === 'Western')) {

        // Find the two hubs
        const hub1 = TRANSFER_HUBS.find(h =>
          (h.lineA === src.line && h.lineB !== dst.line) ||
          (h.lineB === src.line && h.lineA !== dst.line)
        );
        const hub2 = TRANSFER_HUBS.find(h =>
          (h.lineA === dst.line || h.lineB === dst.line) &&
          h !== hub1
        );
        if (!hub1 || !hub2) continue;

        // For Western→Harbour: src → Dadar(W) → Dadar(C) → Kurla(C) → Kurla(H) → dst
        let hubA_src_id, hubA_mid_id, hubB_mid_id, hubB_dst_id, penalty1, penalty2;
        if (src.line === 'Western') {
          hubA_src_id = 'dd';   hubA_mid_id = 'dd2';
          hubB_mid_id = 'ku';   hubB_dst_id = 'ku_h';
          penalty1 = 5; penalty2 = 6;
        } else {
          hubA_src_id = 'ku_h'; hubA_mid_id = 'ku';
          hubB_mid_id = 'dd2';  hubB_dst_id = 'dd';
          penalty1 = 6; penalty2 = 5;
        }

        const sA = getStation(hubA_src_id);
        const sB = getStation(hubA_mid_id);
        const sC = getStation(hubB_mid_id);
        const sD = getStation(hubB_dst_id);
        if (!sA || !sB || !sC || !sD) continue;

        const seg1 = getRealisticTravelMins(src, sA);
        const seg2 = getRealisticTravelMins(sB, sC);
        const seg3 = getRealisticTravelMins(sD, dst);
        const baseTravelMins = seg1 + seg2 + seg3;

        const path1 = buildSameLinePath(src.id, hubA_src_id);
        const path2 = buildSameLinePath(hubA_mid_id, hubB_mid_id);
        const path3 = buildSameLinePath(hubB_dst_id, dst.id);
        const fullPath = [
          ...(path1 || []),
          ...(path2 ? path2.slice(1) : []),
          ...(path3 ? path3.slice(1) : []),
        ];

        const seg1Count = Math.abs(src.seq - sA.seq);
        const seg2Count = Math.abs(sB.seq - sC.seq);
        const seg3Count = Math.abs(sD.seq - dst.seq);
        const totalStations = seg1Count + seg2Count + seg3Count;

        for (const trainType of ['Slow']) {
          const factor = SPEED_FACTOR[trainType] || 1.0;
          const travelMins = Math.round(baseTravelMins * factor);
          const waitMins = estimateWaitTime(trainType, hour);

          routes.push({
            srcStation:      src,
            dstStation:      dst,
            stationCount:    totalStations,
            line:            `${src.line} → Central → ${dst.line}`,
            trainType,
            travelMins,
            waitMins,
            boardingMins:    BOARDING_PENALTY,
            exitMins:        EXIT_PENALTY,
            transferPenalty: penalty1 + penalty2,
            totalTrainMins:  travelMins + waitMins + BOARDING_PENALTY + EXIT_PENALTY + penalty1 + penalty2,
            transfers:       2,
            transferStation: `${sA.name} & ${sC.name}`,
            path:            fullPath,
            direction:       'TRANSFER',
          });
        }
      }
    }
  }

  return routes;
}
