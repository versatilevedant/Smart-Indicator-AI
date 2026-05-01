/**
 * ============================================================
 *  roadRoutingService.js
 * ============================================================
 *
 *  Road routing via Valhalla (OpenStreetMap.de public instance).
 *
 *  Provides BOTH walking and driving estimates from a single API
 *  call — the polyline follows real roads/footpaths, and times
 *  are accurate per mode (pedestrian vs auto).
 *
 *  Exports:
 *    • getMultiModeRoute(startLat, startLng, endLat, endLng)
 *        → { walk: { distance, duration, durationMins, polyline, source },
 *            drive: { ... } | null  }
 *
 *    • getRoadRoute(startLat, startLng, endLat, endLng, mode)
 *        → legacy single-mode call
 *
 *  Valhalla API:
 *    GET https://valhalla1.openstreetmap.de/route?json={...}
 *    Free, no API key required. Supports pedestrian + auto.
 * ============================================================
 */

/* ─── Valhalla endpoint ─── */
const VALHALLA_BASE = process.env.VALHALLA_URL || 'https://valhalla1.openstreetmap.de';

/* ─── Rate limiter (respect public API: ~1 req per 400ms) ─── */
let lastRequestTime = 0;
async function rateLimit() {
  const elapsed = Date.now() - lastRequestTime;
  if (elapsed < 400) {
    await new Promise((r) => setTimeout(r, 400 - elapsed));
  }
  lastRequestTime = Date.now();
}

/* ─── In-memory cache (5 min TTL) ─── */
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function cacheKey(lat1, lng1, lat2, lng2, tag) {
  return `${lat1.toFixed(5)},${lng1.toFixed(5)};${lat2.toFixed(5)},${lng2.toFixed(5)};${tag}`;
}

function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.ts > CACHE_TTL) cache.delete(key);
  }
}

/* ─── Decode Valhalla encoded polyline (precision 6) ─── */
function decodePolyline(str, precision = 6) {
  let index = 0, lat = 0, lng = 0;
  const coords = [];
  const factor = Math.pow(10, precision);
  while (index < str.length) {
    let shift = 0, result = 0, b;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    coords.push([lat / factor, lng / factor]); // [lat, lng] for Leaflet
  }
  return coords;
}

/* ─── Haversine (km) — used only as last-resort fallback ─── */
function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ─── Valhalla route request for a single costing mode ─── */
async function valhallaRoute(startLat, startLng, endLat, endLng, costing = 'auto') {
  await rateLimit();

  const body = {
    locations: [
      { lon: startLng, lat: startLat },
      { lon: endLng,   lat: endLat },
    ],
    costing,
    directions_options: { units: 'km' },
  };

  const url = `${VALHALLA_BASE}/route?json=${encodeURIComponent(JSON.stringify(body))}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Valhalla ${res.status}`);

  const data = await res.json();
  const leg = data.trip?.legs?.[0];
  if (!leg) throw new Error('No Valhalla route leg');

  const distanceKm = leg.summary.length;       // km
  const durationSec = leg.summary.time;         // seconds
  const polyline = decodePolyline(leg.shape);   // [[lat,lng], ...]

  return {
    distance: Math.round(distanceKm * 1000),    // meters
    duration: Math.round(durationSec),           // seconds
    durationMins: Math.round(durationSec / 60),
    polyline,
    source: 'valhalla',
  };
}

/**
 * getMultiModeRoute
 *
 * Fetches BOTH a walking and driving route via Valhalla.
 * Walking uses the 'pedestrian' profile (real footpaths).
 * Driving uses the 'auto' profile.
 * Shows driving option only when distance > 1km.
 */
export async function getMultiModeRoute(startLat, startLng, endLat, endLng) {
  pruneCache();

  const key = cacheKey(startLat, startLng, endLat, endLng, 'multi');
  if (cache.has(key)) {
    return cache.get(key).data;
  }

  let walk, drive;

  try {
    // Fetch walking route (pedestrian profile — follows footpaths, crossings)
    walk = await valhallaRoute(startLat, startLng, endLat, endLng, 'pedestrian');
  } catch (err) {
    console.warn(`Valhalla pedestrian failed (${err.message}), using haversine`);
    const straight = haversine(startLat, startLng, endLat, endLng);
    const roadKm = straight * 1.3;
    const walkSec = Math.round((roadKm / 5) * 3600);
    walk = {
      distance: Math.round(roadKm * 1000),
      duration: walkSec,
      durationMins: Math.round(walkSec / 60),
      polyline: [],
      source: 'haversine-fallback',
    };
  }

  // Only fetch driving route if walking distance > 1km
  if (walk.distance > 1000) {
    try {
      drive = await valhallaRoute(startLat, startLng, endLat, endLng, 'auto');
    } catch (err) {
      console.warn(`Valhalla auto failed (${err.message}), using estimate`);
      const driveSec = Math.round((walk.distance / 1000 / 30) * 3600);
      drive = {
        distance: walk.distance,
        duration: driveSec,
        durationMins: Math.round(driveSec / 60),
        polyline: walk.polyline,
        source: 'estimate',
      };
    }
  } else {
    drive = null;
  }

  const result = { walk, drive };
  cache.set(key, { ts: Date.now(), data: result });
  return result;
}

/**
 * getRoadRoute (legacy single-mode)
 */
export async function getRoadRoute(startLat, startLng, endLat, endLng, mode = 'foot') {
  pruneCache();
  const key = cacheKey(startLat, startLng, endLat, endLng, mode);
  if (cache.has(key)) return cache.get(key).data;

  const costing = mode === 'foot' ? 'pedestrian' : 'auto';

  try {
    const result = await valhallaRoute(startLat, startLng, endLat, endLng, costing);
    cache.set(key, { ts: Date.now(), data: result });
    return result;
  } catch (err) {
    console.warn(`Valhalla ${costing} failed (${err.message}), using haversine`);
    const straight = haversine(startLat, startLng, endLat, endLng);
    const rf = mode === 'foot' ? 1.3 : 1.4;
    const sp = mode === 'foot' ? 5 : 30;
    const roadKm = straight * rf;
    const durationSec = Math.round((roadKm / sp) * 3600);
    const fb = {
      distance: Math.round(roadKm * 1000),
      duration: durationSec,
      durationMins: Math.round(durationSec / 60),
      polyline: [],
      source: 'haversine-fallback',
    };
    cache.set(key, { ts: Date.now(), data: fb });
    return fb;
  }
}
