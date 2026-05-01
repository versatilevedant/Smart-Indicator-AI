import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

/**
 * Premium floating glass tile with 3D tilt, gradient glow border,
 * neon icon, and shimmer streak.
 *
 * @param {{ card: { title, icon, path, gradient, neon }, index: number, large?: boolean }} props
 */
function GlassTile({ card, index, large = false }) {
  const Icon = card.icon;

  return (
    <motion.div
      className="perspective-container"
      initial={{ opacity: 0, y: 40, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        delay: 0.15 + index * 0.07,
        type: 'spring',
        damping: 22,
        stiffness: 90,
      }}
    >
      <Link
        to={card.path}
        className={`group relative flex overflow-hidden card-streak
                    ${large
                      ? 'flex-row items-center gap-5 p-7 md:p-8'
                      : 'flex-col items-center gap-3 p-5 md:p-6'
                    }
                    rounded-3xl
                    glass-light dark:glass
                    shadow-card-light dark:shadow-card-dark
                    transition-all duration-300
                    hover:shadow-glow-red hover:-translate-y-1`}
      >
        {/* Gradient border highlight (top) */}
        <span className={`absolute top-0 left-0 h-[2px] w-full bg-gradient-to-r ${card.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

        {/* Background gradient tint on hover */}
        <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-0 group-hover:opacity-[0.06] transition-opacity duration-500 rounded-3xl`} />

        {/* Neon icon circle */}
        <motion.div
          className={`relative z-10 flex items-center justify-center shrink-0
                     ${large ? 'w-16 h-16 md:w-20 md:h-20' : 'w-14 h-14'}
                     rounded-2xl bg-gradient-to-br ${card.gradient}
                     shadow-lg ring-1 ring-white/10`}
          whileHover={{ rotate: 5, scale: 1.12 }}
          transition={{ type: 'spring', stiffness: 280, damping: 18 }}
        >
          <Icon className={`${large ? 'text-2xl md:text-3xl' : 'text-xl'} text-white drop-shadow-lg`} />

          {/* Soft inner glow */}
          <div className="absolute inset-0 rounded-2xl bg-white/10 blur-sm opacity-60" />

          {/* Pulse ring on hover */}
          <motion.div
            className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${card.gradient}`}
            initial={{ scale: 1, opacity: 0 }}
            whileHover={{
              scale: [1, 1.4],
              opacity: [0.3, 0],
            }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
        </motion.div>

        {/* Text content */}
        <div className={`relative z-10 ${large ? 'text-left' : 'text-center'}`}>
          <span className={`font-semibold ${large ? 'text-base md:text-lg' : 'text-sm'}
                           text-gray-800 dark:text-white group-hover:text-gradient transition-all duration-300`}>
            {card.title}
          </span>
          {large && card.subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-light">
              {card.subtitle}
            </p>
          )}
        </div>

        {/* Glow under card on hover (dark mode) */}
        <div className={`absolute -bottom-4 left-1/2 -translate-x-1/2 w-3/4 h-8 rounded-full
                        bg-gradient-to-r ${card.gradient} blur-2xl
                        opacity-0 group-hover:opacity-20 transition-opacity duration-500`} />
      </Link>
    </motion.div>
  );
}

export default GlassTile;
