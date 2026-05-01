import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiMenu, HiX, HiSun, HiMoon } from 'react-icons/hi';
import useThemeStore from '../store/themeStore';
import useAuthStore from '../store/authStore';

const navLinks = [
  { label: 'Home', path: '/' },
  { label: 'Local Trains', path: '/local' },
  { label: 'AI Companion', path: '/ai-companion' },
  { label: 'AI Commute', path: '/commute' },
  { label: 'Journey Connect', path: '/journey-connect' },
  { label: 'Walk Calc', path: '/walk' },
  { label: 'Travel Calendar', path: '/calendar' },
  { label: 'Bus', path: '/bus' },
  { label: 'Express', path: '/express' },
  { label: 'MSRTC', path: '/msrtc' },
  { label: 'Metro', path: '/metro' },
  { label: 'Monorail', path: '/mono' },
  { label: 'Ferry', path: '/ferry' },
  { label: 'Auto', path: '/auto' },
  { label: 'Cab', path: '/cab' },
  { label: 'Train Chat', path: '/train-chat' },
  { label: 'Map', path: '/map' },
  { label: 'News', path: '/news' },
];

const sidebarVariants = {
  closed: { x: '-100%', transition: { type: 'spring', damping: 25, stiffness: 200 } },
  open: { x: 0, transition: { type: 'spring', damping: 25, stiffness: 200 } },
};

const overlayVariants = {
  closed: { opacity: 0 },
  open: { opacity: 1 },
};

function Header() {
  const { theme, toggleTheme } = useThemeStore();
  const { isLoggedIn, user } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      {/* ─── Premium Header with Glassmorphism ─── */}
      <motion.header
        className={`sticky top-0 z-50 flex items-center justify-between px-5 py-4 transition-all duration-300 ${
          scrolled
            ? 'glass-light dark:glass shadow-premium backdrop-blur-xl text-gray-900 dark:text-white'
            : 'bg-gradient-to-r from-gradient-start to-gradient-end text-white'
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 20 }}
      >
        {/* Left – Animated hamburger */}
        <motion.button
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          className="relative z-10 text-2xl focus:outline-none"
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.95 }}
        >
          <HiMenu />
        </motion.button>

        {/* Center – City name with gradient */}
        <motion.h1
          className="text-xl font-bold tracking-wide select-none"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          Mumbai
        </motion.h1>

        {/* Right – NEWS + Login/Avatar + theme toggle */}
        <div className="flex items-center gap-3">
          <motion.button
            onClick={() => navigate('/news')}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold backdrop-blur-sm transition-all shadow-lg ${
              scrolled
                ? 'bg-gradient-to-r from-gradient-start to-gradient-end text-white hover:shadow-glow-red'
                : 'bg-white/20 hover:bg-white/30'
            }`}
            whileHover={{ scale: 1.05, boxShadow: '0 0 20px rgba(255,255,255,0.3)' }}
            whileTap={{ scale: 0.95 }}
          >
            NEWS
          </motion.button>

          {/* Login / User Avatar */}
          <motion.button
            onClick={() => navigate('/login')}
            className="relative focus:outline-none"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            title={isLoggedIn ? user?.name : 'Login'}
          >
            {isLoggedIn && user ? (
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-lg ${
                scrolled ? 'bg-gradient-to-br from-gradient-start to-gradient-end' : 'bg-white/20 backdrop-blur-sm'
              }`}>
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            ) : (
              <div className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                scrolled
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                  : 'bg-white/20 hover:bg-white/30 text-white'
              }`}>
                Login
              </div>
            )}
          </motion.button>

          <motion.button
            aria-label="Toggle theme"
            onClick={toggleTheme}
            className="text-2xl focus:outline-none"
            whileHover={{ scale: 1.15, rotate: 15 }}
            whileTap={{ scale: 0.9, rotate: -15 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <AnimatePresence mode="wait">
              {theme === 'dark' ? (
                <motion.div
                  key="sun"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <HiSun className="drop-shadow-glow" />
                </motion.div>
              ) : (
                <motion.div
                  key="moon"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <HiMoon className="drop-shadow-glow" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.header>

      {/* ─── Premium Sidebar Drawer ─── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Overlay with blur */}
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              variants={overlayVariants}
              initial="closed"
              animate="open"
              exit="closed"
              onClick={() => setMenuOpen(false)}
            />

            {/* Drawer with glassmorphism */}
            <motion.nav
              className="fixed left-0 top-0 z-50 h-full w-80 glass-light dark:glass shadow-premium-lg"
              variants={sidebarVariants}
              initial="closed"
              animate="open"
              exit="closed"
            >
              {/* Drawer header with gradient */}
              <div className="flex items-center justify-between bg-gradient-to-r from-gradient-start to-gradient-end px-6 py-5 text-white">
                <motion.span
                  className="text-xl font-bold tracking-wide"
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  Smart Indicator
                </motion.span>
                <motion.button
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="text-2xl"
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <HiX />
                </motion.button>
              </div>

              {/* Nav links with stagger animation */}
              <ul className="mt-4 flex flex-col">
                {navLinks.map((link, i) => (
                  <motion.li
                    key={link.path}
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                  >
                    <Link
                      to={link.path}
                      onClick={() => setMenuOpen(false)}
                      className="group relative block px-8 py-4 text-gray-800 dark:text-gray-200 font-medium transition-all overflow-hidden"
                    >
                      <motion.span
                        className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-gradient-start to-gradient-end"
                        initial={{ scaleY: 0 }}
                        whileHover={{ scaleY: 1 }}
                        transition={{ duration: 0.2 }}
                        style={{ originY: 0 }}
                      />
                      <motion.span
                        className="relative z-10"
                        whileHover={{ x: 10 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                      >
                        {link.label}
                      </motion.span>
                      {/* Hover background */}
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-gradient-start/10 to-transparent"
                        initial={{ x: '-100%' }}
                        whileHover={{ x: 0 }}
                        transition={{ duration: 0.3 }}
                      />
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Header;
