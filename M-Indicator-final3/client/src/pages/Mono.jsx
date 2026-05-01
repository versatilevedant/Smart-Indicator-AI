import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTrainSubway, FaClock, FaRoute, FaMapPin, FaIndianRupeeSign, FaChevronDown } from 'react-icons/fa6';
import { HiOutlineArrowRight } from 'react-icons/hi2';

/* ─── Mumbai Monorail Data ─── */
const monoLines = [
  {
    id: 'MR1',
    name: 'Line 1',
    color: 'from-rose-500 to-red-600',
    from: 'Chembur',
    to: 'Sant Gadge Maharaj Chowk',
    distance: '19.54 km',
    travelTime: '42 min',
    stations: [
      { name: 'Chembur', landmark: 'Near Chembur Station' },
      { name: 'Fertilizer Township', landmark: 'RCF Colony' },
      { name: 'VNP & RC Marg', landmark: 'Vikhroli' },
      { name: 'Bhakti Park', landmark: 'Wadala East' },
      { name: 'Mysore Colony', landmark: 'Near Wadala' },
      { name: 'Bharat Petroleum', landmark: 'Wadala' },
      { name: 'Wadala Bridge', landmark: 'Wadala Junction' },
      { name: 'Acharya Atre Nagar', landmark: 'Wadala West' },
      { name: 'Antop Hill', landmark: 'Antop Hill' },
      { name: 'Wadala (Dadar)', landmark: 'Near Dadar East' },
      { name: 'GTB Nagar', landmark: 'Near Dadar' },
      { name: 'Mint Colony', landmark: 'Mazgaon' },
      { name: 'Lower Parel', landmark: 'Phoenix Mall' },
      { name: 'Chinchpokli', landmark: 'Near Curry Road' },
      { name: 'Jacques Garden', landmark: 'Near Byculla' },
      { name: 'Sant Gadge Maharaj Chowk', landmark: 'Jacob Circle' },
    ],
    freq: '7-12 min',
    firstTrain: '06:00',
    lastTrain: '22:00',
    fare: '₹3–₹12',
    status: 'Operational',
    coaches: 4,
    capacity: '568 per train',
    dailyRiders: '15,000+',
  },
];

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Mono() {
  const [expandedLine, setExpandedLine] = useState('MR1');
  const line = monoLines[0];

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 shadow-lg">
          <FaTrainSubway className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Mumbai Monorail</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">India's first commercial monorail</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Stations', value: '16', icon: FaMapPin, gradient: 'from-rose-500 to-red-600' },
          { label: 'Length', value: '19.54 km', icon: FaRoute, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Frequency', value: '7-12 min', icon: FaClock, gradient: 'from-purple-500 to-violet-600' },
          { label: 'Min Fare', value: '₹3', icon: FaIndianRupeeSign, gradient: 'from-emerald-500 to-green-600' },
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

      {/* Line Card */}
      <motion.div
        className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark overflow-hidden mb-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="h-1.5 bg-gradient-to-r from-rose-500 to-red-600" />
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center shadow-md">
                <FaTrainSubway className="text-white text-lg" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">{line.name}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  <span>{line.from}</span>
                  <HiOutlineArrowRight />
                  <span>{line.to}</span>
                </div>
              </div>
            </div>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500">
              {line.status}
            </span>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Distance', value: line.distance },
              { label: 'Travel Time', value: line.travelTime },
              { label: 'Fare Range', value: line.fare },
              { label: 'Coaches', value: `${line.coaches} per train` },
              { label: 'First Train', value: line.firstTrain },
              { label: 'Last Train', value: line.lastTrain },
              { label: 'Capacity', value: line.capacity },
              { label: 'Daily Riders', value: line.dailyRiders },
            ].map(info => (
              <div key={info.label} className="text-center p-2.5 rounded-xl bg-gray-100/50 dark:bg-white/5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{info.label}</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">{info.value}</p>
              </div>
            ))}
          </div>

          {/* Station Map */}
          <div
            onClick={() => setExpandedLine(expandedLine === line.id ? null : line.id)}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Station Map ({line.stations.length} stations)
              </p>
              <motion.span
                animate={{ rotate: expandedLine === line.id ? 180 : 0 }}
                className="text-gray-400 text-sm"
              >
                <FaChevronDown />
              </motion.span>
            </div>

            <AnimatePresence>
              {expandedLine === line.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="relative pl-6">
                    <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-rose-500 to-red-600" />
                    {line.stations.map((station, si) => (
                      <div key={si} className="flex items-center gap-3 py-2 relative">
                        <div className="absolute left-[-13px] w-3.5 h-3.5 rounded-full bg-gradient-to-br from-rose-500 to-red-600 ring-2 ring-white dark:ring-gray-900 shadow-sm" />
                        <div>
                          <span className={`text-sm ${si === 0 || si === line.stations.length - 1 ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}>
                            {station.name}
                          </span>
                          <span className="text-xs text-gray-400 ml-2">{station.landmark}</span>
                        </div>
                        {si === 0 && <span className="text-xs text-emerald-500 font-medium ml-auto">Start</span>}
                        {si === line.stations.length - 1 && <span className="text-xs text-red-500 font-medium ml-auto">End</span>}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Info Banner */}
      <motion.div
        className="glass-light dark:glass rounded-2xl p-4 shadow-card-light dark:shadow-card-dark"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">About Mumbai Monorail</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          Mumbai Monorail is India's first commercial monorail system, operated by MMRDA. 
          It runs elevated along the eastern suburbs from Chembur to Sant Gadge Maharaj Chowk (Jacob Circle). 
          The system uses Scomi SUTRA straddle-beam monorail technology with 4-coach trains. 
          It serves as a feeder to the Western and Central suburban railway lines.
        </p>
      </motion.div>
    </motion.section>
  );
}

export default Mono;
