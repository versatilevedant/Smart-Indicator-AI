/**
 * ============================================================
 *  auth.js — JWT + Anonymous identity system
 * ============================================================
 */
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { userStmts } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'journey-connect-secret-key-2026';
const TOKEN_EXPIRY = '7d';

// ─── Nickname generator ───
const ADJ = [
  'Swift','Brave','Calm','Deft','Epic','Fast','Gold','Hype','Iron','Jade',
  'Keen','Lush','Mint','Neon','Opal','Pure','Rare','Sage','True','Vivid',
  'Zen','Bold','Cool','Dawn','Echo','Fire','Glow','Haze','Luna','Nova',
];
const NOUNS = [
  'Falcon','Tiger','Eagle','Rider','Comet','Spark','Storm','Blaze','Frost','Orbit',
  'Pulse','Arrow','Flash','Drift','Surge','Flare','Bolt','Wave','Crest','Leaf',
  'Lynx','Hawk','Bear','Wolf','Fox','Orca','Puma','Raven','Viper','Crane',
];

function generateNickname() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(Math.random() * 100);
  return `${a}${n}${num}`;
}

function generateAvatarSeed() {
  return Math.random().toString(36).substring(2, 10);
}

/**
 * Create a new anonymous user and return JWT token + profile.
 */
export function createAnonymousUser() {
  const id = uuidv4();
  let nickname = generateNickname();

  // Ensure unique nickname
  let attempts = 0;
  while (userStmts.getByNick.get(nickname) && attempts < 20) {
    nickname = generateNickname();
    attempts++;
  }

  const avatarSeed = generateAvatarSeed();
  userStmts.create.run(id, nickname, avatarSeed);

  const token = jwt.sign({ userId: id, nickname }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
  return { token, user: { id, nickname, avatarSeed, reputation: 50 } };
}

/**
 * Verify JWT and return user payload.
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

/**
 * Express middleware to authenticate requests.
 */
export function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' });
  }
  const payload = verifyToken(header.slice(7));
  if (!payload) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  req.userId = payload.userId;
  req.nickname = payload.nickname;
  userStmts.updateSeen.run(payload.userId);
  next();
}

/**
 * Authenticate socket connection via token in handshake.
 */
export function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('No token'));

  const payload = verifyToken(token);
  if (!payload) return next(new Error('Invalid token'));

  socket.userId = payload.userId;
  socket.nickname = payload.nickname;
  userStmts.updateSeen.run(payload.userId);
  next();
}

export { JWT_SECRET };
