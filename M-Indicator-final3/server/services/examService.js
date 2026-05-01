/**
 * examService.js — Business logic for Railway Exam System
 */
import { v4 as uuid } from 'uuid';
import {
  examStmts, sectionStmts, questionStmts,
  attemptStmts, responseStmts,
} from '../db-exam.js';

/* ─── helpers ─── */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatQuestion(q, section) {
  return {
    id: q.id,
    sectionId: section.id,
    sectionName: section.name,
    topic: q.topic,
    difficulty: q.difficulty,
    questionText: q.question_text,
    options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
    marks: section.marks_per_question,
    negativeMarks: section.negative_marks,
    year: q.year,
    reference: q.reference,
  };
}

/* ─── Public API ─── */

export function getAllExams() {
  const exams = examStmts.getAll.all();
  return exams.map((e) => {
    const sections = sectionStmts.getByExam.all(e.id);
    const questionCount = sections.reduce((sum, s) => {
      const qs = questionStmts.getBySection.all(s.id);
      return sum + qs.length;
    }, 0);
    return { ...e, sections, questionCount };
  });
}

export function getExamById(examId) {
  const exam = examStmts.getById.get(examId);
  if (!exam) return null;
  const sections = sectionStmts.getByExam.all(examId);
  const questionCount = sections.reduce((sum, s) => {
    return sum + questionStmts.getBySection.all(s.id).length;
  }, 0);
  return { ...exam, sections, questionCount };
}

export function startAttempt(userId, examId) {
  const exam = examStmts.getById.get(examId);
  if (!exam) throw new Error('Exam not found');

  // Resume existing in-progress attempt
  const existing = attemptStmts.getActive.get(userId, examId);
  if (existing) {
    const sections = sectionStmts.getByExam.all(examId);
    const sectionMap = Object.fromEntries(sections.map(s => [s.id, s]));
    const qOrder = JSON.parse(existing.question_order);
    const questions = qOrder.map((qid) => {
      const q = questionStmts.getById.get(qid);
      const sec = sectionMap[q.section_id];
      return formatQuestion(q, sec);
    });
    const responses = responseStmts.getByAttempt.all(existing.id);
    const answers = {};
    const marks = {};
    responses.forEach((r) => {
      if (r.selected_answer) answers[r.question_id] = r.selected_answer;
      if (r.marked_for_review) marks[r.question_id] = true;
    });
    const elapsed = Math.floor((Date.now() - new Date(existing.start_time + 'Z').getTime()) / 1000);
    const timeRemaining = Math.max(0, exam.duration_minutes * 60 - elapsed);
    return {
      attemptId: existing.id,
      exam: { ...exam, sections },
      questions,
      answers,
      markedForReview: marks,
      timeRemaining,
      violations: existing.violations,
      resumed: true,
    };
  }

  // Create new attempt
  const sections = sectionStmts.getByExam.all(examId);
  const sectionMap = Object.fromEntries(sections.map(s => [s.id, s]));
  let allQuestions = [];
  sections.forEach((sec) => {
    const qs = questionStmts.getBySection.all(sec.id);
    allQuestions.push(...qs.map(q => ({ ...q, _section: sec })));
  });
  if (exam.randomize_questions) allQuestions = shuffle(allQuestions);
  const questionOrder = allQuestions.map(q => q.id);
  const attemptId = uuid();
  attemptStmts.create.run(attemptId, userId, examId, JSON.stringify(questionOrder));

  // Create response rows
  allQuestions.forEach((q) => {
    responseStmts.upsert.run(uuid(), attemptId, q.id, null, 0);
  });

  const questions = allQuestions.map(q => formatQuestion(q, q._section));
  return {
    attemptId,
    exam: { ...exam, sections },
    questions,
    answers: {},
    markedForReview: {},
    timeRemaining: exam.duration_minutes * 60,
    violations: 0,
    resumed: false,
  };
}

export function saveAnswer(attemptId, questionId, answer) {
  const attempt = attemptStmts.getById.get(attemptId);
  if (!attempt || attempt.status !== 'in_progress') throw new Error('Invalid attempt');
  const existing = responseStmts.get.get(attemptId, questionId);
  if (existing) {
    responseStmts.upsert.run(existing.id, attemptId, questionId, answer, existing.marked_for_review);
  } else {
    responseStmts.upsert.run(uuid(), attemptId, questionId, answer, 0);
  }
  return { saved: true };
}

export function clearAnswer(attemptId, questionId) {
  const attempt = attemptStmts.getById.get(attemptId);
  if (!attempt || attempt.status !== 'in_progress') throw new Error('Invalid attempt');
  responseStmts.clearAnswer.run(attemptId, questionId);
  return { cleared: true };
}

export function toggleMark(attemptId, questionId) {
  const attempt = attemptStmts.getById.get(attemptId);
  if (!attempt || attempt.status !== 'in_progress') throw new Error('Invalid attempt');
  const existing = responseStmts.get.get(attemptId, questionId);
  if (!existing) {
    responseStmts.upsert.run(uuid(), attemptId, questionId, null, 1);
    return { marked: true };
  }
  responseStmts.toggleMark.run(attemptId, questionId);
  const updated = responseStmts.get.get(attemptId, questionId);
  return { marked: !!updated.marked_for_review };
}

export function recordViolation(attemptId, type) {
  const attempt = attemptStmts.getById.get(attemptId);
  if (!attempt || attempt.status !== 'in_progress') return { violations: 0 };
  const log = JSON.parse(attempt.violation_log || '[]');
  log.push({ type, time: new Date().toISOString() });
  attemptStmts.addViolation.run(JSON.stringify(log), attemptId);
  const newCount = attempt.violations + 1;
  if (newCount >= 3) {
    const result = submitAttempt(attemptId, true);
    return { violations: newCount, autoSubmitted: true, result };
  }
  return { violations: newCount, autoSubmitted: false };
}

export function submitAttempt(attemptId, terminated = false) {
  const attempt = attemptStmts.getById.get(attemptId);
  if (!attempt) throw new Error('Attempt not found');
  if (attempt.status !== 'in_progress') {
    // Already submitted — return existing result
    return buildResult(attempt);
  }

  const exam = examStmts.getById.get(attempt.exam_id);
  const sections = sectionStmts.getByExam.all(attempt.exam_id);
  const responses = responseStmts.getByAttempt.all(attemptId);
  const questionOrder = JSON.parse(attempt.question_order);

  let totalScore = 0, totalMarks = 0, correct = 0, wrong = 0, skipped = 0;
  const sectionBreakdown = [];

  sections.forEach((sec) => {
    const secQuestions = questionStmts.getBySection.all(sec.id);
    const attemptQids = new Set(questionOrder);
    const relevantQs = secQuestions.filter(q => attemptQids.has(q.id));
    let sCorrect = 0, sWrong = 0, sSkipped = 0, sMarks = 0;

    relevantQs.forEach((q) => {
      const resp = responses.find(r => r.question_id === q.id);
      totalMarks += sec.marks_per_question;
      if (!resp || !resp.selected_answer) {
        sSkipped++;
        skipped++;
      } else if (resp.selected_answer === q.correct_answer) {
        sCorrect++;
        correct++;
        totalScore += sec.marks_per_question;
        sMarks += sec.marks_per_question;
      } else {
        sWrong++;
        wrong++;
        totalScore -= sec.negative_marks;
        sMarks -= sec.negative_marks;
      }
    });

    sectionBreakdown.push({
      sectionId: sec.id,
      sectionName: sec.name,
      correct: sCorrect,
      wrong: sWrong,
      skipped: sSkipped,
      totalQuestions: relevantQs.length,
      marksGained: parseFloat(sMarks.toFixed(2)),
      accuracy: relevantQs.length > 0 ? Math.round(((sCorrect) / relevantQs.length) * 100) : 0,
    });
  });

  totalScore = parseFloat(Math.max(0, totalScore).toFixed(2));
  const passed = totalMarks > 0 ? ((totalScore / totalMarks) * 100 >= exam.passing_percent ? 1 : 0) : 0;
  const status = terminated ? 'terminated' : 'submitted';

  attemptStmts.updateStatus.run(status, attemptId);
  attemptStmts.updateScore.run(
    totalScore, totalMarks, correct, wrong, skipped,
    JSON.stringify(sectionBreakdown), passed, terminated ? 1 : 0,
    attemptId
  );

  const updated = attemptStmts.getById.get(attemptId);
  return buildResult(updated);
}

function buildResult(attempt) {
  const exam = examStmts.getById.get(attempt.exam_id);
  const total = attempt.correct_count + attempt.wrong_count + attempt.skipped_count;
  const attempted = total > 0 ? Math.round(((total - attempt.skipped_count) / total) * 100) : 0;
  const accuracy = (total - attempt.skipped_count) > 0
    ? Math.round((attempt.correct_count / (total - attempt.skipped_count)) * 100) : 0;
  const durationSeconds = attempt.end_time
    ? Math.floor((new Date(attempt.end_time + 'Z') - new Date(attempt.start_time + 'Z')) / 1000) : 0;

  return {
    attemptId: attempt.id,
    examTitle: exam?.title || 'Railway Exam',
    totalScore: attempt.total_score,
    totalMarks: attempt.total_marks,
    scorePercent: attempt.total_marks > 0 ? Math.round((attempt.total_score / attempt.total_marks) * 100) : 0,
    correctCount: attempt.correct_count,
    wrongCount: attempt.wrong_count,
    skippedCount: attempt.skipped_count,
    attemptedPercent: attempted,
    overallAccuracy: accuracy,
    passed: !!attempt.passed,
    passingPercent: exam?.passing_percent || 60,
    terminated: !!attempt.terminated,
    violations: attempt.violations,
    durationSeconds,
    sectionBreakdown: JSON.parse(attempt.section_breakdown || '[]'),
  };
}

export function getDetailedResult(attemptId) {
  const attempt = attemptStmts.getById.get(attemptId);
  if (!attempt) throw new Error('Attempt not found');
  const exam = examStmts.getById.get(attempt.exam_id);
  const sections = sectionStmts.getByExam.all(attempt.exam_id);
  const responses = responseStmts.getByAttempt.all(attemptId);
  const questionOrder = JSON.parse(attempt.question_order);
  const respMap = Object.fromEntries(responses.map(r => [r.question_id, r]));

  const questionReview = [];
  const topicStats = {};

  questionOrder.forEach((qid) => {
    const q = questionStmts.getById.get(qid);
    if (!q) return;
    const sec = sections.find(s => s.id === q.section_id);
    if (!sec) return;
    const resp = respMap[qid];
    const userAnswer = resp?.selected_answer || null;
    const isCorrect = userAnswer === q.correct_answer;
    let marksAwarded = 0;
    if (userAnswer) {
      marksAwarded = isCorrect ? sec.marks_per_question : -sec.negative_marks;
    }

    questionReview.push({
      questionId: q.id,
      sectionId: sec.id,
      section: sec.name,
      topic: q.topic,
      difficulty: q.difficulty,
      questionText: q.question_text,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      userAnswer,
      correctAnswer: q.correct_answer,
      isCorrect: userAnswer ? isCorrect : false,
      marks: sec.marks_per_question,
      marksAwarded: parseFloat(marksAwarded.toFixed(2)),
      explanation: q.explanation,
      reference: q.reference,
      year: q.year,
    });

    // Track topic-level stats
    const key = `${q.topic}__${sec.name}`;
    if (!topicStats[key]) topicStats[key] = { topic: q.topic, section: sec.name, correct: 0, total: 0 };
    topicStats[key].total++;
    if (userAnswer && isCorrect) topicStats[key].correct++;
  });

  const weakTopics = Object.values(topicStats)
    .map(t => ({ ...t, accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0 }))
    .filter(t => t.accuracy < 50)
    .sort((a, b) => a.accuracy - b.accuracy);

  return {
    sections: sections.map(s => ({ id: s.id, name: s.name })),
    weakTopics,
    questionReview,
  };
}

export function getUserAttempts(userId) {
  return attemptStmts.getByUser.all(userId).map(buildResult);
}
