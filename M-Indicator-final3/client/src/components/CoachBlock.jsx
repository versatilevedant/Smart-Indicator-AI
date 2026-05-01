/* ── shared palette helper ── */
function heatColor(pct) {
  if (pct <= 30) return { fill: '#22c55e', glow: 'rgba(34,197,94,0.35)' };
  if (pct <= 55) return { fill: '#eab308', glow: 'rgba(234,179,8,0.30)' };
  if (pct <= 80) return { fill: '#f97316', glow: 'rgba(249,115,22,0.35)' };
  return { fill: '#ef4444', glow: 'rgba(239,68,68,0.40)' };
}

/* ── CSS keyframes + wheel class injected once ── */
const styleId = '__train-anim-style';
if (typeof document !== 'undefined' && !document.getElementById(styleId)) {
  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    @keyframes trainRock {
      0%   { transform: translateX(0); }
      25%  { transform: translateX(8px); }
      50%  { transform: translateX(0); }
      75%  { transform: translateX(-8px); }
      100% { transform: translateX(0); }
    }
    @keyframes wheelSpin {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    @keyframes sleeperScroll {
      0%   { background-position: 0 0; }
      100% { background-position: 40px 0; }
    }
    .train-wheel {
      transform-box: fill-box;
      transform-origin: center;
      animation: wheelSpin 0.8s linear infinite;
    }
    .train-rock {
      animation: trainRock 2.5s ease-in-out infinite;
    }
  `;
  document.head.appendChild(style);
}

const COACH_H = 130;

/* ════════════════════════════════════════════════════════════
   TrainHeatmap  – realistic coach silhouettes on a track.
   The entire train gently rocks + wheels spin to show motion.
   ════════════════════════════════════════════════════════════ */
function TrainHeatmap({ coaches }) {
  return (
    <div className="w-full select-none overflow-x-auto">
      <div className="relative w-full" style={{ height: COACH_H + 36, minWidth: coaches.length * 100 }}>

        {/* ══ TRACK at bottom ══ */}
        <div className="absolute left-0 right-0" style={{ bottom: 0, height: 30 }}>
          {/* rail top */}
          <div className="absolute left-0 right-0" style={{ top: 3, height: 5, borderRadius: 2.5, background: 'linear-gradient(90deg, #64748b 0%, #94a3b8 50%, #64748b 100%)' }} />
          {/* rail bottom */}
          <div className="absolute left-0 right-0" style={{ top: 20, height: 5, borderRadius: 2.5, background: 'linear-gradient(90deg, #64748b 0%, #94a3b8 50%, #64748b 100%)' }} />
          {/* animated sleepers */}
          <div
            className="absolute left-0 right-0"
            style={{
              top: 0, height: 28,
              backgroundImage: 'repeating-linear-gradient(90deg, #475569 0px, #475569 6px, transparent 6px, transparent 22px)',
              backgroundSize: '22px 28px',
              opacity: 0.5,
              animation: 'sleeperScroll 1s linear infinite',
            }}
          />
        </div>

        {/* ══ TRAIN (engine + coaches + tail) — animated ══ */}
        <div
          className="train-rock absolute left-0 right-0 flex items-end"
          style={{ bottom: 30, height: COACH_H }}
        >
          {/* ===== Engine (left) ===== */}
          <svg viewBox="0 0 54 130" className="shrink-0" style={{ width: 48, height: COACH_H }}>
            <path
              d="M52 128 H10 Q2 128 2 118 V38 Q2 22 14 14 L26 4 Q30 1 34 4 L46 14 Q52 20 52 36 Z"
              fill="#1e293b" stroke="#334155" strokeWidth="1.5"
            />
            <circle cx="18" cy="28" r="6" fill="#0ea5e9" opacity="0.85" />
            <rect x="10" y="50" width="34" height="8" rx="2" fill="#334155" />
            <rect x="10" y="66" width="34" height="8" rx="2" fill="#334155" />
            <rect x="10" y="82" width="34" height="8" rx="2" fill="#334155" />
            {/* headlights */}
            <rect x="38" y="104" width="8" height="14" rx="3" fill="#f59e0b" opacity="0.9" />
            <rect x="8"  y="104" width="8" height="14" rx="3" fill="#f59e0b" opacity="0.9" />
            {/* wheels */}
            <circle className="train-wheel" cx="14" cy="126" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
            <circle className="train-wheel" cx="40" cy="126" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
          </svg>

          {/* ===== Coaches ===== */}
          {coaches.map((coach, idx) => {
            const { fill, glow } = heatColor(coach.overall);
            const isFirst = idx === 0;

            return (
              <div key={coach.id} className="flex items-end" style={{ flex: '1 1 0%', minWidth: 95 }}>
                {/* coupler */}
                {!isFirst && (
                  <div className="flex items-center shrink-0" style={{ width: 8, height: COACH_H, justifyContent: 'center' }}>
                    <div style={{ width: 8, height: 8, background: '#475569', borderRadius: 2 }} />
                  </div>
                )}

                {/* ── coach body ── */}
                <div className="relative flex-1" style={{ height: COACH_H }}>
                  {/* SVG shell */}
                  <svg
                    viewBox="0 0 120 130"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full"
                    style={{ height: COACH_H }}
                  >
                    <defs>
                      <linearGradient id={`hg-${coach.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={fill} stopOpacity="0.55" />
                        <stop offset="100%" stopColor={fill} stopOpacity="0.10" />
                      </linearGradient>
                    </defs>

                    {/* body */}
                    <rect x="2" y="4" width="116" height="116" rx="8" ry="8"
                      fill={`url(#hg-${coach.id})`}
                      stroke={fill} strokeWidth="1.6" opacity="0.95"
                    />

                    {/* windows row */}
                    {[12, 34, 56, 78].map((wx) => (
                      <rect key={wx} x={wx} y="14" width="22" height="18" rx="4"
                        fill="#0f172a" stroke={fill} strokeWidth="0.8" opacity="0.7"
                      />
                    ))}

                    {/* door (centre) */}
                    <rect x="42" y="42" width="36" height="64" rx="4"
                      fill="#0f172a" stroke={fill} strokeWidth="0.8" opacity="0.45"
                    />

                    {/* roof line */}
                    <line x1="10" y1="4" x2="110" y2="4" stroke={fill} strokeWidth="3" strokeLinecap="round" opacity="0.85" />

                    {/* wheels */}
                    <circle className="train-wheel" cx="24" cy="126" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
                    <circle className="train-wheel" cx="96" cy="126" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
                  </svg>

                  {/* text overlay */}
                  <div
                    className="absolute inset-x-0 top-0 flex flex-col items-center justify-center z-10 pointer-events-none px-2"
                    style={{ height: COACH_H }}
                  >
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white/90 drop-shadow text-center leading-tight whitespace-nowrap">
                      {coach.label}
                    </span>
                    <span className="text-xl sm:text-2xl font-black drop-shadow-lg leading-none mt-1.5" style={{ color: fill }}>
                      {coach.overall}%
                    </span>
                    <span className="text-[9px] sm:text-[11px] font-semibold uppercase tracking-wider text-white/70 mt-1">
                      {coach.level.label}
                    </span>
                  </div>

                  {/* glow */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 rounded-full blur-2xl opacity-50 transition-all duration-500"
                    style={{ width: '70%', height: 16, bottom: 0, background: glow }}
                  />
                </div>
              </div>
            );
          })}

          {/* ===== Tail (right) ===== */}
          <svg viewBox="0 0 36 130" className="shrink-0" style={{ width: 32, height: COACH_H }}>
            <path
              d="M2 128 H26 Q34 128 34 118 V36 Q34 20 22 12 L12 4 Q8 1 4 12 L2 36 Z"
              fill="#1e293b" stroke="#334155" strokeWidth="1.5"
            />
            {/* tail lights */}
            <rect x="6" y="102" width="8" height="14" rx="3" fill="#ef4444" opacity="0.8" />
            <rect x="20" y="102" width="8" height="14" rx="3" fill="#ef4444" opacity="0.8" />
            {/* wheels */}
            <circle className="train-wheel" cx="10" cy="126" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
            <circle className="train-wheel" cx="26" cy="126" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ── Keep backward-compatible single-coach export ── */
function CoachBlock({ coach }) {
  return <TrainHeatmap coaches={[coach]} />;
}

export default CoachBlock;
export { TrainHeatmap };
