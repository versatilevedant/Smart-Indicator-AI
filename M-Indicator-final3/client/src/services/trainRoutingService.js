/**
 * trainRoutingService.js
 *
 * Calculates train travel time using ONLY the local station database.
 * NO map API calls. Uses sequenceIndex differences.
 *
 * Average segment times (minutes between adjacent stations):
 *   Slow    → 2.5 min/segment  (stops everywhere)
 *   Semi-F  → 2.0 min/segment  (skips some)
 *   Fast    → 1.4 min/segment  (express stops only)
 */

import { getStation, stations } from './stationData';

/* ─── Average minutes between two adjacent stations ─── */
const SEGMENT_TIME = {
  Fast:       1.4,
  'Semi-Fast': 2.0,
  Slow:       2.5,
};

/* ─── Boarding / exit penalties (minutes) ─── */
const BOARDING_PENALTY = 2;   // walk to platform + board
const EXIT_PENALTY     = 1.5; // alight + exit station

/* ─── Wait time at platform (average, minutes) ─── */
function estimateWaitTime(trainType, hour) {
  // Peak hours → more frequent trains → shorter wait
  const isPeak = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  const base = { Fast: 8, 'Semi-Fast': 6, Slow: 4 };
  const wait = base[trainType] || 5;
  return isPeak ? Math.max(2, wait - 3) : wait;
}

/**
 * Get ordered stations between source and destination on the same line.
 * Returns null if stations are on different lines (transfer needed).
 */
export function getTrainPath(srcId, dstId) {
  const src = getStation(srcId);
  const dst = getStation(dstId);
  if (!src || !dst) return null;

  // Same line? Direct route
  if (src.line === dst.line) {
    const lineStations = stations
      .filter((s) => s.line === src.line)
      .sort((a, b) => a.seq - b.seq);

    const srcIdx = lineStations.findIndex((s) => s.id === srcId);
    const dstIdx = lineStations.findIndex((s) => s.id === dstId);
    if (srcIdx === -1 || dstIdx === -1) return null;

    const start = Math.min(srcIdx, dstIdx);
    const end = Math.max(srcIdx, dstIdx);
    const path = lineStations.slice(start, end + 1);
    if (srcIdx > dstIdx) path.reverse();

    return {
      path,
      line: src.line,
      segments: Math.abs(src.seq - dst.seq),
      transfers: 0,
      transferStation: null,
    };
  }

  // Different lines → transfer via Dadar (common junction)
  const dadarW = stations.find((s) => s.id === 'dd');
  const dadarC = stations.find((s) => s.id === 'dd2');
  if (!dadarW || !dadarC) return null;

  // Build path: src → Dadar (same line) + Dadar → dst (other line)
  const srcLine = stations.filter((s) => s.line === src.line).sort((a, b) => a.seq - b.seq);
  const dstLine = stations.filter((s) => s.line === dst.line).sort((a, b) => a.seq - b.seq);

  const dadarOnSrcLine = src.line === 'Western' ? dadarW : dadarC;
  const dadarOnDstLine = dst.line === 'Western' ? dadarW : dadarC;

  const srcIdx = srcLine.findIndex((s) => s.id === srcId);
  const dadSrcIdx = srcLine.findIndex((s) => s.id === dadarOnSrcLine.id);
  const dadDstIdx = dstLine.findIndex((s) => s.id === dadarOnDstLine.id);
  const dstIdx = dstLine.findIndex((s) => s.id === dstId);

  if ([srcIdx, dadSrcIdx, dadDstIdx, dstIdx].includes(-1)) return null;

  const seg1Start = Math.min(srcIdx, dadSrcIdx);
  const seg1End = Math.max(srcIdx, dadSrcIdx);
  const path1 = srcLine.slice(seg1Start, seg1End + 1);
  if (srcIdx > dadSrcIdx) path1.reverse();

  const seg2Start = Math.min(dadDstIdx, dstIdx);
  const seg2End = Math.max(dadDstIdx, dstIdx);
  const path2 = dstLine.slice(seg2Start, seg2End + 1);
  if (dadDstIdx > dstIdx) path2.reverse();

  // Remove duplicate Dadar from path2
  const fullPath = [...path1, ...path2.slice(1)];

  const segments1 = Math.abs(dadarOnSrcLine.seq - src.seq);
  const segments2 = Math.abs(dst.seq - dadarOnDstLine.seq);

  return {
    path: fullPath,
    line: `${src.line} → ${dst.line}`,
    segments: segments1 + segments2,
    transfers: 1,
    transferStation: 'Dadar',
  };
}

/**
 * Calculate train travel time in minutes.
 *
 * trainTravelTime = segments × avgSegmentTime
 *
 * @param {string} srcId
 * @param {string} dstId
 * @param {string} trainType – 'Fast' | 'Semi-Fast' | 'Slow'
 * @param {number} hour – 0-23
 * @returns {{ travelMins, waitMins, boardingMins, exitMins, totalTrainMins, stationsTravelled, trainPath }}
 */
export function calcTrainSegment(srcId, dstId, trainType = 'Slow', hour = 9) {
  const route = getTrainPath(srcId, dstId);
  if (!route) {
    return { error: 'No train route found', travelMins: 0, totalTrainMins: 0 };
  }

  const segTime = SEGMENT_TIME[trainType] || 2.5;
  const travelMins = Math.round(route.segments * segTime);
  const waitMins = estimateWaitTime(trainType, hour);
  const transferPenalty = route.transfers * 5; // 5 min per transfer

  const totalTrainMins = travelMins + waitMins + BOARDING_PENALTY + EXIT_PENALTY + transferPenalty;

  return {
    travelMins,
    waitMins,
    boardingMins: BOARDING_PENALTY,
    exitMins: EXIT_PENALTY,
    transferPenalty,
    totalTrainMins: Math.round(totalTrainMins),
    stationsTravelled: route.segments,
    transfers: route.transfers,
    transferStation: route.transferStation,
    trainPath: route.path,
    line: route.line,
  };
}
