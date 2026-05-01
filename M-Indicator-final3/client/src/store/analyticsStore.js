import { create } from 'zustand';

/**
 * Analytics store — commute history + AI Learning Loop.
 * Persisted in localStorage.
 *
 * Learning loop:
 *   1. logPrediction()             — called the moment routes are shown
 *   2. completePrediction()        — called when user reports their outcome
 *   3. getPersonalRiskAdjustment() — blends history into delayPredictor
 *   4. getPredictionStats()        — shown in AnalyticsDashboard
 */

const STORAGE_KEY = 'smart-indicator-analytics';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : defaultState();
    // Migration: add predictions array if missing from older data
    if (!parsed.predictions) parsed.predictions = [];
    return parsed;
  } catch {
    return defaultState();
  }
}

function defaultState() {
  return {
    trips: [],        // { date, routeType, onTime, bufferUsed, savedMins }
    predictions: [],  // { id, timestamp, hour, routeLabel, routeType, predictedRisk, outcome }
    savedCommutes: [],
  };
}

function persist(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

const useAnalyticsStore = create((set, get) => ({
  ...load(),

  /* ─────────────────────────────────────────────
     TRIP RECORDING (legacy — kept for compat)
  ───────────────────────────────────────────── */
  recordTrip: ({ routeType, onTime, bufferUsed, savedMins }) =>
    set((state) => {
      const trip = {
        date: new Date().toISOString(),
        routeType,
        onTime,
        bufferUsed,
        savedMins: savedMins ?? 0,
      };
      const next = { ...state, trips: [...state.trips, trip] };
      persist(next);
      return next;
    }),

  /* ─────────────────────────────────────────────
     LEARNING LOOP STEP 1: LOG A PREDICTION
     Call this as soon as routes are shown to the user.
     id       — unique trip ID (Date.now().toString())
     hour     — 0-23 departure hour
     routeLabel — e.g. "Fast Train"
     routeType  — "Fast" | "Slow" | etc.
     predictedRisk — 0-100 delay risk from delayPredictor
  ───────────────────────────────────────────── */
  logPrediction: ({ id, hour, routeLabel, routeType, predictedRisk }) =>
    set((state) => {
      if (state.predictions.some((p) => p.id === id)) return state;
      const entry = {
        id,
        timestamp: new Date().toISOString(),
        hour,
        routeLabel,
        routeType,
        predictedRisk,
        outcome: null,
      };
      const next = {
        ...state,
        predictions: [...state.predictions, entry].slice(-200),
      };
      persist(next);
      return next;
    }),

  /* ─────────────────────────────────────────────
     LEARNING LOOP STEP 2: COMPLETE A PREDICTION
     Call this when the user reports back.
     outcome: 'on_time' | 'late' | 'missed'
  ───────────────────────────────────────────── */
  completePrediction: ({ id, outcome, bufferUsed, savedMins }) =>
    set((state) => {
      const predictions = state.predictions.map((p) =>
        p.id === id
          ? { ...p, outcome, bufferUsed: bufferUsed ?? 0, savedMins: savedMins ?? 0 }
          : p
      );
      const matched = predictions.find((p) => p.id === id);
      const trip = matched
        ? {
            date: new Date().toISOString(),
            routeType: matched.routeType || 'Fast',
            onTime: outcome === 'on_time',
            bufferUsed: bufferUsed ?? 0,
            savedMins: savedMins ?? 0,
          }
        : null;
      const next = {
        ...state,
        predictions,
        trips: trip ? [...state.trips, trip] : state.trips,
      };
      persist(next);
      return next;
    }),

  /* ─────────────────────────────────────────────
     LEARNING LOOP STEP 3: PERSONALIZED RISK
     Returns an integer adjustment (-15 to +20).
     delayPredictor adds this to its base risk score.
  ───────────────────────────────────────────── */
  getPersonalRiskAdjustment: (hour) => {
    const { predictions } = get();
    const window = predictions.filter(
      (p) => p.outcome !== null && Math.abs(p.hour - hour) <= 1
    );
    if (window.length < 3) return 0;

    const lateOrMissed = window.filter(
      (p) => p.outcome === 'late' || p.outcome === 'missed'
    ).length;
    const lateRate = lateOrMissed / window.length;

    if (lateRate > 0.6) return 15;
    if (lateRate > 0.4) return 8;
    if (lateRate < 0.2) return -8;
    if (lateRate < 0.35) return -4;
    return 0;
  },

  /* ─────────────────────────────────────────────
     LEARNING LOOP STEP 4: ACCURACY STATS
     For the AnalyticsDashboard.
     Prediction "correct" when:
       risk > 40 AND user was late/missed  → correctly warned
       risk ≤ 40 AND user was on-time       → correctly gave green light
  ───────────────────────────────────────────── */
  getPredictionStats: () => {
    const { predictions } = get();
    const completed = predictions.filter((p) => p.outcome !== null);
    if (completed.length === 0) {
      return {
        total: 0, accurate: 0, accuracy: 0,
        onTimeCount: 0, lateCount: 0, missedCount: 0,
        firstHalfAcc: 0, secondHalfAcc: 0, improving: false,
      };
    }

    let accurate = 0;
    let onTimeCount = 0;
    let lateCount = 0;
    let missedCount = 0;

    for (const p of completed) {
      if (p.outcome === 'on_time') onTimeCount++;
      else if (p.outcome === 'late') lateCount++;
      else if (p.outcome === 'missed') missedCount++;
      const predictedHigh = p.predictedRisk > 40;
      const actualBad = p.outcome === 'late' || p.outcome === 'missed';
      if (predictedHigh === actualBad) accurate++;
    }

    const isCorrect = (p) => {
      const hi = p.predictedRisk > 40;
      const bad = p.outcome === 'late' || p.outcome === 'missed';
      return hi === bad;
    };

    const half = Math.floor(completed.length / 2);
    let firstHalfAcc = 0;
    let secondHalfAcc = 0;
    if (half >= 2) {
      const first = completed.slice(0, half);
      const second = completed.slice(half);
      firstHalfAcc = Math.round((first.filter(isCorrect).length / first.length) * 100);
      secondHalfAcc = Math.round((second.filter(isCorrect).length / second.length) * 100);
    }

    return {
      total: completed.length,
      accurate,
      accuracy: Math.round((accurate / completed.length) * 100),
      onTimeCount,
      lateCount,
      missedCount,
      firstHalfAcc,
      secondHalfAcc,
      improving: secondHalfAcc > firstHalfAcc,
    };
  },

  /* ─────────────────────────────────────────────
     HOURLY PATTERNS — best & worst hours for this user
  ───────────────────────────────────────────── */
  getHourlyPatterns: () => {
    const { predictions } = get();
    const completed = predictions.filter((p) => p.outcome !== null);
    const byHour = {};
    for (const p of completed) {
      if (!byHour[p.hour]) byHour[p.hour] = { total: 0, bad: 0 };
      byHour[p.hour].total++;
      if (p.outcome === 'late' || p.outcome === 'missed') byHour[p.hour].bad++;
    }
    const entries = Object.entries(byHour)
      .filter(([, v]) => v.total >= 2)
      .map(([hour, v]) => ({
        hour: Number(hour),
        badRate: Math.round((v.bad / v.total) * 100),
        total: v.total,
      }))
      .sort((a, b) => b.badRate - a.badRate);

    return {
      worstHour: entries[0] ?? null,
      bestHour: entries[entries.length - 1] ?? null,
      patterns: entries,
    };
  },

  /* ─────────────────────────────────────────────
     WEEKLY STATS (AnalyticsDashboard legacy view)
  ───────────────────────────────────────────── */
  getWeeklyStats: () => {
    const { trips } = get();
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = trips.filter((t) => new Date(t.date).getTime() > weekAgo);
    const onTimeCount = recent.filter((t) => t.onTime).length;
    const totalSaved = recent.reduce((s, t) => s + (t.savedMins || 0), 0);
    const avgBuffer = recent.length
      ? Math.round(recent.reduce((s, t) => s + (t.bufferUsed || 0), 0) / recent.length)
      : 0;
    const typeCounts = {};
    recent.forEach((t) => { typeCounts[t.routeType] = (typeCounts[t.routeType] || 0) + 1; });
    const mostReliable = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
    return {
      totalTrips: recent.length,
      onTimeCount,
      onTimeRate: recent.length ? Math.round((onTimeCount / recent.length) * 100) : 0,
      totalSaved,
      avgBuffer,
      mostReliable,
    };
  },

  /* ─────────────────────────────────────────────
     SAVED COMMUTES
  ───────────────────────────────────────────── */
  saveCommute: ({ srcId, dstId, arrivalTime, label }) =>
    set((state) => {
      const exists = state.savedCommutes.some(
        (c) => c.srcId === srcId && c.dstId === dstId && c.arrivalTime === arrivalTime
      );
      if (exists) return state;
      const next = {
        ...state,
        savedCommutes: [...state.savedCommutes, { srcId, dstId, arrivalTime, label }],
      };
      persist(next);
      return next;
    }),

  removeCommute: (idx) =>
    set((state) => {
      const next = {
        ...state,
        savedCommutes: state.savedCommutes.filter((_, i) => i !== idx),
      };
      persist(next);
      return next;
    }),

  resetAnalytics: () =>
    set(() => {
      const next = defaultState();
      persist(next);
      return next;
    }),
}));

export default useAnalyticsStore;
