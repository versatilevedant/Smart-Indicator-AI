/**
 * ============================================================
 *  Chess.jsx — Premium Chess mini-game UI
 *  Wood-themed board with golden accents
 * ============================================================
 */
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTriangleExclamation, FaCrown, FaHandshake, FaHourglass, FaRobot } from 'react-icons/fa6';
import { HiOutlineSparkles } from 'react-icons/hi2';
import useJourneyStore from '../../store/journeyStore';

/* ─── Piece Unicode symbols ─── */
const PIECE_ICONS = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

const PIECE_VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const CELL = 52;           // px per cell → 416 px board
const BOARD = CELL * 8;

/* ─── Board colours (walnut & maple) ─── */
const SQ_LIGHT = '#F0D9B5';
const SQ_DARK  = '#B58863';
const SQ_SEL   = '#F6F669';    // bright yellow selection
const SQ_LAST  = '#CDD26A88';  // last-move highlight
const SQ_CHECK = '#FF6B6B';    // king in check

function pt(piece) { return piece ? piece[1] : null; }

function materialScore(pieces) {
  return pieces.reduce((s, p) => s + (PIECE_VALUE[pt(p)] || 0), 0);
}

export default function Chess() {
  const gameState = useJourneyStore((s) => s.gameState);
  const gameAction = useJourneyStore((s) => s.gameAction);
  const user = useJourneyStore((s) => s.user);

  const [selected, setSelected] = useState(null);

  const board = gameState?.board || Array(64).fill(null);
  const currentTurn = gameState?.currentTurn;
  const colors = gameState?.colors || {};
  const myColor = colors[user?.id] || 'w';
  const isMyTurn = currentTurn === user?.id;
  const opponent = gameState?.players?.find((p) => p.userId !== user?.id);
  const lastMove = gameState?.lastMove;
  const chessStatus = gameState?.chessStatus || 'playing';
  const legalMoves = gameState?.legalMoves || [];
  const capturedPieces = gameState?.capturedPieces || { w: [], b: [] };

  const destinations = useMemo(() => {
    if (selected === null || !isMyTurn) return new Set();
    return new Set(legalMoves.filter((m) => m.from === selected).map((m) => m.to));
  }, [selected, isMyTurn, legalMoves]);

  const flipped = myColor === 'b';

  /* Material advantage calculation */
  const myCaptures = capturedPieces[myColor === 'w' ? 'b' : 'w'] || [];
  const oppCaptures = capturedPieces[myColor] || [];
  const myMatAdv = materialScore(myCaptures) - materialScore(oppCaptures);
  const oppMatAdv = -myMatAdv;

  const handleCellClick = (index) => {
    if (gameState?.status === 'finished') return;
    const piece = board[index];

    if (selected !== null && destinations.has(index)) {
      gameAction({ from: selected, to: index });
      setSelected(null);
      return;
    }
    if (piece && piece[0] === myColor && isMyTurn) {
      setSelected(index);
      return;
    }
    setSelected(null);
  };

  const renderCaptured = (pieces, matAdv) => {
    if (!pieces.length) return <span className="text-white/15 text-xs italic">none</span>;
    return (
      <div className="flex items-center gap-0.5 flex-wrap">
        {pieces.map((p, i) => (
          <span key={i} style={{ fontSize: 16, opacity: 0.85 }}>{PIECE_ICONS[p] || ''}</span>
        ))}
        {matAdv > 0 && (
          <span className="text-emerald-400 text-xs font-bold ml-1">+{matAdv}</span>
        )}
      </div>
    );
  };

  /* Status banner config */
  const statusConfig = {
    check:     { text: 'CHECK', bg: 'from-red-600/40 to-red-800/30',  border: 'border-red-500/50',    glow: 'shadow-red-500/20' },
    checkmate: { text: 'CHECKMATE', bg: 'from-amber-500/40 to-yellow-700/30', border: 'border-amber-400/60', glow: 'shadow-amber-400/20' },
    stalemate: { text: 'STALEMATE', bg: 'from-gray-500/40 to-gray-700/30',   border: 'border-gray-400/40',  glow: 'shadow-gray-400/15' },
    draw:      { text: 'DRAW',      bg: 'from-gray-500/40 to-gray-700/30',   border: 'border-gray-400/40',  glow: 'shadow-gray-400/15' },
  };
  const sc = statusConfig[chessStatus];

  return (
    <div className="flex flex-col items-center gap-2.5 px-3 py-4"
      style={{ background: 'linear-gradient(180deg, rgba(30,20,10,0.6) 0%, rgba(20,15,8,0.4) 100%)' }}
    >
      {/* ── Header ── */}
      <div className="text-center space-y-0.5">
        <h3 className="text-lg font-black tracking-widest"
          style={{
            background: 'linear-gradient(135deg, #FFD700, #FFA500, #FFD700)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '0.15em',
          }}
        >
          ♔ CHESS ♚
        </h3>
        <p className="text-[11px] text-white/40">
          Playing as{' '}
          <span className={`font-bold ${myColor === 'w' ? 'text-amber-200' : 'text-gray-300'}`}>
            {myColor === 'w' ? 'White' : 'Black'}
          </span>
        </p>
      </div>

      {/* ── Status banner ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentTurn}-${chessStatus}`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.2 }}
          className={`
            text-xs font-bold px-5 py-1.5 rounded-full border backdrop-blur-sm
            ${sc
              ? `bg-gradient-to-r ${sc.bg} ${sc.border} shadow-lg ${sc.glow}`
              : isMyTurn
                ? 'bg-gradient-to-r from-emerald-600/30 to-emerald-800/20 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-gradient-to-r from-rose-600/20 to-rose-800/15 border-rose-400/30'
            }
          `}
        >
          <span className="drop-shadow-sm">
            {sc ? sc.text + ' — ' : ''}
            {(chessStatus === 'playing' || chessStatus === 'check')
              ? (isMyTurn
                  ? <><HiOutlineSparkles className="inline mr-1" />Your move</>
                  : <><FaHourglass className="inline mr-1" />{opponent?.nickname || 'Bot'} thinking…</>)
              : ''}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* ── Opponent info bar ── */}
      <div className="flex items-center justify-between w-full px-1" style={{ maxWidth: BOARD + 36 }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-base"
            style={{
              background: myColor === 'w'
                ? 'linear-gradient(135deg, #333, #111)'
                : 'linear-gradient(135deg, #F5F5F5, #DDD)',
              border: `2px solid ${!isMyTurn ? '#FFD700' : '#555'}`,
              boxShadow: !isMyTurn ? '0 0 8px rgba(255,215,0,0.3)' : 'none',
            }}
          >
            {myColor === 'w' ? '♚' : '♔'}
          </div>
          <div>
            <div className="text-xs font-semibold text-white/80">{opponent?.nickname || 'TrainBot'}</div>
            <div className="flex gap-0.5">{renderCaptured(oppCaptures, oppMatAdv)}</div>
          </div>
        </div>
        {!isMyTurn && chessStatus === 'playing' && (
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="flex gap-0.5"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          </motion.div>
        )}
      </div>

      {/* ═══ Board ═══ */}
      <div className="relative rounded-lg overflow-hidden"
        style={{
          boxShadow: '0 8px 32px rgba(0,0,0,0.5), 0 0 0 2px #8B6914, 0 0 0 4px #5C4A0E, inset 0 0 12px rgba(0,0,0,0.2)',
          border: '3px solid #A07C28',
        }}
      >
        <div className="flex">
          {/* Rank labels left */}
          <div className="flex flex-col justify-around"
            style={{ height: BOARD, width: 16, background: '#5C4A0E' }}
          >
            {Array.from({ length: 8 }).map((_, r) => (
              <div key={r} className="text-[10px] font-mono font-bold select-none text-center"
                style={{ color: '#A07C28' }}
              >
                {flipped ? RANKS[7 - r] : RANKS[r]}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-8" style={{ width: BOARD, height: BOARD }}>
            {Array.from({ length: 64 }).map((_, rawIdx) => {
              const i = flipped ? 63 - rawIdx : rawIdx;
              const row = Math.floor(rawIdx / 8);
              const col = rawIdx % 8;
              const isLight = (row + col) % 2 === 0;
              const piece = board[i];
              const isSelected = selected === i;
              const isDest = destinations.has(i);
              const isLastFrom = lastMove?.from === i;
              const isLastTo = lastMove?.to === i;
              const oppColor = myColor === 'w' ? 'b' : 'w';
              const turnColor = isMyTurn ? myColor : oppColor;
              const isKingInCheck =
                chessStatus === 'check' && piece && pt(piece) === 'K' && piece[0] === turnColor;

              /* Cell background */
              let bg;
              if (isKingInCheck)    bg = SQ_CHECK;
              else if (isSelected)  bg = SQ_SEL;
              else if (isLastTo)    bg = isLight ? '#CDD26A' : '#AAA23A';
              else if (isLastFrom)  bg = isLight ? '#CDD26A88' : '#AAA23A88';
              else                  bg = isLight ? SQ_LIGHT : SQ_DARK;

              const isClickable = isMyTurn && ((piece && piece[0] === myColor) || isDest);

              return (
                <motion.button
                  key={rawIdx}
                  onClick={() => handleCellClick(i)}
                  whileTap={isClickable ? { scale: 0.92 } : {}}
                  style={{ width: CELL, height: CELL, backgroundColor: bg }}
                  className={`
                    relative flex items-center justify-center select-none transition-colors duration-100
                    ${isClickable ? 'cursor-pointer' : 'cursor-default'}
                    ${isSelected ? 'z-10' : ''}
                  `}
                >
                  {/* Selected glow ring */}
                  {isSelected && (
                    <motion.div
                      layoutId="sel-ring"
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        border: '3px solid #FFD700',
                        boxShadow: 'inset 0 0 8px rgba(255,215,0,0.4), 0 0 8px rgba(255,215,0,0.3)',
                      }}
                    />
                  )}

                  {/* King check glow */}
                  {isKingInCheck && (
                    <motion.div
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                      className="absolute inset-0 pointer-events-none rounded-sm"
                      style={{
                        boxShadow: 'inset 0 0 14px rgba(255,60,60,0.6), 0 0 10px rgba(255,60,60,0.4)',
                      }}
                    />
                  )}

                  {/* Move dot (empty square) */}
                  {isDest && !piece && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute rounded-full"
                      style={{
                        width: CELL * 0.3,
                        height: CELL * 0.3,
                        background: 'radial-gradient(circle, rgba(0,0,0,0.35) 40%, transparent 70%)',
                      }}
                    />
                  )}

                  {/* Capture indicator (occupied square) */}
                  {isDest && piece && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute inset-[3px] rounded-full pointer-events-none"
                      style={{
                        border: '3px solid rgba(220,38,38,0.5)',
                        boxShadow: 'inset 0 0 6px rgba(220,38,38,0.2)',
                      }}
                    />
                  )}

                  {/* Piece */}
                  {piece && (
                    <motion.span
                      key={`${i}-${piece}`}
                      initial={lastMove?.to === i ? { scale: 1.2, opacity: 0.7 } : false}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="select-none pointer-events-none"
                      style={{
                        fontSize: CELL * 0.75,
                        lineHeight: 1,
                        color: piece[0] === 'w' ? '#FFF8E7' : '#1a1a1a',
                        filter: piece[0] === 'w'
                          ? 'drop-shadow(0 2px 3px rgba(0,0,0,0.7)) drop-shadow(0 0 1px rgba(0,0,0,0.4))'
                          : 'drop-shadow(0 2px 3px rgba(255,255,255,0.25)) drop-shadow(0 0 1px rgba(255,255,255,0.2))',
                      }}
                    >
                      {PIECE_ICONS[piece] || ''}
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Rank labels right */}
          <div className="flex flex-col justify-around"
            style={{ height: BOARD, width: 16, background: '#5C4A0E' }}
          >
            {Array.from({ length: 8 }).map((_, r) => (
              <div key={r} className="text-[10px] font-mono font-bold select-none text-center"
                style={{ color: '#A07C28' }}
              >
                {flipped ? RANKS[7 - r] : RANKS[r]}
              </div>
            ))}
          </div>
        </div>

        {/* File labels bottom */}
        <div className="flex" style={{ background: '#5C4A0E' }}>
          <div style={{ width: 16 }} />
          <div className="flex" style={{ width: BOARD }}>
            {Array.from({ length: 8 }).map((_, c) => (
              <div key={c} className="text-center text-[10px] font-mono font-bold select-none"
                style={{ width: CELL, color: '#A07C28', padding: '2px 0' }}
              >
                {flipped ? FILES[7 - c] : FILES[c]}
              </div>
            ))}
          </div>
          <div style={{ width: 16 }} />
        </div>
      </div>

      {/* ── My info bar ── */}
      <div className="flex items-center justify-between w-full px-1" style={{ maxWidth: BOARD + 36 }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-base"
            style={{
              background: myColor === 'w'
                ? 'linear-gradient(135deg, #F5F5F5, #DDD)'
                : 'linear-gradient(135deg, #333, #111)',
              border: `2px solid ${isMyTurn ? '#FFD700' : '#555'}`,
              boxShadow: isMyTurn ? '0 0 8px rgba(255,215,0,0.3)' : 'none',
            }}
          >
            {myColor === 'w' ? '♔' : '♚'}
          </div>
          <div>
            <div className="text-xs font-semibold text-white/80">You</div>
            <div className="flex gap-0.5">{renderCaptured(myCaptures, myMatAdv)}</div>
          </div>
        </div>
        {isMyTurn && chessStatus === 'playing' && (
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="flex gap-0.5"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          </motion.div>
        )}
      </div>

      {/* ── Help text ── */}
      {gameState?.status !== 'finished' && isMyTurn && selected === null && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-[11px] text-amber-200/30 font-medium"
        >
          Tap a piece to select, then tap destination
        </motion.p>
      )}
    </div>
  );
}
