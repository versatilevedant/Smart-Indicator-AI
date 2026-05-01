import { motion } from 'framer-motion';
import { FaCircleCheck, FaTriangleExclamation, FaCircleXmark } from 'react-icons/fa6';

const ICONS = {
  safe: FaCircleCheck,
  risky: FaTriangleExclamation,
  'must-board': FaCircleXmark,
};

/**
 * "Can I miss this train?" decision card.
 * Shows a colour-coded recommendation based on buffer analysis.
 */
export default function DecisionCard({ decision }) {
  if (!decision) return null;

  const { verdict, label, color, bufferMins } = decision;
  const Icon = ICONS[verdict] || FaCircleCheck;

  const bgMap = {
    safe: 'from-green-500/20 to-green-400/5 border-green-500/40',
    risky: 'from-amber-500/20 to-amber-400/5 border-amber-500/40',
    'must-board': 'from-red-500/20 to-red-400/5 border-red-500/40',
  };

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`rounded-2xl border bg-gradient-to-br p-4 ${bgMap[verdict] || bgMap.safe}`}
    >
      <div className="flex items-center gap-3">
        <Icon className="text-2xl" style={{ color }} />
        <div>
          <p className="font-bold text-gray-900 dark:text-white">{label}</p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Buffer: <span className="font-semibold">{bufferMins} min</span>
          </p>
        </div>
      </div>

      {verdict === 'safe' && (
        <p className="mt-2 text-xs text-green-700 dark:text-green-400">
          You have enough time. No rush — grab a chai!
        </p>
      )}
      {verdict === 'risky' && (
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Tight window. Head to the platform now.
        </p>
      )}
      {verdict === 'must-board' && (
        <p className="mt-2 text-xs text-red-700 dark:text-red-400">
          You can't skip this one. Board immediately!
        </p>
      )}
    </motion.div>
  );
}
