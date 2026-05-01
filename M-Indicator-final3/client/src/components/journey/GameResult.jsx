/**
 * ============================================================
 *  GameResult.jsx — Post-game result screen
 * ============================================================
 */
import { motion } from 'framer-motion';
import { FaTrophy, FaFaceFrown, FaHandshake, FaGamepad } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function GameResult() {
  const gameState = useJourneyStore((s) => s.gameState);
  const clearGame = useJourneyStore((s) => s.clearGame);
  const addFriend = useJourneyStore((s) => s.addFriend);
  const user = useJourneyStore((s) => s.user);

  const result = gameState?.result;
  if (!result) return null;

  const opponent = gameState?.players?.find((p) => p.userId !== user?.id);
  const myResult = result.myResult; // 'win' | 'loss' | 'draw'

  const config = {
    win: { Icon: FaTrophy, title: 'Victory!', color: 'from-yellow-400 to-amber-600', text: 'text-yellow-300' },
    loss: { Icon: FaFaceFrown, title: 'Defeat', color: 'from-gray-500 to-gray-700', text: 'text-gray-300' },
    draw: { Icon: FaHandshake, title: 'Draw!', color: 'from-cyan-400 to-blue-600', text: 'text-cyan-300' },
  }[myResult] || { Icon: FaGamepad, title: 'Game Over', color: 'from-gray-500 to-gray-700', text: 'text-gray-300' };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-5 py-4"
    >
      {/* Animated Trophy/Icon */}
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', bounce: 0.5 }}
        className="text-6xl"
      >
        {<config.Icon />}
      </motion.div>

      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className={`text-2xl font-black ${config.text}`}
      >
        {config.title}
      </motion.h2>

      {/* Score Summary */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 mx-auto max-w-[250px]"
      >
        <div className="flex justify-between items-center">
          <div className="text-center">
            <div className="text-3xl font-black text-cyan-400">
              {result.scores?.[user?.id] ?? gameState?.myScore ?? 0}
            </div>
            <div className="text-xs text-white/50">You</div>
          </div>
          <div className="text-white/20 text-lg font-bold">—</div>
          <div className="text-center">
            <div className="text-3xl font-black text-pink-400">
              {opponent ? (result.scores?.[opponent.id] ?? gameState?.opponentScore ?? 0) : '?'}
            </div>
            <div className="text-xs text-white/50">{opponent?.nickname || 'Opponent'}</div>
          </div>
        </div>
      </motion.div>

      {/* Reputation Change */}
      {result.reputationChange !== undefined && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-sm text-white/60"
        >
          Reputation: <span className={result.reputationChange > 0 ? 'text-green-400' : 'text-red-400'}>
            {result.reputationChange > 0 ? '+' : ''}{result.reputationChange}
          </span>
        </motion.div>
      )}

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex flex-col gap-2 items-center"
      >
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={clearGame}
          className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold rounded-xl text-sm"
        >
          Play Again
        </motion.button>

        {opponent && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => addFriend(opponent.id)}
            className="px-5 py-2 bg-white/10 border border-white/20 text-white/80 rounded-xl text-xs"
          >
            + Add {opponent.nickname} as Friend
          </motion.button>
        )}

        {result.reason === 'disconnect' && (
          <p className="text-xs text-white/30">Opponent disconnected — you win by default!</p>
        )}
      </motion.div>
    </motion.div>
  );
}
