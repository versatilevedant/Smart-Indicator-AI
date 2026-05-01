/**
 * walkService.js
 * Walking distance, steps, calories & time calculator.
 * Uses Haversine formula for distance.
 * Reusable for any two-point calculation (Train, Bus, Metro, etc.).
 */

/**
 * Haversine distance in kilometres.
 */
export function haversineDist(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Estimate walking steps from distance in km.
 * Average stride ~0.762 m.
 */
export function estimateSteps(distKm) {
  const stride = 0.000762; // km
  return Math.round(distKm / stride);
}

/**
 * Estimate calories burned.
 * ~60 kcal per km walking for a 70 kg person.
 */
export function estimateCalories(distKm, weightKg = 70) {
  const factor = (weightKg / 70) * 60; // kcal per km
  return Math.round(distKm * factor);
}

/**
 * Estimate walking time in minutes.
 * Average walking speed ~5 km/h.
 */
export function estimateWalkTime(distKm, speedKmh = 5) {
  return Math.round((distKm / speedKmh) * 60);
}

/**
 * Full walk calculation between two coordinate pairs.
 * @returns {{ distKm, steps, calories, walkMins }}
 */
export function calculateWalk(lat1, lon1, lat2, lon2, weightKg = 70) {
  const distKm = haversineDist(lat1, lon1, lat2, lon2);
  return {
    distKm: +distKm.toFixed(2),
    steps: estimateSteps(distKm),
    calories: estimateCalories(distKm, weightKg),
    walkMins: estimateWalkTime(distKm),
  };
}
