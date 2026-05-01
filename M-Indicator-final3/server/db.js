/**
 * ============================================================
 *  db.js — SQLite database layer for Journey Connect
 * ============================================================
 */
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'journey_connect.db'));

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Schema ───
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    nickname      TEXT NOT NULL UNIQUE,
    avatar_seed   TEXT NOT NULL,
    reputation    INTEGER DEFAULT 50,
    games_played  INTEGER DEFAULT 0,
    games_won     INTEGER DEFAULT 0,
    created_at    TEXT DEFAULT (datetime('now')),
    last_seen     TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS friends (
    user_id    TEXT NOT NULL,
    friend_id  TEXT NOT NULL,
    status     TEXT DEFAULT 'stranger',  -- stranger | travel_buddy | frequent_rider
    games_together INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, friend_id),
    FOREIGN KEY (user_id  ) REFERENCES users(id),
    FOREIGN KEY (friend_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS blocks (
    blocker_id TEXT NOT NULL,
    blocked_id TEXT NOT NULL,
    reason     TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (blocker_id, blocked_id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter   TEXT NOT NULL,
    reported   TEXT NOT NULL,
    reason     TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS game_history (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id    TEXT NOT NULL,
    game_type  TEXT NOT NULL,
    player1    TEXT NOT NULL,
    player2    TEXT NOT NULL,
    winner     TEXT,
    score1     INTEGER DEFAULT 0,
    score2     INTEGER DEFAULT 0,
    duration   INTEGER DEFAULT 0,
    played_at  TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS circles (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    route_id   TEXT,
    created_by TEXT NOT NULL,
    max_size   INTEGER DEFAULT 10,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS circle_members (
    circle_id  TEXT NOT NULL,
    user_id    TEXT NOT NULL,
    joined_at  TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (circle_id, user_id),
    FOREIGN KEY (circle_id) REFERENCES circles(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id    TEXT NOT NULL,
    sender_id  TEXT NOT NULL,
    content    TEXT NOT NULL,
    type       TEXT DEFAULT 'text',
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS commute_logs (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    userId              TEXT NOT NULL,
    date                TEXT NOT NULL,
    homeLat             REAL NOT NULL,
    homeLng             REAL NOT NULL,
    officeLat           REAL NOT NULL,
    officeLng           REAL NOT NULL,
    firstMileETA        REAL NOT NULL,
    trainETA            REAL NOT NULL,
    lastMileETA         REAL NOT NULL,
    totalPredictedETA   REAL NOT NULL,
    actualArrivalTime   REAL,
    preferredArrivalTime TEXT,
    dayOfWeek           INTEGER NOT NULL,
    hourOfDay           INTEGER NOT NULL,
    wasLate             INTEGER,
    created_at          TEXT DEFAULT (datetime('now'))
  );
`);

// ─── Prepared statements ───

export const userStmts = {
  create:      db.prepare('INSERT INTO users (id, nickname, avatar_seed) VALUES (?, ?, ?)'),
  getById:     db.prepare('SELECT * FROM users WHERE id = ?'),
  getByNick:   db.prepare('SELECT * FROM users WHERE nickname = ?'),
  updateSeen:  db.prepare("UPDATE users SET last_seen = datetime('now') WHERE id = ?"),
  addWin:      db.prepare('UPDATE users SET games_won = games_won + 1, games_played = games_played + 1 WHERE id = ?'),
  addLoss:     db.prepare('UPDATE users SET games_played = games_played + 1 WHERE id = ?'),
  addRep:      db.prepare('UPDATE users SET reputation = MIN(100, reputation + ?) WHERE id = ?'),
  subRep:      db.prepare('UPDATE users SET reputation = MAX(0, reputation - ?) WHERE id = ?'),
};

export const friendStmts = {
  add:           db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id) VALUES (?, ?)'),
  remove:        db.prepare('DELETE FROM friends WHERE user_id = ? AND friend_id = ?'),
  getAll:        db.prepare("SELECT f.*, u.nickname, u.avatar_seed, u.reputation, u.last_seen FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ?"),
  getStatus:     db.prepare('SELECT * FROM friends WHERE user_id = ? AND friend_id = ?'),
  updateStatus:  db.prepare('UPDATE friends SET status = ? WHERE user_id = ? AND friend_id = ?'),
  incGames:      db.prepare('UPDATE friends SET games_together = games_together + 1 WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)'),
};

export const blockStmts = {
  add:      db.prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, reason) VALUES (?, ?, ?)'),
  remove:   db.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?'),
  check:    db.prepare('SELECT 1 FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)'),
  getAll:   db.prepare('SELECT * FROM blocks WHERE blocker_id = ?'),
};

export const reportStmts = {
  add:   db.prepare('INSERT INTO reports (reporter, reported, reason) VALUES (?, ?, ?)'),
  count: db.prepare("SELECT COUNT(*) as cnt FROM reports WHERE reported = ? AND created_at > datetime('now', '-7 days')"),
};

export const gameStmts = {
  record: db.prepare('INSERT INTO game_history (room_id, game_type, player1, player2, winner, score1, score2, duration) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
  getByUser: db.prepare('SELECT * FROM game_history WHERE player1 = ? OR player2 = ? ORDER BY played_at DESC LIMIT 20'),
  getStats:  db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN winner = ? THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN winner IS NOT NULL AND winner != ? THEN 1 ELSE 0 END) as losses
    FROM game_history WHERE player1 = ? OR player2 = ?
  `),
};

export const circleStmts = {
  create:     db.prepare("INSERT INTO circles (id, name, route_id, created_by, expires_at) VALUES (?, ?, ?, ?, datetime('now', '+30 days'))"),
  get:        db.prepare('SELECT * FROM circles WHERE id = ?'),
  addMember:  db.prepare('INSERT OR IGNORE INTO circle_members (circle_id, user_id) VALUES (?, ?)'),
  removeMember: db.prepare('DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?'),
  getMembers: db.prepare('SELECT cm.*, u.nickname, u.avatar_seed FROM circle_members cm JOIN users u ON u.id = cm.user_id WHERE cm.circle_id = ?'),
  getByUser:  db.prepare('SELECT c.* FROM circles c JOIN circle_members cm ON cm.circle_id = c.id WHERE cm.user_id = ?'),
  countMembers: db.prepare('SELECT COUNT(*) as cnt FROM circle_members WHERE circle_id = ?'),
  deleteExpired: db.prepare("DELETE FROM circles WHERE expires_at < datetime('now')"),
};

export const messageStmts = {
  add:    db.prepare("INSERT INTO messages (room_id, sender_id, content, type, expires_at) VALUES (?, ?, ?, ?, datetime('now', '+24 hours'))"),
  getRecent: db.prepare('SELECT * FROM messages WHERE room_id = ? ORDER BY created_at DESC LIMIT 50'),
  deleteExpired: db.prepare("DELETE FROM messages WHERE expires_at < datetime('now')"),
};

export const commuteLogStmts = {
  insert: db.prepare(`
    INSERT INTO commute_logs
      (userId, date, homeLat, homeLng, officeLat, officeLng,
       firstMileETA, trainETA, lastMileETA, totalPredictedETA,
       actualArrivalTime, preferredArrivalTime, dayOfWeek, hourOfDay, wasLate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),
  getLast100: db.prepare(`
    SELECT * FROM commute_logs
    WHERE userId = ? AND wasLate IS NOT NULL
    ORDER BY created_at DESC LIMIT 100
  `),
  countLabeled: db.prepare(`
    SELECT COUNT(*) as cnt FROM commute_logs
    WHERE userId = ? AND wasLate IS NOT NULL
  `),
  updateActual: db.prepare(`
    UPDATE commute_logs
    SET actualArrivalTime = ?, wasLate = ?
    WHERE id = ?
  `),
};

// Cleanup job — run every 10 minutes
setInterval(() => {
  try {
    circleStmts.deleteExpired.run();
    messageStmts.deleteExpired.run();
  } catch { /* ignore */ }
}, 10 * 60 * 1000);

export default db;
