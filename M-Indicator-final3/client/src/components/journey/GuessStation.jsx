/**
 * ============================================================
 *  GuessStation.jsx — Guess the Station quiz mini-game
 * ============================================================
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTrainSubway, FaCircleCheck, FaCircleXmark, FaBolt } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

const ROUND_DURATION = 10;

export default function GuessStation() {
  const gameState = useJourneyStore((s) => s.gameState);
  const gameAction = useJourneyStore((s) => s.gameAction);
  const user = useJourneyStore((s) => s.user);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION);
  const [selected, setSelected] = useState(null);

  const question = gameState?.question;
  const options = gameState?.options || [];
  const questionIndex = gameState?.questionIndex ?? 0;
  const round = questionIndex + 1;
  const answerResult = gameState?.answerResult;
  const myScore = gameState?.myScore || 0;
  const opScore = gameState?.opponentScore || 0;
  const opponent = gameState?.players?.find((p) => p.userId !== user?.id);

  // Reset selection and timer on new question
  useEffect(() => {
    if (question) {
      setSelected(null);
      setTimeLeft(ROUND_DURATION);
    }
  }, [question, round]);

  // Countdown per question
  useEffect(() => {
    if (gameState?.status !== 'playing' || !question) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(id); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [question, round, gameState?.status]);

  const handleAnswer = (option, index) => {
    if (selected !== null) return;
    setSelected(index);
    gameAction({ answer: option, questionIndex });
  };

  const getOptionStyle = (index) => {
    if (selected === null) {
      return 'bg-white/10 hover:bg-white/20 border-white/20 cursor-pointer';
    }
    if (!answerResult) {
      return index === selected
        ? 'bg-cyan-500/30 border-cyan-500'
        : 'bg-white/5 border-white/10 opacity-50';
    }
    if (answerResult.correct && index === selected) {
      return 'bg-green-500/30 border-green-500';
    }
    if (!answerResult.correct && index === selected) {
      return 'bg-red-500/30 border-red-500';
    }
    return 'bg-white/5 border-white/10 opacity-50';
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-lg font-bold text-white"><FaTrainSubway className="inline mr-1" /> Guess the Station</h3>
        <div className="flex gap-4 items-center justify-center text-xs text-white/60 mt-1">
          <span>Round {round}/5</span>
          <span className="text-cyan-300 font-mono font-bold text-lg">{timeLeft}s</span>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-yellow-400 to-red-500 rounded-full"
          animate={{ width: `${(timeLeft / ROUND_DURATION) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Scores */}
      <div className="flex w-full justify-between items-center px-4">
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

      {/* Question */}
      <AnimatePresence mode="wait">
        {question && (
          <motion.div
            key={`q-${round}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10"
          >
            <p className="text-white text-center font-medium text-sm mb-4">
              {question}
            </p>

            <div className="grid grid-cols-2 gap-2">
              {options.map((opt, i) => (
                <motion.button
                  key={`opt-${round}-${i}`}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleAnswer(opt, i)}
                  disabled={selected !== null}
                  className={`
                    p-3 rounded-lg border text-sm font-medium text-white
                    transition-all duration-200 ${getOptionStyle(i)}
                  `}
                >
                  {opt}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Answer Feedback */}
      <AnimatePresence>
        {answerResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className={`text-center p-2 rounded-lg text-sm font-bold ${
              answerResult.correct ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {answerResult.correct ? <><FaCircleCheck className="inline mr-1" />Correct!</> : <><FaCircleXmark className="inline mr-1" />Answer: {answerResult.correctAnswer}</>}
            {answerResult.firstToAnswer && (
              <span className="ml-2 text-yellow-400"><FaBolt className="inline mr-1" />Speed Bonus!</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Dots */}
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`w-2.5 h-2.5 rounded-full transition-colors ${
              i < round ? 'bg-cyan-400' : 'bg-white/20'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
