/**
 * ============================================================
 *  stationFinder.js
 * ============================================================
 *
 *  Path:  server/services/stationFinder.js
 *
 *  Purpose:
 *    Given a GPS coordinate (lat, lng), find the N nearest
 *    Mumbai local-train stations using the Haversine formula.
 *
 *  Dependency:
 *    server/services/stationDB.js   – local station database
 *
 *  Exports:
 *    • haversine(lat1, lng1, lat2, lng2)         → km
 *    • getNearestStations(lat, lng, limit = 3)   → Station[]
 *
 *  NO external API calls — pure math on the local DB.
 * ============================================================
 */

import { stations } from './stationDB.js';

// ─────────────────────────────────────────────
//  Haversine formula  (returns distance in km)
// ─────────────────────────────────────────────
export function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // distance in km
}

// ─────────────────────────────────────────────
//  Find the N closest stations to a given point
// ─────────────────────────────────────────────
/**
 * getNearestStations
 *
 * @param {number}  lat   – user / office latitude
 * @param {number}  lng   – user / office longitude
 * @param {number}  limit – how many results (default 3)
 *
 * @returns {Array<{
 *   id:       string,
 *   name:     string,
 *   short:    string,
 *   lat:      number,
 *   lng:      number,
 *   line:     string,
 *   seq:      number,
 *   distance: number   // km from the given point
 * }>}
 */
export function getNearestStations(lat, lng, limit = 3) {
  if (lat == null || lng == null) return [];

  const withDistance = stations.map((station) => ({
    ...station,
    distance: +haversine(lat, lng, station.lat, station.lng).toFixed(3),
  }));

  // Sort ascending by distance
  withDistance.sort((a, b) => a.distance - b.distance);

  // Return top `limit` stations
  return withDistance.slice(0, limit);
}
