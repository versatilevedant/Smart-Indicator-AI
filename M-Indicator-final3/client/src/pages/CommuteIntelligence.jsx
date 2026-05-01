/**
 * ============================================================
 *  CommuteIntelligence.jsx
 * ============================================================
 *
 *  Path:  client/src/pages/CommuteIntelligence.jsx
 *
 *  Refactored commute page:
 *    - Address-based input with Nominatim autocomplete
 *    - No lat/lng exposed in UI
 *    - No raw JSON / response structure displayed
 *    - Clean user-friendly route cards
 *    - All heavy computation stays on the backend
 * ============================================================
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineClock,
  HiOutlineArrowsUpDown,
  HiOutlineBolt,
  HiOutlineHome,
  HiOutlineBuildingOffice2,
} from 'react-icons/hi2';
import {
  FaBrain,
  FaTrainSubway,
  FaPersonWalking,
  FaMapLocationDot,
  FaLocationCrosshairs,
  FaArrowRightArrowLeft,
  FaCar,
  FaCircleCheck,
  FaCircleXmark,
  FaTriangleExclamation,
  FaArrowsRotate,
} from 'react-icons/fa6';
import { HiChevronDown, HiChevronUp } from 'react-icons/hi2';

import { calculateCommute, searchPlaces } from '../services/commuteApiService';
import { simulateDelayEvent } from '../services/delayPredictor';
import useAnalyticsStore from '../store/analyticsStore';
import CommuteMap from '../components/CommuteMap';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import Toast from '../components/Toast';

/* ─── Animation variants ─── */
const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};
const stagger = {
  show: { transition: { staggerChildren: 0.08 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

/* ═══════════════════════════════════════════
   ADDRESS INPUT WITH AUTOCOMPLETE
   ═══════════════════════════════════════════ */
function AddressInput({ label, icon: Icon, iconColor, value, onChange, placeholder }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const debounceRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced search — fires 500ms after user stops typing
  const doSearch = useCallback(async (q) => {
    if (q.length < 3) { setSuggestions([]); return; }
    try {
      const results = await searchPlaces(q, 5);
      setSuggestions(results);
      if (results.length > 0) setOpen(true);
    } catch {
      setSuggestions([]);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 500);
  };

  const handleSelect = (place) => {
    onChange({
      displayName: place.displayName,
      latitude: place.lat,
      longitude: place.lng,
    });
    setQuery('');
    setSuggestions([]);
    setOpen(false);
  };

  const handleClear = () => {
    onChange(null);
    setQuery('');
    setSuggestions([]);
  };

  // Shorten long Nominatim names
  const shortName = (name) => {
    if (!name) return '';
    const parts = name.split(',').map((p) => p.trim());
    return parts.length > 3 ? parts.slice(0, 3).join(', ') : name;
  };

  return (
    <div className="relative" ref={ref}>
      <label className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-300">
        <Icon className={`text-lg ${iconColor}`} />
        {label}
      </label>

      {/* Selected value — pill display */}
      {value ? (
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-white/5">
          <span className="flex-1 truncate text-base font-medium text-gray-900 dark:text-white">
            {shortName(value.displayName)}
          </span>
          <button
            onClick={handleClear}
            className="flex-shrink-0 rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/10"
            title="Clear"
          >
            ✕
          </button>
        </div>
      ) : (
        /* Text input with inline search */
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-gray-900 outline-none placeholder:text-gray-400 transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
        />
      )}

      {/* Autocomplete dropdown */}
      <AnimatePresence>
        {open && suggestions.length > 0 && !value && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute z-50 mt-1 w-full rounded-xl border border-gray-200 bg-white shadow-xl dark:border-white/10 dark:bg-navy-800"
          >
            <ul className="max-h-56 overflow-y-auto py-1">
              {suggestions.map((s, i) => (
                <li
                  key={i}
                  className="cursor-pointer px-4 py-3 text-base text-gray-700 hover:bg-indigo-50 dark:text-gray-300 dark:hover:bg-white/5"
                  onMouseDown={() => handleSelect(s)}
                >
                  <span className="line-clamp-2">{s.displayName}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════
   CLEAN ROUTE CARD
   ═══════════════════════════════════════════ */
function RouteCard({ route, onShowMap }) {
  const [showStations, setShowStations] = useState(false);

  const reliabilityColor =
    route.reliability >= 80
      ? 'text-green-600 dark:text-green-400'
      : route.reliability >= 60
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  const reliabilityBg =
    route.reliability >= 80
      ? 'bg-green-100 dark:bg-green-500/15'
      : route.reliability >= 60
        ? 'bg-amber-100 dark:bg-amber-500/15'
        : 'bg-red-100 dark:bg-red-500/15';

  const statusColor = route.decisionLabel.includes('Safe')
    ? 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-500/10'
    : route.decisionLabel.includes('soon')
      ? 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/10'
      : 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-500/10';

  return (
    <motion.div
      variants={fadeUp}
      className={`rounded-2xl border p-6 transition-shadow hover:shadow-lg ${
        route.recommended
          ? 'border-indigo-400/60 bg-gradient-to-br from-indigo-50/50 to-white shadow-md shadow-indigo-500/10 dark:border-indigo-500/30 dark:from-indigo-500/5 dark:to-transparent'
          : 'border-gray-200 bg-white dark:border-white/10 dark:bg-white/5'
      }`}
    >
      {/* Header: Rank + Total Time */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
              route.recommended
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 text-gray-600 dark:bg-white/10 dark:text-gray-400'
            }`}
          >
            {route.rankLabel}
          </span>
          {route.trainType && (
            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500 dark:bg-white/10 dark:text-gray-400">
              {route.trainType}
            </span>
          )}
        </div>
        <span className="text-2xl font-black text-gray-900 dark:text-white">
          {route.totalTimeText}
        </span>
      </div>

      {/* Journey Steps */}
      <div className="mb-4 space-y-2">
        {/* First Mile - Walk */}
        <div className="flex items-center gap-4 rounded-xl bg-gray-50 px-4 py-3.5 dark:bg-white/5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <FaPersonWalking className="text-base" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              First Mile
            </p>
            <p className="text-base font-semibold text-gray-900 dark:text-white">
              {route.firstMileText}
            </p>
          </div>
        </div>

        {/* First Mile - Drive (shown when > 1km) */}
        {route.firstMileDriveText && (
          <div className="flex items-center gap-4 rounded-xl bg-blue-50/50 px-4 py-3 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/10">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <FaCar className="text-base" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-400 dark:text-blue-500">
                Or take a cab
              </p>
              <p className="text-base font-semibold text-blue-700 dark:text-blue-300">
                {route.firstMileDriveText}
              </p>
            </div>
          </div>
        )}

        {/* Train */}
        <div
          className="cursor-pointer rounded-xl bg-gray-50 px-4 py-3.5 dark:bg-white/5 transition hover:bg-gray-100 dark:hover:bg-white/10"
          onClick={() => setShowStations(!showStations)}
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <FaTrainSubway className="text-base" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Train · {route.line || ''}
              </p>
              <p className="text-base font-semibold text-gray-900 dark:text-white">
                {route.trainText}
                {route.transfers > 0 && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                    <FaArrowRightArrowLeft className="text-[8px]" /> Change at {route.transferStation}
                  </span>
                )}
              </p>
              {route.trainTotalText && (
                <p className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
                  {route.trainTotalText}
                </p>
              )}
            </div>
            <div className="text-gray-400">
              {showStations ? <HiChevronUp /> : <HiChevronDown />}
            </div>
          </div>

          {/* Expandable station list */}
          <AnimatePresence>
            {showStations && route.stationList?.length > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="mt-3 ml-11 border-l-2 border-amber-300 dark:border-amber-500/40 pl-3 space-y-0">
                  {route.stationList.map((s, i) => {
                    const isFirst = i === 0;
                    const isLast  = i === route.stationList.length - 1;
                    const isTransfer = s.isTransfer;
                    return (
                      <div key={i} className="relative flex items-center gap-2 py-1">
                        {/* Dot */}
                        <div className={`absolute -left-[19px] h-3 w-3 rounded-full border-2 ${
                          isFirst || isLast
                            ? 'border-amber-500 bg-amber-500'
                            : isTransfer
                              ? 'border-red-500 bg-red-500'
                              : 'border-amber-300 bg-white dark:bg-navy-900 dark:border-amber-500/50'
                        }`} />
                        {/* Station name */}
                        <span className={`text-xs ${
                          isFirst || isLast
                            ? 'font-bold text-gray-900 dark:text-white'
                            : isTransfer
                              ? 'font-bold text-red-600 dark:text-red-400'
                              : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {s.name}
                          {s.short && <span className="ml-1 text-[10px] text-gray-400">({s.short})</span>}
                        </span>
                        {/* Board / Alight / Transfer labels */}
                        {isFirst && (
                          <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-[9px] font-bold text-green-700 dark:bg-green-500/20 dark:text-green-400">
                            BOARD
                          </span>
                        )}
                        {isLast && (
                          <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-400">
                            ALIGHT
                          </span>
                        )}
                        {isTransfer && !isFirst && !isLast && (
                          <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-700 dark:bg-red-500/20 dark:text-red-400">
                            ↔ CHANGE LINE
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* Direction info */}
                {route.direction && (
                  <p className="mt-2 ml-11 text-[10px] text-gray-400 dark:text-gray-500">
                    Direction: {route.direction === 'UP' ? '↑ Churchgate/CST →' : route.direction === 'DOWN' ? '↓ Virar/Kasara →' : route.direction}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Last Mile - Walk */}
        <div className="flex items-center gap-4 rounded-xl bg-gray-50 px-4 py-3.5 dark:bg-white/5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <FaPersonWalking className="text-base" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Last Mile
            </p>
            <p className="text-base font-semibold text-gray-900 dark:text-white">
              {route.lastMileText}
            </p>
          </div>
        </div>

        {/* Last Mile - Drive (shown when > 1km) */}
        {route.lastMileDriveText && (
          <div className="flex items-center gap-4 rounded-xl bg-blue-50/50 px-4 py-3 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/10">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <FaCar className="text-base" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-400 dark:text-blue-500">
                Or take a cab
              </p>
              <p className="text-base font-semibold text-blue-700 dark:text-blue-300">
                {route.lastMileDriveText}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        {/* Reliability */}
        <div className={`rounded-xl px-3 py-3.5 text-center ${reliabilityBg}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            Reliability
          </p>
          <p className={`text-2xl font-black ${reliabilityColor}`}>{route.reliability}%</p>
        </div>

        {/* Status */}
        <div className={`rounded-xl px-3 py-3.5 text-center ${statusColor}`}>
          <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Status</p>
          <p className="mt-0.5 text-sm font-bold">{route.decisionLabel}</p>
        </div>

        {/* Depart */}
        <div className="rounded-xl bg-gray-50 px-3 py-3.5 text-center dark:bg-white/5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            Depart By
          </p>
          <p className="text-base font-bold text-gray-900 dark:text-white">
            {route.departTimeText}
          </p>
        </div>
      </div>

      {/* Map Button */}
      <button
        onClick={() => onShowMap(route)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:border-white/10 dark:text-indigo-400 dark:hover:bg-white/5"
      >
        <FaMapLocationDot /> View on Map
      </button>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════ */
export default function CommuteIntelligence() {
  const { recordTrip, logPrediction, completePrediction, getPersonalRiskAdjustment } =
    useAnalyticsStore();
  const [pendingPredId, setPendingPredId] = useState(null);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  // Location state (lat/lng stored internally, never exposed in UI)
  const [homeLocation, setHomeLocation] = useState(null);
  const [officeLocation, setOfficeLocation] = useState(null);

  // Arrive-by time
  const [arrival, setArrival] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 45);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  // User GPS position (map centering only)
  const [userPos, setUserPos] = useState(null);
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserPos([pos.coords.latitude, pos.coords.longitude]),
      () => {}
    );
  }, []);

  // Results
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mapRoute, setMapRoute] = useState(null);

  // Delay simulation state
  const [delayToast, setDelayToast] = useState({ visible: false, message: '', type: 'warning' });
  const [delayHistory, setDelayHistory] = useState([]);
  const [simRunning, setSimRunning] = useState(false);
  const delayIntervalRef = useRef(null);

  // Fire a single delay simulation tick
  const fireDelaySim = useCallback(() => {
    if (!result?.routes?.length) return;

    const evt = simulateDelayEvent();
    if (!evt.delayed) {
      // Show a brief "all clear" toast
      setDelayToast({ visible: true, message: 'No delays detected — all services running normally', type: 'success' });
      setTimeout(() => setDelayToast(p => ({ ...p, visible: false })), 3000);
      return;
    }

    // Pick a random route to associate the delay with
    const target = result.routes[Math.floor(Math.random() * result.routes.length)];
    const routeLabel = target.trainType || target.rankLabel || 'Route';
    const msg = `${routeLabel} — ${evt.reason} (+${evt.addedMins} min)`;

    setDelayToast({ visible: true, message: msg, type: 'warning' });
    setDelayHistory(prev =>
      [{ ...evt, routeLabel, timestamp: new Date().toLocaleTimeString() }, ...prev].slice(0, 12)
    );
    setTimeout(() => setDelayToast(p => ({ ...p, visible: false })), 6000);
  }, [result]);

  // Auto delay simulation — runs every 12s when routes exist
  useEffect(() => {
    if (delayIntervalRef.current) clearInterval(delayIntervalRef.current);
    if (!result?.routes?.length) { setSimRunning(false); return; }

    setSimRunning(true);
    // Fire once immediately so user sees something right away
    const initialTimer = setTimeout(() => fireDelaySim(), 2000);

    delayIntervalRef.current = setInterval(() => fireDelaySim(), 12000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(delayIntervalRef.current);
    };
  }, [result?.routes?.length, fireDelaySim]);

  // GPS → reverse geocode via backend proxy (no direct Nominatim calls)
  const useMyLocation = useCallback(async () => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserPos([latitude, longitude]);

        try {
          const res = await fetch(
            `/api/places/reverse?lat=${latitude}&lng=${longitude}`
          );
          const data = await res.json();
          setHomeLocation({
            displayName: data.displayName || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            latitude,
            longitude,
          });
        } catch {
          setHomeLocation({
            displayName: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            latitude,
            longitude,
          });
        }
      },
      () => setError('Unable to get GPS location')
    );
  }, []);

  // Swap locations
  const swap = () => {
    const tmp = homeLocation;
    setHomeLocation(officeLocation);
    setOfficeLocation(tmp);
  };

  // Main search — sends coords from autocomplete to avoid re-geocoding
  const handleSearch = useCallback(async () => {
    if (!homeLocation || !officeLocation) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await calculateCommute({
        homeAddress: homeLocation.displayName,
        officeAddress: officeLocation.displayName,
        preferredArrivalTime: arrival,
        // Pass coords when available so backend skips re-geocoding
        homeLat: homeLocation.latitude,
        homeLng: homeLocation.longitude,
        officeLat: officeLocation.latitude,
        officeLng: officeLocation.longitude,
      });

      setResult(res);
      if (res.routes?.length) {
        setMapRoute(res.routes[0]);
        // ── Learning Loop Step 1: log prediction ──
        const topRoute = res.routes[0];
        const hour = new Date().getHours();
        const adj = getPersonalRiskAdjustment(hour);
        const predId = Date.now().toString();
        logPrediction({
          id: predId,
          hour,
          routeLabel: topRoute.trainType || topRoute.mode || 'Transit',
          routeType: topRoute.trainType || 'Transit',
          predictedRisk: Math.min(100, Math.max(0, (topRoute.delayRisk ?? topRoute.delay ?? 25) + adj)),
        });
        setPendingPredId(predId);
        setFeedbackGiven(false);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [homeLocation, officeLocation, arrival, logPrediction, getPersonalRiskAdjustment]);

  // ── Learning Loop Step 2: record outcome ──
  const submitFeedback = useCallback((outcome) => {
    if (!pendingPredId) return;
    completePrediction({ id: pendingPredId, outcome });
    setFeedbackGiven(true);
    setTimeout(() => { setPendingPredId(null); setFeedbackGiven(false); }, 4000);
  }, [pendingPredId, completePrediction]);

  // Map data for selected route
  const mapData = mapRoute?._mapData;
  const canSearch = homeLocation && officeLocation;

  return (
    <motion.div
      variants={pageFade}
      initial="hidden"
      animate="show"
      className="w-full space-y-8 px-4 py-8"
    >
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15">
          <FaBrain className="text-3xl text-indigo-500" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            AI Commute Intelligence
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Smart routing powered by local train data
          </p>
        </div>
      </div>

      {/* Input Form */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-8">
        {/* Home Address */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between">
            <span />
            <button
              onClick={useMyLocation}
              className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-600 hover:bg-green-100 dark:bg-green-500/10 dark:text-green-400"
            >
              <FaLocationCrosshairs /> Use GPS
            </button>
          </div>
          <AddressInput
            label="Home Location"
            icon={HiOutlineHome}
            iconColor="text-green-500"
            value={homeLocation}
            onChange={setHomeLocation}
            placeholder="Enter your home address..."
          />
        </div>

        {/* Swap */}
        <div className="mb-4 flex justify-center">
          <button
            onClick={swap}
            className="rounded-xl bg-gray-100 p-3 text-xl text-gray-500 transition hover:bg-gray-200 dark:bg-white/5 dark:text-gray-400 dark:hover:bg-white/10"
            title="Swap locations"
          >
            <HiOutlineArrowsUpDown />
          </button>
        </div>

        {/* Office Address */}
        <div className="mb-4">
          <AddressInput
            label="Office Location"
            icon={HiOutlineBuildingOffice2}
            iconColor="text-red-500"
            value={officeLocation}
            onChange={setOfficeLocation}
            placeholder="Enter your office address..."
          />
        </div>

        {/* Arrive By */}
        <div className="mb-4">
          <label className="mb-1.5 block text-sm font-semibold text-gray-600 dark:text-gray-300">
            Arrive By
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-white/5">
            <HiOutlineClock className="text-xl text-gray-400" />
            <input
              type="time"
              value={arrival}
              onChange={(e) => setArrival(e.target.value)}
              className="bg-transparent text-base font-semibold text-gray-900 outline-none dark:text-white"
            />
          </div>
        </div>

        {/* Search Button */}
        <button
          onClick={handleSearch}
          disabled={!canSearch || loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? (
            <HiOutlineBolt className="animate-spin text-lg" />
          ) : (
            <HiOutlineBolt className="text-lg" />
          )}
          {loading ? 'Finding best routes...' : 'Find Best Routes'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-500/20 dark:bg-red-500/10">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
          <p className="mt-1 text-xs text-red-400 dark:text-red-500">
            Tip: Use shorter names like "VJTI Mumbai" or "DJSCE Vile Parle" for best results.
          </p>
        </div>
      )}

      {/* Map */}
      {result?.routes?.length > 0 && mapData && (
        <>
          <CommuteMap
            userPos={userPos}
            srcStation={mapData.srcStation}
            dstStation={mapData.dstStation}
            firstMileLine={mapData.firstMileLine}
            lastMileLine={mapData.lastMileLine}
            trainPath={mapData.trainPath}
          />
          <div className="flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-6 rounded bg-indigo-500" /> Walk (first mile)
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-6 rounded border border-amber-500 bg-amber-500/30" />{' '}
              Train
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-6 rounded bg-red-500" /> Walk (last mile)
            </span>
          </div>
        </>
      )}

      {/* Route Cards */}
      <AnimatePresence>
        {result?.routes?.length > 0 && (
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-base font-semibold text-gray-600 dark:text-gray-300">
                {result.routes.length} route{result.routes.length !== 1 ? 's' : ''} found
              </p>
              {/* Refresh Simulation Button */}
              <button
                onClick={fireDelaySim}
                className="flex items-center gap-2 rounded-xl bg-amber-100 px-4 py-2.5 text-sm font-bold text-amber-700 shadow transition hover:bg-amber-200 hover:shadow-md active:scale-95 dark:bg-amber-500/15 dark:text-amber-400 dark:hover:bg-amber-500/25"
              >
                <FaArrowsRotate /> Simulate Delay Event
              </button>
            </div>
            {result.routes.map((r, i) => (
              <RouteCard key={i} route={r} onShowMap={(route) => setMapRoute(route)} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {result && !result.error && result.routes?.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400">
          No routes found between these locations. Try different addresses.
        </div>
      )}

      {/* Delay Simulation Panel — always visible when routes loaded */}
      {result?.routes?.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-amber-700 dark:text-amber-400">
              <FaTriangleExclamation /> Delay Simulation
              {simRunning && (
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
                </span>
              )}
            </h3>
            <button
              onClick={() => { setDelayHistory([]); fireDelaySim(); }}
              className="flex items-center gap-1.5 rounded-lg bg-amber-200 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-300 active:scale-95 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30"
            >
              <FaArrowsRotate /> Refresh Simulation
            </button>
          </div>

          {delayHistory.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-sm text-amber-600 dark:text-amber-400">Monitoring for delays...</p>
              <p className="text-xs text-amber-500 mt-1">Auto-checks every 12s or click "Refresh Simulation"</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {delayHistory.map((evt, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-amber-800 dark:text-amber-300">
                  <span className="text-xs text-amber-500 font-mono shrink-0">{evt.timestamp}</span>
                  <span className="font-bold">{evt.routeLabel}</span>
                  <span className="font-medium">{evt.reason}</span>
                  <span className="ml-auto rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:bg-red-500/20 dark:text-red-400 shrink-0">
                    +{evt.addedMins} min
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Learning Loop: Trip Outcome Feedback ── */}
      {pendingPredId && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/5"
        >
          {feedbackGiven ? (
            <div className="flex items-center gap-3 py-1">
              <FaCircleCheck className="text-green-500 text-2xl shrink-0" />
              <div>
                <p className="text-base font-bold text-green-700 dark:text-green-300">Thanks! AI is learning from your trip.</p>
                <p className="text-sm text-green-600/70 dark:text-green-400/70">Your delay predictions will improve over time.</p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-base font-bold text-indigo-700 dark:text-indigo-300 mb-1">
                How did it go? <span className="font-normal text-indigo-500/70">(fill in after your trip)</span>
              </p>
              <p className="text-sm text-indigo-500/70 dark:text-indigo-400/70 mb-4">
                Your answer trains the AI to give you better delay predictions.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => submitFeedback('on_time')}
                  className="flex items-center gap-2 rounded-xl bg-green-100 px-5 py-2.5 text-sm font-bold text-green-700 transition hover:bg-green-200 active:scale-95 dark:bg-green-500/15 dark:text-green-300 dark:hover:bg-green-500/25"
                >
                  <FaCircleCheck /> Made it on time
                </button>
                <button
                  onClick={() => submitFeedback('late')}
                  className="flex items-center gap-2 rounded-xl bg-amber-100 px-5 py-2.5 text-sm font-bold text-amber-700 transition hover:bg-amber-200 active:scale-95 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                >
                  <FaTriangleExclamation /> Arrived late
                </button>
                <button
                  onClick={() => submitFeedback('missed')}
                  className="flex items-center gap-2 rounded-xl bg-red-100 px-5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-200 active:scale-95 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
                >
                  <FaCircleXmark /> Missed the train
                </button>
              </div>
            </>
          )}
        </motion.div>
      )}

      {/* Analytics */}
      <AnalyticsDashboard />

      {/* Delay Toast Notification */}
      <Toast
        message={delayToast.message}
        type={delayToast.type}
        visible={delayToast.visible}
        onClose={() => setDelayToast(p => ({ ...p, visible: false }))}
      />
    </motion.div>
  );
}
