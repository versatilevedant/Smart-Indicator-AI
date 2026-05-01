/**
 * ============================================================
 *  examDb.js — SQLite schema + prepared statements for
 *  Railway Exam Mode & Job-Linked Quiz
 * ============================================================
 */
import db from './db.js';

// ─── Schema ───
db.exec(`
  /* ─── PYQ bank (pre-scraped, never at runtime) ─── */
  CREATE TABLE IF NOT EXISTS railway_pyqs (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    question      TEXT    NOT NULL,
    option_a      TEXT    NOT NULL,
    option_b      TEXT    NOT NULL,
    option_c      TEXT    NOT NULL,
    option_d      TEXT    NOT NULL,
    correct_answer TEXT   NOT NULL CHECK(correct_answer IN ('A','B','C','D')),
    subject       TEXT    NOT NULL,       -- Reasoning, Math, GK, Technical, Railways
    exam_type     TEXT    NOT NULL,       -- RRB_NTPC, GROUP_D, JE, ALP, CLERK
    year          INTEGER NOT NULL,
    difficulty    TEXT    DEFAULT 'medium' CHECK(difficulty IN ('easy','medium','hard')),
    hash          TEXT    UNIQUE,          -- SHA-256 of question text for dedup
    created_at    TEXT    DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_pyq_exam_type ON railway_pyqs(exam_type);
  CREATE INDEX IF NOT EXISTS idx_pyq_subject   ON railway_pyqs(subject);
  CREATE INDEX IF NOT EXISTS idx_pyq_year      ON railway_pyqs(year);

  /* ─── Exam sessions ─── */
  CREATE TABLE IF NOT EXISTS railway_exam_sessions (
    id              TEXT    PRIMARY KEY,
    user_id         TEXT    NOT NULL,
    exam_type       TEXT    NOT NULL,
    status          TEXT    DEFAULT 'in_progress' CHECK(status IN ('in_progress','submitted','terminated')),
    termination_reason TEXT,
    question_ids    TEXT    NOT NULL,     -- JSON array of pyq IDs
    answers         TEXT    DEFAULT '{}', -- JSON { questionId: selectedAnswer }
    started_at      TEXT    DEFAULT (datetime('now')),
    submitted_at    TEXT,
    time_limit_mins INTEGER DEFAULT 90,
    suspicious_events INTEGER DEFAULT 0,
    tab_switches    INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  /* ─── Exam results ─── */
  CREATE TABLE IF NOT EXISTS railway_exam_results (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id         TEXT    NOT NULL UNIQUE,
    user_id         TEXT    NOT NULL,
    exam_type       TEXT    NOT NULL,
    score           INTEGER NOT NULL,
    total           INTEGER NOT NULL,
    accuracy        REAL    NOT NULL,
    subject_breakdown TEXT  NOT NULL,     -- JSON
    weak_areas      TEXT    NOT NULL,     -- JSON array
    completed_at    TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (exam_id)  REFERENCES railway_exam_sessions(id),
    FOREIGN KEY (user_id)  REFERENCES users(id)
  );

  /* ─── Job quiz results ─── */
  CREATE TABLE IF NOT EXISTS job_quiz_results (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         TEXT    NOT NULL,
    job_title       TEXT    NOT NULL,
    department      TEXT,
    quiz_type       TEXT    NOT NULL,
    question_ids    TEXT    NOT NULL,     -- JSON array
    answers         TEXT    NOT NULL,     -- JSON
    score           INTEGER NOT NULL,
    total           INTEGER NOT NULL,
    accuracy        REAL    NOT NULL,
    subject_breakdown TEXT  NOT NULL,     -- JSON
    weak_areas      TEXT    NOT NULL,     -- JSON array
    completed_at    TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// ═══════════════════════════════════════
//  Prepared Statements — PYQ Bank
// ═══════════════════════════════════════

export const pyqStmts = {
  insert: db.prepare(`
    INSERT OR IGNORE INTO railway_pyqs
    (question, option_a, option_b, option_c, option_d, correct_answer, subject, exam_type, year, difficulty, hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  getByExamAndSubject: db.prepare(`
    SELECT id, question, option_a, option_b, option_c, option_d, subject
    FROM railway_pyqs
    WHERE exam_type = ? AND subject = ?
    ORDER BY RANDOM()
    LIMIT ?
  `),

  getByExam: db.prepare(`
    SELECT id, question, option_a, option_b, option_c, option_d, subject
    FROM railway_pyqs
    WHERE exam_type = ?
    ORDER BY RANDOM()
    LIMIT ?
  `),

  getBySubjects: db.prepare(`
    SELECT id, question, option_a, option_b, option_c, option_d, subject
    FROM railway_pyqs
    WHERE subject IN (SELECT value FROM json_each(?))
    ORDER BY RANDOM()
    LIMIT ?
  `),

  getAnswer: db.prepare(`
    SELECT id, correct_answer, subject FROM railway_pyqs WHERE id = ?
  `),

  getFullById: db.prepare(`
    SELECT id, question, option_a, option_b, option_c, option_d, correct_answer, subject
    FROM railway_pyqs WHERE id = ?
  `),

  getMultipleAnswers: db.prepare(`
    SELECT id, correct_answer, subject FROM railway_pyqs WHERE id IN (SELECT value FROM json_each(?))
  `),

  count: db.prepare(`SELECT COUNT(*) as cnt FROM railway_pyqs`),

  countByExam: db.prepare(`SELECT COUNT(*) as cnt FROM railway_pyqs WHERE exam_type = ?`),

  countBySubject: db.prepare(`SELECT exam_type, subject, COUNT(*) as cnt FROM railway_pyqs GROUP BY exam_type, subject`),
};

// ═══════════════════════════════════════
//  Prepared Statements — Exam Sessions
// ═══════════════════════════════════════

export const examStmts = {
  create: db.prepare(`
    INSERT INTO railway_exam_sessions (id, user_id, exam_type, question_ids, time_limit_mins)
    VALUES (?, ?, ?, ?, ?)
  `),

  get: db.prepare(`SELECT * FROM railway_exam_sessions WHERE id = ?`),

  getByUser: db.prepare(`
    SELECT id, exam_type, status, started_at, submitted_at, time_limit_mins
    FROM railway_exam_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 20
  `),

  updateAnswers: db.prepare(`
    UPDATE railway_exam_sessions SET answers = ? WHERE id = ? AND user_id = ?
  `),

  submit: db.prepare(`
    UPDATE railway_exam_sessions
    SET status = 'submitted', submitted_at = datetime('now'), answers = ?
    WHERE id = ? AND user_id = ? AND status = 'in_progress'
  `),

  terminate: db.prepare(`
    UPDATE railway_exam_sessions
    SET status = 'terminated', termination_reason = ?, submitted_at = datetime('now'), answers = ?
    WHERE id = ? AND user_id = ?
  `),

  incrementTabSwitch: db.prepare(`
    UPDATE railway_exam_sessions SET tab_switches = tab_switches + 1 WHERE id = ? AND user_id = ?
  `),

  incrementSuspicious: db.prepare(`
    UPDATE railway_exam_sessions SET suspicious_events = suspicious_events + 1 WHERE id = ? AND user_id = ?
  `),

  getUsedQuestionIds: db.prepare(`
    SELECT question_ids FROM railway_exam_sessions WHERE user_id = ? AND exam_type = ?
  `),
};

// ═══════════════════════════════════════
//  Prepared Statements — Results
// ═══════════════════════════════════════

export const resultStmts = {
  saveExamResult: db.prepare(`
    INSERT INTO railway_exam_results (exam_id, user_id, exam_type, score, total, accuracy, subject_breakdown, weak_areas)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),

  getExamResult: db.prepare(`SELECT * FROM railway_exam_results WHERE exam_id = ?`),

  getUserExamResults: db.prepare(`
    SELECT * FROM railway_exam_results WHERE user_id = ? ORDER BY completed_at DESC LIMIT 20
  `),

  saveQuizResult: db.prepare(`
    INSERT INTO job_quiz_results (user_id, job_title, department, quiz_type, question_ids, answers, score, total, accuracy, subject_breakdown, weak_areas)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  getUserQuizResults: db.prepare(`
    SELECT * FROM job_quiz_results WHERE user_id = ? ORDER BY completed_at DESC LIMIT 20
  `),
};

export default db;
