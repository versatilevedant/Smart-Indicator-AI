/**
 * ============================================================
 *  TicTacToe.jsx — Tic Tac Toe mini-game
 * ============================================================
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaXmark, FaCircle, FaBullseye, FaHourglass } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

const WIN_LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6],
];

export default function TicTacToe() {
  const gameState = useJourneyStore((s) => s.gameState);
  const gameAction = useJourneyStore((s) => s.gameAction);
  const user = useJourneyStore((s) => s.user);

  const board = gameState?.board || Array(9).fill(null);
  const currentTurn = gameState?.currentTurn;
  const symbols = gameState?.symbols || {};
  const mySymbol = symbols[user?.id] || 'X';
  const isMyTurn = currentTurn === user?.id;
  const opponent = gameState?.players?.find((p) => p.userId !== user?.id);
  const lastMove = gameState?.lastMove;

  // Detect winning line for highlight
  const winLine = (() => {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) return line;
    }
    return null;
  })();

  const handleCellClick = (index) => {
    if (!isMyTurn || board[index] !== null || gameState?.status === 'finished') return;
    gameAction({ cell: index });
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-lg font-bold text-white"><FaXmark className="inline mr-1" /> Tic Tac Toe <FaCircle className="inline ml-1" /></h3>
        <p className="text-xs text-white/60 mt-1">
          You are <span className={mySymbol === 'X' ? 'text-cyan-400 font-bold' : 'text-pink-400 font-bold'}>{mySymbol}</span>
        </p>
      </div>

      {/* Turn indicator */}
      <motion.div
        key={currentTurn}
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        className={`text-sm font-medium px-4 py-1.5 rounded-full ${
          isMyTurn
            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
            : 'bg-pink-500/20 text-pink-300 border border-pink-500/30'
        }`}
      >
        {isMyTurn ? <><FaBullseye className="inline mr-1" /> Your turn</> : <><FaHourglass className="inline mr-1" /> {opponent?.nickname || 'Opponent'}&apos;s turn</>}
      </motion.div>

      {/* Board */}
      <div className="grid grid-cols-3 gap-1.5 w-[240px] h-[240px]">
        {board.map((cell, i) => {
          const isWinCell = winLine?.includes(i);
          const isLastMove = lastMove?.cell === i;
          return (
            <motion.button
              key={i}
              whileTap={isMyTurn && !cell ? { scale: 0.9 } : {}}
              onClick={() => handleCellClick(i)}
              disabled={!isMyTurn || cell !== null}
              className={`
                w-[76px] h-[76px] rounded-xl flex items-center justify-center
                text-3xl font-black transition-all duration-200 select-none
                ${cell
                  ? isWinCell
                    ? 'bg-green-500/30 border-2 border-green-400 shadow-lg shadow-green-500/20'
                    : 'bg-white/10 border border-white/20'
                  : isMyTurn
                    ? 'bg-white/5 border border-white/10 hover:bg-white/15 hover:border-cyan-500/30 cursor-pointer'
                    : 'bg-white/5 border border-white/10 cursor-not-allowed'
                }
                ${isLastMove && !isWinCell ? 'ring-2 ring-yellow-400/40' : ''}
              `}
            >
              <AnimatePresence>
                {cell && (
                  <motion.span
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className={cell === 'X' ? 'text-cyan-400' : 'text-pink-400'}
                  >
                    {cell === 'X' ? '✕' : '○'}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      {/* Vs info */}
      <div className="flex items-center gap-6 text-sm">
        <div className="text-center">
          <span className="text-cyan-400 font-bold text-lg">{mySymbol === 'X' ? '✕' : '○'}</span>
          <div className="text-xs text-white/50">You</div>
        </div>
        <div className="text-white/20 font-bold">VS</div>
        <div className="text-center">
          <span className="text-pink-400 font-bold text-lg">{mySymbol === 'X' ? '○' : '✕'}</span>
          <div className="text-xs text-white/50">{opponent?.nickname || 'Opponent'}</div>
        </div>
      </div>
    </div>
  );
}
