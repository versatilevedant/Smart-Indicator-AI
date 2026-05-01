/**
 * bufferCalculator.js
 * Computes "Can I miss this train?", smart buffer suggestions,
 * and recommended departure time.
 */

/**
 * Calculate buffer time in minutes.
 * buffer = preferredArrival - (currentTime + routeETA)
 *
 * @param {Date}   now              – current time
 * @param {number} routeEtaMins     – estimated travel in minutes
 * @param {string} preferredArrival – "HH:MM" 24-h
 * @returns {number} buffer in minutes (can be negative)
 */
export function calcBufferMinutes(now, routeEtaMins, preferredArrival) {
  const [h, m] = preferredArrival.split(':').map(Number);
  const arrival = new Date(now);
  arrival.setHours(h, m, 0, 0);
  // If arrival is before now, assume next day
  if (arrival < now) arrival.setDate(arrival.getDate() + 1);

  const expectedArrival = new Date(now.getTime() + routeEtaMins * 60_000);
  return Math.round((arrival - expectedArrival) / 60_000);
}

/**
 * "Can I miss this train?" decision.
 * @returns {{ decision, message, color, bg, icon }}
 */
export function missTrainDecision(bufferMins) {
  if (bufferMins > 10) {
    return {
      decision: 'safe',
      message: 'You can safely miss this train.',
      sub: `${bufferMins} min buffer — next train will get you there in time.`,
      color: 'text-green-500',
      bg: 'bg-green-500/10 dark:bg-green-500/20',
      border: 'border-green-500/30',
      icon: '✅',
    };
  }
  if (bufferMins >= 0) {
    return {
      decision: 'risky',
      message: 'Risky. You may be slightly late.',
      sub: `Only ${bufferMins} min buffer — cutting it close.`,
      color: 'text-yellow-500',
      bg: 'bg-yellow-500/10 dark:bg-yellow-500/20',
      border: 'border-yellow-500/30',
      icon: '⚠️',
    };
  }
  return {
    decision: 'must-board',
    message: 'You must board this train.',
    sub: `Already ${Math.abs(bufferMins)} min behind schedule.`,
    color: 'text-red-500',
    bg: 'bg-red-500/10 dark:bg-red-500/20',
    border: 'border-red-500/30',
    icon: '🚨',
  };
}

/**
 * Calculate reliability % for a route.
 * Reliability = 100 - (delay_risk * 0.6 + crowd_index * 0.3 + transfer_factor * 0.1)
 *
 * @param {number} delayRisk  – 0-100
 * @param {number} crowdIndex – 0-100
 * @param {number} transfers  – count
 * @returns {{ reliability, badge, color, bg }}
 */
export function calcReliability(delayRisk, crowdIndex, transfers) {
  const transferFactor = Math.min(100, transfers * 25); // each transfer = 25 pts
  const reliability = Math.round(
    Math.max(0, Math.min(100, 100 - (delayRisk * 0.6 + crowdIndex * 0.3 + transferFactor * 0.1)))
  );

  let badge, color, bg;
  if (reliability >= 75) {
    badge = 'High'; color = 'text-green-500'; bg = 'bg-green-500';
  } else if (reliability >= 50) {
    badge = 'Medium'; color = 'text-yellow-500'; bg = 'bg-yellow-500';
  } else {
    badge = 'Low'; color = 'text-red-500'; bg = 'bg-red-500';
  }

  return { reliability, badge, color, bg };
}

/**
 * Smart buffer / safety margin based on reliability.
 * @param {string} badge – 'High' | 'Medium' | 'Low'
 * @returns {number} minutes
 */
export function safetyMargin(badge) {
  if (badge === 'High') return 5;
  if (badge === 'Medium') return 10;
  return 15;
}

/**
 * Recommended departure time.
 * departure = preferredArrival - eta - safetyMargin
 *
 * @returns {{ departTime: string, departDate: Date, margin: number }}
 */
export function recommendedDeparture(preferredArrival, etaMins, marginMins) {
  const [h, m] = preferredArrival.split(':').map(Number);
  const arrival = new Date();
  arrival.setHours(h, m, 0, 0);
  if (arrival < new Date()) arrival.setDate(arrival.getDate() + 1);

  const departDate = new Date(arrival.getTime() - (etaMins + marginMins) * 60_000);
  const departTime = `${String(departDate.getHours()).padStart(2, '0')}:${String(departDate.getMinutes()).padStart(2, '0')}`;

  return { departTime, departDate, margin: marginMins };
}

/**
 * Format "HH:MM" to readable "H:MM AM/PM".
 */
export function formatTime12h(time24) {
  const [h, m] = time24.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}
