/**
 * ============================================================
 *  matchmakingService.js — Proximity-based 2-player matchmaking
 * ============================================================
 */
import { blockStmts } from '../db.js';

// Active players in matchmaking queue
// Map<userId, { socketId, routeId, lat, lng, timestamp, nickname, avatarSeed, coachNo }>
const queue = new Map();

// Active players for discovery (online players)
// Map<userId, { socketId, routeId, lat, lng, nickname, avatarSeed, coachNo, reputation, status }>
const onlinePlayers = new Map();

/**
 * Haversine distance in meters.
 */
function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Register a player as online (for discovery).
 */
export function registerOnline(userId, data) {
  onlinePlayers.set(userId, {
    ...data,
    userId,
    lastPing: Date.now(),
    status: 'online',
  });
}

/**
 * Remove player from online pool.
 */
export function removeOnline(userId) {
  onlinePlayers.delete(userId);
  queue.delete(userId);
}

/**
 * Get nearby players (discovery).
 */
export function getNearbyPlayers(userId, routeId, lat, lng, radiusMeters = 5000) {
  const nearby = [];
  const now = Date.now();

  for (const [pId, p] of onlinePlayers) {
    if (pId === userId) continue;
    if (now - p.lastPing > 120000) continue; // Stale — 2 min timeout

    // Check not blocked
    const blocked = blockStmts.check.get(userId, pId, pId, userId);
    if (blocked) continue;

    let score = 0;

    // Same route = high priority
    if (routeId && p.routeId && routeId === p.routeId) score += 50;

    // Distance proximity
    if (lat && lng && p.lat && p.lng) {
      const dist = haversine(lat, lng, p.lat, p.lng);
      if (dist <= radiusMeters) {
        score += Math.round(50 * (1 - dist / radiusMeters));
      } else {
        continue; // Too far
      }
    } else if (!routeId || !p.routeId || routeId !== p.routeId) {
      // No location and no matching route — skip
      // Actually, allow if on same route even without location
      if (!routeId || routeId !== p.routeId) continue;
    }

    nearby.push({
      userId: pId,
      nickname: p.nickname,
      avatarSeed: p.avatarSeed,
      routeId: p.routeId,
      coachNo: p.coachNo,
      reputation: p.reputation,
      status: p.status,
      score,
    });
  }

  return nearby.sort((a, b) => b.score - a.score).slice(0, 20);
}

/**
 * Add player to matchmaking queue.
 */
export function enqueuePlayer(userId, data) {
  queue.set(userId, {
    ...data,
    userId,
    timestamp: Date.now(),
  });
}

/**
 * Remove from queue.
 */
export function dequeuePlayer(userId) {
  queue.delete(userId);
}

/**
 * Find best match for a player.
 */
export function findMatch(userId) {
  const player = queue.get(userId);
  if (!player) return null;

  let bestMatch = null;
  let bestScore = -1;

  for (const [pId, p] of queue) {
    if (pId === userId) continue;

    // Not blocked
    const blocked = blockStmts.check.get(userId, pId, pId, userId);
    if (blocked) continue;

    let score = 0;

    // Same route = best match
    if (player.routeId && p.routeId && player.routeId === p.routeId) score += 100;

    // Proximity bonus
    if (player.lat && player.lng && p.lat && p.lng) {
      const dist = haversine(player.lat, player.lng, p.lat, p.lng);
      if (dist < 2000) score += 50;
      else if (dist < 5000) score += 20;
    }

    // Wait time bonus (FIFO fairness)
    const waitMs = Date.now() - p.timestamp;
    if (waitMs > 10000) score += 10;
    if (waitMs > 30000) score += 20;

    if (score > bestScore) {
      bestScore = score;
      bestMatch = pId;
    }
  }

  if (bestMatch) {
    queue.delete(userId);
    queue.delete(bestMatch);
    return bestMatch;
  }

  return null;
}

/**
 * Update player status (for journey status sync).
 */
export function updatePlayerStatus(userId, status) {
  const p = onlinePlayers.get(userId);
  if (p) {
    p.status = status;
    p.lastPing = Date.now();
  }
}

/**
 * Ping — keep alive.
 */
export function pingPlayer(userId, data) {
  const p = onlinePlayers.get(userId);
  if (p) {
    p.lastPing = Date.now();
    if (data.lat) p.lat = data.lat;
    if (data.lng) p.lng = data.lng;
    if (data.routeId) p.routeId = data.routeId;
    if (data.coachNo) p.coachNo = data.coachNo;
  }
}
