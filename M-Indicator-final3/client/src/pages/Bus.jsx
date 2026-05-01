import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBus, FaClock, FaRoute, FaMapPin, FaMagnifyingGlass } from 'react-icons/fa6';
import { HiOutlineArrowRight, HiOutlineMapPin } from 'react-icons/hi2';

/* ─── Mumbai BEST Bus Data ─── */
const busRoutes = [
  { id: 'A1', number: '1', from: 'Brihanmumbai (BEST)', to: 'Colaba Depot', via: 'Tardeo, Haji Ali', type: 'Ordinary', freq: '8-12 min', firstBus: '05:00', lastBus: '23:30', fare: '₹5–₹20', stops: 28 },
  { id: 'A2', number: '3', from: 'Bandra Bus Station', to: 'Hutatma Chowk', via: 'Mahim, Dadar', type: 'Ordinary', freq: '10-15 min', firstBus: '05:15', lastBus: '23:00', fare: '₹5–₹25', stops: 35 },
  { id: 'A3', number: '6', from: 'Haji Ali', to: 'Bandra Bus Station', via: 'Worli, Mahim', type: 'Ordinary', freq: '12-18 min', firstBus: '05:30', lastBus: '22:45', fare: '₹5–₹15', stops: 18 },
  { id: 'A4', number: '7', from: 'Dharavi Depot', to: 'Mumbai Central', via: 'Prabhadevi, Lower Parel', type: 'Limited', freq: '15-20 min', firstBus: '05:45', lastBus: '22:30', fare: '₹5–₹18', stops: 22 },
  { id: 'A5', number: '22', from: 'Andheri Station', to: 'Bandra Station', via: 'Juhu, SV Road', type: 'Ordinary', freq: '10-15 min', firstBus: '05:00', lastBus: '23:30', fare: '₹5–₹15', stops: 20 },
  { id: 'A6', number: '34', from: 'Sion Station', to: 'Gateway of India', via: 'Wadala, Dadar TT', type: 'Limited', freq: '12-18 min', firstBus: '05:30', lastBus: '22:00', fare: '₹5–₹22', stops: 26 },
  { id: 'A7', number: '63', from: 'Goregaon Depot', to: 'Malad Station', via: 'Oshiwara, SV Road', type: 'Ordinary', freq: '8-12 min', firstBus: '05:00', lastBus: '23:00', fare: '₹5–₹10', stops: 14 },
  { id: 'A8', number: '79', from: 'Mulund Depot', to: 'Thane Station', via: 'LBS Marg', type: 'Limited', freq: '15-20 min', firstBus: '05:15', lastBus: '22:30', fare: '₹5–₹15', stops: 16 },
  { id: 'A9', number: '84', from: 'Kurla Station', to: 'Andheri Station', via: 'BKC, MTNL', type: 'Ordinary', freq: '10-14 min', firstBus: '05:00', lastBus: '23:30', fare: '₹5–₹12', stops: 15 },
  { id: 'A10', number: 'AS-1', from: 'CSMT', to: 'Hiranandani (Powai)', via: 'Sion, IIT', type: 'AC', freq: '20-30 min', firstBus: '06:00', lastBus: '22:00', fare: '₹20–₹50', stops: 24 },
  { id: 'A11', number: 'AS-4', from: 'Mantralaya', to: 'Bandra Terminus', via: 'Worli Sea Link', type: 'AC', freq: '25-35 min', firstBus: '06:30', lastBus: '21:30', fare: '₹25–₹55', stops: 18 },
  { id: 'A12', number: 'C-49', from: 'Wadala Depot', to: 'Vashi', via: 'Chembur, Mankhurd', type: 'Ordinary', freq: '10-15 min', firstBus: '05:00', lastBus: '23:30', fare: '₹5–₹20', stops: 22 },
];

const busTypes = ['All', 'Ordinary', 'Limited', 'AC'];

function generateLiveStatus() {
  const statuses = ['On Time', 'Delayed 3 min', 'Delayed 5 min', 'Arriving', 'On Time', 'On Time'];
  return statuses[Math.floor(Math.random() * statuses.length)];
}

function generateCrowd() {
  const levels = ['Low', 'Moderate', 'High', 'Very High'];
  const weights = [0.3, 0.35, 0.25, 0.1];
  const r = Math.random();
  let cumulative = 0;
  for (let i = 0; i < levels.length; i++) {
    cumulative += weights[i];
    if (r < cumulative) return levels[i];
  }
  return 'Moderate';
}

const crowdColor = {
  Low: 'text-emerald-500',
  Moderate: 'text-yellow-500',
  High: 'text-orange-500',
  'Very High': 'text-red-500',
};

const crowdBg = {
  Low: 'bg-emerald-500/20',
  Moderate: 'bg-yellow-500/20',
  High: 'bg-orange-500/20',
  'Very High': 'bg-red-500/20',
};

const statusColor = (s) => s.includes('Delayed') ? 'text-red-500' : 'text-emerald-500';

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Bus() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedBus, setSelectedBus] = useState(null);

  const liveData = useMemo(() => {
    return busRoutes.map(r => ({
      ...r,
      status: generateLiveStatus(),
      crowd: generateCrowd(),
      eta: `${Math.floor(Math.random() * 20) + 2} min`,
    }));
  }, []);

  const filtered = useMemo(() => {
    return liveData.filter(r => {
      const matchesSearch = search === '' ||
        r.number.toLowerCase().includes(search.toLowerCase()) ||
        r.from.toLowerCase().includes(search.toLowerCase()) ||
        r.to.toLowerCase().includes(search.toLowerCase()) ||
        r.via.toLowerCase().includes(search.toLowerCase());
      const matchesType = typeFilter === 'All' || r.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [liveData, search, typeFilter]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg">
          <FaBus className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">BEST Bus</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Mumbai's bus rapid transit — {busRoutes.length} routes</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Routes', value: '450+', icon: FaRoute, gradient: 'from-emerald-500 to-green-600' },
          { label: 'Active Buses', value: '3,200+', icon: FaBus, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Daily Riders', value: '28L+', icon: FaMapPin, gradient: 'from-purple-500 to-violet-600' },
          { label: 'Avg Wait', value: '~12 min', icon: FaClock, gradient: 'from-amber-500 to-orange-600' },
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

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="flex-1 relative">
          <FaMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
          <input
            type="text"
            placeholder="Search route, stop, or number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
        <div className="flex gap-2">
          {busTypes.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                typeFilter === t
                  ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-md'
                  : 'glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Bus Route List */}
      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((bus, i) => (
            <motion.div
              key={bus.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => setSelectedBus(selectedBus?.id === bus.id ? null : bus)}
              className="glass-light dark:glass rounded-2xl p-4 shadow-card-light dark:shadow-card-dark cursor-pointer hover:shadow-glow-red transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br
                    ${bus.type === 'AC' ? 'from-blue-500 to-cyan-500' : bus.type === 'Limited' ? 'from-orange-500 to-amber-500' : 'from-emerald-500 to-green-600'}
                    flex items-center justify-center shadow-md`}>
                    <span className="text-white font-bold text-sm">{bus.number}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">{bus.from}</span>
                      <HiOutlineArrowRight className="text-gray-400 text-xs" />
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">{bus.to}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">via {bus.via}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-medium ${statusColor(bus.status)}`}>{bus.status}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">ETA: {bus.eta}</p>
                </div>
              </div>

              {/* Expanded Details */}
              <AnimatePresence>
                {selectedBus?.id === bus.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Type</p>
                        <p className={`text-sm font-bold ${bus.type === 'AC' ? 'text-blue-500' : bus.type === 'Limited' ? 'text-orange-500' : 'text-emerald-500'}`}>{bus.type}</p>
                      </div>
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Frequency</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{bus.freq}</p>
                      </div>
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Fare Range</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{bus.fare}</p>
                      </div>
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Crowd</p>
                        <p className={`text-sm font-bold ${crowdColor[bus.crowd]}`}>{bus.crowd}</p>
                      </div>
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">First Bus</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{bus.firstBus}</p>
                      </div>
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Last Bus</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{bus.lastBus}</p>
                      </div>
                      <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Total Stops</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{bus.stops}</p>
                      </div>
                      <div className={`text-center p-2 rounded-xl ${crowdBg[bus.crowd]}`}>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
                        <p className={`text-sm font-bold ${crowdColor[bus.crowd]}`}>{bus.crowd} Crowd</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filtered.length === 0 && (
        <motion.div className="text-center py-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <FaBus className="text-4xl text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No routes found</p>
        </motion.div>
      )}
    </motion.section>
  );
}

export default Bus;
