import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FaTaxi, FaIndianRupeeSign, FaClock, FaRoute, FaCalculator, FaCircleInfo } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── Mumbai Auto Rickshaw Fare Calculator ─── */
const zones = {
  'Zone 1 (South Mumbai)': { baseFare: 23, perKm: 16.39, minKm: 1.5, nightSurcharge: 1.5, waitCharge: 5 },
  'Zone 2 (Suburbs)': { baseFare: 23, perKm: 14.20, minKm: 1.5, nightSurcharge: 1.5, waitCharge: 4 },
};

const popularRoutes = [
  { from: 'Andheri Station', to: 'Juhu Beach', distance: 4.5, time: '15 min' },
  { from: 'Bandra Station', to: 'Linking Road', distance: 2.0, time: '8 min' },
  { from: 'Borivali Station', to: 'Sanjay Gandhi NP', distance: 3.5, time: '12 min' },
  { from: 'Thane Station', to: 'Viviana Mall', distance: 3.0, time: '10 min' },
  { from: 'Ghatkopar Metro', to: 'R-City Mall', distance: 2.5, time: '8 min' },
  { from: 'Kurla Station', to: 'BKC', distance: 5.0, time: '18 min' },
  { from: 'Malad Station', to: 'Inorbit Mall', distance: 3.2, time: '12 min' },
  { from: 'Dadar Station', to: 'Siddhivinayak Temple', distance: 1.5, time: '5 min' },
];

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Auto() {
  const [distance, setDistance] = useState('');
  const [zone, setZone] = useState('Zone 2 (Suburbs)');
  const [isNight, setIsNight] = useState(false);
  const [hasWait, setHasWait] = useState(false);
  const [waitMins, setWaitMins] = useState('');

  const fare = useMemo(() => {
    const km = parseFloat(distance);
    if (!km || km <= 0) return null;
    const z = zones[zone];
    let total = z.baseFare;
    if (km > z.minKm) {
      total += (km - z.minKm) * z.perKm;
    }
    if (isNight) total *= z.nightSurcharge;
    if (hasWait && waitMins) total += parseInt(waitMins) * z.waitCharge;
    return Math.ceil(total);
  }, [distance, zone, isNight, hasWait, waitMins]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 shadow-lg">
          <FaTaxi className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Auto Rickshaw</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Fare calculator & route estimates</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Base Fare', value: '₹23', icon: FaIndianRupeeSign, gradient: 'from-amber-400 to-yellow-500' },
          { label: 'Min Distance', value: '1.5 km', icon: FaRoute, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Per Km', value: '₹14-16', icon: FaCalculator, gradient: 'from-purple-500 to-violet-600' },
          { label: 'Night Surge', value: '1.5x', icon: FaClock, gradient: 'from-indigo-500 to-blue-600' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            className="glass-light dark:glass rounded-2xl p-4 shadow-card-light dark:shadow-card-dark"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.06 }}
          >
            <div className="flex items-center gap-2 mb-1">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${stat.gradient} flex items-center justify-center`}>
                <stat.icon className="text-white text-sm" />
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">{stat.label}</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Fare Calculator */}
      <motion.div
        className="glass-light dark:glass rounded-2xl p-5 shadow-card-light dark:shadow-card-dark mb-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <FaCalculator className="text-amber-500" /> Fare Calculator
        </h2>

        <div className="space-y-4">
          {/* Zone */}
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">Zone</label>
            <div className="flex gap-2">
              {Object.keys(zones).map(z => (
                <button
                  key={z}
                  onClick={() => setZone(z)}
                  className={`flex-1 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    zone === z
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-white shadow-md'
                      : 'glass-light dark:glass text-gray-600 dark:text-gray-300 border border-white/10'
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
          </div>

          {/* Distance */}
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">Distance (km)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              placeholder="Enter distance in km"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          {/* Options */}
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNight}
                onChange={(e) => setIsNight(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Night (12AM-5AM)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasWait}
                onChange={(e) => setHasWait(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Waiting time</span>
            </label>
          </div>

          {hasWait && (
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">Waiting (minutes)</label>
              <input
                type="number"
                min="0"
                placeholder="Minutes"
                value={waitMins}
                onChange={(e) => setWaitMins(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          )}

          {/* Result */}
          {fare !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center p-5 rounded-2xl bg-gradient-to-br from-amber-400/10 to-yellow-500/10 border border-amber-500/20"
            >
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Estimated Fare</p>
              <p className="text-4xl font-bold text-gradient">₹{fare}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                {distance} km · {zone.split('(')[1]?.replace(')', '') || zone}
                {isNight ? ' · Night' : ''}
                {hasWait && waitMins ? ` · ${waitMins} min wait` : ''}
              </p>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Popular Routes */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Popular Routes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {popularRoutes.map((route, i) => {
            const z = zones[zone];
            let est = z.baseFare;
            if (route.distance > z.minKm) est += (route.distance - z.minKm) * z.perKm;
            est = Math.ceil(est);

            return (
              <motion.div
                key={i}
                className="glass-light dark:glass rounded-xl p-3 shadow-card-light dark:shadow-card-dark hover:shadow-glow-red transition-all cursor-pointer"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.04 }}
                onClick={() => setDistance(route.distance.toString())}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-gray-900 dark:text-white">{route.from}</span>
                      <HiOutlineArrowRight className="text-gray-400 text-xs" />
                      <span className="font-medium text-gray-900 dark:text-white">{route.to}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{route.distance} km · ~{route.time}</p>
                  </div>
                  <span className="text-amber-500 font-bold text-sm">~₹{est}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Info */}
      <motion.div
        className="glass-light dark:glass rounded-2xl p-4 shadow-card-light dark:shadow-card-dark mt-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="flex items-start gap-2">
          <FaCircleInfo className="text-amber-500 mt-0.5 shrink-0" />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            <strong className="text-gray-700 dark:text-gray-300">Note:</strong> Auto rickshaws operate only in suburban Mumbai (beyond Bandra/Sion). 
            South Mumbai uses taxis. Night charges apply between 12 AM and 5 AM. 
            Fares based on Mumbai RTO revised rates.
          </p>
        </div>
      </motion.div>
    </motion.section>
  );
}

export default Auto;
