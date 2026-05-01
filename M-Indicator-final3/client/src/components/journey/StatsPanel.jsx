/**
 * ============================================================
 *  StatsPanel.jsx — Player statistics & reputation
 * ============================================================
 */
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaGamepad, FaTrophy, FaChartLine, FaChartBar, FaUsers, FaCircle } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function StatsPanel() {
  const user = useJourneyStore((s) => s.user);
  const stats = useJourneyStore((s) => s.stats);
  const loadStats = useJourneyStore((s) => s.loadStats);
  const isConnected = useJourneyStore((s) => s.isConnected);

  useEffect(() => {
    if (isConnected) loadStats();
  }, [isConnected, loadStats]);

  const s = stats || {};
  const winRate = s.gamesPlayed > 0 ? Math.round((s.gamesWon / s.gamesPlayed) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 text-center"
      >
        <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl mb-2">
          {user?.nickname?.[0]?.toUpperCase() || '?'}
        </div>
        <h3 className="text-white font-bold text-lg">{user?.nickname || 'Anonymous'}</h3>
        <div className="flex items-center justify-center gap-1 mt-1">
          <span className="text-yellow-400">★</span>
          <span className="text-white/60 text-sm">{s.reputation ?? user?.reputation ?? 100} reputation</span>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Games Played', value: s.gamesPlayed ?? 0, Icon: FaGamepad, color: 'text-cyan-400' },
          { label: 'Wins', value: s.gamesWon ?? 0, Icon: FaTrophy, color: 'text-yellow-400' },
          { label: 'Losses', value: s.gamesLost ?? 0, Icon: FaChartLine, color: 'text-red-400' },
          { label: 'Win Rate', value: `${winRate}%`, Icon: FaChartBar, color: 'text-green-400' },
          { label: 'Friends', value: s.friendCount ?? 0, Icon: FaUsers, color: 'text-purple-400' },
          { label: 'Circles', value: s.circleCount ?? 0, Icon: FaCircle, color: 'text-blue-400' },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/5 border border-white/10 rounded-xl p-3 text-center"
          >
            <div className="text-lg"><stat.Icon /></div>
            <div className={`text-xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-[10px] text-white/40">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Tip */}
      <div className="text-center text-[10px] text-white/30 px-4">
        Your identity is anonymous. Nickname and stats are tied to this device only.
      </div>
    </div>
  );
}
