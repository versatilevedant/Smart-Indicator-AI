/**
 * crowdService.js
 * Simulated crowd data for trains.
 * Reusable for Train, Bus, Metro — just pass different vehicle config.
 */

const COMPARTMENTS = ['Ladies', 'General', 'First Class'];

/**
 * Generate a random crowd % between min and max.
 */
function rand(min, max) {
  return Math.round(min + Math.random() * (max - min));
}

/**
 * Return a crowd level label & color based on percentage.
 */
export function crowdLevel(pct) {
  if (pct <= 30)  return { label: 'Low',     color: '#22c55e', bg: 'bg-green-500',  bgLight: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-600 dark:text-green-400' };
  if (pct <= 55)  return { label: 'Medium',  color: '#eab308', bg: 'bg-yellow-500', bgLight: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-600 dark:text-yellow-400' };
  if (pct <= 80)  return { label: 'High',    color: '#f97316', bg: 'bg-orange-500', bgLight: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400' };
  return               { label: 'Extreme', color: '#ef4444', bg: 'bg-red-500',    bgLight: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-600 dark:text-red-400' };
}

/**
 * Generate a full train with numCoaches coaches.
 * Each coach has overall + compartment-level crowd data.
 */
const COACH_LABELS = [
  '1st Class', 'Ladies', 'General', 'General', 'General',
  'Luggage', 'General', 'General', 'Divyangjan', 'Ladies',
  'General', '1st Class',
];

export function generateTrainCrowdData(numCoaches = 12) {
  return Array.from({ length: numCoaches }, (_, i) => {
    const compartments = COMPARTMENTS.map((name) => {
      const crowd = rand(10, 98);
      return { name, crowd, level: crowdLevel(crowd) };
    });
    const overall = Math.round(
      compartments.reduce((s, c) => s + c.crowd, 0) / compartments.length
    );
    return {
      id: i + 1,
      label: COACH_LABELS[i] || `General`,
      overall,
      level: crowdLevel(overall),
      compartments,
    };
  });
}

/**
 * Simulated train list for a line.
 */
export function generateTrainList(count = 6) {
  const destinations = ['Virar', 'Borivali', 'Andheri', 'Churchgate', 'Dahisar', 'Mira Road'];
  const types = ['Fast', 'Slow', 'Semi-Fast'];
  return Array.from({ length: count }, (_, i) => {
    const destinationIdx = i % destinations.length;
    const mins = rand(2, 20);
    const crowd = rand(20, 95);
    return {
      id: `TR-${1000 + i}`,
      number: `${types[i % types.length]} ${destinations[destinationIdx]}`,
      destination: destinations[destinationIdx],
      type: types[i % types.length],
      etaMins: mins,
      eta: `${mins} min`,
      platform: rand(1, 8),
      crowd,
      level: crowdLevel(crowd),
      coaches: generateTrainCrowdData(12),
    };
  });
}

/**
 * Start a simulated live-update interval.
 * Calls `onUpdate(newTrainList)` every `intervalMs`.
 * Returns a cleanup function.
 */
export function startLiveUpdates(onUpdate, intervalMs = 5000) {
  const id = setInterval(() => {
    onUpdate(generateTrainList(6));
  }, intervalMs);
  return () => clearInterval(id);
}
