import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import Header from './Header';

function Layout() {
  return (
    <div className="relative isolate min-h-screen overflow-hidden
                    bg-light-bg text-gray-800
                    dark:bg-navy-900 dark:text-white">

      {/* ── LAYER 0: deep radial centre glow (dark only) ── */}
      <div className="fixed inset-0 pointer-events-none -z-30
                      dark:bg-gradient-radial-red bg-gradient-radial-light" />

      {/* ── LAYER 1: animated grid pattern (dark only) ── */}
      <div className="fixed inset-0 pointer-events-none -z-20 grid-bg dark:opacity-100 opacity-0" />

      {/* ── LAYER 2: floating blurred blobs ── */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <motion.div
          className="absolute -top-32 left-[15%] w-[500px] h-[500px] rounded-full
                     bg-gradient-to-br from-neon-red/8 via-neon-pink/5 to-transparent dark:from-neon-red/20 dark:via-neon-pink/10 dark:to-transparent blur-[100px]"
          animate={{
            x: [0, 40, -20, 0],
            y: [0, -30, 20, 0],
            scale: [1, 1.08, 0.96, 1],
          }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-[40%] -right-20 w-[400px] h-[400px] rounded-full
                     bg-gradient-to-br from-neon-purple/8 via-gradient-end/5 to-transparent dark:from-neon-purple/15 dark:via-gradient-end/10 dark:to-transparent blur-[90px]"
          animate={{
            x: [0, -35, 15, 0],
            y: [0, 25, -35, 0],
            scale: [1.05, 0.95, 1.08, 1.05],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-10 left-[40%] w-[350px] h-[350px] rounded-full
                     bg-gradient-to-br from-gradient-start/5 to-neon-pink/3 dark:from-gradient-start/10 dark:to-neon-pink/5 blur-[80px]"
          animate={{
            x: [0, 30, -30, 0],
            y: [0, -20, 10, 0],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* ── LAYER 3: noise overlay ── */}
      <div className="fixed inset-0 pointer-events-none -z-[5] noise-overlay" />

      {/* ── LAYER 4: city skyline silhouette ── */}
      <div className="fixed bottom-0 left-0 w-full pointer-events-none z-0 skyline" />

      {/* ── HEADER ── */}
      <Header />

      {/* ── MAIN CONTENT ── */}
      <main className="relative z-10 w-full px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
