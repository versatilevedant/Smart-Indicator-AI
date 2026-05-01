/**
 * ============================================================
 *  Landing.jsx — Full-screen pre-auth landing page
 *  Shows brand, animated train, headlight glow, Sign In / Create Account
 * ============================================================
 */
import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaTrain } from 'react-icons/fa6';

/* ─────────────── SVG TRAIN (Mumbai local style) ─────────────── */
function TrainSVG() {
  return (
    <svg
      viewBox="0 0 520 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
    >
      <defs>
        <linearGradient id="trainGrad" x1="0" y1="0" x2="520" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff512f" />
          <stop offset="100%" stopColor="#dd2476" />
        </linearGradient>
        <linearGradient id="bodyGrad" x1="0" y1="20" x2="0" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.14)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
        </linearGradient>
        <linearGradient id="roofGrad" x1="0" y1="10" x2="0" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.10)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.03)" />
        </linearGradient>
        <linearGradient id="windowGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(200,220,255,0.18)" />
          <stop offset="100%" stopColor="rgba(150,180,220,0.06)" />
        </linearGradient>
        <radialGradient id="headlightBeam" cx="1" cy="0.5" r="1.2" fx="1" fy="0.5">
          <stop offset="0%" stopColor="rgba(251,191,36,0.5)" />
          <stop offset="40%" stopColor="rgba(251,191,36,0.15)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <filter id="glowFilter">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* ── Headlight beam cone ── */}
      <ellipse cx="500" cy="58" rx="60" ry="30" fill="url(#headlightBeam)" opacity="0.5">
        <animate attributeName="opacity" values="0.3;0.55;0.3" dur="3s" repeatCount="indefinite" />
      </ellipse>

      {/* ══ REAR COACH ══ */}
      {/* Roof */}
      <path d="M20 28 Q20 18 32 18 L185 18 Q195 18 195 28 Z" fill="url(#roofGrad)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      {/* Body */}
      <rect x="18" y="28" width="180" height="52" rx="4" fill="url(#bodyGrad)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {/* Red stripe */}
      <rect x="18" y="28" width="180" height="5" rx="2" fill="url(#trainGrad)" opacity="0.85" />
      {/* Thin silver line below stripe */}
      <rect x="18" y="33" width="180" height="1" fill="rgba(255,255,255,0.08)" />
      {/* Windows row */}
      <rect x="30" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      <rect x="54" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      {/* Door 1 */}
      <rect x="80" y="38" width="22" height="38" rx="2" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.8" />
      <line x1="91" y1="40" x2="91" y2="74" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <circle cx="87" cy="57" r="1" fill="rgba(255,255,255,0.15)" />
      {/* More windows */}
      <rect x="110" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      <rect x="134" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      {/* Door 2 */}
      <rect x="160" y="38" width="22" height="38" rx="2" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.8" />
      <line x1="171" y1="40" x2="171" y2="74" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <circle cx="167" cy="57" r="1" fill="rgba(255,255,255,0.15)" />
      {/* Bottom skirt */}
      <rect x="18" y="80" width="180" height="6" rx="1.5" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      {/* Coach connector */}
      <rect x="198" y="40" width="12" height="32" rx="2" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.07)" strokeWidth="0.7" />
      <rect x="200" y="48" width="8" height="16" rx="1" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />

      {/* ══ FRONT COACH (with cab) ══ */}
      {/* Roof */}
      <path d="M210 28 Q210 18 222 18 L420 18 Q432 14 440 20 L440 28 Z" fill="url(#roofGrad)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      {/* Pantograph hint on roof */}
      <line x1="300" y1="18" x2="300" y2="8" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
      <line x1="295" y1="8" x2="305" y2="8" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
      <line x1="292" y1="8" x2="298" y2="2" stroke="rgba(255,255,255,0.06)" strokeWidth="0.6" />
      <line x1="308" y1="8" x2="302" y2="2" stroke="rgba(255,255,255,0.06)" strokeWidth="0.6" />
      {/* Body */}
      <rect x="210" y="28" width="220" height="52" rx="4" fill="url(#bodyGrad)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {/* Front cab windshield curve */}
      <path d="M430 28 Q445 28 448 40 L448 68 Q445 80 430 80 Z" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {/* Red stripe */}
      <rect x="210" y="28" width="220" height="5" rx="2" fill="url(#trainGrad)" opacity="0.85" />
      <rect x="210" y="33" width="220" height="1" fill="rgba(255,255,255,0.08)" />
      {/* Windows */}
      <rect x="222" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      <rect x="246" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      {/* Door 3 */}
      <rect x="272" y="38" width="22" height="38" rx="2" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.8" />
      <line x1="283" y1="40" x2="283" y2="74" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <circle cx="279" cy="57" r="1" fill="rgba(255,255,255,0.15)" />
      {/* More windows */}
      <rect x="302" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      <rect x="326" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      {/* Door 4 */}
      <rect x="352" y="38" width="22" height="38" rx="2" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.8" />
      <line x1="363" y1="40" x2="363" y2="74" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <circle cx="359" cy="57" r="1" fill="rgba(255,255,255,0.15)" />
      {/* Cab side windows */}
      <rect x="382" y="42" width="18" height="20" rx="2.5" fill="url(#windowGlow)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      {/* Windshield glass */}
      <path d="M432 36 Q442 36 444 44 L444 64 Q442 72 432 72 Z" fill="rgba(200,220,255,0.10)" stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
      {/* Windshield divider */}
      <line x1="432" y1="54" x2="444" y2="54" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      {/* Bottom skirt */}
      <rect x="210" y="80" width="230" height="6" rx="1.5" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />

      {/* ── Destination board ── */}
      <rect x="410" y="30" width="30" height="8" rx="1.5" fill="rgba(255,81,47,0.25)" stroke="rgba(255,81,47,0.4)" strokeWidth="0.5" />
      <text x="425" y="36.5" textAnchor="middle" fontSize="4.5" fill="rgba(255,255,255,0.6)" fontFamily="sans-serif" fontWeight="bold">FAST</text>

      {/* ── Headlights ── */}
      <circle cx="450" cy="44" r="3" fill="#fbbf24" opacity="0.7" filter="url(#glowFilter)">
        <animate attributeName="opacity" values="0.5;0.8;0.5" dur="2.5s" repeatCount="indefinite" />
      </circle>
      <circle cx="450" cy="64" r="3" fill="#fbbf24" opacity="0.7" filter="url(#glowFilter)">
        <animate attributeName="opacity" values="0.5;0.8;0.5" dur="2.5s" repeatCount="indefinite" />
      </circle>
      {/* Tail lights on rear */}
      <circle cx="18" cy="44" r="2.5" fill="#ff3b30" opacity="0.4" filter="url(#glowFilter)">
        <animate attributeName="opacity" values="0.3;0.5;0.3" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="18" cy="66" r="2.5" fill="#ff3b30" opacity="0.4" filter="url(#glowFilter)">
        <animate attributeName="opacity" values="0.3;0.5;0.3" dur="2s" repeatCount="indefinite" />
      </circle>

      {/* ── Bogies / Wheel assemblies ── */}
      {/* Bogie 1 (rear) */}
      <rect x="52" y="86" width="55" height="6" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <g>
        <circle cx="65" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 65 98" to="360 65 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="65" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
        <line x1="65" y1="92" x2="65" y2="104" stroke="rgba(255,255,255,0.05)" strokeWidth="0.6">
          <animateTransform attributeName="transform" type="rotate" from="0 65 98" to="360 65 98" dur="1.5s" repeatCount="indefinite" />
        </line>
        <line x1="59" y1="98" x2="71" y2="98" stroke="rgba(255,255,255,0.05)" strokeWidth="0.6">
          <animateTransform attributeName="transform" type="rotate" from="0 65 98" to="360 65 98" dur="1.5s" repeatCount="indefinite" />
        </line>
      </g>
      <g>
        <circle cx="94" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 94 98" to="360 94 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="94" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
        <line x1="94" y1="92" x2="94" y2="104" stroke="rgba(255,255,255,0.05)" strokeWidth="0.6">
          <animateTransform attributeName="transform" type="rotate" from="0 94 98" to="360 94 98" dur="1.5s" repeatCount="indefinite" />
        </line>
      </g>
      {/* Bogie 2 */}
      <rect x="140" y="86" width="55" height="6" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <g>
        <circle cx="153" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 153 98" to="360 153 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="153" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
      </g>
      <g>
        <circle cx="182" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 182 98" to="360 182 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="182" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
      </g>
      {/* Bogie 3 (front coach rear) */}
      <rect x="245" y="86" width="55" height="6" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <g>
        <circle cx="258" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 258 98" to="360 258 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="258" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
      </g>
      <g>
        <circle cx="287" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 287 98" to="360 287 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="287" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
      </g>
      {/* Bogie 4 (front) */}
      <rect x="370" y="86" width="55" height="6" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <g>
        <circle cx="383" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 383 98" to="360 383 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="383" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
      </g>
      <g>
        <circle cx="412" cy="98" r="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" from="0 412 98" to="360 412 98" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="412" cy="98" r="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.5" />
      </g>

      {/* ── Rails ── */}
      <rect x="0" y="106" width="520" height="2.5" rx="1.25" fill="rgba(255,255,255,0.07)" />
      <rect x="0" y="112" width="520" height="2.5" rx="1.25" fill="rgba(255,255,255,0.07)" />
      {/* Sleepers / ties */}
      {Array.from({ length: 26 }).map((_, i) => (
        <rect key={i} x={i * 20 + 2} y="108" width="10" height="5" rx="0.5" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.04)" strokeWidth="0.3" />
      ))}

      {/* ── Subtle reflection under train ── */}
      <rect x="18" y="116" width="435" height="8" rx="4" fill="rgba(255,255,255,0.015)" />
    </svg>
  );
}

/* ─────────────── HEADLIGHT GLOW ─────────────── */
function HeadlightGlow() {
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{
        right: '-80px',
        top: '20%',
        width: '240px',
        height: '80px',
      }}
      animate={{ opacity: [0.2, 0.4, 0.2], scale: [1, 1.06, 1] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div
        className="w-full h-full rounded-full"
        style={{
          background: 'radial-gradient(ellipse at 15% 50%, rgba(251,191,36,0.4) 0%, rgba(251,191,36,0.12) 35%, transparent 65%)',
          filter: 'blur(20px)',
        }}
      />
    </motion.div>
  );
}

/* ─────────────── MAIN LANDING PAGE ─────────────── */
export default function Landing() {
  const navigate = useNavigate();

  const goSignIn = useCallback(() => navigate('/login'), [navigate]);
  const goSignUp = useCallback(() => navigate('/signup'), [navigate]);

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-light-bg dark:bg-navy-900">

      {/* ── LAYER 0: deep radial centre glow ── */}
      <div className="fixed inset-0 pointer-events-none -z-30 dark:bg-gradient-radial-red bg-gradient-radial-light" />

      {/* ── LAYER 1: animated grid pattern ── */}
      <div className="fixed inset-0 pointer-events-none -z-20 grid-bg dark:opacity-100 opacity-0" />

      {/* ── LAYER 2: floating blurred blobs ── */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <motion.div
          className="absolute -top-32 left-[15%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-neon-red/8 via-neon-pink/5 to-transparent dark:from-neon-red/20 dark:via-neon-pink/10 dark:to-transparent blur-[100px]"
          animate={{ x: [0, 40, -20, 0], y: [0, -30, 20, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-[40%] -right-20 w-[400px] h-[400px] rounded-full bg-gradient-to-br from-neon-purple/8 via-gradient-end/5 to-transparent dark:from-neon-purple/15 dark:via-gradient-end/10 dark:to-transparent blur-[90px]"
          animate={{ x: [0, -35, 15, 0], y: [0, 25, -35, 0], scale: [1.05, 0.95, 1.08, 1.05] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-10 left-[40%] w-[350px] h-[350px] rounded-full bg-gradient-to-br from-gradient-start/5 to-neon-pink/3 dark:from-gradient-start/10 dark:to-neon-pink/5 blur-[80px]"
          animate={{ x: [0, 30, -30, 0], y: [0, -20, 10, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* ── LAYER 3: noise overlay ── */}
      <div className="fixed inset-0 pointer-events-none -z-[5] noise-overlay" />

      {/* ── Subtle horizontal light streak ── */}
      <div className="fixed inset-0 pointer-events-none -z-[3] overflow-hidden">
        <motion.div
          className="absolute h-[1px] w-[40%] top-[38%]"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)' }}
          animate={{ x: ['-40%', '140%'] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="absolute h-[1px] w-[30%] top-[62%]"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,81,47,0.04), transparent)' }}
          animate={{ x: ['140%', '-30%'] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
        />
      </div>

      {/* ── LAYER 4: city skyline ── */}
      <div className="fixed bottom-0 left-0 w-full pointer-events-none z-0 skyline" />

      {/* ═══════════════════════════════
          TOP BAR
         ═══════════════════════════════ */}
      <motion.header
        className="sticky top-0 z-50 flex items-center justify-center px-5 py-4 bg-gradient-to-r from-gradient-start to-gradient-end text-white"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 20 }}
      >
        <motion.h1
          className="text-xl font-bold tracking-wide select-none flex items-center gap-2"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <FaTrain className="text-lg" />
          Smart Indicator
        </motion.h1>
      </motion.header>

      {/* ═══════════════════════════════
          CENTRE CONTENT
         ═══════════════════════════════ */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">

        {/* Brand heading */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="mb-4"
        >
          <h2 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight text-gray-900 dark:text-white leading-tight">
            <span className="text-gradient">Smart</span>{' '}
            <span>Indicator</span>
          </h2>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
          className="text-base sm:text-lg md:text-xl max-w-md text-gray-500 dark:text-white/50 font-medium mb-10"
        >
          Real-time crowd. Smarter routes. Collective commute.
        </motion.p>

        {/* Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
          className="flex flex-col sm:flex-row gap-4 w-full max-w-sm sm:max-w-md"
        >
          {/* Primary — Create Account */}
          <motion.button
            onClick={goSignUp}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex-1 rounded-xl bg-gradient-to-r from-gradient-start to-gradient-end px-8 py-3.5 text-base font-bold text-white shadow-premium transition-all hover:shadow-glow-red"
          >
            Create Account
          </motion.button>

          {/* Secondary — Sign In */}
          <motion.button
            onClick={goSignIn}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex-1 rounded-xl border border-white/15 bg-white/5 px-8 py-3.5 text-base font-bold text-gray-800 dark:text-white/80 shadow-inner-glow backdrop-blur-sm transition-all hover:bg-white/10 hover:border-white/25"
          >
            Sign In
          </motion.button>
        </motion.div>
      </div>

      {/* ═══════════════════════════════
          BOTTOM — TRAIN ANIMATION
         ═══════════════════════════════ */}
      <div className="relative z-10 w-full overflow-hidden" style={{ height: '160px' }}>

        {/* Animated train container */}
        <motion.div
          className="absolute bottom-[8px] w-[380px] sm:w-[520px] md:w-[650px] lg:w-[780px]"
          style={{ height: '130px' }}
          animate={{
            x: ['-40%', '110vw'],
            y: [0, -1.5, 0, -1, 0],
          }}
          transition={{
            x: { duration: 14, repeat: Infinity, ease: 'linear' },
            y: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' },
          }}
        >
          {/* Headlight bleed ahead of train */}
          <HeadlightGlow />
          <TrainSVG />
        </motion.div>
      </div>

      {/* Bottom safe-area spacer for mobile */}
      <div className="h-4 sm:h-6 w-full shrink-0" />
    </div>
  );
}
