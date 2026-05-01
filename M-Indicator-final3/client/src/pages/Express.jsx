import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTrain, FaClock, FaRoute, FaMapPin, FaMagnifyingGlass, FaIndianRupeeSign } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── Express / Mail / Superfast Trains from Mumbai ─── */
const expressTrains = [
  { id: 'E1', number: '12951', name: 'Mumbai Rajdhani Express', from: 'Mumbai Central', to: 'New Delhi', via: 'Vadodara, Kota', type: 'Rajdhani', distance: '1384 km', duration: '15h 35m', departure: '16:35', arrival: '08:10+1', days: 'Daily', fare: '₹1,470–₹4,275', classes: ['1A', '2A', '3A'], platform: 1, status: 'On Time' },
  { id: 'E2', number: '12952', name: 'New Delhi Rajdhani Express', from: 'New Delhi', to: 'Mumbai Central', via: 'Kota, Vadodara', type: 'Rajdhani', distance: '1384 km', duration: '15h 50m', departure: '16:55', arrival: '08:45+1', days: 'Daily', fare: '₹1,470–₹4,275', classes: ['1A', '2A', '3A'], platform: 2, status: 'On Time' },
  { id: 'E3', number: '12261', name: 'Duronto Express (CST–Howrah)', from: 'CSMT', to: 'Howrah', via: 'Non-stop', type: 'Duronto', distance: '1968 km', duration: '26h 15m', departure: '08:25', arrival: '10:40+1', days: 'Mon, Fri', fare: '₹1,350–₹3,890', classes: ['1A', '2A', '3A', 'SL'], platform: 4, status: 'Delayed 20 min' },
  { id: 'E4', number: '12127', name: 'Pragati Express', from: 'CSMT', to: 'Pune', via: 'Karjat, Lonavala', type: 'Superfast', distance: '192 km', duration: '3h 15m', departure: '06:25', arrival: '09:40', days: 'Daily', fare: '₹155–₹590', classes: ['CC', '2S', 'SL'], platform: 6, status: 'On Time' },
  { id: 'E5', number: '12123', name: 'Deccan Queen Express', from: 'CSMT', to: 'Pune', via: 'Karjat, Lonavala', type: 'Superfast', distance: '192 km', duration: '3h 10m', departure: '17:10', arrival: '20:20', days: 'Daily', fare: '₹165–₹610', classes: ['CC', '2S'], platform: 5, status: 'On Time' },
  { id: 'E6', number: '10103', name: 'Mandovi Express', from: 'CSMT', to: 'Madgaon (Goa)', via: 'Ratnagiri, Kankavli', type: 'Mail/Express', distance: '576 km', duration: '11h 10m', departure: '07:10', arrival: '18:20', days: 'Daily', fare: '₹370–₹1,420', classes: ['2A', '3A', 'SL', '2S'], platform: 3, status: 'On Time' },
  { id: 'E7', number: '11007', name: 'Deccan Express', from: 'CSMT', to: 'Pune', via: 'Karjat, Lonavala', type: 'Mail/Express', distance: '192 km', duration: '3h 40m', departure: '07:15', arrival: '10:55', days: 'Daily', fare: '₹130–₹490', classes: ['2S', 'SL'], platform: 7, status: 'On Time' },
  { id: 'E8', number: '12809', name: 'Mumbai–Howrah Mail', from: 'CSMT', to: 'Howrah', via: 'Nagpur, Bilaspur', type: 'Mail/Express', distance: '1968 km', duration: '31h 40m', departure: '20:15', arrival: '03:55+2', days: 'Daily', fare: '₹600–₹2,850', classes: ['1A', '2A', '3A', 'SL'], platform: 9, status: 'Delayed 45 min' },
  { id: 'E9', number: '12859', name: 'Gitanjali Express', from: 'CSMT', to: 'Howrah', via: 'Nagpur, Bilaspur', type: 'Superfast', distance: '1968 km', duration: '28h 55m', departure: '06:00', arrival: '10:55+1', days: 'Daily', fare: '₹680–₹3,200', classes: ['1A', '2A', '3A', 'SL'], platform: 8, status: 'On Time' },
  { id: 'E10', number: '22209', name: 'Mumbai Duronto (Rajkot)', from: 'Mumbai Central', to: 'Rajkot', via: 'Non-stop', type: 'Duronto', distance: '648 km', duration: '9h 30m', departure: '22:15', arrival: '07:45+1', days: 'Tue, Thu, Sun', fare: '₹550–₹2,100', classes: ['2A', '3A', 'SL'], platform: 3, status: 'On Time' },
  { id: 'E11', number: '12533', name: 'Pushpak Express', from: 'CSMT', to: 'Lucknow', via: 'Nashik, Bhopal', type: 'Superfast', distance: '1360 km', duration: '22h 00m', departure: '20:00', arrival: '18:00+1', days: 'Daily', fare: '₹550–₹2,450', classes: ['2A', '3A', 'SL'], platform: 10, status: 'On Time' },
];

const trainTypes = ['All', 'Rajdhani', 'Duronto', 'Superfast', 'Mail/Express'];

const typeColor = {
  'Rajdhani': 'from-red-500 to-rose-600',
  'Duronto': 'from-blue-500 to-indigo-600',
  'Superfast': 'from-orange-500 to-amber-600',
  'Mail/Express': 'from-gray-500 to-gray-600',
};

const typeText = {
  'Rajdhani': 'text-red-500',
  'Duronto': 'text-blue-500',
  'Superfast': 'text-orange-500',
  'Mail/Express': 'text-gray-500',
};

const statusBadge = (s) =>
  s === 'On Time' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-red-500/20 text-red-500';

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Express() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    return expressTrains.filter(t => {
      const matchSearch = search === '' ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.number.includes(search) ||
        t.to.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter === 'All' || t.type === typeFilter;
      return matchSearch && matchType;
    });
  }, [search, typeFilter]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 shadow-lg">
          <FaTrain className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Express Trains</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Long-distance trains from Mumbai</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Trains/Day', value: '150+', icon: FaTrain, gradient: 'from-orange-500 to-amber-600' },
          { label: 'Destinations', value: '120+', icon: FaMapPin, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Avg Distance', value: '980 km', icon: FaRoute, gradient: 'from-purple-500 to-violet-600' },
          { label: 'On Time', value: '87%', icon: FaClock, gradient: 'from-emerald-500 to-green-600' },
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
            placeholder="Search train name, number, or destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {trainTypes.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                typeFilter === t
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-md'
                  : 'glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Train Cards */}
      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((train, i) => (
            <motion.div
              key={train.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => setExpandedId(expandedId === train.id ? null : train.id)}
              className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark cursor-pointer hover:shadow-glow-red transition-all hover:-translate-y-0.5 overflow-hidden"
            >
              <div className={`h-1 bg-gradient-to-r ${typeColor[train.type]}`} />
              
              <div className="p-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${typeColor[train.type]} flex items-center justify-center shadow-md`}>
                      <FaTrain className="text-white text-lg" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 dark:text-white text-sm">{train.number}</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">|</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{train.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <span>{train.from}</span>
                        <HiOutlineArrowRight />
                        <span>{train.to}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusBadge(train.status)}`}>
                      {train.status}
                    </span>
                    <p className={`text-xs font-medium mt-1 ${typeText[train.type]}`}>{train.type}</p>
                  </div>
                </div>

                {/* Time bar */}
                <div className="flex items-center justify-between mt-3 px-2">
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{train.departure}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{train.from.split(' ')[0]}</p>
                  </div>
                  <div className="flex-1 mx-4 flex flex-col items-center">
                    <span className="text-xs text-gray-500 dark:text-gray-400">{train.duration}</span>
                    <div className="w-full h-0.5 bg-gradient-to-r from-gray-300 dark:from-gray-600 via-orange-400 to-gray-300 dark:to-gray-600 my-1" />
                    <span className="text-xs text-gray-500 dark:text-gray-400">{train.distance}</span>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{train.arrival}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{train.to.split(' ')[0]}</p>
                  </div>
                </div>

                <AnimatePresence>
                  {expandedId === train.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Fare Range</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{train.fare}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Runs On</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{train.days}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Platform</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">#{train.platform}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Classes</p>
                            <div className="flex gap-1 justify-center mt-0.5">
                              {train.classes.map(c => (
                                <span key={c} className="px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-medium">{c}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filtered.length === 0 && (
        <motion.div className="text-center py-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <FaTrain className="text-4xl text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No trains found</p>
        </motion.div>
      )}
    </motion.section>
  );
}

export default Express;
