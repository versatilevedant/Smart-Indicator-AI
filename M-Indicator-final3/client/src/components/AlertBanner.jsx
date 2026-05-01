import { motion, AnimatePresence } from 'framer-motion';
import { FaBolt } from 'react-icons/fa6';

/**
 * Real-time alert banner that animates in/out.
 * Displays delay events, crowd spikes, route switches.
 */
export default function AlertBanner({ alerts = [] }) {
  const latest = alerts[alerts.length - 1];

  return (
    <AnimatePresence mode="wait">
      {latest && (
        <motion.div
          key={latest.id ?? latest.message}
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-800 dark:text-amber-300"
        >
          <FaBolt className="shrink-0 text-amber-500" />
          <span>{latest.message}</span>
          {latest.action && (
            <span className="ml-auto text-xs font-semibold text-amber-600 dark:text-amber-400">
              {latest.action}
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
