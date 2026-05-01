import { motion } from 'framer-motion';

/**
 * Circular SVG ring showing reliability percentage.
 * Renders a donut with animated stroke + centre label.
 */
export default function ReliabilityRing({ value = 0, size = 100, stroke = 8 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  const color =
    value >= 80
      ? '#22c55e'
      : value >= 50
        ? '#f59e0b'
        : '#ef4444';

  const badge =
    value >= 80 ? 'High' : value >= 50 ? 'Medium' : 'Low';

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="rotate-[-90deg]">
        {/* background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-gray-200 dark:text-white/10"
          strokeWidth={stroke}
        />
        {/* animated value arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>

      {/* centre text overlay */}
      <div
        className="absolute flex flex-col items-center justify-center"
        style={{ width: size, height: size }}
      >
        <span className="text-lg font-bold text-gray-900 dark:text-white">
          {Math.round(value)}%
        </span>
        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color }}
        >
          {badge}
        </span>
      </div>
    </div>
  );
}
