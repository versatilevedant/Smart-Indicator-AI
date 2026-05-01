/**
 * routeService.js
 * AI-powered route planning with simulated ML scoring.
 * Reusable for Train, Bus, Metro, Cab, Auto by swapping station data.
 */

import { getStation, stations } from './stationData';

/* ─── Haversine helper (km) ─── */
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

/* ─── Random helpers ─── */
const rand = (min, max) => Math.round(min + Math.random() * (max - min));
const randFloat = (min, max) => +(min + Math.random() * (max - min)).toFixed(2);

/**
 * Score a route — lower is better.
 *   Score = travel_time + delay_risk_weight + crowd_weight
 */
function scoreRoute(travelMins, delayRisk, crowdPct) {
  const DELAY_W = 0.6;
  const CROWD_W = 0.4;
  return +(travelMins + delayRisk * DELAY_W + crowdPct * CROWD_W).toFixed(1);
}

/**
 * Map a score to a recommendation tag.
 */
function recommendation(score, idx) {
  if (idx === 0) return { tag: 'Leave Now', color: 'text-green-500', bg: 'bg-green-500/10 dark:bg-green-500/20' };
  if (idx === 1) return { tag: 'Buffer Available', color: 'text-yellow-500', bg: 'bg-yellow-500/10 dark:bg-yellow-500/20' };
  return { tag: 'You Can Miss This Train', color: 'text-red-500', bg: 'bg-red-500/10 dark:bg-red-500/20' };
}

/**
 * Suggest 3 best routes between source and destination.
 * @param {string} srcId  – station id
 * @param {string} dstId  – station id
 * @param {string} preferredTime – "HH:MM" 24h
 * @returns {{ routes: Array }}
 */
export function suggestRoutes(srcId, dstId, preferredTime = '08:00') {
  const src = getStation(srcId);
  const dst = getStation(dstId);
  if (!src || !dst) return { routes: [], error: 'Unknown station' };

  const dist = haversine(src.lat, src.lng, dst.lat, dst.lng);

  const routes = Array.from({ length: 3 }, (_, i) => {
    const type = ['Fast', 'Semi-Fast', 'Slow'][i];
    const speedFactor = [1, 1.3, 1.8][i]; // fast is 1x, slow is 1.8x
    const baseMins = Math.max(8, Math.round((dist / 40) * 60 * speedFactor)); // ~40 km/h base
    const travelMins = baseMins + rand(-3, 5);
    const delayRisk = randFloat(2, 35 + i * 15); // slow trains = higher risk
    const crowd = rand(25, 85 + i * 5);
    const score = scoreRoute(travelMins, delayRisk, crowd);

    // Parse preferred time to compute departure
    const [h, m] = preferredTime.split(':').map(Number);
    const arrivalDate = new Date();
    arrivalDate.setHours(h, m, 0, 0);
    const departDate = new Date(arrivalDate.getTime() - travelMins * 60000);
    const departTime = `${String(departDate.getHours()).padStart(2, '0')}:${String(departDate.getMinutes()).padStart(2, '0')}`;
    const arrivalTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    return {
      id: `RT-${i}`,
      type,
      from: src.name,
      to: dst.name,
      distKm: +dist.toFixed(1),
      travelMins,
      delayRisk,
      crowd,
      score,
      departTime,
      arrivalTime,
      platform: rand(1, 8),
      stops: rand(3, 15),
      rec: null, // filled after sort
    };
  });

  // Sort by score (lower = better) & assign recommendations
  routes.sort((a, b) => a.score - b.score);
  routes.forEach((r, i) => { r.rec = recommendation(r.score, i); });

  return { routes, distance: +dist.toFixed(1) };
}

/**
 * Simulated delay alerts (returns an array of alert strings).
 * Call on interval for real-time feel.
 */
export function generateDelayAlerts() {
  const alerts = [
    { msg: 'Fast Virar delayed by 8 min at Borivali', severity: 'high' },
    { msg: 'Slow Churchgate running on time', severity: 'low' },
    { msg: 'Semi-Fast Andheri — platform change to 4', severity: 'medium' },
    { msg: 'Signal failure near Dadar, expect 5-10 min delay', severity: 'high' },
    { msg: 'Trains running normally on Western line', severity: 'low' },
    { msg: 'Crowd surge at Bandra — use alternate entry', severity: 'medium' },
  ];
  // Pick 2-3 random
  const count = rand(2, 3);
  const shuffled = [...alerts].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * Get all stations for autocomplete select (from local stationData fallback).
 */
export function getStationOptions() {
  const unique = new Map();
  stations.forEach((s) => {
    if (!unique.has(s.id)) unique.set(s.id, { value: s.id, label: s.name, short: s.short });
  });
  return [...unique.values()];
}

/**
 * Fetch real next-train suggestions from the timetable API.
 * @param {string} srcId       – station slug (e.g. "churchgate")
 * @param {string} dstId       – station slug (e.g. "andheri")
 * @param {string} departAfter – "HH:MM" 24h
 * @returns {Promise<{ routes: Array, fromName: string, toName: string }>}
 */
export async function fetchRealRoutes(srcId, dstId, departAfter = '08:00') {
  const params = new URLSearchParams({ from: srcId, to: dstId, time: departAfter, limit: '5' });
  const res = await fetch(`/api/trains/next?${params}`);
  if (!res.ok) throw new Error(`Train API error: ${res.status}`);
  const data = await res.json();

  const TAGS = [
    { tag: 'Leave Now',    color: 'text-green-500',  bg: 'bg-green-500/10 dark:bg-green-500/20'  },
    { tag: 'Next Train',   color: 'text-yellow-500', bg: 'bg-yellow-500/10 dark:bg-yellow-500/20' },
    { tag: 'Later Option', color: 'text-blue-500',   bg: 'bg-blue-500/10 dark:bg-blue-500/20'    },
    { tag: 'Fallback',     color: 'text-gray-500',   bg: 'bg-gray-500/10 dark:bg-gray-500/20'    },
    { tag: 'Fallback',     color: 'text-gray-500',   bg: 'bg-gray-500/10 dark:bg-gray-500/20'    },
  ];

  const routes = (data.trains || []).map((t, i) => ({
    id:         t.id,
    trainNo:    t.trainNo,
    type:       t.type,
    line:       t.line,
    from:       t.fromName,
    to:         t.toName,
    departTime: t.departTime,
    arrivalTime: t.arriveTime,
    travelMins: t.travelMins,
    platform:   t.platform,
    direction:  t.direction,
    // crowd & delay risk are estimated — no live telemetry in dataset
    crowd:      Math.round(35 + Math.random() * 55),
    delayRisk:  Math.round(5  + Math.random() * 30),
    score:      +(t.travelMins + 10).toFixed(1),
    rec:        TAGS[i] ?? TAGS[TAGS.length - 1],
  }));

  return {
    routes,
    fromName: routes[0]?.from ?? srcId,
    toName:   routes[0]?.to  ?? dstId,
  };
}
