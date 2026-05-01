/**
 * ============================================================
 *  delayPredictionService.js
 * ============================================================
 *
 *  Provides supervised machine-learning based late-arrival
 *  probability prediction using logistic regression trained
 *  on the user's own commute_logs history.
 *
 *  Features used:
 *    • firstMileETA   (minutes)
 *    • trainETA       (minutes)
 *    • lastMileETA    (minutes)
 *    • dayOfWeek      (0 = Sunday … 6 = Saturday)
 *    • hourOfDay      (0-23)
 *
 *  Target:
 *    • wasLate        (0 or 1)
 *
 *  Fallback:
 *    If < 20 labeled logs exist for a user the service returns
 *    null and the caller should fall back to rule-based logic.
 *
 *  Model training:
 *    • Triggered on first prediction request per user
 *    • Re-triggered automatically every 24 hours
 *    • Also re-triggered when new labeled rows exceed the
 *      NEW_DATA_THRESHOLD since the last train
 *
 *  Exports:
 *    • predictDelayProbability(userId, features) → number | null
 *    • logCommute(userId, payload)               → insertedId
 *    • confirmArrival(logId, actualArrivalTime, preferredArrivalTime)
 *    • getModelInfo(userId)
 * ============================================================
 */

import { commuteLogStmts } from '../db.js';

// ──────────────────────────────────────────────────────────────
//  Constants
// ──────────────────────────────────────────────────────────────

const MIN_TRAINING_SAMPLES  = 10;   // below this → fallback
const MAX_TRAINING_SAMPLES  = 100;  // keep last N labeled rows
const RETRAIN_INTERVAL_MS   = 24 * 60 * 60 * 1000;  // 24 hours
const NEW_DATA_THRESHOLD    = 5;    // retrain after 5 new logs
const LEARNING_RATE         = 0.01;
const EPOCHS                = 500;
const FEATURE_COUNT         = 5;    // see featureVector()

// ──────────────────────────────────────────────────────────────
//  Per-user model cache
//    { weights, bias, trainedAt, trainedOnCount }
// ──────────────────────────────────────────────────────────────
const modelCache = new Map();

// ──────────────────────────────────────────────────────────────
//  Logistic Regression — pure JavaScript, no dependencies
// ──────────────────────────────────────────────────────────────

function sigmoid(z) {
  return 1 / (1 + Math.exp(-z));
}

/**
 * Normalize a feature matrix in-place (z-score normalisation).
 * Returns { means, stds } so we can later normalise prediction inputs.
 */
function normalise(X) {
  const n = X.length;
  const f = X[0].length;
  const means = new Array(f).fill(0);
  const stds  = new Array(f).fill(1);

  // compute means
  for (let j = 0; j < f; j++) {
    for (let i = 0; i < n; i++) means[j] += X[i][j];
    means[j] /= n;
  }

  // compute stds
  for (let j = 0; j < f; j++) {
    let variance = 0;
    for (let i = 0; i < n; i++) variance += (X[i][j] - means[j]) ** 2;
    const std = Math.sqrt(variance / n);
    stds[j] = std < 1e-8 ? 1 : std;   // avoid divide-by-zero
  }

  // normalise
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < f; j++) {
      X[i][j] = (X[i][j] - means[j]) / stds[j];
    }
  }

  return { means, stds };
}

/**
 * Train logistic regression via gradient descent.
 * @param {number[][]} X  – feature matrix [n × f]
 * @param {number[]}   y  – labels [n] (0 or 1)
 * @returns {{ weights, bias, means, stds }}
 */
function trainLogisticRegression(X, y) {
  const n = X.length;
  const { means, stds } = normalise(X);  // mutates X in place

  let weights = new Array(FEATURE_COUNT).fill(0);
  let bias    = 0;

  for (let epoch = 0; epoch < EPOCHS; epoch++) {
    let dw = new Array(FEATURE_COUNT).fill(0);
    let db = 0;

    for (let i = 0; i < n; i++) {
      const z    = dot(X[i], weights) + bias;
      const pred = sigmoid(z);
      const err  = pred - y[i];

      for (let j = 0; j < FEATURE_COUNT; j++) dw[j] += err * X[i][j];
      db += err;
    }

    for (let j = 0; j < FEATURE_COUNT; j++) {
      weights[j] -= (LEARNING_RATE / n) * dw[j];
    }
    bias -= (LEARNING_RATE / n) * db;
  }

  return { weights, bias, means, stds };
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Convert a DB row / input object into a feature vector.
 * Order must stay in sync with FEATURE_COUNT.
 */
function featureVector(row) {
  return [
    row.firstMileETA  ?? row.firstMile  ?? 0,
    row.trainETA      ?? row.train      ?? 0,
    row.lastMileETA   ?? row.lastMile   ?? 0,
    row.dayOfWeek     ?? 0,
    row.hourOfDay     ?? new Date().getHours(),
  ];
}

// ──────────────────────────────────────────────────────────────
//  Model training entry point
// ──────────────────────────────────────────────────────────────

function trainModelForUser(userId) {
  const rows = commuteLogStmts.getLast100.all(userId);    // labeled rows only

  if (rows.length < MIN_TRAINING_SAMPLES) return null;   // not enough data

  const X = rows.map(featureVector);
  const y = rows.map((r) => r.wasLate);

  const { weights, bias, means, stds } = trainLogisticRegression(X, y);

  const model = { weights, bias, means, stds, trainedAt: Date.now(), trainedOnCount: rows.length };
  modelCache.set(userId, model);
  return model;
}

/**
 * Get model for user, retraining if stale / new data threshold exceeded.
 * Returns null when insufficient data.
 */
function getOrTrainModel(userId) {
  const existing = modelCache.get(userId);
  const count    = commuteLogStmts.countLabeled.get(userId)?.cnt ?? 0;

  if (!existing) return trainModelForUser(userId);

  const ageMs  = Date.now() - existing.trainedAt;
  const newRows = count - existing.trainedOnCount;

  if (ageMs > RETRAIN_INTERVAL_MS || newRows >= NEW_DATA_THRESHOLD) {
    return trainModelForUser(userId);
  }

  return existing;
}

// ──────────────────────────────────────────────────────────────
//  Scheduled global retraining (every 24 h)
// ──────────────────────────────────────────────────────────────
setInterval(() => {
  for (const userId of modelCache.keys()) {
    try { trainModelForUser(userId); } catch { /* ignore */ }
  }
}, RETRAIN_INTERVAL_MS);

// ──────────────────────────────────────────────────────────────
//  Public API
// ──────────────────────────────────────────────────────────────

/**
 * Predict the probability (0-1) the user will be late, given commute
 * features.  Returns null when insufficient historical data.
 *
 * @param {string} userId
 * @param {{firstMileETA, trainETA, lastMileETA, dayOfWeek?, hourOfDay?}} features
 * @returns {number|null}
 */
export function predictDelayProbability(userId, features) {
  if (!userId) return null;

  const model = getOrTrainModel(userId);
  if (!model) return null;    // fallback to rule-based

  // Normalise using the same stats as training
  const raw = featureVector(features);
  const normalised = raw.map((v, j) => (v - model.means[j]) / model.stds[j]);

  const z    = dot(normalised, model.weights) + model.bias;
  const prob = sigmoid(z);

  return Math.max(0, Math.min(1, prob));
}

/**
 * Insert a new commute record (predicted part only).
 * Returns the DB row id so the caller can later confirm actual arrival.
 *
 * @param {string} userId
 * @param {{homeLat, homeLng, officeLat, officeLng,
 *          firstMileETA, trainETA, lastMileETA, totalPredictedETA,
 *          preferredArrivalTime}} payload
 * @returns {number}  inserted row id
 */
export function logCommute(userId, payload) {
  const now = new Date();
  const result = commuteLogStmts.insert.run(
    userId,
    now.toISOString().split('T')[0],
    payload.homeLat,
    payload.homeLng,
    payload.officeLat,
    payload.officeLng,
    payload.firstMileETA,
    payload.trainETA,
    payload.lastMileETA,
    payload.totalPredictedETA,
    null,                             // actualArrivalTime – filled later
    payload.preferredArrivalTime ?? null,
    now.getDay(),                     // dayOfWeek
    now.getHours(),                   // hourOfDay
    null,                             // wasLate – filled later
  );
  return result.lastInsertRowid;
}

/**
 * Confirm actual arrival time and compute wasLate.
 * This enriches the training data so the model improves over time.
 *
 * @param {number} logId
 * @param {number} actualArrivalTimeMins  – actual minutes to arrive
 * @param {number} totalPredictedETA      – predicted minutes (used to derive wasLate)
 * @param {string} preferredArrivalTime   – "HH:MM"
 */
export function confirmArrival(logId, actualArrivalTimeMins, totalPredictedETA, preferredArrivalTime) {
  let wasLate = 0;

  if (preferredArrivalTime) {
    const [h, m] = preferredArrivalTime.split(':').map(Number);
    const prefMins = h * 60 + m;
    const arrMins  = actualArrivalTimeMins;
    wasLate = arrMins > prefMins ? 1 : 0;
  } else {
    // If no preferred time, consider late if actual > predicted + 5 min cushion
    wasLate = actualArrivalTimeMins > totalPredictedETA + 5 ? 1 : 0;
  }

  commuteLogStmts.updateActual.run(actualArrivalTimeMins, wasLate, logId);
}

/**
 * Return diagnostic info about the current model for a user.
 */
export function getModelInfo(userId) {
  const model = modelCache.get(userId);
  const count = commuteLogStmts.countLabeled.get(userId)?.cnt ?? 0;

  return {
    hasModel:        !!model,
    trainedOnCount:  model?.trainedOnCount ?? 0,
    labeledLogs:     count,
    trainedAt:       model?.trainedAt ? new Date(model.trainedAt).toISOString() : null,
    fallback:        count < MIN_TRAINING_SAMPLES,
    minSamplesNeeded: MIN_TRAINING_SAMPLES,
  };
}
