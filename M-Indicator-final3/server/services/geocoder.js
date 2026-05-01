/**
 * ============================================================
 *  geocoder.js
 * ============================================================
 *
 *  Path:  server/services/geocoder.js
 *
 *  Purpose:
 *    Server-side geocoding via OpenStreetMap Nominatim API.
 *    Converts human-readable addresses into { lat, lng }.
 *
 *  Features:
 *    - Uses axios with required User-Agent header
 *    - Cleans long addresses before querying (first 3 comma parts)
 *    - 24-hour in-memory cache per address
 *    - Rate-limited to 1 request per second (Nominatim policy)
 *    - Graceful error messages for user-facing display
 *
 *  Exports:
 *    • geocodeAddress(address) → { lat, lng, displayName }
 *    • searchPlaces(query, limit) → [{ lat, lng, displayName }]
 * ============================================================
 */

import axios from 'axios';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT     = 'CommuteIntelligenceApp/1.0 (student-project)';

// ─── Cache (24 hour TTL) ───
const cache     = new Map();
const ONE_DAY   = 24 * 60 * 60 * 1000;

function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.ts > ONE_DAY) cache.delete(key);
  }
}

// ─── Rate limiter (1 req per second — Nominatim policy) ───
let lastRequestTime = 0;
async function rateLimit() {
  const elapsed = Date.now() - lastRequestTime;
  if (elapsed < 1100) {
    await new Promise((r) => setTimeout(r, 1100 - elapsed));
  }
  lastRequestTime = Date.now();
}

/**
 * cleanAddress
 *
 * Reduce overly long Nominatim display_name strings to the first
 * 3 comma-separated parts so re-geocoding works reliably.
 * Short user inputs (≤3 parts) are left untouched.
 */
function cleanAddress(address) {
  const parts = address.split(',').map((p) => p.trim());
  return parts.length > 3 ? parts.slice(0, 3).join(', ') : address.trim();
}

/**
 * geocodeAddress
 *
 * Converts an address string into coordinates.
 * Tries the cleaned address first; if that fails,
 * retries with the raw input for short user queries
 * like "VJTI Mumbai" that don't need cleaning.
 *
 * @param {string} address – e.g. "VJTI Mumbai", "Bandra West, Mumbai"
 * @returns {Promise<{ lat: number, lng: number, displayName: string }>}
 * @throws {Error} if address cannot be resolved
 */
export async function geocodeAddress(address) {
  if (!address || !address.trim()) {
    throw new Error('Address is empty');
  }

  const cleaned = cleanAddress(address);
  const normalised = cleaned.toLowerCase();

  // ── Cache hit ──
  pruneCache();
  if (cache.has(normalised)) {
    return cache.get(normalised).data;
  }

  // ── Try cleaned address first ──
  let result = await _nominatimSearch(cleaned);

  // ── Retry with raw input if cleaned address was different and failed ──
  if (!result && cleaned !== address.trim()) {
    result = await _nominatimSearch(address.trim());
  }

  if (!result) {
    throw new Error(
      `Location not found. Try a shorter name like "${address.split(',')[0].trim()} Mumbai".`
    );
  }

  cache.set(normalised, { ts: Date.now(), data: result });
  return result;
}

/**
 * _nominatimSearch (internal)
 *
 * Single Nominatim forward-geocode request via axios.
 * Returns null if no results found (does NOT throw).
 */
async function _nominatimSearch(query) {
  await rateLimit();

  try {
    const response = await axios.get(`${NOMINATIM_BASE}/search`, {
      params: {
        q:              query,
        format:         'json',
        limit:          1,
        addressdetails: 1,
        countrycodes:   'in',
        viewbox:        '72.6,19.55,73.95,18.35',
        bounded:        1,
      },
      headers: {
        'User-Agent': USER_AGENT,
      },
      timeout: 8000,
    });

    if (!response.data || response.data.length === 0) {
      return null;
    }

    return {
      lat:         parseFloat(response.data[0].lat),
      lng:         parseFloat(response.data[0].lon),
      displayName: response.data[0].display_name,
    };
  } catch (err) {
    console.error('Nominatim request failed:', err.message);
    return null;
  }
}

/**
 * searchPlaces
 *
 * Autocomplete-style place search.
 *
 * @param {string} query – partial address text
 * @param {number} [limit=5]
 * @returns {Promise<Array<{ lat: number, lng: number, displayName: string }>>}
 */
export async function searchPlaces(query, limit = 5) {
  if (!query || query.trim().length < 2) return [];

  await rateLimit();

  try {
    const response = await axios.get(`${NOMINATIM_BASE}/search`, {
      params: {
        q:              query.trim(),
        format:         'json',
        limit,
        addressdetails: 1,
        countrycodes:   'in',
        viewbox:        '72.6,19.55,73.95,18.35',
        bounded:        1,
      },
      headers: {
        'User-Agent': USER_AGENT,
      },
      timeout: 8000,
    });

    if (!response.data) return [];

    return response.data.map((d) => ({
      lat:         parseFloat(d.lat),
      lng:         parseFloat(d.lon),
      displayName: d.display_name,
    }));
  } catch {
    return [];
  }
}
