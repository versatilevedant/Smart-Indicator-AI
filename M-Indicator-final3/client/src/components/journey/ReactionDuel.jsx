/**
 * ============================================================
 *  ReactionDuel.jsx — Reaction Speed Duel mini-game
 * ============================================================
 */
import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBolt, FaTrophy, FaFaceFrown, FaHandshake, FaEye, FaHand } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function ReactionDuel() {
  const gameState = useJourneyStore((s) => s.gameState);
  const gameAction = useJourneyStore((s) => s.gameAction);
  const user = useJourneyStore((s) => s.user);
  const [tapped, setTapped] = useState(false);
  const flashStartRef = useRef(null);

  const flashActive = gameState?.flashActive || false;
  const round = gameState?.round || 0;
  const reactionResult = gameState?.reactionResult;
  const myScore = gameState?.myScore || 0;
  const opScore = gameState?.opponentScore || 0;
  const opponent = gameState?.players?.find((p) => p.userId !== user?.id);

  // Track flash start time for local reaction measurement
  useEffect(() => {
    if (flashActive) {
      flashStartRef.current = Date.now();
      setTapped(false);
    }
  }, [flashActive, round]);

  // Reset tapped on new round
  useEffect(() => {
    setTapped(false);
  }, [round]);

  const handleReact = useCallback(() => {
    if (!flashActive || tapped) return;
    setTapped(true);
    const reactionTime = Date.now() - (gameState?.flashStartTime || Date.now());
    gameAction({ type: 'react', reactionTime });
  }, [flashActive, tapped, gameAction, gameState?.flashStartTime]);

  // Prevent accidental early taps
  const handleEarlyTap = () => {
    if (!flashActive && gameState?.status === 'playing' && !reactionResult) {
      gameAction({ type: 'react', reactionTime: 9999 }); // Penalty for early tap
      setTapped(true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-lg font-bold text-white"><FaBolt className="inline mr-1" /> Reaction Duel</h3>
        <p className="text-xs text-white/60">Tap when the screen flashes!</p>
        <p className="text-xs text-white/40 mt-1">Round {round}/5</p>
      </div>

      {/* Scores */}
      <div className="flex w-full justify-between items-center px-6">
        <div className="text-center">
          <div className="text-2xl font-bold text-cyan-400">{myScore}</div>
          <div className="text-xs text-white/60">You</div>
        </div>
        <div className="text-white/40 font-bold">VS</div>
        <div className="text-center">
          <div className="text-2xl font-bold text-pink-400">{opScore}</div>
          <div className="text-xs text-white/60">{opponent?.nickname || 'Opponent'}</div>
        </div>
      </div>

      {/* Flash Zone */}
      <motion.button
        onPointerDown={flashActive ? handleReact : handleEarlyTap}
        animate={flashActive ? {
          backgroundColor: ['rgba(0,255,100,0.8)', 'rgba(0,255,100,0.6)'],
          boxShadow: ['0 0 40px rgba(0,255,100,0.8)', '0 0 20px rgba(0,255,100,0.4)'],
        } : {}}
        transition={flashActive ? { duration: 0.3, repeat: Infinity, repeatType: 'reverse' } : {}}
        className={`
          w-48 h-48 rounded-2xl flex flex-col items-center justify-center
          text-white font-bold select-none transition-all duration-200
          ${flashActive
            ? 'bg-green-500/80 shadow-[0_0_40px_rgba(0,255,100,0.5)] cursor-pointer'
            : tapped
              ? 'bg-red-500/30 border border-red-500/50 cursor-not-allowed'
              : 'bg-white/10 border border-white/20 cursor-wait'
          }
        `}
        disabled={tapped}
      >
        {flashActive && !tapped && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-center"
          >
            <div className="text-5xl"><FaBolt /></div>
            <div className="text-lg mt-1">TAP NOW!</div>
          </motion.div>
        )}

        {!flashActive && !tapped && !reactionResult && (
          <div className="text-center">
            <div className="text-4xl mb-2"><FaEye /></div>
            <div className="text-sm text-white/60">Wait for flash…</div>
          </div>
        )}

        {tapped && !reactionResult && (
          <div className="text-center">
            <div className="text-3xl"><FaHand /></div>
            <div className="text-sm mt-1 text-white/60">Waiting for result…</div>
          </div>
        )}

        {reactionResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <div className="text-3xl mb-1">
              {reactionResult.winnerId === user?.id ? <FaTrophy /> : reactionResult.winnerId ? <FaFaceFrown /> : <FaHandshake />}
            </div>
            {reactionResult.times?.[user?.id] && (
              <div className="text-xs text-white/60">
                Your time: {reactionResult.times[user.id]}ms
              </div>
            )}
          </motion.div>
        )}
      </motion.button>

      {/* Round Result */}
      <AnimatePresence>
        {reactionResult && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center text-sm"
          >
            {reactionResult.winnerId === user?.id ? (
              <span className="text-green-400 font-bold">You were faster! <FaBolt className="inline" /></span>
            ) : reactionResult.winnerId ? (
              <span className="text-red-400 font-bold">Opponent was faster!</span>
            ) : (
              <span className="text-yellow-400 font-bold">It&apos;s a tie!</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Dots */}
      <div className="flex gap-2 mt-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`w-2.5 h-2.5 rounded-full transition-colors ${
              i < round ? 'bg-green-400' : 'bg-white/20'
            }`}
          />
        ))}
      </div>

      {/* Hint */}
      <p className="text-[10px] text-white/30 text-center">
        Don&apos;t tap early — false starts count as a penalty!
      </p>
    </div>
  );
}
