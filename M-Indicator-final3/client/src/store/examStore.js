/**
 * examStore.js — Zustand store for Railway Exam System
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const API = '/api/exam';
const h = (token) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` });

const useExamStore = create(
  persist(
    (set, get) => ({
      token: null,
      exams: [],
      selectedExam: null,

      attemptId: null,
      exam: null,
      questions: [],
      answers: {},
      markedForReview: {},
      currentIndex: 0,
      timeRemaining: 0,
      violations: 0,

      result: null,
      detailedResult: null,

      // Job Quiz state
      activeQuiz: null,
      quizResult: null,
      myQuizResults: [],
      quizAnswers: {},
      quizTimeRemaining: 0,
      quizCurrentIndex: 0,

      loading: false,
      error: null,
      phase: 'select', // select | instructions | exam | result

      // ─── Actions ───
      setToken: (token) => set({ token }),
      setPhase: (phase) => set({ phase }),
      clearError: () => set({ error: null }),
      setCurrentIndex: (idx) => set({ currentIndex: idx }),

      fetchExams: async () => {
        try {
          const res = await fetch(`${API}/types`);
          if (res.ok) set({ exams: await res.json() });
        } catch (e) { console.error('fetchExams:', e); }
      },

      selectExam: async (examId) => {
        try {
          const res = await fetch(`${API}/${examId}/detail`);
          if (res.ok) {
            set({ selectedExam: await res.json(), phase: 'instructions' });
          }
        } catch (e) { console.error('selectExam:', e); }
      },

      startExam: async () => {
        const { token, selectedExam } = get();
        if (!token || !selectedExam) return;
        set({ loading: true, error: null });
        try {
          const res = await fetch(`${API}/start`, {
            method: 'POST',
            headers: h(token),
            body: JSON.stringify({ examId: selectedExam.id }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          set({
            attemptId: data.attemptId,
            exam: data.exam,
            questions: data.questions,
            answers: data.answers || {},
            markedForReview: data.markedForReview || {},
            timeRemaining: data.timeRemaining,
            violations: data.violations || 0,
            currentIndex: 0,
            phase: 'exam',
            loading: false,
          });
        } catch (e) {
          set({ loading: false, error: e.message });
        }
      },

      setAnswer: async (questionId, answer) => {
        const { token, attemptId } = get();
        set((s) => ({ answers: { ...s.answers, [questionId]: answer } }));
        try {
          await fetch(`${API}/answer`, {
            method: 'POST', headers: h(token),
            body: JSON.stringify({ attemptId, questionId, answer }),
          });
        } catch { /* silent */ }
      },

      clearAnswer: async (questionId) => {
        const { token, attemptId } = get();
        set((s) => {
          const a = { ...s.answers };
          delete a[questionId];
          return { answers: a };
        });
        try {
          await fetch(`${API}/clear`, {
            method: 'POST', headers: h(token),
            body: JSON.stringify({ attemptId, questionId }),
          });
        } catch { /* silent */ }
      },

      toggleReview: async (questionId) => {
        const { token, attemptId } = get();
        set((s) => {
          const m = { ...s.markedForReview };
          if (m[questionId]) delete m[questionId]; else m[questionId] = true;
          return { markedForReview: m };
        });
        try {
          await fetch(`${API}/mark`, {
            method: 'POST', headers: h(token),
            body: JSON.stringify({ attemptId, questionId }),
          });
        } catch { /* silent */ }
      },

      tickTimer: () => {
        set((s) => ({ timeRemaining: Math.max(0, s.timeRemaining - 1) }));
      },

      recordViolation: async (type) => {
        const { token, attemptId } = get();
        if (!attemptId) return null;
        try {
          const res = await fetch(`${API}/violation`, {
            method: 'POST', headers: h(token),
            body: JSON.stringify({ attemptId, type }),
          });
          const data = await res.json();
          set({ violations: data.violations });
          if (data.autoSubmitted && data.result) {
            set({ result: data.result, phase: 'result', attemptId: null, exam: null, questions: [] });
          }
          return data;
        } catch { return null; }
      },

      submitExam: async () => {
        const { token, attemptId } = get();
        if (!attemptId) return;
        set({ loading: true });
        try {
          const res = await fetch(`${API}/submit`, {
            method: 'POST', headers: h(token),
            body: JSON.stringify({ attemptId }),
          });
          const data = await res.json();
          set({ result: data, phase: 'result', loading: false, exam: null, questions: [], attemptId: null });
        } catch (e) {
          set({ loading: false, error: e.message });
        }
      },

      fetchDetailedResult: async (aid) => {
        const { token } = get();
        try {
          const res = await fetch(`${API}/result/${aid}`, { headers: h(token) });
          if (res.ok) set({ detailedResult: await res.json() });
        } catch { /* silent */ }
      },

      // ─── Job Quiz Actions ───
      startJobQuiz: async (jobTitle) => {
        const { token } = get();
        if (!token || !jobTitle) return;
        set({ loading: true, error: null });
        try {
          const res = await fetch('/api/quiz/start', {
            method: 'POST',
            headers: h(token),
            body: JSON.stringify({ jobTitle }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to start quiz');
          set({
            activeQuiz: data.quiz,
            quizAnswers: {},
            quizTimeRemaining: data.timeRemaining || 1800,
            quizCurrentIndex: 0,
            loading: false,
            error: null,
          });
        } catch (e) {
          set({ loading: false, error: e.message });
        }
      },

      setQuizAnswer: (questionId, answer) => {
        set((s) => ({ quizAnswers: { ...s.quizAnswers, [questionId]: answer } }));
      },

      setQuizIndex: (idx) => set({ quizCurrentIndex: idx }),

      tickQuizTimer: () => {
        set((s) => ({ quizTimeRemaining: Math.max(0, s.quizTimeRemaining - 1) }));
      },

      submitQuiz: async () => {
        const { token, activeQuiz, quizAnswers } = get();
        if (!token || !activeQuiz) return;
        set({ loading: true });
        try {
          const res = await fetch('/api/quiz/submit', {
            method: 'POST',
            headers: h(token),
            body: JSON.stringify({ quizId: activeQuiz.id, answers: quizAnswers }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to submit quiz');
          set({
            quizResult: data,
            activeQuiz: null,
            quizAnswers: {},
            loading: false,
          });
        } catch (e) {
          set({ loading: false, error: e.message });
        }
      },

      fetchMyQuizResults: async () => {
        const { token } = get();
        if (!token) return;
        try {
          const res = await fetch('/api/quiz/my-results', { headers: h(token) });
          if (res.ok) {
            const data = await res.json();
            set({ myQuizResults: data.results || [] });
          }
        } catch { /* silent */ }
      },

      resetQuiz: () => set({
        activeQuiz: null,
        quizResult: null,
        quizAnswers: {},
        quizTimeRemaining: 0,
        quizCurrentIndex: 0,
      }),

      resetExam: () => set({
        attemptId: null, exam: null, questions: [], answers: {}, markedForReview: {},
        currentIndex: 0, timeRemaining: 0, violations: 0,
        result: null, detailedResult: null, selectedExam: null,
        phase: 'select', error: null,
      }),
    }),
    {
      name: 'railway-exam-store',
      partialize: (s) => ({ token: s.token }),
    }
  )
);

export default useExamStore;
