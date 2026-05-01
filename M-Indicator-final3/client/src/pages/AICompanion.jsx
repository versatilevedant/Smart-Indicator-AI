import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineMapPin,
  HiOutlineClock,
  HiOutlineBell,
  HiOutlineHeart,
  HiOutlineMagnifyingGlass,
} from 'react-icons/hi2';
import { FaRoute, FaCircleCheck, FaCircleXmark, FaTriangleExclamation } from 'react-icons/fa6';
import RouteCard from '../components/RouteCard';
import { fetchRealRoutes, generateDelayAlerts } from '../services/routeService';
import useFavoritesStore from '../store/favoritesStore';
import useAnalyticsStore from '../store/analyticsStore';

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function AICompanion() {
  const [stationOpts, setStationOpts] = useState([]);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [time, setTime] = useState('08:30');
  const [result, setResult] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const { favorites } = useFavoritesStore();
  const { logPrediction, completePrediction, getPersonalRiskAdjustment } = useAnalyticsStore();
  const [pendingPredId, setPendingPredId] = useState(null);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  // Fetch all real stations from API for autocomplete
  useEffect(() => {
    fetch('/api/stations')
      .then(r => r.json())
      .then(data => {
        if (data.stations) {
          setStationOpts(data.stations.map(s => ({
            value: s.id,
            label: s.name,
            short: s.rawCode || s.name.split(' ').map(w => w[0]).join('').toUpperCase(),
          })));
        }
      })
      .catch(() => { /* silently fall back — empty list */ });
  }, []);

  // Simulated real-time delay alerts every 8 s
  useEffect(() => {
    setAlerts(generateDelayAlerts());
    const id = setInterval(() => setAlerts(generateDelayAlerts()), 8000);
    return () => clearInterval(id);
  }, []);

  const handleSearch = async () => {
    if (!source || !destination) return;
    setLoading(true);
    setApiError('');
    try {
      const data = await fetchRealRoutes(source, destination, time);
      if (data.routes.length === 0) {
        setApiError('No trains found between these stations for the selected time.');
        setResult(null);
      } else {
        setResult(data);
        // ── Learning Loop Step 1: log the prediction ──
        const topRoute = data.routes[0];
        const hour = parseInt(time.split(':')[0], 10);
        const adj = getPersonalRiskAdjustment(hour);
        const predId = Date.now().toString();
        logPrediction({
          id: predId,
          hour,
          routeLabel: topRoute.type || topRoute.trainNo ? `Train #${topRoute.trainNo}` : 'Local Train',
          routeType: topRoute.type || 'Fast',
          predictedRisk: Math.min(100, Math.max(0, (topRoute.delayRisk ?? 25) + adj)),
        });
        setPendingPredId(predId);
        setFeedbackGiven(false);
      }
    } catch (e) {
      setApiError(e.message || 'Failed to fetch train data. Is the server running?');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  // ── Learning Loop Step 2: record outcome ──
  const submitFeedback = useCallback((outcome) => {
    if (!pendingPredId) return;
    completePrediction({ id: pendingPredId, outcome });
    setFeedbackGiven(true);
    setTimeout(() => { setPendingPredId(null); setFeedbackGiven(false); }, 4000);
  }, [pendingPredId, completePrediction]);

  // Source autocomplete filter
  const [srcFilter, setSrcFilter] = useState('');
  const [dstFilter, setDstFilter] = useState('');
  const [showSrcDrop, setShowSrcDrop] = useState(false);
  const [showDstDrop, setShowDstDrop] = useState(false);

  const filteredStations = (query) =>
    stationOpts.filter((s) =>
      s.label.toLowerCase().includes(query.toLowerCase()) ||
      s.short.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 8);

  return (
    <motion.section variants={pageFade} initial="hidden" animate="show" className="pb-12 space-y-8">

      {/* ═══ HEADER ═══ */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-1">
          <span className="text-gradient">AI Travel Companion</span>
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Smart route scoring · Delay prediction · Real-time alerts
        </p>
      </div>

      {/* ═══ DELAY ALERTS ═══ */}
      <AnimatePresence mode="wait">
        <motion.div
          key={alerts.map((a) => a.msg).join(',')}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="space-y-2"
        >
          {alerts.map((a, i) => (
            <div
              key={i}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium
                         ${a.severity === 'high'
                           ? 'bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400'
                           : a.severity === 'medium'
                             ? 'bg-yellow-500/10 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400'
                             : 'bg-green-500/10 dark:bg-green-500/20 text-green-700 dark:text-green-400'
                         }`}
            >
              <HiOutlineBell className="text-sm shrink-0" />
              {a.msg}
            </div>
          ))}
        </motion.div>
      </AnimatePresence>

      {/* ═══ SEARCH FORM ═══ */}
      <div className="rounded-2xl p-5 glass-light dark:glass shadow-card-light dark:shadow-card-dark space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          {/* Source */}
          <div className="relative">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 mb-1">
              <HiOutlineMapPin className="inline mr-1 text-green-500" />Source
            </label>
            <input
              value={srcFilter}
              onChange={(e) => { setSrcFilter(e.target.value); setShowSrcDrop(true); }}
              onFocus={() => setShowSrcDrop(true)}
              placeholder="Search station..."
              className="w-full rounded-xl bg-gray-100 dark:bg-navy-700 border border-gray-200 dark:border-white/10
                         px-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400
                         focus:outline-none focus:ring-2 focus:ring-gradient-start/50"
            />
            {showSrcDrop && srcFilter && (
              <div className="absolute z-40 top-full left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl
                             glass-light dark:glass shadow-premium border border-gray-200 dark:border-white/10">
                {filteredStations(srcFilter).map((s) => (
                  <button
                    key={s.value}
                    className="w-full text-left px-3 py-2 text-sm text-gray-800 dark:text-gray-200
                               hover:bg-gradient-start/10 transition-colors"
                    onClick={() => { setSource(s.value); setSrcFilter(s.label); setShowSrcDrop(false); }}
                  >
                    <span className="font-semibold">{s.short}</span>
                    <span className="ml-2 text-gray-500 dark:text-gray-400 text-xs">{s.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Destination */}
          <div className="relative">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 mb-1">
              <HiOutlineMapPin className="inline mr-1 text-red-500" />Destination
            </label>
            <input
              value={dstFilter}
              onChange={(e) => { setDstFilter(e.target.value); setShowDstDrop(true); }}
              onFocus={() => setShowDstDrop(true)}
              placeholder="Search station..."
              className="w-full rounded-xl bg-gray-100 dark:bg-navy-700 border border-gray-200 dark:border-white/10
                         px-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400
                         focus:outline-none focus:ring-2 focus:ring-gradient-end/50"
            />
            {showDstDrop && dstFilter && (
              <div className="absolute z-40 top-full left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl
                             glass-light dark:glass shadow-premium border border-gray-200 dark:border-white/10">
                {filteredStations(dstFilter).map((s) => (
                  <button
                    key={s.value}
                    className="w-full text-left px-3 py-2 text-sm text-gray-800 dark:text-gray-200
                               hover:bg-gradient-end/10 transition-colors"
                    onClick={() => { setDestination(s.value); setDstFilter(s.label); setShowDstDrop(false); }}
                  >
                    <span className="font-semibold">{s.short}</span>
                    <span className="ml-2 text-gray-500 dark:text-gray-400 text-xs">{s.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Time */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 mb-1">
              <HiOutlineClock className="inline mr-1 text-blue-500" />Depart After
            </label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-xl bg-gray-100 dark:bg-navy-700 border border-gray-200 dark:border-white/10
                         px-3 py-2.5 text-sm text-gray-900 dark:text-white
                         focus:outline-none focus:ring-2 focus:ring-blue-400/50"
            />
          </div>
        </div>

        {/* Search button */}
        <motion.button
          onClick={handleSearch}
          disabled={loading || !source || !destination}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 rounded-xl
                     bg-gradient-to-r from-gradient-start to-gradient-end text-white font-semibold
                     shadow-glow-red hover:shadow-glow-pink transition-all
                     disabled:opacity-40 disabled:cursor-not-allowed"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {loading ? (
            <motion.div
              className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 0.6, ease: 'linear' }}
            />
          ) : (
            <>
              <HiOutlineMagnifyingGlass /> Find Best Routes
            </>
          )}
        </motion.button>
      </div>

      {/* ═══ API ERROR ═══ */}
      {apiError && (
        <div className="rounded-xl px-4 py-3 bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-sm">
          {apiError}
        </div>
      )}

      {/* ═══ ROUTE RESULTS ═══ */}
      <AnimatePresence>
        {result && result.routes.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="h-[2px] flex-1 bg-gradient-to-r from-gradient-start/30 to-transparent" />
              <span className="text-xs uppercase tracking-widest font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">
                {result.routes.length} Train{result.routes.length > 1 ? 's' : ''} Found
              </span>
              <span className="h-[2px] flex-1 bg-gradient-to-l from-gradient-end/30 to-transparent" />
            </div>

            <p className="text-[10px] text-gray-500 dark:text-gray-400 italic">
              Crowd & delay risk are estimated averages — live tracking not available
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {result.routes.map((route, i) => (
                <RouteCard key={route.id} route={route} index={i} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ LEARNING LOOP: Trip Outcome Feedback ═══ */}
      {pendingPredId && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5"
        >
          {feedbackGiven ? (
            <div className="flex items-center gap-3 py-1">
              <FaCircleCheck className="text-green-500 text-lg shrink-0" />
              <div>
                <p className="text-sm font-bold text-green-700 dark:text-green-300">Thanks! AI is learning from your trip.</p>
                <p className="text-xs text-green-600/70 dark:text-green-400/70">Delay predictions will improve over time.</p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm font-bold text-indigo-700 dark:text-indigo-300 mb-1">
                How did it go? <span className="font-normal text-indigo-500/70">(fill in after your trip)</span>
              </p>
              <p className="text-xs text-indigo-500/70 dark:text-indigo-400/70 mb-3">
                Your answer trains the AI to give you better delay predictions next time.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => submitFeedback('on_time')}
                  className="flex items-center gap-1.5 rounded-xl bg-green-100 px-3 py-2 text-xs font-bold text-green-700 transition hover:bg-green-200 active:scale-95 dark:bg-green-500/15 dark:text-green-300"
                >
                  <FaCircleCheck /> Made it on time
                </button>
                <button
                  onClick={() => submitFeedback('late')}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-200 active:scale-95 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  <FaTriangleExclamation /> Arrived late
                </button>
                <button
                  onClick={() => submitFeedback('missed')}
                  className="flex items-center gap-1.5 rounded-xl bg-red-100 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-200 active:scale-95 dark:bg-red-500/15 dark:text-red-300"
                >
                  <FaCircleXmark /> Missed the train
                </button>
              </div>
            </>
          )}
        </motion.div>
      )}

      {/* ═══ FAVORITES SECTION ═══ */}
      {favorites.length > 0 && (
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
            <HiOutlineHeart className="text-red-500" /> Saved Trains
          </h2>
          <div className="flex flex-wrap gap-2">
            {favorites.map((f) => (
              <span key={f.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
                           glass-light dark:glass text-gray-700 dark:text-gray-200 shadow-card-light dark:shadow-card-dark">
                <FaRoute className="text-gradient-start text-[10px]" /> {f.number}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
}

export default AICompanion;
