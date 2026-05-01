/**
 * ============================================================
 *  jobQuizService.js — Job-Linked Quiz Mode
 *
 *  Maps job titles → relevant exam subjects → generates
 *  short 20-30 question quizzes from the PYQ bank.
 * ============================================================
 */
import { v4 as uuidv4 } from 'uuid';
import { pyqStmts, resultStmts } from '../examDb.js';

// ─── Job title → exam type + subject mapping ───
const JOB_QUIZ_MAP = {
  // Technical roles
  technician:       { examType: 'JE',       subjects: ['Technical', 'Reasoning', 'GK'],     count: 25, time: 30 },
  engineer:         { examType: 'JE',       subjects: ['Technical', 'Math', 'Reasoning'],    count: 30, time: 35 },
  'junior engineer':{ examType: 'JE',       subjects: ['Technical', 'Reasoning', 'Math', 'GK'], count: 30, time: 35 },
  electrician:      { examType: 'ALP',      subjects: ['Technical', 'GK', 'Reasoning'],      count: 20, time: 25 },
  mechanic:         { examType: 'ALP',      subjects: ['Technical', 'GK', 'Math'],            count: 20, time: 25 },
  fitter:           { examType: 'ALP',      subjects: ['Technical', 'GK'],                    count: 20, time: 25 },

  // Loco Pilot roles
  'loco pilot':     { examType: 'ALP',      subjects: ['Technical', 'Reasoning', 'GK', 'Math'], count: 25, time: 30 },
  'assistant loco': { examType: 'ALP',      subjects: ['Technical', 'Reasoning', 'GK'],      count: 25, time: 30 },

  // Clerical roles
  clerk:            { examType: 'CLERK',     subjects: ['Reasoning', 'Math', 'GK'],           count: 25, time: 30 },
  typist:           { examType: 'CLERK',     subjects: ['Reasoning', 'GK', 'Math'],           count: 20, time: 25 },
  'office assistant':{ examType: 'CLERK',    subjects: ['Math', 'Reasoning', 'GK'],           count: 20, time: 25 },
  accountant:       { examType: 'CLERK',     subjects: ['Math', 'GK', 'Reasoning'],           count: 25, time: 30 },

  // NTPC roles
  'station master': { examType: 'RRB_NTPC', subjects: ['GK', 'Reasoning', 'Math', 'Railways'], count: 30, time: 35 },
  'goods guard':    { examType: 'RRB_NTPC', subjects: ['Reasoning', 'Math', 'GK', 'Railways'], count: 30, time: 35 },
  'commercial apprentice': { examType: 'RRB_NTPC', subjects: ['GK', 'Math', 'Reasoning'],  count: 25, time: 30 },
  'traffic assistant':     { examType: 'RRB_NTPC', subjects: ['GK', 'Reasoning', 'Railways'], count: 25, time: 30 },

  // Group D roles
  trackman:         { examType: 'GROUP_D',  subjects: ['Reasoning', 'Math', 'GK', 'Railways'], count: 25, time: 30 },
  porter:           { examType: 'GROUP_D',  subjects: ['Reasoning', 'Math', 'GK'],            count: 20, time: 25 },
  helper:           { examType: 'GROUP_D',  subjects: ['Reasoning', 'Math', 'GK'],            count: 20, time: 25 },
  gateman:          { examType: 'GROUP_D',  subjects: ['GK', 'Reasoning', 'Railways'],        count: 20, time: 25 },
  peon:             { examType: 'GROUP_D',  subjects: ['Reasoning', 'GK', 'Math'],            count: 20, time: 25 },

  // Default / generic
  default:          { examType: 'RRB_NTPC', subjects: ['Reasoning', 'Math', 'GK'],            count: 20, time: 25 },
};

/**
 * Match a job title to a quiz configuration
 */
function matchJobToQuiz(jobTitle) {
  const lower = (jobTitle || '').toLowerCase().trim();

  // Direct match
  if (JOB_QUIZ_MAP[lower]) return { ...JOB_QUIZ_MAP[lower], matchedAs: lower };

  // Partial match — check if any key is contained in the job title
  for (const [key, config] of Object.entries(JOB_QUIZ_MAP)) {
    if (key !== 'default' && lower.includes(key)) {
      return { ...config, matchedAs: key };
    }
  }

  // Keyword-based fallback
  if (lower.includes('tech') || lower.includes('engg')) {
    return { ...JOB_QUIZ_MAP.technician, matchedAs: 'technician (keyword)' };
  }
  if (lower.includes('clerk') || lower.includes('office') || lower.includes('admin')) {
    return { ...JOB_QUIZ_MAP.clerk, matchedAs: 'clerk (keyword)' };
  }
  if (lower.includes('loco') || lower.includes('driver') || lower.includes('pilot')) {
    return { ...JOB_QUIZ_MAP['loco pilot'], matchedAs: 'loco pilot (keyword)' };
  }
  if (lower.includes('guard') || lower.includes('station') || lower.includes('ntpc')) {
    return { ...JOB_QUIZ_MAP['station master'], matchedAs: 'station master (keyword)' };
  }

  return { ...JOB_QUIZ_MAP.default, matchedAs: 'default' };
}

/**
 * Generate a job-linked quiz
 */
export function generateJobQuiz(userId, jobTitle) {
  const config = matchJobToQuiz(jobTitle);

  // Distribute questions across subjects
  const perSubject = Math.ceil(config.count / config.subjects.length);
  const allQuestions = [];

  for (const subject of config.subjects) {
    // Try to fetch from all exam types that have this subject
    const rows = pyqStmts.getBySubjects.all(subject, perSubject * 2);
    const shuffled = rows.sort(() => Math.random() - 0.5);
    allQuestions.push(...shuffled.slice(0, perSubject));
  }

  // Trim to exact count, shuffle again
  const finalQuestions = allQuestions
    .sort(() => Math.random() - 0.5)
    .slice(0, config.count);

  if (finalQuestions.length === 0) {
    throw new Error('No questions available for this job type');
  }

  const quizId = uuidv4();

  // Format questions (never send correct answers)
  const questions = finalQuestions.map((q) => ({
    id: q.id,
    question: q.question,
    options: {
      A: q.option_a,
      B: q.option_b,
      C: q.option_c,
      D: q.option_d,
    },
    subject: q.subject,
    examSource: q.exam_type,
  }));

  return {
    quizId,
    jobTitle,
    matchedAs: config.matchedAs,
    examType: config.examType,
    questions,
    timer: config.time,
    totalQuestions: questions.length,
    subjects: config.subjects,
  };
}

/**
 * Submit quiz and calculate results
 */
export function submitJobQuiz(userId, quizId, jobTitle, examType, answers, questionIds) {
  let totalCorrect = 0;
  let totalAttempted = 0;
  const breakdown = {};

  for (const qId of questionIds) {
    const row = pyqStmts.getAnswer.get(qId);
    if (!row) continue;

    const subject = row.subject;
    if (!breakdown[subject]) {
      breakdown[subject] = { total: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0 };
    }
    breakdown[subject].total++;

    const userAnswer = answers[qId] || answers[String(qId)];
    if (userAnswer) {
      totalAttempted++;
      breakdown[subject].attempted++;
      if (userAnswer === row.correct_answer) {
        totalCorrect++;
        breakdown[subject].correct++;
      } else {
        breakdown[subject].wrong++;
      }
    } else {
      breakdown[subject].skipped++;
    }
  }

  // Calc accuracy per subject
  for (const [subject, data] of Object.entries(breakdown)) {
    data.accuracy = data.attempted > 0 ? Math.round((data.correct / data.attempted) * 10000) / 100 : 0;
  }

  const total = questionIds.length;
  const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 10000) / 100 : 0;

  // Weak areas
  const weakAreas = Object.entries(breakdown)
    .filter(([, d]) => d.attempted > 0 && d.accuracy < 50)
    .map(([subject]) => subject);

  // Recommended exam type based on weak areas
  let recommendedExam = examType;
  if (weakAreas.includes('Technical')) recommendedExam = 'JE';
  else if (weakAreas.includes('Math') && weakAreas.includes('Reasoning')) recommendedExam = 'RRB_NTPC';

  // Save result
  try {
    resultStmts.saveQuizResult.run(
      quizId,
      userId,
      jobTitle,
      examType,
      totalCorrect,
      total,
      accuracy,
      JSON.stringify(breakdown),
      JSON.stringify(weakAreas)
    );
  } catch { /* ignore duplicate */ }

  return {
    quizId,
    jobTitle,
    score: totalCorrect,
    total,
    attempted: totalAttempted,
    accuracy,
    subjectBreakdown: breakdown,
    weakAreas,
    recommendedExam,
    recommendations: generateRecommendations(breakdown, weakAreas),
  };
}

/**
 * Generate study recommendations
 */
function generateRecommendations(breakdown, weakAreas) {
  const recs = [];

  if (weakAreas.includes('Math')) {
    recs.push('Focus on Quantitative Aptitude — practice percentage, ratio, time & work problems');
  }
  if (weakAreas.includes('Reasoning')) {
    recs.push('Strengthen Logical Reasoning — work on series, coding-decoding, syllogism');
  }
  if (weakAreas.includes('GK')) {
    recs.push('Revise General Knowledge — focus on Indian Railways history, polity, science');
  }
  if (weakAreas.includes('Technical')) {
    recs.push('Review Technical fundamentals — electrical, mechanical, and civil engineering basics');
  }
  if (weakAreas.includes('Railways')) {
    recs.push('Study Railway-specific topics — zones, divisions, locomotive types, safety rules');
  }

  if (recs.length === 0) {
    recs.push('Good performance! Keep practicing to maintain your edge.');
  }

  return recs;
}

/**
 * Get user's quiz results
 */
export function getUserQuizResults(userId) {
  const rows = resultStmts.getUserQuizResults.all(userId);
  return rows.map((r) => ({
    ...r,
    subject_breakdown: JSON.parse(r.subject_breakdown),
    weak_areas: JSON.parse(r.weak_areas),
  }));
}

/**
 * Get available job roles for quiz generation
 */
export function getAvailableJobRoles() {
  return Object.entries(JOB_QUIZ_MAP)
    .filter(([key]) => key !== 'default')
    .map(([role, config]) => ({
      role,
      examType: config.examType,
      questionCount: config.count,
      timeMinutes: config.time,
      subjects: config.subjects,
    }));
}
