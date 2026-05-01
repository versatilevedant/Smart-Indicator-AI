/**
 * ============================================================
 *  examRoutes.js — REST API for Railway Exam + Job Quiz modes
 * ============================================================
 */
import { Router } from 'express';
import { authMiddleware } from '../auth.js';
import * as examSvc from './examService.js';
import * as jobQuizSvc from './jobQuizService.js';

const router = Router();

// All endpoints require authentication
router.use(authMiddleware);

// ─────────────────────── EXAM TYPES ───────────────────────
router.get('/types', (req, res) => {
  try {
    const types = examSvc.getExamTypes();
    res.json(types);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────── EXAM MODE ────────────────────────

/** Start a new exam */
router.post('/start', (req, res) => {
  try {
    const { examType } = req.body;
    if (!examType) return res.status(400).json({ error: 'examType is required' });

    const exam = examSvc.generateExam(req.userId, examType);
    res.json(exam);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Auto-save answers */
router.post('/:examId/save', (req, res) => {
  try {
    const result = examSvc.saveAnswers(req.params.examId, req.userId, req.body.answers || {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Submit exam */
router.post('/:examId/submit', (req, res) => {
  try {
    const result = examSvc.submitExam(req.params.examId, req.userId, req.body.answers || {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Terminate exam (tab switch / cheat) */
router.post('/:examId/terminate', (req, res) => {
  try {
    const result = examSvc.terminateExam(
      req.params.examId,
      req.userId,
      req.body.reason || 'Manual termination',
      req.body.answers || {}
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Record tab switch */
router.post('/:examId/tab-switch', (req, res) => {
  try {
    const result = examSvc.recordTabSwitch(req.params.examId, req.userId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Record suspicious camera event */
router.post('/:examId/suspicious', (req, res) => {
  try {
    const result = examSvc.recordSuspiciousEvent(req.params.examId, req.userId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Get exam result */
router.get('/:examId/result', (req, res) => {
  try {
    const result = examSvc.getExamResult(req.params.examId);
    if (!result) return res.status(404).json({ error: 'Result not found' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** Get user's exam history */
router.get('/my-exams', (req, res) => {
  try {
    const exams = examSvc.getUserExamHistory(req.userId);
    res.json(exams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** Get user's exam results */
router.get('/my-results', (req, res) => {
  try {
    const results = examSvc.getUserExamResults(req.userId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────── JOB QUIZ MODE ────────────────────────

/** Get available job roles */
router.get('/job-quiz/roles', (req, res) => {
  try {
    const roles = jobQuizSvc.getAvailableJobRoles();
    res.json(roles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** Start a job-linked quiz */
router.post('/job-quiz/start', (req, res) => {
  try {
    const { jobTitle } = req.body;
    if (!jobTitle) return res.status(400).json({ error: 'jobTitle is required' });

    const quiz = jobQuizSvc.generateJobQuiz(req.userId, jobTitle);
    res.json(quiz);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Submit job quiz */
router.post('/job-quiz/submit', (req, res) => {
  try {
    const { quizId, jobTitle, examType, answers, questionIds } = req.body;
    if (!quizId || !answers || !questionIds) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = jobQuizSvc.submitJobQuiz(
      req.userId,
      quizId,
      jobTitle || 'Unknown',
      examType || 'RRB_NTPC',
      answers,
      questionIds
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/** Get user's quiz results */
router.get('/job-quiz/results', (req, res) => {
  try {
    const results = jobQuizSvc.getUserQuizResults(req.userId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
