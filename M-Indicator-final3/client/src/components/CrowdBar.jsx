import { motion } from 'framer-motion';
import { crowdLevel } from '../services/crowdService';

/**
 * Animated progress bar with crowd-level colour coding.
 * Reusable for Train / Bus / Metro.
 *
 * @param {{ value: number, label?: string, height?: string, showPct?: boolean }} props
 */
function CrowdBar({ value, label, height = 'h-3', showPct = true }) {
  const level = crowdLevel(value);

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{label}</span>
          {showPct && (
            <span className={`text-xs font-bold ${level.text}`}>{value}%</span>
          )}
        </div>
      )}
      <div className={`w-full ${height} rounded-full bg-gray-200 dark:bg-navy-700 overflow-hidden`}>
        <motion.div
          className={`${height} rounded-full ${level.bg}`}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

export default CrowdBar;
