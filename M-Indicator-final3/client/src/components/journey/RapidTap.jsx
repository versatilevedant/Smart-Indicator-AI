/**
 * ============================================================
 *  RapidTap.jsx — Rapid Tap Challenge mini-game
 * ============================================================
 */
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBolt, FaClock } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function RapidTap() {
  const gameState = useJourneyStore((s) => s.gameState);
  const gameAction = useJourneyStore((s) => s.gameAction);
  const user = useJourneyStore((s) => s.user);
  const [timeLeft, setTimeLeft] = useState(20);
  const [tapEffect, setTapEffect] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (gameState?.status === 'playing') {
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) { clearInterval(timerRef.current); return 0; }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [gameState?.status]);

  const handleTap = () => {
    if (gameState?.status !== 'playing' || timeLeft <= 0) return;
    gameAction({ type: 'tap' });
    setTapEffect(true);
    setTimeout(() => setTapEffect(false), 100);
  };

  const myScore = gameState?.myScore || 0;
  const opScore = gameState?.opponentScore || 0;
  const opponent = gameState?.players?.find((p) => p.id !== user?.id);
  const progress = ((20 - timeLeft) / 20) * 100;

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-lg font-bold text-white"><FaBolt className="inline mr-1" /> Rapid Tap Challenge</h3>
        <p className="text-xs text-white/60">Tap as fast as you can!</p>
      </div>

      {/* Timer Bar */}
      <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full"
          animate={{ width: `${100 - progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      <span className="text-2xl font-mono font-bold text-cyan-300">{timeLeft}s</span>

      {/* Scoreboard */}
      <div className="flex w-full justify-between items-center px-4">
        <div className="text-center">
          <div className="text-3xl font-bold text-cyan-400">{myScore}</div>
          <div className="text-xs text-white/60">You</div>
        </div>
        <div className="text-white/40 text-lg font-bold">VS</div>
        <div className="text-center">
          <div className="text-3xl font-bold text-pink-400">{opScore}</div>
          <div className="text-xs text-white/60">{opponent?.nickname || 'Opponent'}</div>
        </div>
      </div>

      {/* Tap Button */}
      <motion.button
        onPointerDown={handleTap}
        whileTap={{ scale: 0.9 }}
        animate={tapEffect ? { scale: [1, 1.1, 1] } : {}}
        className={`
          w-40 h-40 rounded-full flex items-center justify-center
          text-4xl font-black text-white shadow-2xl select-none
          transition-colors duration-100
          ${timeLeft > 0
            ? 'bg-gradient-to-br from-cyan-500 to-purple-600 cursor-pointer active:from-cyan-600 active:to-purple-700'
            : 'bg-white/20 cursor-not-allowed'
          }
        `}
        disabled={timeLeft <= 0 || gameState?.status !== 'playing'}
      >
        {timeLeft > 0 ? 'TAP!' : <FaClock />}
      </motion.button>

      {/* Tap Ripple Effects */}
      <AnimatePresence>
        {tapEffect && (
          <motion.div
            initial={{ scale: 0, opacity: 0.5 }}
            animate={{ scale: 2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute w-40 h-40 rounded-full border-2 border-cyan-400 pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Live Difference Indicator */}
      {gameState?.status === 'playing' && (
        <div className={`text-sm font-bold ${myScore >= opScore ? 'text-green-400' : 'text-red-400'}`}>
          {myScore === opScore ? 'Tied!' : myScore > opScore ? `+${myScore - opScore} ahead` : `-${opScore - myScore} behind`}
        </div>
      )}
    </div>
  );
}
