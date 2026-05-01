import { motion } from 'framer-motion';
import {
  FaClockRotateLeft,
  FaChartLine,
  FaRoute,
  FaHourglass,
  FaBrain,
  FaArrowTrendUp,
  FaArrowTrendDown,
  FaCircleCheck,
  FaCircleXmark,
  FaTriangleExclamation,
} from 'react-icons/fa6';
import useAnalyticsStore from '../store/analyticsStore';

function Stat({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/70 p-3 shadow-sm dark:bg-white/5">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}20` }}
      >
        <Icon size={18} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="truncate text-sm font-bold text-gray-900 dark:text-white">{value}</p>
        {sub && <p className="text-[10px] text-gray-400 dark:text-gray-500">{sub}</p>}
      </div>
    </div>
  );
}

function AccuracyRing({ pct }) {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const fill = circ * (pct / 100);
  const color = pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <svg width="52" height="52" viewBox="0 0 52 52">
      <circle cx="26" cy="26" r={r} fill="none" stroke="#e5e7eb" strokeWidth="5" className="dark:stroke-white/10" />
      <circle
        cx="26" cy="26" r={r}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeDasharray={`${fill} ${circ - fill}`}
        strokeLinecap="round"
        transform="rotate(-90 26 26)"
        style={{ transition: 'stroke-dasharray 0.8s ease' }}
      />
      <text x="26" y="30" textAnchor="middle" fontSize="11" fontWeight="bold" fill={color}>
        {pct}%
      </text>
    </svg>
  );
}

function formatHour(h) {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

/**
 * Personal learning-loop analytics dashboard.
 * Shows AI accuracy, hourly patterns, weekly commute stats.
 */
export default function AnalyticsDashboard() {
  const { getWeeklyStats, trips, getPredictionStats, getHourlyPatterns, predictions } =
    useAnalyticsStore();
  const stats = getWeeklyStats();
  const predStats = getPredictionStats();
  const hourly = getHourlyPatterns();
  const pendingCount = predictions.filter((p) => p.outcome === null).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* ── AI Learning Loop Status ── */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5">
        <div className="flex items-center gap-2 mb-3">
          <FaBrain className="text-indigo-500" />
          <h3 className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
            AI Learning Loop
          </h3>
          {predStats.total > 0 && (
            <span className="ml-auto rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
              {predStats.total} trips logged
            </span>
          )}
        </div>

        {predStats.total === 0 ? (
          <div className="text-center py-3 space-y-1">
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">
              No data yet — start your first trip!
            </p>
            <p className="text-xs text-indigo-500/70 dark:text-indigo-400/70">
              Search a route, then tap "How did it go?" after your commute.
              The AI will personalise delay predictions just for you.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            {/* Accuracy ring */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <AccuracyRing pct={predStats.accuracy} />
              <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                Accuracy
              </span>
            </div>

            <div className="flex-1 grid grid-cols-3 gap-2 text-xs sm:grid-cols-4">
              <div className="flex flex-col items-center gap-0.5 rounded-xl bg-green-50 px-2 py-2 dark:bg-green-500/10">
                <FaCircleCheck className="text-green-500" />
                <b className="text-sm font-bold text-green-600 dark:text-green-400">{predStats.onTimeCount}</b>
                <span className="text-[10px] text-gray-500 dark:text-gray-400">On Time</span>
              </div>
              <div className="flex flex-col items-center gap-0.5 rounded-xl bg-red-50 px-2 py-2 dark:bg-red-500/10">
                <FaCircleXmark className="text-red-500" />
                <b className="text-sm font-bold text-red-500">{predStats.lateCount}</b>
                <span className="text-[10px] text-gray-500 dark:text-gray-400">Late</span>
              </div>
              <div className="flex flex-col items-center gap-0.5 rounded-xl bg-orange-50 px-2 py-2 dark:bg-orange-500/10">
                <FaTriangleExclamation className="text-orange-500" />
                <b className="text-sm font-bold text-orange-500">{predStats.missedCount}</b>
                <span className="text-[10px] text-gray-500 dark:text-gray-400">Missed</span>
              </div>
              {pendingCount > 0 && (
                <div className="flex flex-col items-center gap-0.5 rounded-xl bg-gray-50 px-2 py-2 dark:bg-white/5">
                  <FaHourglass className="text-gray-400" />
                  <b className="text-sm font-bold text-gray-600 dark:text-gray-300">{pendingCount}</b>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400">Pending</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Improvement indicator */}
        {predStats.total >= 6 && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium
              ${predStats.improving
                ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
              }`}
          >
            {predStats.improving ? (
              <FaArrowTrendUp className="shrink-0" />
            ) : (
              <FaArrowTrendDown className="shrink-0" />
            )}
            <span>
              {predStats.improving
                ? `Accuracy improved: ${predStats.firstHalfAcc}% → ${predStats.secondHalfAcc}% — AI is learning your patterns!`
                : `Accuracy: ${predStats.firstHalfAcc}% → ${predStats.secondHalfAcc}% — Keep logging trips to improve.`}
            </span>
          </div>
        )}
      </div>

      {/* ── Hourly Patterns ── */}
      {(hourly.worstHour || hourly.bestHour) && (
        <div className="rounded-2xl border border-white/10 bg-white/60 p-4 shadow-lg backdrop-blur-lg dark:border-white/5 dark:bg-white/5">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Your Commute Patterns
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {hourly.worstHour && (
              <div className="rounded-xl bg-red-50 p-3 dark:bg-red-500/10">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-red-500 mb-0.5">
                  Worst Hour
                </p>
                <p className="text-lg font-extrabold text-red-600 dark:text-red-400">
                  {formatHour(hourly.worstHour.hour)}
                </p>
                <p className="text-[10px] text-red-500/80">
                  {hourly.worstHour.badRate}% delay rate ({hourly.worstHour.total} trips)
                </p>
              </div>
            )}
            {hourly.bestHour && hourly.bestHour !== hourly.worstHour && (
              <div className="rounded-xl bg-green-50 p-3 dark:bg-green-500/10">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-green-500 mb-0.5">
                  Best Hour
                </p>
                <p className="text-lg font-extrabold text-green-600 dark:text-green-400">
                  {formatHour(hourly.bestHour.hour)}
                </p>
                <p className="text-[10px] text-green-500/80">
                  {hourly.bestHour.badRate}% delay rate ({hourly.bestHour.total} trips)
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Weekly Trip Stats ── */}
      <div className="rounded-2xl border border-white/10 bg-white/60 p-4 shadow-lg backdrop-blur-lg dark:border-white/5 dark:bg-white/5">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          This Week
        </h3>

        {trips.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No trips recorded yet. Use "How did it go?" after a commute to start tracking!
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat
                icon={FaClockRotateLeft}
                label="Trips"
                value={stats.totalTrips}
                color="#6366f1"
              />
              <Stat
                icon={FaChartLine}
                label="On-Time Rate"
                value={`${stats.onTimeRate}%`}
                color="#22c55e"
              />
              <Stat
                icon={FaHourglass}
                label="Avg Buffer"
                value={`${stats.avgBuffer} min`}
                color="#f59e0b"
              />
              <Stat
                icon={FaRoute}
                label="Best Route"
                value={stats.mostReliable}
                color="#ec4899"
              />
            </div>

            {stats.totalSaved > 0 && (
              <p className="mt-4 rounded-xl bg-indigo-500/10 p-3 text-center text-xs font-medium text-indigo-700 dark:text-indigo-300">
                This week you saved{' '}
                <span className="font-bold">{stats.totalSaved} minutes</span> by smarter routing!
              </p>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}
