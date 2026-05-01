/**
 * delayPredictor.js
 * Simulates delay risk prediction using time-of-day,
 * weather patterns, signal reliability, and historical data.
 *
 * Reusable across Train / Bus / Metro.
 */

/* ─── Delay risk factors by hour ─── */
const HOUR_RISK = {
  0: 5, 1: 3, 2: 3, 3: 3, 4: 5, 5: 8,
  6: 15, 7: 25, 8: 35, 9: 40, 10: 20, 11: 15,
  12: 12, 13: 10, 14: 12, 15: 18, 16: 25, 17: 38,
  18: 42, 19: 35, 20: 22, 21: 15, 22: 10, 23: 7,
};

/* ─── Random jitter ─── */
const jitter = (base, range) => base + (Math.random() - 0.5) * range * 2;

/**
 * Predict delay risk (0-100%) for a route.
 * @param {number} hour       – 0-23
 * @param {Object} opts       – { routeType, transfers, isRainy }
 * @returns {{ risk: number, confidence: number, factors: string[] }}
 */
export function predictDelay(hour, opts = {}) {
  const { routeType = 'Fast', transfers = 0, isRainy = Math.random() < 0.3 } = opts;

  let risk = HOUR_RISK[hour] ?? 15;
  const factors = [];

  // Route type affects delay
  if (routeType === 'Slow') {
    risk += 8;
    factors.push('Slow train — more stops');
  } else if (routeType === 'Semi-Fast') {
    risk += 4;
  }

  // Transfers add risk
  if (transfers > 0) {
    risk += transfers * 6;
    factors.push(`${transfers} transfer${transfers > 1 ? 's' : ''} — connection risk`);
  }

  // Weather
  if (isRainy) {
    risk += 12 + Math.round(Math.random() * 8);
    factors.push('Rain — waterlogging risk');
  }

  // Add natural jitter ±5
  risk = Math.round(jitter(risk, 5));
  risk = Math.max(0, Math.min(100, risk));

  // Confidence = inverse of jitter effect
  const confidence = Math.max(55, Math.min(95, 90 - risk * 0.3));

  if (risk > 60) factors.push('Historical signal delays');
  if (factors.length === 0) factors.push('Clear conditions');

  return { risk, confidence: Math.round(confidence), factors };
}

/**
 * Simulate a real-time delay event.
 * Returns { delayed: boolean, addedMins: number, reason: string }
 */
export function simulateDelayEvent() {
  const roll = Math.random();
  if (roll < 0.10) {
    return { delayed: true, addedMins: 8 + Math.round(Math.random() * 7), reason: 'Signal failure reported' };
  }
  if (roll < 0.20) {
    return { delayed: true, addedMins: 5 + Math.round(Math.random() * 5), reason: 'Slow order on tracks' };
  }
  if (roll < 0.28) {
    return { delayed: true, addedMins: 3 + Math.round(Math.random() * 4), reason: 'Medical emergency at station' };
  }
  if (roll < 0.35) {
    return { delayed: true, addedMins: 4 + Math.round(Math.random() * 6), reason: 'Heavy rain — waterlogging' };
  }
  return { delayed: false, addedMins: 0, reason: '' };
}

/**
 * Severity badge based on risk %.
 */
export function riskSeverity(risk) {
  if (risk <= 20) return { label: 'Low',    color: 'text-green-500',  bg: 'bg-green-500/15 dark:bg-green-500/20' };
  if (risk <= 45) return { label: 'Medium', color: 'text-yellow-500', bg: 'bg-yellow-500/15 dark:bg-yellow-500/20' };
  if (risk <= 70) return { label: 'High',   color: 'text-orange-500', bg: 'bg-orange-500/15 dark:bg-orange-500/20' };
  return                  { label: 'Critical', color: 'text-red-500', bg: 'bg-red-500/15 dark:bg-red-500/20' };
}

/**
 * Personalized delay prediction — blends the base statistical model
 * with the user's actual history via a risk adjustment from analyticsStore.
 *
 * @param {number} hour             — 0-23
 * @param {Object} opts             — same as predictDelay()
 * @param {number} personalAdj      — from analyticsStore.getPersonalRiskAdjustment(hour)
 * @returns {{ risk, confidence, factors, personalized }}
 */
export function predictDelayPersonalized(hour, opts = {}, personalAdj = 0) {
  const base = predictDelay(hour, opts);

  if (personalAdj === 0) {
    return { ...base, personalized: false };
  }

  const adjustedRisk = Math.max(0, Math.min(100, base.risk + personalAdj));
  const factors = [...base.factors];

  if (personalAdj > 0) {
    factors.push(`Your history: often late at ${hour}:00 (+${personalAdj}% risk)`);
  } else {
    factors.push(`Your history: usually on time at ${hour}:00 (${personalAdj}% risk)`);
  }

  // Confidence improves when we have personal history
  const confidence = Math.min(97, base.confidence + 5);

  return {
    risk: adjustedRisk,
    confidence,
    factors,
    personalized: true,
    personalAdj,
  };
}
