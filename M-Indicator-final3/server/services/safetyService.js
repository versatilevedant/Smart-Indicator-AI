/**
 * ============================================================
 *  safetyService.js — Profanity filter, rate limiting, reports
 * ============================================================
 */
import { reportStmts, blockStmts, userStmts } from '../db.js';

// ─── Simple built-in profanity filter ───
const BAD_WORDS = [
  'fuck', 'shit', 'ass', 'bitch', 'bastard', 'damn', 'dick', 'cunt',
  'chutiya', 'madarchod', 'bhenchod', 'bsdk',
];

const badRegex = new RegExp(
  BAD_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
  'gi'
);

// ─── Rate limiters (in-memory) ───
const inviteCooldowns = new Map(); // userId → lastInviteTime
const matchCooldowns = new Map();  // userId → lastMatchTime

const INVITE_COOLDOWN = 5000;  // 5 seconds between invites
const MATCH_COOLDOWN = 3000;   // 3 seconds between matches

/**
 * Filter profanity from text. Returns cleaned text.
 */
export function cleanMessage(text) {
  if (!text || typeof text !== 'string') return '';
  // Strip links
  const noLinks = text.replace(/https?:\/\/\S+/gi, '[link removed]');
  // Limit length
  const limited = noLinks.substring(0, 500);
  return limited.replace(badRegex, '***');
}

/**
 * Check if text contains profanity.
 */
export function isProfane(text) {
  if (!text) return false;
  return badRegex.test(text);
}

/**
 * Rate limit check for invites.
 */
export function canSendInvite(userId) {
  const last = inviteCooldowns.get(userId) || 0;
  if (Date.now() - last < INVITE_COOLDOWN) return false;
  inviteCooldowns.set(userId, Date.now());
  return true;
}

/**
 * Rate limit check for matchmaking.
 */
export function canMatchmake(userId) {
  const last = matchCooldowns.get(userId) || 0;
  if (Date.now() - last < MATCH_COOLDOWN) return false;
  matchCooldowns.set(userId, Date.now());
  return true;
}

/**
 * Report a user.
 */
export function reportUser(reporterId, reportedId, reason) {
  reportStmts.add.run(reporterId, reportedId, reason || 'No reason given');
  // Check report count
  const { cnt } = reportStmts.count.get(reportedId);
  // Auto-reduce reputation on multiple reports
  if (cnt >= 3) {
    userStmts.subRep.run(10, reportedId);
  }
  return { reported: true, totalReports: cnt + 1 };
}

/**
 * Block a user.
 */
export function blockUser(blockerId, blockedId, reason) {
  blockStmts.add.run(blockerId, blockedId, reason || '');
  return { blocked: true };
}

/**
 * Unblock a user.
 */
export function unblockUser(blockerId, blockedId) {
  blockStmts.remove.run(blockerId, blockedId);
  return { unblocked: true };
}

/**
 * Check if user is blocked.
 */
export function isBlocked(userId1, userId2) {
  return !!blockStmts.check.get(userId1, userId2, userId2, userId1);
}
