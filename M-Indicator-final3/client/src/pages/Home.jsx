import { motion } from 'framer-motion';
import {
  FaTrain,
  FaBus,
  FaBolt,
  FaRoute,
  FaComments,
  FaTrainSubway,
  FaTrainTram,
  FaTaxi,
  FaCar,
  FaShip,
  FaBriefcase,
  FaMapLocationDot,
  FaPersonWalking,
  FaGamepad,
  FaTruckFast,
  FaGraduationCap,
  FaNewspaper,
} from 'react-icons/fa6';
import {
  HiOutlineUserGroup,
  HiOutlineClock,
  HiOutlineSignal,
  HiOutlineCloud,
} from 'react-icons/hi2';
import AnimatedCounter from '../components/AnimatedCounter';
import StatusOrb from '../components/StatusOrb';
import GlassTile from '../components/GlassTile';

/* ─── CARD DATA ─── */
const featured = [
  {
    title: 'Local Trains',
    subtitle: 'Real-time crowd & live positions',
    icon: FaTrain,
    path: '/local',
    gradient: 'from-blue-500 to-cyan-500',
  },
  {
    title: 'AI Commute',
    subtitle: 'AI-powered route suggestions',
    icon: FaRoute,
    path: '/commute',
    gradient: 'from-gradient-start to-gradient-end',
  },
];

const tiles = [
  { title: 'Walk Calc', icon: FaPersonWalking, path: '/walk', gradient: 'from-lime-500 to-green-600' },
  { title: 'Bus', icon: FaBus, path: '/bus', gradient: 'from-emerald-500 to-green-600' },
  { title: 'MSRTC', icon: FaBolt, path: '/msrtc', gradient: 'from-purple-500 to-violet-600' },
  { title: 'Journey Connect', icon: FaGamepad, path: '/journey-connect', gradient: 'from-cyan-400 to-purple-600' },
  { title: 'Train Chat', icon: FaComments, path: '/train-chat', gradient: 'from-cyan-500 to-sky-600' },
  { title: 'Mono', icon: FaTrainSubway, path: '/mono', gradient: 'from-rose-500 to-red-600' },
  { title: 'Metro', icon: FaTrainTram, path: '/metro', gradient: 'from-pink-500 to-fuchsia-600' },
  { title: 'Auto', icon: FaTaxi, path: '/auto', gradient: 'from-amber-400 to-yellow-500' },
  { title: 'Cab', icon: FaCar, path: '/cab', gradient: 'from-indigo-500 to-blue-600' },
  { title: 'Ferry', icon: FaShip, path: '/ferry', gradient: 'from-teal-500 to-emerald-600' },
  { title: 'Jobs', icon: FaBriefcase, path: '/jobs', gradient: 'from-orange-500 to-amber-600' },
  { title: 'Railway Exam', icon: FaGraduationCap, path: '/exam', gradient: 'from-yellow-500 to-orange-600' },
  { title: 'Express', icon: FaTrain, path: '/express', gradient: 'from-orange-500 to-amber-600' },
  { title: 'Delivery', icon: FaTruckFast, path: '/delivery', gradient: 'from-cyan-400 to-purple-600' },
  { title: 'Map', icon: FaMapLocationDot, path: '/map', gradient: 'from-rose-600 to-pink-600' },
  { title: 'News', icon: FaNewspaper, path: '/news', gradient: 'from-red-500 to-rose-600' },
];

/* ─── STATS DATA ─── */
const stats = [
  { icon: HiOutlineUserGroup, label: 'Crowd Index', value: 64, suffix: '%' },
  { icon: HiOutlineClock, label: 'On-Time', value: 91, suffix: '%' },
  { icon: HiOutlineSignal, label: 'Active Trains', value: 348, suffix: '' },
  { icon: HiOutlineCloud, label: 'Weather', value: 31, suffix: '°C' },
];

/* ─── SECTION FADING VARIANT ─── */
const sectionFade = {
  hidden: { opacity: 0, y: 32 },
  show: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1], delay },
  }),
};

/* ══════════════════════════════════════════
   HOME PAGE
   ══════════════════════════════════════════ */
function Home() {
  return (
    <section className="relative pb-12">

      {/* ═══ 1. HERO SECTION ═══ */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-8 md:gap-4 mb-14 mt-2">

        {/* Left — Typography */}
        <motion.div
          className="flex-1 min-w-0"
          variants={sectionFade}
          initial="hidden"
          animate="show"
          custom={0}
        >
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight mb-4">
            <span className="text-gradient">Mumbai</span>
            <br />
            <span className="text-gray-800 dark:text-white">Transit Intelligence</span>
          </h1>
          <p className="text-base sm:text-lg text-gray-500 dark:text-gray-400 font-light max-w-md leading-relaxed">
            Real-time crowd.&nbsp; Smarter routes.&nbsp; Collective commute.
          </p>
        </motion.div>

        {/* Right — Status Orb */}
        <motion.div
          className="shrink-0"
          variants={sectionFade}
          initial="hidden"
          animate="show"
          custom={0.25}
        >
          <StatusOrb />
        </motion.div>
      </div>

      {/* ═══ 2. GLASS STATS BAR ═══ */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-14"
        variants={sectionFade}
        initial="hidden"
        animate="show"
        custom={0.35}
      >
        {stats.map((s, i) => (
          <div
            key={i}
            className="relative overflow-hidden rounded-3xl p-5
                       glass-light dark:glass-stats
                       shadow-card-light dark:shadow-card-dark
                       transition-all duration-300 hover:shadow-glow-red hover:-translate-y-0.5"
          >
            {/* subtle top border glow */}
            <span className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-gradient-start/40 to-gradient-end/40" />

            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl
                             bg-gradient-to-br from-gradient-start/20 to-gradient-end/10">
                <s.icon className="text-lg text-neon-red dark:text-neon-pink" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white leading-none">
                  <AnimatedCounter value={s.value} suffix={s.suffix} />
                </div>
                <div className="text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-medium mt-1">
                  {s.label}
                </div>
              </div>
            </div>
          </div>
        ))}
      </motion.div>

      {/* ═══ 3. FEATURED TILES (2 large) ═══ */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8"
        variants={sectionFade}
        initial="hidden"
        animate="show"
        custom={0.5}
      >
        {featured.map((card, i) => (
          <GlassTile key={card.title} card={card} index={i} large />
        ))}
      </motion.div>

      {/* ═══ 4. SERVICE TILES (ASYMMETRIC GRID) ═══ */}
      <motion.div
        variants={sectionFade}
        initial="hidden"
        animate="show"
        custom={0.6}
      >
        {/* Label */}
        <div className="flex items-center gap-3 mb-5">
          <span className="h-[2px] flex-1 bg-gradient-to-r from-gradient-start/30 to-transparent" />
          <span className="text-xs uppercase tracking-widest font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">
            All Services
          </span>
          <span className="h-[2px] flex-1 bg-gradient-to-l from-gradient-end/30 to-transparent" />
        </div>

        {/* Asymmetric grid:
            Mobile  : 2 cols
            Tablet+ : 5 cols with varying spans  */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 auto-rows-fr">
          {tiles.map((card, i) => (
            <div
              key={card.title}
              className={
                // Make a few tiles span 2 cols on large screens for asymmetry
                i === 0 || i === 5
                  ? 'lg:col-span-1'
                  : ''
              }
            >
              <GlassTile card={card} index={i + 2} />
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

export default Home;
