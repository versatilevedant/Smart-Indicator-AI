import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineMapPin,
  HiOutlineFire,
  HiOutlineClock,
  HiOutlineMagnifyingGlass,
} from 'react-icons/hi2';
import { FaPersonWalking, FaShoePrints, FaRoute, FaLocationCrosshairs } from 'react-icons/fa6';
import StatCard from '../components/StatCard';
import { calculateWalk } from '../services/walkService';
import { searchPlaces } from '../services/commuteApiService';

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

/* ─── Reusable autocomplete address input ─── */
function PlaceInput({ label, iconColor, value, onChange, placeholder }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const doSearch = useCallback(async (q) => {
    if (q.length < 3) { setSuggestions([]); return; }
    try {
      const results = await searchPlaces(q, 5);
      setSuggestions(results);
      if (results.length > 0) setOpen(true);
    } catch { setSuggestions([]); }
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 500);
  };

  const handleSelect = (place) => {
    onChange({ displayName: place.displayName, lat: place.lat, lng: place.lng });
    setQuery('');
    setSuggestions([]);
    setOpen(false);
  };

  const handleClear = () => { onChange(null); setQuery(''); };

  const shortName = (name) => {
    if (!name) return '';
    const parts = name.split(',').map(p => p.trim());
    return parts.length > 3 ? parts.slice(0, 3).join(', ') : name;
  };

  return (
    <div className="relative" ref={ref}>
      <label className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
        <HiOutlineMapPin className={iconColor} />{label}
      </label>

      {value ? (
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-100 dark:bg-navy-700 dark:border-white/10 px-3 py-2.5">
          <span className="flex-1 truncate text-sm font-medium text-gray-900 dark:text-white">
            {shortName(value.displayName)}
          </span>
          <button onClick={handleClear} className="text-gray-400 hover:text-gray-600 dark:hover:text-white" title="Clear">✕</button>
        </div>
      ) : (
        <input
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={() => query.length >= 3 && doSearch(query)}
          placeholder={placeholder}
          className="w-full rounded-xl bg-gray-100 dark:bg-navy-700 border border-gray-200 dark:border-white/10
                     px-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400
                     focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
        />
      )}

      <AnimatePresence>
        {open && suggestions.length > 0 && !value && (
          <motion.div
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="absolute z-50 mt-1 w-full rounded-xl border border-gray-200 bg-white shadow-xl dark:border-white/10 dark:bg-navy-800 max-h-56 overflow-y-auto"
          >
            {suggestions.map((s, i) => (
              <button
                key={i}
                className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-indigo-50 dark:text-gray-300 dark:hover:bg-white/5"
                onMouseDown={() => handleSelect(s)}
              >
                <span className="line-clamp-2">{s.displayName}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function WalkCalc() {
  const [startPlace, setStartPlace] = useState(null);
  const [endPlace, setEndPlace] = useState(null);
  const [weight, setWeight] = useState(70);
  const [result, setResult] = useState(null);
  const [locating, setLocating] = useState(false);

  const handleCalc = () => {
    if (!startPlace || !endPlace) return;
    setResult(calculateWalk(startPlace.lat, startPlace.lng, endPlace.lat, endPlace.lng, weight));
  };

  const useMyLocation = useCallback(async (setter) => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(`/api/places/reverse?lat=${latitude}&lng=${longitude}`);
          const data = await res.json();
          setter({ displayName: data.displayName || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, lat: latitude, lng: longitude });
        } catch {
          setter({ displayName: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, lat: latitude, lng: longitude });
        }
        setLocating(false);
      },
      () => setLocating(false)
    );
  }, []);

  const canCalc = startPlace && endPlace;

  return (
    <motion.section variants={pageFade} initial="hidden" animate="show" className="pb-12 space-y-8">

      {/* ═══ HEADER ═══ */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-1">
          <span className="text-gradient">Walking Calculator</span>
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Steps · Calories · Distance · Estimated time — any place to any place
        </p>
      </div>

      {/* ═══ INPUT FORM ═══ */}
      <div className="rounded-2xl p-5 glass-light dark:glass shadow-card-light dark:shadow-card-dark space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          {/* Start */}
          <div>
            <div className="flex items-center justify-between mb-0.5">
              <span />
              <button
                onClick={() => useMyLocation(setStartPlace)}
                disabled={locating}
                className="flex items-center gap-1 rounded-lg bg-green-50 px-2 py-1 text-[10px] font-semibold text-green-600 hover:bg-green-100 dark:bg-green-500/10 dark:text-green-400"
              >
                <FaLocationCrosshairs className="text-[10px]" /> {locating ? 'Locating...' : 'Use GPS'}
              </button>
            </div>
            <PlaceInput
              label="Start Location"
              iconColor="text-green-500"
              value={startPlace}
              onChange={setStartPlace}
              placeholder="Search any place..."
            />
          </div>

          {/* End */}
          <div>
            <div className="flex items-center justify-between mb-0.5">
              <span />
              <button
                onClick={() => useMyLocation(setEndPlace)}
                disabled={locating}
                className="flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400"
              >
                <FaLocationCrosshairs className="text-[10px]" /> {locating ? 'Locating...' : 'Use GPS'}
              </button>
            </div>
            <PlaceInput
              label="End Location"
              iconColor="text-red-500"
              value={endPlace}
              onChange={setEndPlace}
              placeholder="Search any place..."
            />
          </div>

          {/* Weight */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 mb-1 mt-6 sm:mt-0">
              <HiOutlineFire className="inline mr-1 text-orange-500" />Body Weight (kg)
            </label>
            <input
              type="number"
              min={30}
              max={200}
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="w-full rounded-xl bg-gray-100 dark:bg-navy-700 border border-gray-200 dark:border-white/10
                         px-3 py-2.5 text-sm text-gray-900 dark:text-white
                         focus:outline-none focus:ring-2 focus:ring-orange-400/50"
            />
          </div>
        </div>

        {/* Calc button */}
        <motion.button
          onClick={handleCalc}
          disabled={!canCalc}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 rounded-xl
                     bg-gradient-to-r from-gradient-start to-gradient-end text-white font-semibold
                     shadow-glow-red hover:shadow-glow-pink transition-all
                     disabled:opacity-40 disabled:cursor-not-allowed"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <HiOutlineMagnifyingGlass /> Calculate Walk
        </motion.button>
      </div>

      {/* ═══ RESULTS ═══ */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="h-[2px] flex-1 bg-gradient-to-r from-gradient-start/30 to-transparent" />
              <span className="text-xs uppercase tracking-widest font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">
                Walk Summary
              </span>
              <span className="h-[2px] flex-1 bg-gradient-to-l from-gradient-end/30 to-transparent" />
            </div>

            {/* From → To label */}
            <div className="rounded-xl p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                <span className="font-bold text-green-600 dark:text-green-400">From:</span>{' '}
                {startPlace?.displayName?.split(',').slice(0, 2).join(',')}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                <span className="font-bold text-red-600 dark:text-red-400">To:</span>{' '}
                {endPlace?.displayName?.split(',').slice(0, 2).join(',')}
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={FaRoute} label="Distance" value={result.distKm} suffix=" km" />
              <StatCard icon={FaShoePrints} label="Steps" value={result.steps.toLocaleString()} color="text-blue-500" />
              <StatCard icon={HiOutlineFire} label="Calories" value={result.calories} suffix=" kcal" color="text-orange-500" />
              <StatCard icon={HiOutlineClock} label="Walking Time" value={result.walkMins} suffix=" min" color="text-purple-500" />
            </div>

            {/* Visual step illustration */}
            <div className="rounded-2xl p-6 glass-light dark:glass shadow-card-light dark:shadow-card-dark text-center">
              <FaPersonWalking className="text-5xl text-gradient-start mx-auto mb-3 animate-float" />
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Walking <b className="text-gradient">{result.distKm} km</b> burns roughly{' '}
                <b className="text-orange-500">{result.calories} kcal</b> and takes about{' '}
                <b className="text-purple-500">{result.walkMins} minutes</b>.
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Based on {weight} kg body weight · Average walking speed 5 km/h
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

export default WalkCalc;
