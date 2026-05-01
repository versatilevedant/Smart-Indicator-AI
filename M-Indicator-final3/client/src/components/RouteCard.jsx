import { motion } from 'framer-motion';
import { HiOutlineClock, HiOutlineSignal, HiOutlineUserGroup } from 'react-icons/hi2';
import { FaTrain } from 'react-icons/fa6';
import CrowdBar from './CrowdBar';

/**
 * Route suggestion card used by AI Travel Companion.
 * Shows ETA, delay risk, crowd, score, and recommendation tag.
 *
 * @param {{ route: Object, index: number }} props
 */
function RouteCard({ route, index }) {
  const r = route;
  return (
    <motion.div
      className="relative overflow-hidden rounded-2xl p-5
                 glass-light dark:glass
                 shadow-card-light dark:shadow-card-dark
                 transition-all duration-300 hover:shadow-glow-red hover:-translate-y-0.5"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Top accent bar */}
      <span className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-gradient-start/50 to-gradient-end/50" />

      {/* Header row */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-gradient-start to-gradient-end">
            <FaTrain className="text-sm text-white" />
          </div>
          <div>
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {r.trainNo ? `#${r.trainNo}` : ''} {r.type} Train
            </span>
            <div className="text-[10px] text-gray-500 dark:text-gray-400">
              {r.line ? `${r.line} · ` : ''}Platform {r.platform}
              {r.direction ? ` · ${r.direction}` : ''}
            </div>
          </div>
        </div>
        {/* Recommendation badge */}
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${r.rec.color} ${r.rec.bg}`}>
          {r.rec.tag}
        </span>
      </div>

      {/* Time row */}
      <div className="grid grid-cols-3 gap-3 mb-3 text-center">
        <div>
          <div className="text-xl font-extrabold text-gray-900 dark:text-white">{r.departTime}</div>
          <div className="text-[10px] font-semibold text-green-500 truncate">{r.from}</div>
          <div className="text-[9px] uppercase tracking-wider text-gray-400">Board here</div>
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="text-xs font-semibold text-gradient">{r.travelMins} min</div>
          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-gradient-start/40 to-transparent my-1" />
          <HiOutlineClock className="text-gray-400 text-xs" />
        </div>
        <div>
          <div className="text-xl font-extrabold text-gray-900 dark:text-white">{r.arrivalTime}</div>
          <div className="text-[10px] font-semibold text-red-400 truncate">{r.to}</div>
          <div className="text-[9px] uppercase tracking-wider text-gray-400">Arrive</div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="flex items-center gap-1.5 text-xs">
          <HiOutlineSignal className="text-orange-500" />
          <span className="text-gray-600 dark:text-gray-300">
            Delay: <b className="text-orange-500">{r.delayRisk}%</b>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <HiOutlineUserGroup className="text-blue-500" />
          <span className="text-gray-600 dark:text-gray-300">
            Crowd: <b className="text-blue-500">{r.crowd}%</b>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <FaTrain className="text-gradient-start shrink-0" />
          <span className="text-gray-600 dark:text-gray-300 truncate">
            <b>{r.direction === 'UP' ? '↑ UP' : r.direction === 'DOWN' ? '↓ DN' : r.direction ?? '-'}</b>
          </span>
        </div>
      </div>

      {/* Crowd bar */}
      <CrowdBar value={r.crowd} height="h-2" />
    </motion.div>
  );
}

export default RouteCard;
