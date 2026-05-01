import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBus, FaClock, FaRoute, FaMapPin, FaMagnifyingGlass, FaIndianRupeeSign } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── MSRTC (Maharashtra State Road Transport Corporation) Data ─── */
const msrtcRoutes = [
  { id: 'M1', number: 'ST-101', from: 'Mumbai (Dadar)', to: 'Pune (Swargate)', via: 'Lonavala, Khandala', type: 'Shivneri (AC)', distance: '150 km', duration: '3h 30m', fare: '₹480–₹550', departures: ['05:30', '06:30', '07:30', '08:30', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'], frequency: 'Every 1 hr', seats: 43 },
  { id: 'M2', number: 'ST-205', from: 'Mumbai (Borivali)', to: 'Nashik (CBS)', via: 'Thane, Igatpuri', type: 'Shivneri (AC)', distance: '167 km', duration: '3h 45m', fare: '₹520–₹600', departures: ['06:00', '08:00', '10:00', '14:00', '16:00', '20:00'], frequency: 'Every 2 hr', seats: 43 },
  { id: 'M3', number: 'ST-310', from: 'Mumbai (CSMT)', to: 'Kolhapur', via: 'Satara, Karad', type: 'Shivshahi (Semi-Luxury)', distance: '396 km', duration: '7h 30m', fare: '₹700–₹850', departures: ['06:00', '10:00', '14:30', '21:00', '22:30'], frequency: '5 daily', seats: 48 },
  { id: 'M4', number: 'ST-415', from: 'Mumbai (Parel)', to: 'Aurangabad', via: 'Ahmednagar', type: 'Shivshahi (Semi-Luxury)', distance: '331 km', duration: '6h 00m', fare: '₹620–₹750', departures: ['06:30', '09:00', '13:00', '17:00', '22:00'], frequency: '5 daily', seats: 48 },
  { id: 'M5', number: 'ST-502', from: 'Mumbai (Thane)', to: 'Shirdi', via: 'Sinnar', type: 'Shivneri (AC)', distance: '240 km', duration: '5h 00m', fare: '₹560–₹650', departures: ['04:30', '05:30', '07:00', '09:00', '11:00', '15:00', '21:00'], frequency: 'Every 2 hr', seats: 43 },
  { id: 'M6', number: 'ST-605', from: 'Mumbai (Dadar)', to: 'Goa (Panaji)', via: 'Ratnagiri, Sawantwadi', type: 'Ashwamedh (Sleeper)', distance: '597 km', duration: '11h 00m', fare: '₹1100–₹1400', departures: ['17:00', '19:00', '21:00'], frequency: '3 daily', seats: 36 },
  { id: 'M7', number: 'ST-710', from: 'Mumbai (Vashi)', to: 'Mahabaleshwar', via: 'Panchgani', type: 'Ordinary', distance: '260 km', duration: '5h 30m', fare: '₹350–₹420', departures: ['06:00', '08:30', '13:00'], frequency: '3 daily', seats: 52 },
  { id: 'M8', number: 'ST-820', from: 'Mumbai (Borivali)', to: 'Ratnagiri', via: 'Chiplun', type: 'Shivshahi (Semi-Luxury)', distance: '330 km', duration: '7h 00m', fare: '₹580–₹700', departures: ['06:00', '10:00', '17:00', '22:00'], frequency: '4 daily', seats: 48 },
  { id: 'M9', number: 'ST-915', from: 'Mumbai (Dadar)', to: 'Nagpur', via: 'Amravati', type: 'Ashwamedh (Sleeper)', distance: '840 km', duration: '14h 00m', fare: '₹1400–₹1800', departures: ['15:00', '17:00', '19:00'], frequency: '3 daily', seats: 36 },
  { id: 'M10', number: 'ST-118', from: 'Mumbai (Thane)', to: 'Alibaug', via: 'Pen', type: 'Ordinary', distance: '95 km', duration: '2h 30m', fare: '₹180–₹220', departures: ['06:00', '07:30', '09:00', '11:00', '14:00', '16:30', '18:00', '20:00'], frequency: 'Every 1.5 hr', seats: 52 },
];

const busTypes = ['All', 'Shivneri (AC)', 'Shivshahi (Semi-Luxury)', 'Ashwamedh (Sleeper)', 'Ordinary'];

const typeColor = {
  'Shivneri (AC)': 'from-blue-500 to-cyan-500',
  'Shivshahi (Semi-Luxury)': 'from-purple-500 to-violet-600',
  'Ashwamedh (Sleeper)': 'from-indigo-500 to-blue-600',
  'Ordinary': 'from-gray-500 to-gray-600',
};

const typeText = {
  'Shivneri (AC)': 'text-blue-500',
  'Shivshahi (Semi-Luxury)': 'text-purple-500',
  'Ashwamedh (Sleeper)': 'text-indigo-500',
  'Ordinary': 'text-gray-500',
};

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function MSRTC() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    return msrtcRoutes.filter(r => {
      const matchSearch = search === '' ||
        r.from.toLowerCase().includes(search.toLowerCase()) ||
        r.to.toLowerCase().includes(search.toLowerCase()) ||
        r.via.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter === 'All' || r.type === typeFilter;
      return matchSearch && matchType;
    });
  }, [search, typeFilter]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 shadow-lg">
          <FaBus className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">MSRTC</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Maharashtra State Road Transport — Long Distance</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Routes', value: '16,000+', icon: FaRoute, gradient: 'from-purple-500 to-violet-600' },
          { label: 'Fleet Size', value: '18,000+', icon: FaBus, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Bus Stands', value: '550+', icon: FaMapPin, gradient: 'from-emerald-500 to-green-600' },
          { label: 'Avg Fare/km', value: '₹1.5', icon: FaIndianRupeeSign, gradient: 'from-amber-500 to-orange-600' },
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
      <div className="flex flex-col gap-3 mb-6">
        <div className="relative">
          <FaMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
          <input
            type="text"
            placeholder="Search destination or route..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {busTypes.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                typeFilter === t
                  ? 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-md'
                  : 'glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Route Cards */}
      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((route, i) => (
            <motion.div
              key={route.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => setExpandedId(expandedId === route.id ? null : route.id)}
              className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark cursor-pointer hover:shadow-glow-red transition-all hover:-translate-y-0.5 overflow-hidden"
            >
              <div className={`h-1 bg-gradient-to-r ${typeColor[route.type] || 'from-gray-500 to-gray-600'}`} />
              
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${typeColor[route.type] || 'from-gray-500 to-gray-600'} flex items-center justify-center shadow-md`}>
                      <FaBus className="text-white text-lg" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 dark:text-white text-sm">{route.from}</span>
                        <HiOutlineArrowRight className="text-gray-400 text-xs" />
                        <span className="font-semibold text-gray-900 dark:text-white text-sm">{route.to}</span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">via {route.via} · {route.distance}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium ${typeText[route.type]}`}>{route.type}</span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{route.duration}</p>
                  </div>
                </div>

                <AnimatePresence>
                  {expandedId === route.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Fare</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{route.fare}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Frequency</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{route.frequency}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Bus No</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{route.number}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Seats</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{route.seats}</p>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Departure Times</p>
                          <div className="flex flex-wrap gap-2">
                            {route.departures.map((t, ti) => (
                              <span key={ti} className="px-3 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-medium">
                                {t}
                              </span>
                            ))}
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
          <FaBus className="text-4xl text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No routes found</p>
        </motion.div>
      )}
    </motion.section>
  );
}

export default MSRTC;
