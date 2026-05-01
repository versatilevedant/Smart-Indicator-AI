import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTrainTram, FaClock, FaRoute, FaMapPin, FaMagnifyingGlass } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── Mumbai Metro Lines Data ─── */
const metroLines = [
  {
    id: 'L1',
    name: 'Line 1 (Blue)',
    color: 'from-blue-500 to-cyan-500',
    colorHex: '#3b82f6',
    from: 'Versova',
    to: 'Ghatkopar',
    distance: '11.4 km',
    travelTime: '21 min',
    stations: ['Versova', 'D N Nagar', 'Azad Nagar', 'Andheri', 'Western Express Highway', 'Chakala', 'Airport Road', 'Marol Naka', 'Saki Naka', 'Asalpha', 'Jagruti Nagar', 'Ghatkopar'],
    freq: '4-8 min',
    firstTrain: '05:10',
    lastTrain: '23:50',
    fare: '₹10–₹40',
    status: 'Operational',
  },
  {
    id: 'L2A',
    name: 'Line 2A (Yellow)',
    color: 'from-yellow-400 to-amber-500',
    colorHex: '#eab308',
    from: 'Dahisar East',
    to: 'Andheri West',
    distance: '18.6 km',
    travelTime: '28 min',
    stations: ['Dahisar East', 'Anand Nagar', 'Kandarpada', 'Mandapeshwar', 'Eksar', 'Borivali West', 'Magathane', 'Poisar', 'Akurli', 'Kurar', 'Dattapada', 'Kandivli West', 'Dahanukarwadi', 'Valnai', 'Malad West', 'Marve Road', 'Andheri West'],
    freq: '5-10 min',
    firstTrain: '05:30',
    lastTrain: '23:00',
    fare: '₹10–₹50',
    status: 'Operational',
  },
  {
    id: 'L2B',
    name: 'Line 2B (Yellow)',
    color: 'from-yellow-400 to-amber-500',
    colorHex: '#eab308',
    from: 'Andheri West',
    to: 'Mandale',
    distance: '23.6 km',
    travelTime: '35 min',
    stations: ['Andheri West', 'Jogeshwari (Vikhroli Link Road)', 'Ram Mandir', 'MMRDA Ground', 'Aarey Colony', 'Goregaon East', 'NESCO Centre', 'Dahisar Check Naka', 'Mandapeshwar (East)', 'Mandale'],
    freq: '6-12 min',
    firstTrain: '06:00',
    lastTrain: '22:30',
    fare: '₹10–₹60',
    status: 'Under Construction',
  },
  {
    id: 'L3',
    name: 'Line 3 (Aqua)',
    color: 'from-teal-400 to-cyan-500',
    colorHex: '#14b8a6',
    from: 'Cuffe Parade',
    to: 'SEEPZ',
    distance: '33.5 km',
    travelTime: '48 min',
    stations: ['Cuffe Parade', 'Vidhan Bhavan', 'Churchgate', 'Hutatma Chowk', 'CST', 'Kalbadevi', 'Girgaon', 'Grant Road', 'Mahalaxmi', 'Science Museum', 'Acharya Atre Chowk', 'Worli', 'Siddhivinayak', 'Dadar', 'Shitladevi', 'Dharavi', 'BKC', 'Vidyanagari', 'Santa Cruz', 'Domestic Airport', 'Sahar Road', 'International Airport', 'Marol Naka', 'MIDC', 'SEEPZ'],
    freq: '3-6 min',
    firstTrain: '05:00',
    lastTrain: '00:00',
    fare: '₹10–₹70',
    status: 'Under Construction',
  },
  {
    id: 'L7',
    name: 'Line 7 (Red)',
    color: 'from-red-500 to-rose-600',
    colorHex: '#ef4444',
    from: 'Dahisar East',
    to: 'Andheri East',
    distance: '16.5 km',
    travelTime: '25 min',
    stations: ['Dahisar East', 'Ovaripada', 'Rashtriya Udyan', 'National Park', 'Devipada', 'Magathane', 'Poisar', 'Akurli Road', 'Kurar', 'Dattapada Road', 'Aarey', 'JVLR', 'Jogeshwari East', 'Andheri East'],
    freq: '5-10 min',
    firstTrain: '05:30',
    lastTrain: '23:00',
    fare: '₹10–₹50',
    status: 'Operational',
  },
];

const filterOptions = ['All', 'Operational', 'Under Construction'];

const statusBadge = (s) => s === 'Operational'
  ? 'bg-emerald-500/20 text-emerald-500'
  : 'bg-amber-500/20 text-amber-500';

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Metro() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [expandedLine, setExpandedLine] = useState(null);

  const filtered = useMemo(() => {
    return metroLines.filter(l => {
      const matchSearch = search === '' ||
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        l.stations.some(s => s.toLowerCase().includes(search.toLowerCase()));
      const matchStatus = statusFilter === 'All' || l.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [search, statusFilter]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-fuchsia-600 shadow-lg">
          <FaTrainTram className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Mumbai Metro</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Rapid transit network — {metroLines.length} lines</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Lines', value: '5', icon: FaRoute, gradient: 'from-pink-500 to-fuchsia-600' },
          { label: 'Stations', value: '76', icon: FaMapPin, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Total Length', value: '103 km', icon: FaTrainTram, gradient: 'from-purple-500 to-violet-600' },
          { label: 'Peak Freq', value: '3-4 min', icon: FaClock, gradient: 'from-amber-500 to-orange-600' },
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
            placeholder="Search station or line..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-light dark:glass border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/40"
          />
        </div>
        <div className="flex gap-2">
          {filterOptions.map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                statusFilter === f
                  ? 'bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white shadow-md'
                  : 'glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Metro Lines */}
      <div className="space-y-4">
        <AnimatePresence>
          {filtered.map((line, i) => (
            <motion.div
              key={line.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setExpandedLine(expandedLine === line.id ? null : line.id)}
              className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark cursor-pointer hover:shadow-glow-red transition-all hover:-translate-y-0.5 overflow-hidden"
            >
              {/* Color strip */}
              <div className={`h-1.5 bg-gradient-to-r ${line.color}`} />
              
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${line.color} flex items-center justify-center shadow-md`}>
                      <FaTrainTram className="text-white text-lg" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{line.name}</h3>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <span>{line.from}</span>
                        <HiOutlineArrowRight />
                        <span>{line.to}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusBadge(line.status)}`}>
                      {line.status}
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{line.distance} · {line.travelTime}</p>
                  </div>
                </div>

                {/* Expanded: Station Map */}
                <AnimatePresence>
                  {expandedLine === line.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-white/10">
                        {/* Info Row */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Frequency</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{line.freq}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Fare</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{line.fare}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">First Train</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{line.firstTrain}</p>
                          </div>
                          <div className="text-center p-2 rounded-xl bg-gray-100/50 dark:bg-white/5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Last Train</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{line.lastTrain}</p>
                          </div>
                        </div>

                        {/* Station List */}
                        <div className="relative pl-6">
                          <div className={`absolute left-[11px] top-2 bottom-2 w-0.5 bg-gradient-to-b ${line.color}`} />
                          {line.stations.map((station, si) => (
                            <div key={si} className="flex items-center gap-3 py-1.5 relative">
                              <div className={`absolute left-[-13px] w-3 h-3 rounded-full bg-gradient-to-br ${line.color} ring-2 ring-white dark:ring-gray-900 shadow-sm`} />
                              <span className={`text-sm ${si === 0 || si === line.stations.length - 1 ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}>
                                {station}
                              </span>
                              {si === 0 && <span className="text-xs text-emerald-500 font-medium">Start</span>}
                              {si === line.stations.length - 1 && <span className="text-xs text-red-500 font-medium">End</span>}
                            </div>
                          ))}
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

export default Metro;
