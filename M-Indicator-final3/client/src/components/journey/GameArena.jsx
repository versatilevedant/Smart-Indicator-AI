/**
 * ============================================================
 *  GameArena.jsx — Active game wrapper (routes to correct game)
 * ============================================================
 */
import { motion, AnimatePresence } from 'framer-motion';
import { FaRobot, FaHourglass } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';
import GuessStation from './GuessStation';
import ReactionDuel from './ReactionDuel';
import TicTacToe from './TicTacToe';
import Chess from './Chess';
import FlappyBird from './FlappyBird';
import RapidTap from './RapidTap';
import GameResult from './GameResult';

const GAME_COMPONENTS = {
  rapidTap: RapidTap,
  rapid_tap: RapidTap,
  flappyBird: FlappyBird,
  flappy_bird: FlappyBird,
  guess_station: GuessStation,
  guessStation: GuessStation,
  reaction_duel: ReactionDuel,
  reactionDuel: ReactionDuel,
  tic_tac_toe: TicTacToe,
  ticTacToe: TicTacToe,
  chess: Chess,
};

export default function GameArena() {
  const gameState = useJourneyStore((s) => s.gameState);
  const clearGame = useJourneyStore((s) => s.clearGame);
  const user = useJourneyStore((s) => s.user);

  if (!gameState) return null;

  const { status, gameType, countdown } = gameState;
  const opponent = gameState.players?.find((p) => p.userId !== user?.id);
  const GameComponent = GAME_COMPONENTS[gameType];

  /* ── Countdown ── */
  if (status === 'countdown') {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-white/60 text-sm">Game starting…</p>
        <motion.div
          key={countdown}
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          className="text-7xl font-black text-cyan-400"
        >
          {countdown}
        </motion.div>
        {opponent && (
          <p className="text-white/50 text-xs">
            vs <span className="text-pink-300">{opponent.nickname}</span>
          </p>
        )}
      </div>
    );
  }

  /* ── Waiting for opponent (skip for bot games) ── */
  if (status === 'waiting') {
    const isBot = gameState.players?.some((p) => p.userId === '__bot__');
    if (isBot) {
      // Bot games skip waiting — show a brief "Starting..." instead
      return (
        <div className="text-center py-12 space-y-3">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="text-4xl mx-auto w-fit"
          >
            <FaRobot />
          </motion.div>
          <p className="text-white/60 text-sm">Setting up Bot game…</p>
        </div>
      );
    }

    return (
      <div className="text-center py-12 space-y-3">
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="text-4xl mx-auto w-fit"
        >
          <FaHourglass />
        </motion.div>
        <p className="text-white/60 text-sm">Waiting for opponent to join…</p>
        <button
          onClick={clearGame}
          className="text-xs text-white/40 underline mt-2"
        >
          Cancel
        </button>
      </div>
    );
  }

  /* ── Finished ── */
  if (status === 'finished') {
    return <GameResult />;
  }

  /* ── Playing ── */
  if (status === 'playing' && GameComponent) {
    return (
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden">
        <GameComponent />
      </div>
    );
  }

  return null;
}
