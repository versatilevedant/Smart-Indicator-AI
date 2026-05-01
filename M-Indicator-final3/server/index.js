import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { getRoadRoute } from './services/roadRoutingService.js';
import { getStation } from './services/stationDB.js';
import { getNearestStations } from './services/stationFinder.js';
import { computeMultimodalRoutes, formatRoutesForClient } from './services/multimodalRouter.js';
import { logCommute, confirmArrival, getModelInfo } from './services/delayPredictionService.js';
import { geocodeAddress, searchPlaces } from './services/geocoder.js';
import { createAnonymousUser, authMiddleware, verifyToken } from './auth.js';
import { userStmts, friendStmts, gameStmts } from './db.js';
import { getUserStats } from './services/gameService.js';
import { reportUser, blockUser, unblockUser } from './services/safetyService.js';
import { setupSocketHandlers } from './services/socketHandler.js';
import {
  getAllExams, getExamById, startAttempt,
  saveAnswer, clearAnswer, toggleMark,
  recordViolation, submitAttempt, getDetailedResult, getUserAttempts,
} from './services/examService.js';
import {
  registerCarrier, getCarrierProfile, updateCarrierLocation,
  toggleDeliveryMode, verifyKYC, getActiveDeliveryForCarrier,
  fetchNearbyDeliveries, claimDelivery, cancelClaim,
  confirmPickup, confirmDeliveryComplete,
  createDelivery, getSellerListings, getSellerView, getDeliveryEvents,
} from './services/deliveryService.js';
import { getNewsArticles } from './services/newsService.js';
import { getNextTrains, getAllStations } from './services/timetableService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server and Socket.IO
const httpServer = createServer(app);
const io = new SocketServer(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  path: '/socket.io',
});

// Setup Socket.IO handlers for Journey Connect
setupSocketHandlers(io);

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Road routing endpoint (first-mile / last-mile) ───
// Uses OSRM with haversine fallback.
// Cost control: backend caches results for 5 min, rate-limits per pair.
app.post('/api/road-route', async (req, res) => {
  try {
    const { startLat, startLng, endLat, endLng, mode } = req.body;

    if (!startLat || !startLng || !endLat || !endLng) {
      return res.status(400).json({ error: 'Missing coordinates' });
    }

    const result = await getRoadRoute(
      Number(startLat),
      Number(startLng),
      Number(endLat),
      Number(endLng),
      mode || 'foot'
    );

    res.json(result);
  } catch (err) {
    console.error('Road route error:', err);
    res.status(500).json({ error: 'Road routing failed' });
  }
});

// ─── Commute route endpoint ───
// Combines first-mile + last-mile road routing.
// Train segment is calculated client-side (no map API).
app.post('/api/commute/first-last-mile', async (req, res) => {
  try {
    const { userLat, userLng, srcStationId, dstStationId, destLat, destLng, mode } = req.body;

    const src = getStation(srcStationId);
    const dst = getStation(dstStationId);
    if (!src || !dst) {
      return res.status(400).json({ error: 'Unknown station' });
    }

    // First mile: user location → source station
    const firstMile = userLat && userLng
      ? await getRoadRoute(Number(userLat), Number(userLng), src.lat, src.lng, mode || 'foot')
      : { distance: 0, duration: 0, polyline: [], source: 'none' };

    // Last mile: destination station → final destination (or station area)
    const lastMile = destLat && destLng
      ? await getRoadRoute(dst.lat, dst.lng, Number(destLat), Number(destLng), mode || 'foot')
      : { distance: 0, duration: 0, polyline: [], source: 'none' };

    res.json({
      firstMile: {
        distance: firstMile.distance,
        duration: firstMile.duration,
        polyline: firstMile.polyline,
        source: firstMile.source,
      },
      lastMile: {
        distance: lastMile.distance,
        duration: lastMile.duration,
        polyline: lastMile.polyline,
        source: lastMile.source,
      },
    });
  } catch (err) {
    console.error('Commute mile error:', err);
    res.status(500).json({ error: 'First/last mile routing failed' });
  }
});

// ─── Multimodal routing endpoint ───
// Path: POST /api/multimodal-route
//
// Input:  { homeLat, homeLng, officeLat, officeLng, preferredArrivalTime }
// Output: { routes: [...], nearestSourceStations, nearestDestStations }
//
// Pipeline:
//   1. stationFinder  → 3 nearest stations to home & office
//   2. trainRouteService → valid train combos (local DB, no API)
//   3. roadRoutingService → OSRM first/last mile
//   4. multimodalRouter → combine + score + return top 3
app.post('/api/multimodal-route', async (req, res) => {
  try {
    const { homeLat, homeLng, officeLat, officeLng, preferredArrivalTime } = req.body;

    if (homeLat == null || homeLng == null || officeLat == null || officeLng == null) {
      return res.status(400).json({ error: 'Missing coordinates. Required: homeLat, homeLng, officeLat, officeLng' });
    }

    const result = await computeMultimodalRoutes({
      homeLat:              Number(homeLat),
      homeLng:              Number(homeLng),
      officeLat:            Number(officeLat),
      officeLng:            Number(officeLng),
      preferredArrivalTime: preferredArrivalTime || null,
      userId:               req.body.userId || null,
    });

    res.json(result);
  } catch (err) {
    console.error('Multimodal route error:', err);
    res.status(500).json({ error: 'Multimodal routing failed', details: err.message });
  }
});

// ─── ML Commute Log endpoint ───
// Path: POST /api/commute/log
// Records predicted commute data for ML training.
// Returns logId which the client can later use to confirm actual arrival.
app.post('/api/commute/log', (req, res) => {
  try {
    const {
      userId, homeLat, homeLng, officeLat, officeLng,
      firstMileETA, trainETA, lastMileETA, totalPredictedETA,
      preferredArrivalTime,
    } = req.body;

    if (!userId || homeLat == null || homeLng == null) {
      return res.status(400).json({ error: 'Missing required fields: userId, homeLat, homeLng' });
    }

    const logId = logCommute(userId, {
      homeLat: Number(homeLat), homeLng: Number(homeLng),
      officeLat: Number(officeLat), officeLng: Number(officeLng),
      firstMileETA: Number(firstMileETA) || 0,
      trainETA:     Number(trainETA)     || 0,
      lastMileETA:  Number(lastMileETA)  || 0,
      totalPredictedETA: Number(totalPredictedETA) || 0,
      preferredArrivalTime: preferredArrivalTime || null,
    });

    res.json({ logId, message: 'Commute logged. Call /api/commute/confirm-arrival when you arrive.' });
  } catch (err) {
    console.error('Commute log error:', err);
    res.status(500).json({ error: 'Failed to log commute' });
  }
});

// ─── Confirm Arrival endpoint ───
// Path: POST /api/commute/confirm-arrival
// Records actual arrival and computes wasLate flag to train the model.
app.post('/api/commute/confirm-arrival', (req, res) => {
  try {
    const { logId, actualArrivalTimeMins, totalPredictedETA, preferredArrivalTime } = req.body;

    if (!logId || actualArrivalTimeMins == null) {
      return res.status(400).json({ error: 'Missing required fields: logId, actualArrivalTimeMins' });
    }

    confirmArrival(
      Number(logId),
      Number(actualArrivalTimeMins),
      Number(totalPredictedETA) || 0,
      preferredArrivalTime || null,
    );

    res.json({ message: 'Arrival confirmed. Your ML model will improve with this data.' });
  } catch (err) {
    console.error('Confirm arrival error:', err);
    res.status(500).json({ error: 'Failed to confirm arrival' });
  }
});

// ─── ML Model Info endpoint ───
// Path: GET /api/commute/model-info/:userId
// Returns current model diagnostics for a user.
app.get('/api/commute/model-info/:userId', (req, res) => {
  try {
    const info = getModelInfo(req.params.userId);
    res.json(info);
  } catch (err) {
    console.error('Model info error:', err);
    res.status(500).json({ error: 'Failed to fetch model info' });
  }
});

// ─── Nearest stations endpoint ───
// Path: POST /api/nearest-stations
// Input:  { lat, lng, limit }
// Output: [ { id, name, short, lat, lng, line, seq, distance } ]
app.post('/api/nearest-stations', (req, res) => {
  try {
    const { lat, lng, limit } = req.body;
    if (lat == null || lng == null) {
      return res.status(400).json({ error: 'Missing lat/lng' });
    }
    const stations = getNearestStations(Number(lat), Number(lng), Number(limit) || 3);
    res.json(stations);
  } catch (err) {
    console.error('Nearest stations error:', err);
    res.status(500).json({ error: 'Station lookup failed' });
  }
});

// ─── Commute calculate endpoint (address-based) ───
// Path: POST /api/commute/calculate
//
// Input:  { homeAddress: string, officeAddress: string, preferredArrivalTime: "HH:MM" }
// Output: { routes: [{ firstMileText, trainText, lastMileText,
//            totalTimeText, reliability, decisionLabel }] }
//
// Pipeline:
//   1. Geocode homeAddress → { lat, lng } via Nominatim
//   2. Geocode officeAddress → { lat, lng } via Nominatim
//   3. Full multimodal pipeline (stationFinder → trainRoutes → OSRM → combine)
//   4. Format into user-friendly text response (no raw data exposed)
app.post('/api/commute/calculate', async (req, res) => {
  try {
    const { homeAddress, officeAddress, preferredArrivalTime,
            homeLat, homeLng, officeLat, officeLng } = req.body;

    if (!homeAddress || !officeAddress) {
      return res.status(400).json({ error: 'Both homeAddress and officeAddress are required' });
    }

    // If coordinates already provided (from autocomplete), skip geocoding.
    // Otherwise geocode the address strings via Nominatim.
    let homeGeo, officeGeo;

    if (homeLat != null && homeLng != null) {
      homeGeo = { lat: Number(homeLat), lng: Number(homeLng), displayName: homeAddress };
    } else {
      try {
        homeGeo = await geocodeAddress(homeAddress);
      } catch (err) {
        return res.status(400).json({
          error: `Could not find home location. Try a shorter name like "${homeAddress.split(',')[0].trim()} Mumbai".`,
          hint: 'Use shorter location names — e.g. "VJTI Mumbai" instead of the full address.',
        });
      }
    }

    if (officeLat != null && officeLng != null) {
      officeGeo = { lat: Number(officeLat), lng: Number(officeLng), displayName: officeAddress };
    } else {
      try {
        officeGeo = await geocodeAddress(officeAddress);
      } catch (err) {
        return res.status(400).json({
          error: `Could not find office location. Try a shorter name like "${officeAddress.split(',')[0].trim()} Mumbai".`,
          hint: 'Use shorter location names — e.g. "Andheri Station" instead of the full address.',
        });
      }
    }

    // Step 3: Run multimodal pipeline
    const rawResult = await computeMultimodalRoutes({
      homeLat:              homeGeo.lat,
      homeLng:              homeGeo.lng,
      officeLat:            officeGeo.lat,
      officeLng:            officeGeo.lng,
      preferredArrivalTime: preferredArrivalTime || null,
      userId:               req.body.userId || null,
    });

    // Step 4: Format for frontend (clean, no internals)
    const formatted = formatRoutesForClient(rawResult);

    res.json(formatted);
  } catch (err) {
    console.error('Commute calculate error:', err);
    res.status(500).json({ error: 'Commute calculation failed', details: err.message });
  }
});

// ─── Nominatim search proxy ───
// Path: GET /api/places/search?q=...&limit=5
// Proxies to Nominatim so frontend never calls external APIs directly.
app.get('/api/places/search', async (req, res) => {
  try {
    const { q, limit } = req.query;
    if (!q || q.trim().length < 2) {
      return res.json([]);
    }
    const results = await searchPlaces(q, Number(limit) || 5);
    res.json(results);
  } catch (err) {
    console.error('Place search error:', err);
    res.json([]);
  }
});

// ─── Reverse geocode proxy (for GPS button) ───
// Path: GET /api/places/reverse?lat=...&lng=...
app.get('/api/places/reverse', async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.json({ displayName: `${lat}, ${lng}` });

    const { default: axios } = await import('axios');
    const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { lat, lon: lng, format: 'json' },
      headers: { 'User-Agent': 'CommuteIntelligenceApp/1.0 (student-project)' },
      timeout: 8000,
    });
    res.json({
      displayName: response.data?.display_name || `${lat}, ${lng}`,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
    });
  } catch {
    res.json({ displayName: `${req.query.lat}, ${req.query.lng}`, lat: parseFloat(req.query.lat), lng: parseFloat(req.query.lng) });
  }
});

// Placeholder routes
app.get('/api/local', (_req, res) => res.json({ message: 'Local trains endpoint' }));
app.get('/api/bus', (_req, res) => res.json({ message: 'Bus routes endpoint' }));
app.get('/api/metro', (_req, res) => res.json({ message: 'Metro endpoint' }));

// ═══════════════════════════════════════════════
//  JOURNEY CONNECT — REST endpoints
// ═══════════════════════════════════════════════

// Anonymous auth — create or reuse identity
app.post('/api/jc/auth', (req, res) => {
  try {
    const { token: existingToken } = req.body;

    // Try to reuse an existing token
    if (existingToken) {
      const payload = verifyToken(existingToken);
      if (payload) {
        const user = userStmts.getById.get(payload.userId);
        if (user) {
          // Token is still valid and user exists — return same token
          return res.json({
            token: existingToken,
            user: {
              id: user.id,
              nickname: user.nickname,
              avatarSeed: user.avatar_seed,
              reputation: user.reputation || 50,
            },
          });
        }
      }
    }

    // No valid token — create a new anonymous user
    const result = createAnonymousUser();
    res.json(result);
  } catch (err) {
    console.error('JC auth error:', err);
    res.status(500).json({ error: 'Failed to create identity' });
  }
});

// Get own profile
app.get('/api/jc/profile', authMiddleware, (req, res) => {
  const user = userStmts.getById.get(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const stats = getUserStats(req.userId);
  res.json({
    id: user.id,
    nickname: user.nickname,
    avatarSeed: user.avatar_seed,
    reputation: user.reputation,
    gamesPlayed: user.games_played,
    gamesWon: user.games_won,
    ...stats,
  });
});

// Get friends list
app.get('/api/jc/friends', authMiddleware, (req, res) => {
  const friends = friendStmts.getAll.all(req.userId);
  res.json(friends);
});

// Report user
app.post('/api/jc/report', authMiddleware, (req, res) => {
  const { targetUserId, reason } = req.body;
  if (!targetUserId) return res.status(400).json({ error: 'Missing target' });
  const result = reportUser(req.userId, targetUserId, reason);
  res.json(result);
});

// Block user
app.post('/api/jc/block', authMiddleware, (req, res) => {
  const { targetUserId, reason } = req.body;
  if (!targetUserId) return res.status(400).json({ error: 'Missing target' });
  blockUser(req.userId, targetUserId, reason);
  res.json({ blocked: true });
});

// Game history
app.get('/api/jc/games', authMiddleware, (req, res) => {
  const history = gameStmts.getByUser.all(req.userId, req.userId);
  res.json(history);
});

// ═══════════════════════════════════════════════════════════
//  RAILWAY EXAM API
// ═══════════════════════════════════════════════════════════

app.get('/api/exam/types', (_req, res) => {
  try { res.json(getAllExams()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/exam/:examId/detail', (req, res) => {
  try {
    const exam = getExamById(req.params.examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json(exam);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/exam/start', authMiddleware, (req, res) => {
  try {
    const { examId } = req.body;
    if (!examId) return res.status(400).json({ error: 'examId required' });
    const result = startAttempt(req.userId, examId);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/exam/answer', authMiddleware, (req, res) => {
  try {
    const { attemptId, questionId, answer } = req.body;
    res.json(saveAnswer(attemptId, questionId, answer));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/exam/clear', authMiddleware, (req, res) => {
  try {
    const { attemptId, questionId } = req.body;
    res.json(clearAnswer(attemptId, questionId));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/exam/mark', authMiddleware, (req, res) => {
  try {
    const { attemptId, questionId } = req.body;
    res.json(toggleMark(attemptId, questionId));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/exam/violation', authMiddleware, (req, res) => {
  try {
    const { attemptId, type } = req.body;
    res.json(recordViolation(attemptId, type));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/exam/submit', authMiddleware, (req, res) => {
  try {
    const { attemptId, terminated } = req.body;
    if (!attemptId) return res.status(400).json({ error: 'attemptId required' });
    res.json(submitAttempt(attemptId, !!terminated));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/exam/result/:attemptId', authMiddleware, (req, res) => {
  try { res.json(getDetailedResult(req.params.attemptId)); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/exam/my-results', authMiddleware, (req, res) => {
  try { res.json(getUserAttempts(req.userId)); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════════════
//  JOB QUIZ API — Job-linked quiz for railway exam preparation
// ═══════════════════════════════════════════════════════════

// Start a job-linked quiz
app.post('/api/quiz/start', authMiddleware, (req, res) => {
  try {
    const { jobTitle } = req.body;
    if (!jobTitle) return res.status(400).json({ error: 'Job title required' });

    // Get random 25 questions from the question bank
    const allExams = getAllExams();
    const allQuestions = [];
    
    // Collect questions from all exam types
    allExams.forEach(exam => {
      const examData = getExamById(exam.id);
      if (examData?.questions) {
        allQuestions.push(...examData.questions.map(q => ({ ...q, examType: exam.name })));
      }
    });

    // Shuffle and take 25 questions
    const shuffled = allQuestions.sort(() => Math.random() - 0.5);
    const selectedQuestions = shuffled.slice(0, 25);

    const quizId = `quiz_${Date.now()}_${req.userId}`;
    const quiz = {
      id: quizId,
      jobTitle,
      userId: req.userId,
      questions: selectedQuestions,
      createdAt: Date.now(),
      duration: 1800, // 30 minutes
    };

    // Store in memory (in production, use database)
    if (!global.activeQuizzes) global.activeQuizzes = {};
    global.activeQuizzes[quizId] = quiz;

    res.json({
      quiz: {
        id: quiz.id,
        jobTitle: quiz.jobTitle,
        questions: quiz.questions,
        totalQuestions: quiz.questions.length,
        duration: quiz.duration,
      },
      timeRemaining: quiz.duration,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Submit job quiz
app.post('/api/quiz/submit', authMiddleware, (req, res) => {
  try {
    const { quizId, answers } = req.body;
    if (!quizId || !answers) return res.status(400).json({ error: 'Quiz ID and answers required' });

    const quiz = global.activeQuizzes?.[quizId];
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    if (quiz.userId !== req.userId) return res.status(403).json({ error: 'Unauthorized' });

    // Calculate results
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const subjectWise = {};

    quiz.questions.forEach(q => {
      const userAnswer = answers[q.id];
      const subject = q.subject || 'General';

      if (!subjectWise[subject]) {
        subjectWise[subject] = { total: 0, correct: 0, wrong: 0, unattempted: 0 };
      }
      subjectWise[subject].total++;

      if (userAnswer === undefined || userAnswer === null) {
        unattempted++;
        subjectWise[subject].unattempted++;
      } else if (userAnswer === q.answer) {
        correct++;
        subjectWise[subject].correct++;
      } else {
        wrong++;
        subjectWise[subject].wrong++;
      }
    });

    const totalQuestions = quiz.questions.length;
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? ((correct / attempted) * 100).toFixed(1) : 0;
    const score = ((correct / totalQuestions) * 100).toFixed(1);

    const result = {
      quizId,
      jobTitle: quiz.jobTitle,
      userId: req.userId,
      totalQuestions,
      attempted,
      unattempted,
      correct,
      wrong,
      accuracy: parseFloat(accuracy),
      score: parseFloat(score),
      subjectWise,
      completedAt: Date.now(),
    };

    // Store result (in production, use database)
    if (!global.quizResults) global.quizResults = [];
    global.quizResults.push(result);

    // Clean up active quiz
    delete global.activeQuizzes[quizId];

    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get user's quiz history
app.get('/api/quiz/my-results', authMiddleware, (req, res) => {
  try {
    const userResults = (global.quizResults || [])
      .filter(r => r.userId === req.userId)
      .sort((a, b) => b.completedAt - a.completedAt)
      .slice(0, 20); // Last 20 quizzes

    res.json({ results: userResults });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ═══════════════════════════════════════════════════════════
//  DELIVERY API — 500m proximity-based peer-to-peer delivery
// ═══════════════════════════════════════════════════════════

// Carrier — register
app.post('/api/delivery/carrier/register', authMiddleware, (req, res) => {
  try {
    const { lat, lng } = req.body;
    const carrier = registerCarrier(req.userId, lat || 0, lng || 0);
    res.json({ carrier });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — get profile
app.get('/api/delivery/carrier/profile', authMiddleware, (req, res) => {
  try {
    const row = getCarrierProfile(req.userId);
    if (!row) return res.json({ exists: false });
    res.json({
      exists: true,
      userId: row.user_id,
      lat: row.lat,
      lng: row.lng,
      reliability_score: row.reliability_score,
      total_deliveries: row.total_deliveries,
      total_earnings: row.total_earnings,
      isDeliveryEnabled: !!row.is_delivery_enabled,
      kycVerified: !!row.kyc_verified,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — toggle delivery mode
app.post('/api/delivery/carrier/toggle', authMiddleware, (req, res) => {
  try {
    const { enabled } = req.body;
    const carrier = toggleDeliveryMode(req.userId, enabled);
    res.json({ carrier });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — update location
app.post('/api/delivery/carrier/location', authMiddleware, (req, res) => {
  try {
    const { lat, lng } = req.body;
    res.json(updateCarrierLocation(req.userId, lat, lng));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — KYC verify
app.post('/api/delivery/carrier/kyc', authMiddleware, (req, res) => {
  try {
    // Check if carrier exists first; if not, auto-register them
    let profile = getCarrierProfile(req.userId);
    if (!profile) {
      // Auto-register with default Mumbai location
      registerCarrier(req.userId, 19.076, 72.877);
    }
    const carrier = verifyKYC(req.userId);
    if (!carrier) {
      return res.status(400).json({ error: 'Could not verify KYC. Please register as a carrier first.' });
    }
    res.json({ verified: true, carrier });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — get active delivery
app.get('/api/delivery/carrier/active', authMiddleware, (req, res) => {
  try {
    const delivery = getActiveDeliveryForCarrier(req.userId);
    res.json({ delivery: delivery ? {
      id: delivery.id,
      status: delivery.status,
      reward_amount: delivery.reward_amount,
      rewardAmount: delivery.reward_amount,
      parcelSize: delivery.parcel_size,
      pickupLat: delivery.pickup_lat,
      pickupLng: delivery.pickup_lng,
      dropLat: delivery.drop_lat,
      dropLng: delivery.drop_lng,
    } : null });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — nearby deliveries
app.get('/api/delivery/nearby', authMiddleware, (req, res) => {
  try {
    const { lat, lng } = req.query;
    // Show all open deliveries sorted by distance, exclude carrier's own listings
    const deliveries = fetchNearbyDeliveries(Number(lat), Number(lng), Infinity, req.userId);
    res.json({ deliveries });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — claim delivery
app.post('/api/delivery/claim/:deliveryId', authMiddleware, (req, res) => {
  try {
    const result = claimDelivery(req.params.deliveryId, req.userId);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — cancel claim
app.post('/api/delivery/:deliveryId/cancel-claim', authMiddleware, (req, res) => {
  try {
    const result = cancelClaim(req.params.deliveryId, req.userId);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — confirm pickup (OTP)
app.post('/api/delivery/:deliveryId/confirm-pickup', authMiddleware, (req, res) => {
  try {
    const { otp } = req.body;
    const result = confirmPickup(req.params.deliveryId, req.userId, otp);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Carrier — confirm delivery (OTP)
app.post('/api/delivery/:deliveryId/confirm-delivery', authMiddleware, (req, res) => {
  try {
    const { otp } = req.body;
    const result = confirmDeliveryComplete(req.params.deliveryId, req.userId, otp);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Seller — create delivery
app.post('/api/delivery/create', authMiddleware, (req, res) => {
  try {
    const result = createDelivery(req.userId, req.body);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Seller — my listings
app.get('/api/delivery/my-listings', authMiddleware, (req, res) => {
  try {
    const deliveries = getSellerListings(req.userId);
    res.json({ deliveries });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Seller — delivery detail (with OTPs)
app.get('/api/delivery/:id/seller-view', authMiddleware, (req, res) => {
  try {
    const result = getSellerView(req.params.id, req.userId);
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Seller — delivery events
app.get('/api/delivery/:id/events', authMiddleware, (req, res) => {
  try {
    const events = getDeliveryEvents(req.params.id);
    res.json({ events });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Timetable ───
app.get('/api/trains/next', (req, res) => {
  const { from, to, time = '00:00', limit = '5' } = req.query;
  if (!from || !to) return res.status(400).json({ error: 'from and to are required' });
  try {
    const trains = getNextTrains(from, to, time, parseInt(limit, 10) || 5);
    res.json({ trains });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/stations', (_req, res) => {
  try {
    res.json({ stations: getAllStations() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── News ───
app.get('/api/news', async (_req, res) => {
  try {
    const articles = await getNewsArticles();
    res.json({ articles });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🎮 Journey Connect WebSocket ready`);
});
