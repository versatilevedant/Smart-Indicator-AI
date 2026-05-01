/**
 * ============================================================
 *  multimodalService.js
 * ============================================================
 *
 *  Path:  client/src/services/multimodalService.js
 *
 *  Purpose:
 *    Frontend service that calls the backend multimodal
 *    routing endpoint and returns structured route data.
 *
 *  Backend endpoint:
 *    POST /api/multimodal-route
 *    (defined in server/index.js)
 *
 *  Input:
 *    { homeLat, homeLng, officeLat, officeLng, preferredArrivalTime }
 *
 *  Output:
 *    {
 *      routes: [{
 *        sourceStation, destinationStation,
 *        firstMile:    { distance, duration, polyline },
 *        trainSegment: { stationsTravelled, duration, ... },
 *        lastMile:     { distance, duration, polyline },
 *        totalETA, reliabilityScore, bufferDecision
 *      }],
 *      nearestSourceStations,
 *      nearestDestStations
 *    }
 *
 *  Caching:
 *    5 min client-side cache keyed on coordinates.
 *
 *  Exports:
 *    • fetchMultimodalRoutes(input)
 *    • fetchNearestStations(lat, lng, limit)
 * ============================================================
 */

// ─── Client-side cache ───
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function cacheKey(input) {
  return [
    input.homeLat?.toFixed(4),
    input.homeLng?.toFixed(4),
    input.officeLat?.toFixed(4),
    input.officeLng?.toFixed(4),
    input.preferredArrivalTime,
  ].join('|');
}

/**
 * fetchMultimodalRoutes
 *
 * Calls POST /api/multimodal-route on the backend.
 * The backend handles:
 *   1. Finding 3 nearest source/dest stations  (stationFinder)
 *   2. Generating valid train routes            (trainRouteService)
 *   3. Getting OSRM road routes                 (roadRoutingService)
 *   4. Combining & returning top 3 routes       (multimodalRouter)
 *
 * @param {Object} input
 * @param {number} input.homeLat
 * @param {number} input.homeLng
 * @param {number} input.officeLat
 * @param {number} input.officeLng
 * @param {string} input.preferredArrivalTime  – "HH:MM"
 *
 * @returns {Promise<Object>}
 */
export async function fetchMultimodalRoutes(input) {
  const key = cacheKey(input);

  // ── Cache hit? ──
  if (cache.has(key)) {
    const entry = cache.get(key);
    if (Date.now() - entry.ts < CACHE_TTL) return entry.data;
    cache.delete(key);
  }

  const res = await fetch('/api/multimodal-route', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || `Server ${res.status}`);
  }

  const data = await res.json();

  // ── Cache result ──
  cache.set(key, { ts: Date.now(), data });

  return data;
}

/**
 * fetchNearestStations
 *
 * Calls POST /api/nearest-stations on the backend.
 *
 * @param {number} lat
 * @param {number} lng
 * @param {number} limit – default 3
 *
 * @returns {Promise<Array>}
 */
export async function fetchNearestStations(lat, lng, limit = 3) {
  const res = await fetch('/api/nearest-stations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lng, limit }),
  });

  if (!res.ok) throw new Error('Nearest stations lookup failed');
  return res.json();
}
