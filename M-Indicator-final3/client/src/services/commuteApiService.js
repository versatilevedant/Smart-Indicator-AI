/**
 * ============================================================
 *  commuteApiService.js
 * ============================================================
 *
 *  Path:  client/src/services/commuteApiService.js
 *
 *  Purpose:
 *    Frontend API client for the refactored commute feature.
 *    Calls address-based endpoints — lat/lng never leaves the backend.
 *
 *  Endpoints consumed:
 *    POST /api/commute/calculate  — full commute pipeline
 *    GET  /api/places/search?q=   — Nominatim autocomplete proxy
 *
 *  Response shape (from /api/commute/calculate):
 *    {
 *      routes: [{
 *        firstMileText,  trainText,  lastMileText,
 *        totalTimeText,  reliability,  decisionLabel,
 *        departTimeText, rankLabel, recommended,
 *        trainType, totalETA,
 *        _mapData: { firstMileLine, trainPath, lastMileLine, srcStation, dstStation }
 *      }]
 *    }
 *
 *  Exports:
 *    • calculateCommute({ homeAddress, officeAddress, preferredArrivalTime })
 *    • searchPlaces(query, limit)
 * ============================================================
 */

// ─── Client-side cache ───
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function cacheKey(input) {
  return `${input.homeAddress}|${input.officeAddress}|${input.preferredArrivalTime}`;
}

/**
 * calculateCommute
 *
 * Sends human-readable addresses to the backend.
 * Backend geocodes, runs multimodal pipeline, returns formatted text.
 *
 * @param {Object} input
 * @param {string} input.homeAddress
 * @param {string} input.officeAddress
 * @param {string} input.preferredArrivalTime – "HH:MM"
 * @returns {Promise<Object>}
 */
export async function calculateCommute(input) {
  const key = cacheKey(input);

  if (cache.has(key)) {
    const entry = cache.get(key);
    if (Date.now() - entry.ts < CACHE_TTL) return entry.data;
    cache.delete(key);
  }

  // Send coordinates alongside address when available (avoids re-geocoding)
  const res = await fetch('/api/commute/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      homeAddress:          input.homeAddress,
      officeAddress:        input.officeAddress,
      preferredArrivalTime: input.preferredArrivalTime,
      homeLat:              input.homeLat,
      homeLng:              input.homeLng,
      officeLat:            input.officeLat,
      officeLng:            input.officeLng,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || `Server ${res.status}`);
  }

  const data = await res.json();
  cache.set(key, { ts: Date.now(), data });
  return data;
}

/**
 * searchPlaces
 *
 * Autocomplete via backend Nominatim proxy.
 * Never calls Nominatim directly from the frontend.
 *
 * @param {string} query
 * @param {number} [limit=5]
 * @returns {Promise<Array<{ lat: number, lng: number, displayName: string }>>}
 */
export async function searchPlaces(query, limit = 5) {
  if (!query || query.trim().length < 2) return [];

  const res = await fetch(
    `/api/places/search?q=${encodeURIComponent(query)}&limit=${limit}`
  );

  if (!res.ok) return [];
  return res.json();
}
