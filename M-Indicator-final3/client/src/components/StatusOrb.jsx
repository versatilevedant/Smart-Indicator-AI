import { motion } from 'framer-motion';

/**
 * Animated circular live-status orb with pulsing rings
 * and rotating stats.
 */
function StatusOrb() {
  const stats = [
    { label: 'Active Users', value: '12,847' },
    { label: 'Avg Crowd', value: '62%' },
    { label: 'Delay Index', value: '0.3' },
  ];

  return (
    <div className="relative flex items-center justify-center w-48 h-48 md:w-56 md:h-56">
      {/* Outer pulsing rings */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute inset-0 rounded-full border border-neon-red/20"
          animate={{
            scale: [1, 1.25 + i * 0.1, 1],
            opacity: [0.3, 0, 0.3],
          }}
          transition={{
            duration: 3,
            delay: i * 0.6,
            repeat: Infinity,
            ease: 'easeOut',
          }}
        />
      ))}

      {/* Core orb */}
      <motion.div
        className="relative z-10 flex flex-col items-center justify-center
                   w-36 h-36 md:w-44 md:h-44 rounded-full
                   bg-gradient-to-br from-gradient-start/30 via-gradient-end/20 to-white/60
                   dark:to-transparent
                   border border-gray-200/60 dark:border-white/10 shadow-glow-red"
        animate={{ scale: [1, 1.04, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Inner glow */}
        <div className="absolute inset-2 rounded-full bg-gradient-to-br from-neon-red/10 to-transparent blur-md" />

        {/* Stats display */}
        <div className="relative z-10 flex flex-col items-center gap-1 text-center">
          {/* Blinking live dot */}
          <div className="flex items-center gap-1.5 mb-1">
            <span className="w-2 h-2 rounded-full bg-green-500 dark:bg-green-400 animate-blink" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-green-600 dark:text-green-400">
              Live
            </span>
          </div>

          {stats.map((s, i) => (
            <div key={i} className="leading-tight">
              <div className="text-lg md:text-xl font-bold text-gray-900 dark:text-white drop-shadow-lg">
                {s.value}
              </div>
              <div className="text-[9px] uppercase tracking-wider text-gray-600 dark:text-gray-400 font-medium">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export default StatusOrb;
