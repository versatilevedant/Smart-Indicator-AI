import { motion } from 'framer-motion';

/**
 * Glass stat card — reusable across all modules.
 *
 * @param {{ icon: React.ElementType, label: string, value: string|number, color?: string, suffix?: string }} props
 */
function StatCard({ icon: Icon, label, value, color = 'text-neon-red dark:text-neon-pink', suffix = '' }) {
  return (
    <motion.div
      className="relative overflow-hidden rounded-2xl p-4
                 glass-light dark:glass
                 shadow-card-light dark:shadow-card-dark
                 transition-all duration-300 hover:shadow-glow-red hover:-translate-y-0.5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Top glow bar */}
      <span className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-gradient-start/40 to-gradient-end/40" />

      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl
                       bg-gradient-to-br from-gradient-start/20 to-gradient-end/10">
          {Icon && <Icon className={`text-lg ${color}`} />}
        </div>
        <div>
          <div className="text-xl font-bold text-gray-900 dark:text-white leading-none">
            {value}{suffix}
          </div>
          <div className="text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-medium mt-0.5">
            {label}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default StatCard;
