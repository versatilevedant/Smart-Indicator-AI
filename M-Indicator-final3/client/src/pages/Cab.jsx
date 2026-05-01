import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FaCar, FaIndianRupeeSign, FaClock, FaRoute, FaCalculator, FaCircleInfo, FaTaxi, FaCarSide, FaVanShuttle } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── Mumbai Cab/Taxi Fare Data ─── */
const cabTypes = [
  { id: 'kaali-peeli', name: 'Kaali-Peeli', desc: 'Black & Yellow Taxi', baseFare: 28, perKm: 19.44, minKm: 1.5, nightMult: 1.25, Icon: FaTaxi, color: 'from-yellow-400 to-amber-500' },
  { id: 'ola-mini', name: 'Ola Mini', desc: 'Budget Hatchback', baseFare: 50, perKm: 8, minKm: 0, nightMult: 1.5, Icon: FaCar, color: 'from-green-400 to-emerald-500' },
  { id: 'ola-prime', name: 'Ola Prime', desc: 'Premium Sedan', baseFare: 100, perKm: 12, minKm: 0, nightMult: 1.5, Icon: FaCarSide, color: 'from-blue-500 to-cyan-500' },
  { id: 'uber-go', name: 'Uber Go', desc: 'Affordable Sedan', baseFare: 55, perKm: 9, minKm: 0, nightMult: 1.5, Icon: FaCar, color: 'from-gray-800 to-gray-900' },
  { id: 'uber-premier', name: 'Uber Premier', desc: 'Premium Comfort', baseFare: 120, perKm: 14, minKm: 0, nightMult: 1.5, Icon: FaCarSide, color: 'from-indigo-500 to-blue-600' },
  { id: 'uber-xl', name: 'Uber XL', desc: 'SUV / 6 Seater', baseFare: 150, perKm: 18, minKm: 0, nightMult: 1.75, Icon: FaVanShuttle, color: 'from-purple-500 to-violet-600' },
];

const popularRoutes = [
  { from: 'CST', to: 'Mumbai Airport', distance: 26, time: '45-60 min' },
  { from: 'Bandra', to: 'Mumbai Airport', distance: 9, time: '20-30 min' },
  { from: 'Colaba', to: 'Bandra', distance: 16, time: '30-45 min' },
  { from: 'Andheri Station', to: 'Powai', distance: 8, time: '20-25 min' },
  { from: 'Dadar', to: 'BKC', distance: 7, time: '15-20 min' },
  { from: 'Lower Parel', to: 'Worli Sea Link', distance: 4, time: '10-15 min' },
];

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Cab() {
  const [distance, setDistance] = useState('');
  const [isNight, setIsNight] = useState(false);
  const [selectedType, setSelectedType] = useState('ola-mini');
  const [surgeMult, setSurgeMult] = useState(1);

  const fareEstimates = useMemo(() => {
    const km = parseFloat(distance);
    if (!km || km <= 0) return null;
    return cabTypes.map(cab => {
      let fare = cab.baseFare;
      const chargeable = Math.max(0, km - cab.minKm);
      fare += chargeable * cab.perKm;
      if (isNight) fare *= cab.nightMult;
      fare *= surgeMult;
      return { ...cab, fare: Math.ceil(fare) };
    });
  }, [distance, isNight, surgeMult]);

  const selectedFare = fareEstimates?.find(f => f.id === selectedType);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg">
          <FaCar className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Cab / Taxi</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Compare fares across all cab services</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Kaali-Peeli', value: '₹28 base', icon: FaIndianRupeeSign, gradient: 'from-yellow-400 to-amber-500' },
          { label: 'Ola/Uber', value: '₹50-150', icon: FaCar, gradient: 'from-green-500 to-emerald-600' },
          { label: 'Peak Hours', value: '1.3-2x', icon: FaClock, gradient: 'from-red-500 to-rose-600' },
          { label: 'Avg Trip', value: '~12 km', icon: FaRoute, gradient: 'from-purple-500 to-violet-600' },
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
          <FaCalculator className="text-indigo-500" /> Fare Estimator
        </h2>

        <div className="space-y-4">
          {/* Distance */}
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">Distance (km)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              placeholder="Enter distance"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          {/* Options */}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNight}
                onChange={(e) => setIsNight(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Night (11PM-5AM)</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700 dark:text-gray-300">Surge:</span>
              {[1, 1.3, 1.5, 2].map(m => (
                <button
                  key={m}
                  onClick={() => setSurgeMult(m)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    surgeMult === m
                      ? 'bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-md'
                      : 'glass-light dark:glass text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {m}x
                </button>
              ))}
            </div>
          </div>

          {/* Fare Comparison Cards */}
          {fareEstimates && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {fareEstimates.map(cab => (
                <motion.div
                  key={cab.id}
                  onClick={() => setSelectedType(cab.id)}
                  className={`p-3 rounded-xl cursor-pointer transition-all border ${
                    selectedType === cab.id
                      ? 'border-indigo-500/50 shadow-md bg-indigo-500/5'
                      : 'border-white/10 bg-gray-100/50 dark:bg-white/5 hover:border-white/20'
                  }`}
                  whileTap={{ scale: 0.97 }}
                >
                  <div className="text-2xl mb-1"><cab.Icon /></div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">{cab.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{cab.desc}</p>
                  <p className="text-lg font-bold text-gradient mt-1">₹{cab.fare}</p>
                </motion.div>
              ))}
            </div>
          )}

          {/* Selected Result Summary */}
          {selectedFare && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center p-4 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-blue-500/10 border border-indigo-500/20"
            >
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{selectedFare.name} Estimated Fare</p>
              <p className="text-4xl font-bold text-gradient">₹{selectedFare.fare}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {distance} km{isNight ? ' · Night' : ''}{surgeMult > 1 ? ` · ${surgeMult}x surge` : ''}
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
          {popularRoutes.map((route, i) => (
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
                <FaCar className="text-indigo-400" />
              </div>
            </motion.div>
          ))}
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
          <FaCircleInfo className="text-indigo-500 mt-0.5 shrink-0" />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            <strong className="text-gray-700 dark:text-gray-300">Note:</strong> Kaali-Peeli taxis operate mainly in South Mumbai. 
            App-based cabs (Ola/Uber) are available city-wide. Surge pricing varies by demand and time. 
            Fares are estimates — actual fares may differ based on traffic and route.
          </p>
        </div>
      </motion.div>
    </motion.section>
  );
}

export default Cab;
