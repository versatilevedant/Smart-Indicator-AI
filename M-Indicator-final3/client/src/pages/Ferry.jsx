import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaShip, FaClock, FaRoute, FaWater, FaAnchor, FaIndianRupeeSign } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── Mumbai Ferry / Water Transport Data ─── */
const ferryRoutes = [
  {
    id: 'F1', name: 'Gateway–Alibaug', from: 'Gateway of India', to: 'Mandwa (Alibaug)',
    operator: 'M2M Ferries', type: 'Catamaran', duration: '50 min', distance: '18 km',
    fare: '₹165–₹230', departures: ['06:30', '07:30', '09:00', '11:00', '14:00', '16:00', '18:00'],
    capacity: 200, status: 'Running', amenities: ['AC', 'Cafeteria', 'WiFi'],
  },
  {
    id: 'F2', name: 'Gateway–Elephanta', from: 'Gateway of India', to: 'Elephanta Island',
    operator: 'MTDC Boats', type: 'Tourist Boat', duration: '60 min', distance: '11 km',
    fare: '₹130–₹200', departures: ['09:00', '09:30', '10:00', '10:30', '11:00', '12:00'],
    capacity: 120, status: 'Running', amenities: ['Open Deck', 'Guide'],
  },
  {
    id: 'F3', name: 'Belapur–Ferry Wharf', from: 'Belapur Jetty', to: 'Ferry Wharf (Bhaucha Dhakka)',
    operator: 'Navi Mumbai RoRo', type: 'Catamaran', duration: '35 min', distance: '14 km',
    fare: '₹75–₹120', departures: ['07:00', '08:00', '09:30', '13:00', '17:00', '18:30'],
    capacity: 150, status: 'Running', amenities: ['AC', 'Washroom'],
  },
  {
    id: 'F4', name: 'Nerul–Gateway', from: 'Nerul Jetty', to: 'Gateway of India',
    operator: 'NMMC Ferries', type: 'Ro-Ro', duration: '45 min', distance: '15 km',
    fare: '₹100–₹150', departures: ['06:45', '08:15', '10:00', '15:00', '17:30'],
    capacity: 180, status: 'Running', amenities: ['Vehicle Carry', 'Open Deck'],
  },
  {
    id: 'F5', name: 'Vashi–Mora', from: 'Vashi Jetty', to: 'Mora Jetty',
    operator: 'Local Ferries', type: 'Launch', duration: '25 min', distance: '8 km',
    fare: '₹30–₹50', departures: ['06:00', '07:00', '08:00', '17:00', '18:00', '19:00'],
    capacity: 80, status: 'Running', amenities: ['Open Deck'],
  },
  {
    id: 'F6', name: 'Gateway–Rewas', from: 'Gateway of India', to: 'Rewas Jetty',
    operator: 'M2M Ferries', type: 'Catamaran', duration: '55 min', distance: '20 km',
    fare: '₹180–₹250', departures: ['07:00', '10:00', '14:00', '17:30'],
    capacity: 200, status: 'Seasonal', amenities: ['AC', 'Cafeteria', 'WiFi'],
  },
  {
    id: 'F7', name: 'Marve–Essel World', from: 'Marve Beach', to: 'Essel World Jetty',
    operator: 'Essel World', type: 'Speedboat', duration: '10 min', distance: '2 km',
    fare: '₹70', departures: ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '15:00', '16:00'],
    capacity: 40, status: 'Running', amenities: ['Life Jacket'],
  },
];

const typeFilters = ['All', 'Catamaran', 'Tourist Boat', 'Ro-Ro', 'Launch', 'Speedboat'];

const statusBadge = (s) => {
  if (s === 'Running') return 'bg-emerald-500/20 text-emerald-500';
  if (s === 'Seasonal') return 'bg-amber-500/20 text-amber-500';
  return 'bg-red-500/20 text-red-500';
};

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Ferry() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    return ferryRoutes.filter(r => {
      const matchSearch = search === '' ||
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.from.toLowerCase().includes(search.toLowerCase()) ||
        r.to.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter === 'All' || r.type === typeFilter;
      return matchSearch && matchType;
    });
  }, [search, typeFilter]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 shadow-lg">
          <FaShip className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Mumbai Ferry</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Water transport & harbour crossings</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Routes', value: '7', icon: FaRoute, gradient: 'from-teal-500 to-emerald-600' },
          { label: 'Daily Sailings', value: '40+', icon: FaShip, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Operators', value: '5', icon: FaAnchor, gradient: 'from-purple-500 to-violet-600' },
          { label: 'Avg Fare', value: '₹120', icon: FaIndianRupeeSign, gradient: 'from-amber-500 to-orange-600' },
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
          <FaWater className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
          <input
            type="text"
            placeholder="Search routes or jetties..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {typeFilters.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                typeFilter === t
                  ? 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md'
                  : 'glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Ferry Route Cards */}
      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((ferry, i) => (
            <motion.div
              key={ferry.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => setExpandedId(expandedId === ferry.id ? null : ferry.id)}
              className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark cursor-pointer hover:shadow-glow-red transition-all hover:-translate-y-0.5 overflow-hidden"
            >
              {/* Teal top strip */}
              <div className="h-1 bg-gradient-to-r from-teal-500 to-emerald-600" />
              
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-md">
                      <FaShip className="text-white text-lg" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{ferry.name}</h3>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <span>{ferry.from}</span>
                        <HiOutlineArrowRight />
                        <span>{ferry.to}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusBadge(ferry.status)}`}>
                      {ferry.status}
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{ferry.duration} · {ferry.distance}</p>
                  </div>
                </div>

                {/* Expanded */}
                <AnimatePresence>
                  {expandedId === ferry.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                        {/* Info Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Operator</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{ferry.operator}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Type</p>
                            <p className="text-sm font-bold text-teal-500">{ferry.type}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Fare</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{ferry.fare}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Capacity</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{ferry.capacity} pax</p>
                          </div>
                        </div>

                        {/* Sailing Times */}
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Departure Times</p>
                          <div className="flex flex-wrap gap-2">
                            {ferry.departures.map((t, ti) => (
                              <span key={ti} className="px-3 py-1 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 text-xs font-medium">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Amenities */}
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Amenities</p>
                          <div className="flex flex-wrap gap-2">
                            {ferry.amenities.map((a, ai) => (
                              <span key={ai} className="px-3 py-1 rounded-lg bg-white/10 text-gray-600 dark:text-gray-300 text-xs font-medium border border-white/10">
                                {a}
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
    </motion.section>
  );
}

export default Ferry;
