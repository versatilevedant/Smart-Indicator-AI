/**
 * ============================================================
 *  GameLobby.jsx — Matchmaking + game selection lobby
 * ============================================================
 */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaXmark, FaChess, FaDove, FaTrainSubway, FaBullseye, FaGamepad, FaRobot, FaGlobe } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

const GAMES = [
  { id: 'ticTacToe', name: 'Tic Tac Toe', Icon: FaXmark, desc: 'Classic 3×3 — outsmart your rival', color: 'from-indigo-500 to-violet-600' },
  { id: 'chess', name: 'Chess', Icon: FaChess, desc: 'Full 8×8 board — checkmate to win', color: 'from-amber-600 to-yellow-700' },
  { id: 'flappyBird', name: 'Flappy Bird', Icon: FaDove, desc: '2-player side-by-side pipe dodge', color: 'from-cyan-500 to-blue-600' },
  { id: 'guessStation', name: 'Guess Station', Icon: FaTrainSubway, desc: 'Mumbai station quiz – 5 rounds', color: 'from-yellow-500 to-orange-600' },
  { id: 'reactionDuel', name: 'Reaction Duel', Icon: FaBullseye, desc: 'React to the flash first – 5 rounds', color: 'from-green-500 to-emerald-600' },
];

export default function GameLobby() {
  const matchState = useJourneyStore((s) => s.matchState);
  const findMatch = useJourneyStore((s) => s.findMatch);
  const cancelMatch = useJourneyStore((s) => s.cancelMatch);
  const playBot = useJourneyStore((s) => s.playBot);
  const pendingInvite = useJourneyStore((s) => s.pendingInvite);
  const acceptInvite = useJourneyStore((s) => s.acceptInvite);
  const declineInvite = useJourneyStore((s) => s.declineInvite);

  const [selectedGame, setSelectedGame] = useState(null);
  const [showPicker, setShowPicker] = useState(null); // game id for mode picker

  const handleSelectGame = (gameId) => {
    setShowPicker(showPicker === gameId ? null : gameId);
  };

  const handlePlayOnline = (gameType) => {
    setSelectedGame(gameType);
    setShowPicker(null);
    findMatch(gameType);
  };

  const handlePlayBot = (gameType) => {
    setShowPicker(null);
    playBot(gameType);
  };

  /* Incoming invite overlay */
  if (matchState === 'inviteReceived' && pendingInvite) {
    const game = GAMES.find((g) => g.id === pendingInvite.gameType) || GAMES[0];
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/5 backdrop-blur-md border border-cyan-500/30 rounded-2xl p-5 text-center space-y-4"
      >
        <div className="text-4xl"><game.Icon /></div>
        <p className="text-white font-medium">
          <span className="text-cyan-300">{pendingInvite.fromNickname}</span> wants to play{' '}
          <span className="font-bold">{game.name}</span>!
        </p>
        <div className="flex gap-3 justify-center">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => acceptInvite(pendingInvite.roomId)}
            className="px-6 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl"
          >
            Accept
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => declineInvite(pendingInvite.roomId)}
            className="px-6 py-2.5 bg-white/10 border border-white/20 text-white/80 rounded-xl"
          >
            Decline
          </motion.button>
        </div>
      </motion.div>
    );
  }

  /* Searching state */
  if (matchState === 'searching') {
    const game = GAMES.find((g) => g.id === selectedGame) || GAMES[0];
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-8 space-y-4"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="text-5xl mx-auto w-fit"
        >
          <game.Icon />
        </motion.div>
        <div>
          <p className="text-white font-medium">Finding opponent for {game.name}…</p>
          <motion.div
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="text-xs text-white/40 mt-1"
          >
            Searching nearby players
          </motion.div>
        </div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={cancelMatch}
          className="px-5 py-2 bg-white/10 border border-white/20 text-white/70 rounded-xl text-sm"
        >
          Cancel
        </motion.button>
      </motion.div>
    );
  }

  /* Game selection */
  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-white flex items-center gap-2"><FaGamepad className="text-lg text-cyan-400" /> Choose a Game</h3>
      <div className="space-y-3">
        {GAMES.map((game) => (
          <div key={game.id}>
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSelectGame(game.id)}
              className="w-full flex items-center gap-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 rounded-2xl p-4 transition-all group text-left"
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${game.color} flex items-center justify-center text-3xl shadow-lg shrink-0`}>
                <game.Icon />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-white font-semibold text-base">{game.name}</div>
                <div className="text-sm text-white/50 mt-0.5">{game.desc}</div>
              </div>
              <div className={`transition-transform ${showPicker === game.id ? 'rotate-90' : ''} text-white/30 group-hover:text-cyan-300 text-lg`}>▶</div>
            </motion.button>

            {/* Mode picker */}
            <AnimatePresence>
              {showPicker === game.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="flex gap-3 pt-3 pl-[80px]">
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePlayBot(game.id)}
                      className="flex-1 py-3 px-4 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-300 rounded-xl text-sm font-semibold hover:from-purple-500/30 hover:to-pink-500/30 transition-all"
                    >
                      <FaRobot className="inline mr-1.5" /> vs Bot
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePlayOnline(game.id)}
                      className="flex-1 py-3 px-4 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-300 rounded-xl text-sm font-semibold hover:from-cyan-500/30 hover:to-blue-500/30 transition-all"
                    >
                      <FaGlobe className="inline mr-1.5" /> Online
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
