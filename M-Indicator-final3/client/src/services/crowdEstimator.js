/**
 * crowdEstimator.js
 * Simulates crowd estimation for routes using time-of-day,
 * station popularity, and event-based spikes.
 *
 * Reusable across Train / Bus / Metro.
 */

/* ─── Peak-hour multiplier curve ─── */
const PEAK_HOURS = [
  { start: 7, end: 10, multiplier: 1.6 },   // morning rush
  { start: 17, end: 20, multiplier: 1.5 },   // evening rush
  { start: 12, end: 14, multiplier: 1.1 },   // lunch
];

/**
 * Base crowd index (0-100) for a station at a given hour.
 */
function baseCrowdForHour(hour) {
  let peak = PEAK_HOURS.find((p) => hour >= p.start && hour < p.end);
  const base = 30 + Math.random() * 20; // 30-50 baseline
  return peak ? Math.min(100, base * peak.multiplier) : base;
}

/**
 * Estimate crowd index for a route at a given time.
 * @param {number} hour  – 0-23
 * @param {Object} opts  – { stationCount, isWeekend }
 * @returns {number} 0-100
 */
export function estimateCrowd(hour, opts = {}) {
  const { stationCount = 5, isWeekend = false } = opts;
  let crowd = baseCrowdForHour(hour);

  // Weekdays are busier
  if (!isWeekend) crowd *= 1.15;

  // More stations = more passengers board mid-route
  const stationFactor = Math.min(1.3, 1 + stationCount * 0.015);
  crowd *= stationFactor;

  return Math.round(Math.min(100, Math.max(0, crowd)));
}

/**
 * Simulate a sudden crowd spike event.
 * Returns { spiked: boolean, newCrowd: number, reason: string }
 */
export function simulateCrowdSpike(currentCrowd) {
  const roll = Math.random();
  if (roll < 0.15) {
    const spike = Math.min(100, currentCrowd + 20 + Math.round(Math.random() * 15));
    return { spiked: true, newCrowd: spike, reason: 'Crowd surge detected at platform' };
  }
  if (roll < 0.25) {
    const spike = Math.min(100, currentCrowd + 10 + Math.round(Math.random() * 10));
    return { spiked: true, newCrowd: spike, reason: 'Event crowd near station' };
  }
  return { spiked: false, newCrowd: currentCrowd, reason: '' };
}

/**
 * Get crowd level label + colours.
 */
export function crowdLabel(index) {
  if (index <= 25)  return { label: 'Low',     color: 'text-green-500',  bg: 'bg-green-500', ring: 'ring-green-500/30' };
  if (index <= 50)  return { label: 'Moderate', color: 'text-yellow-500', bg: 'bg-yellow-500', ring: 'ring-yellow-500/30' };
  if (index <= 75)  return { label: 'High',     color: 'text-orange-500', bg: 'bg-orange-500', ring: 'ring-orange-500/30' };
  return                   { label: 'Extreme',  color: 'text-red-500',    bg: 'bg-red-500', ring: 'ring-red-500/30' };
}
