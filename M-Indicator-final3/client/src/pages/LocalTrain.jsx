import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineEye,
  HiOutlineClock,
  HiOutlineSignal,
  HiOutlineHeart,
} from 'react-icons/hi2';
import { FaTrain, FaCircleCheck, FaTriangleExclamation, FaArrowsRotate, FaBolt } from 'react-icons/fa6';
import CoachBlock, { TrainHeatmap } from '../components/CoachBlock';
import CrowdBar from '../components/CrowdBar';
import Toast from '../components/Toast';
import { generateTrainList, startLiveUpdates, crowdLevel } from '../services/crowdService';
import { simulateDelayEvent } from '../services/delayPredictor';
import useFavoritesStore from '../store/favoritesStore';

/* ─── Page animation ─── */
const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function LocalTrain() {
  const [trains, setTrains] = useState(() => generateTrainList(6));
  const [selectedTrain, setSelectedTrain] = useState(null);
  const { favorites, addFavorite, removeFavorite } = useFavoritesStore();

  // Delay simulation state
  const [delayToast, setDelayToast] = useState({ visible: false, message: '', type: 'warning' });
  const [activeDelays, setActiveDelays] = useState([]); // { trainNumber, reason, addedMins, timestamp }
  const [simRunning, setSimRunning] = useState(true);

  // Fire a single delay simulation tick
  const fireDelaySim = useCallback(() => {
    if (trains.length === 0) return;

    const evt = simulateDelayEvent();
    if (!evt.delayed) {
      setDelayToast({ visible: true, message: 'All trains running on time — no delays detected', type: 'success' });
      setTimeout(() => setDelayToast(p => ({ ...p, visible: false })), 3000);
      return;
    }

    const target = trains[Math.floor(Math.random() * trains.length)];
    const msg = `${target.number} — ${evt.reason} (+${evt.addedMins} min delay)`;

    setDelayToast({ visible: true, message: msg, type: 'warning' });
    setActiveDelays(prev => [
      { trainNumber: target.number, reason: evt.reason, addedMins: evt.addedMins, timestamp: new Date().toLocaleTimeString() },
      ...prev,
    ].slice(0, 10));

    setTimeout(() => setDelayToast(p => ({ ...p, visible: false })), 6000);
  }, [trains]);

  // Delay simulation — fires once after 2s, then every 10s
  useEffect(() => {
    setSimRunning(true);
    const initialTimer = setTimeout(() => fireDelaySim(), 2000);
    const interval = setInterval(() => fireDelaySim(), 10000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [fireDelaySim]);

  // Live updates every 5 s
  useEffect(() => {
    const stop = startLiveUpdates((updated) => {
      setTrains(updated);
      // Keep selected train in sync
      if (selectedTrain) {
        const match = updated.find((t) => t.id === selectedTrain.id);
        if (match) setSelectedTrain(match);
      }
    }, 5000);
    return stop;
  }, [selectedTrain]);

  const isFav = useCallback(
    (id) => favorites.some((f) => f.id === id),
    [favorites]
  );

  const toggleFav = (train) => {
    if (isFav(train.id)) removeFavorite(train.id);
    else addFavorite({ id: train.id, number: train.number, destination: train.destination });
  };

  return (
    <motion.section variants={pageFade} initial="hidden" animate="show" className="pb-12 space-y-8">

      {/* ═══ PAGE HEADER ═══ */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-1">
          <span className="text-gradient">Local Trains</span>
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Live compartment-wise crowd heatmap · Updates every 5 s
        </p>
      </div>

      {/* ═══ LIVE INDICATOR ═══ */}
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-blink" />
        <span className="text-xs font-semibold uppercase tracking-wider text-green-600 dark:text-green-400">
          Live
        </span>
        <span className="text-xs text-gray-400 ml-1">· Simulated data</span>
      </div>

      {/* ═══ DELAY SIMULATION PANEL ═══ */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-500/20 dark:bg-amber-500/5"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-400">
            <FaTriangleExclamation className="inline mr-1" /> Delay Simulation
            {simRunning && (
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">Active</span>
              </span>
            )}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setActiveDelays([]); fireDelaySim(); }}
              className="flex items-center gap-1.5 rounded-lg bg-amber-200 px-3 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-300 active:scale-95 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30"
            >
              <FaArrowsRotate className="inline mr-1" /> Refresh Simulation
            </button>
            <button
              onClick={fireDelaySim}
              className="flex items-center gap-1.5 rounded-lg bg-red-100 px-3 py-1.5 text-[11px] font-bold text-red-700 transition hover:bg-red-200 active:scale-95 dark:bg-red-500/15 dark:text-red-400 dark:hover:bg-red-500/25"
            >
              <FaBolt className="inline mr-1" /> Trigger Delay
            </button>
          </div>
        </div>

        {activeDelays.length === 0 ? (
          <div className="text-center py-3">
            <p className="text-xs text-amber-600 dark:text-amber-400">Monitoring for train delays...</p>
            <p className="text-[10px] text-amber-500 mt-1">Auto-checks every 10s or click "Trigger Delay"</p>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {activeDelays.map((d, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                <span className="text-[10px] text-amber-500 font-mono">{d.timestamp}</span>
                <span className="font-bold">{d.trainNumber}</span>
                <span className="font-medium">{d.reason}</span>
                <span className="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-500/20 dark:text-red-400">
                  +{d.addedMins} min
                </span>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* ═══ TRAIN LIST ═══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {trains.map((train) => {
          const level = train.level;
          const active = selectedTrain?.id === train.id;
          return (
            <motion.button
              key={train.id}
              onClick={() => setSelectedTrain(active ? null : train)}
              className={`relative text-left w-full overflow-hidden rounded-2xl p-4 transition-all duration-300
                         glass-light dark:glass shadow-card-light dark:shadow-card-dark
                         ${active ? 'ring-2 ring-gradient-start shadow-glow-red' : 'hover:shadow-glow-sm hover:-translate-y-0.5'}`}
              layout
              whileTap={{ scale: 0.98 }}
            >
              {/* Top accent */}
              <span className={`absolute top-0 left-0 w-full h-1 ${level.bg}`} />

              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <FaTrain className={`text-sm ${level.text}`} />
                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                      {train.number}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Platform {train.platform} · {train.eta}
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); toggleFav(train); }}
                  className="p-1"
                >
                  <HiOutlineHeart
                    className={`text-lg transition-colors ${isFav(train.id) ? 'text-red-500 fill-red-500' : 'text-gray-400'}`}
                    style={isFav(train.id) ? { fill: '#ef4444' } : {}}
                  />
                </button>
              </div>

              {/* Crowd bar */}
              <CrowdBar value={train.crowd} label="Overall Crowd" height="h-2.5" />

              <div className="flex items-center justify-between mt-2">
                <span className={`text-xs font-bold ${level.text}`}>{level.label}</span>
                <span className="text-xs text-gray-400">{train.coaches.length} coaches</span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* ═══ COACH HEATMAP (selected train) ═══ */}
      <AnimatePresence>
        {selectedTrain && (
          <motion.div
            key={selectedTrain.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-4"
          >
            {/* Header */}
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Coach Map — <span className="text-gradient">{selectedTrain.number}</span>
            </h2>

            {/* Colour legend */}
            <div className="flex flex-wrap gap-3 text-[10px] font-semibold uppercase tracking-wider">
              {[
                { l: 'Low ≤30%', c: 'bg-green-500' },
                { l: 'Medium ≤55%', c: 'bg-yellow-500' },
                { l: 'High ≤80%', c: 'bg-orange-500' },
                { l: 'Extreme >80%', c: 'bg-red-500' },
              ].map((x) => (
                <span key={x.l} className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                  <span className={`w-3 h-3 rounded-sm ${x.c}`} /> {x.l}
                </span>
              ))}
            </div>

            {/* Full-width train heatmap with track */}
            <div className="w-full -mx-0">
              <TrainHeatmap coaches={selectedTrain.coaches} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ FAVORITES ═══ */}
      {favorites.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <HiOutlineHeart className="text-red-500" /> Favorite Trains
          </h2>
          <div className="flex flex-wrap gap-2">
            {favorites.map((f) => (
              <span
                key={f.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold
                           glass-light dark:glass shadow-card-light dark:shadow-card-dark
                           text-gray-700 dark:text-gray-200"
              >
                <FaTrain className="text-gradient-start" />
                {f.number}
                <button onClick={() => removeFavorite(f.id)} className="ml-1 text-red-400 hover:text-red-500">✕</button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ═══ DELAY TOAST ═══ */}
      <Toast
        message={delayToast.message}
        type={delayToast.type}
        visible={delayToast.visible}
        onClose={() => setDelayToast(p => ({ ...p, visible: false }))}
      />
    </motion.section>
  );
}

export default LocalTrain;
