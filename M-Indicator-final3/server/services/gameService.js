/**
 * ============================================================
 *  gameService.js — Server-authoritative game logic
 * ============================================================
 *
 *  5 mini-games:
 *   1. Rapid Tap Challenge — 20s, most taps wins
 *   2. Guess the Station  — timed quiz, both answer
 *   3. Reaction Speed Duel — random flash, first tap wins
 *   4. Tic Tac Toe — classic 3×3 grid, X goes first
 *   5. Chess — simplified 8×8 chess
 */
import { v4 as uuidv4 } from 'uuid';
import { gameStmts, userStmts, friendStmts } from '../db.js';

// ─── Bot player constant ───
export const BOT_ID = '__bot__';
export const BOT_NICKNAME = 'TrainBot 🤖';

// ─── Mumbai station quiz data ───
const STATION_QUESTIONS = [
  { q: 'Which station is the terminus of the Western Line?', a: 'Churchgate', opts: ['Churchgate', 'CST', 'Dadar', 'Andheri'] },
  { q: 'Which station connects Western and Central lines?', a: 'Dadar', opts: ['Bandra', 'Dadar', 'Kurla', 'Thane'] },
  { q: 'Which is the busiest suburban station in Mumbai?', a: 'CST', opts: ['Dadar', 'CST', 'Andheri', 'Borivali'] },
  { q: 'How many platforms does Borivali station have?', a: '10', opts: ['6', '8', '10', '12'] },
  { q: 'Which line runs Panvel–Andheri?', a: 'Harbour', opts: ['Western', 'Central', 'Harbour', 'Trans-Harbour'] },
  { q: 'Jogeshwari is on which line?', a: 'Western', opts: ['Western', 'Central', 'Harbour', 'Metro'] },
  { q: 'Which station is closest to Mumbai Airport?', a: 'Vile Parle', opts: ['Andheri', 'Vile Parle', 'Santacruz', 'Khar'] },
  { q: 'Where is Siddhivinayak Temple nearest station?', a: 'Dadar', opts: ['Prabhadevi', 'Dadar', 'Parel', 'Elphinstone'] },
  { q: 'Thane station is on which line?', a: 'Central', opts: ['Western', 'Central', 'Harbour', 'Metro'] },
  { q: 'Which is the last station on the Harbour line going North?', a: 'Andheri', opts: ['Goregaon', 'Andheri', 'Bandra', 'Jogeshwari'] },
  { q: 'Marine Lines is between which stations?', a: 'Churchgate & Charni Road', opts: ['Churchgate & Charni Road', 'Grant Road & Charni Road', 'CST & Masjid', 'Dadar & Matunga'] },
  { q: 'Which AC local was introduced first in Mumbai?', a: 'Western Line', opts: ['Western Line', 'Central Line', 'Harbour Line', 'Trans-Harbour'] },
];

// ─── Active game rooms (in-memory) ───
const rooms = new Map();

export function getRoom(roomId) {
  return rooms.get(roomId);
}

export function getAllRooms() {
  return rooms;
}

/**
 * Create a new game room.
 */
export function createGameRoom(gameType, player1Id) {
  const roomId = `game_${uuidv4().slice(0, 8)}`;
  const room = {
    roomId,
    gameType,
    players: [player1Id],
    state: 'waiting', // waiting | countdown | playing | finished
    scores: {},
    gameData: {},
    createdAt: Date.now(),
  };
  room.scores[player1Id] = 0;
  rooms.set(roomId, room);
  return room;
}

/**
 * Join an existing game room.
 */
export function joinGameRoom(roomId, player2Id) {
  const room = rooms.get(roomId);
  if (!room || room.players.length >= 2) return null;
  if (room.players.includes(player2Id)) return room;
  room.players.push(player2Id);
  room.scores[player2Id] = 0;
  return room;
}

/**
 * Initialize game state based on type.
 */
export function initGame(roomId) {
  const room = rooms.get(roomId);
  if (!room || room.players.length < 2) return null;

  room.state = 'countdown';

  switch (room.gameType) {
    case 'rapidTap':
      room.gameData = {
        duration: 20000,
        startTime: null,
        taps: { [room.players[0]]: 0, [room.players[1]]: 0 },
      };
      break;

    case 'guessStation': {
      // Pick 5 random questions
      const shuffled = [...STATION_QUESTIONS].sort(() => Math.random() - 0.5);
      const questions = shuffled.slice(0, 5).map((q, i) => ({
        ...q,
        index: i,
        opts: [...q.opts].sort(() => Math.random() - 0.5),
      }));
      room.gameData = {
        questions,
        currentQ: 0,
        answers: { [room.players[0]]: [], [room.players[1]]: [] },
        timePerQ: 10000,
        startTime: null,
      };
      break;
    }

    case 'reactionDuel':
      room.gameData = {
        rounds: 5,
        currentRound: 0,
        flashTime: null,
        roundResults: [],
        roundActive: false,
        reacted: {},
      };
      break;

    case 'ticTacToe': {
      // Random who goes first (X always first)
      const first = Math.random() < 0.5 ? room.players[0] : room.players[1];
      const second = room.players.find((p) => p !== first);
      room.gameData = {
        board: Array(9).fill(null),  // 3×3 flat array
        symbols: { [first]: 'X', [second]: 'O' },
        currentTurn: first,
        moveCount: 0,
        winner: null,
      };
      break;
    }

    case 'chess': {
      const white = Math.random() < 0.5 ? room.players[0] : room.players[1];
      const black = room.players.find((p) => p !== white);
      const chessBoard = createChessBoard();
      room.gameData = {
        board: chessBoard,
        colors: { [white]: 'w', [black]: 'b' },
        currentTurn: white,
        moveHistory: [],
        capturedPieces: { w: [], b: [] },
        chessStatus: 'playing', // playing | check | checkmate | stalemate | draw
        halfMoveClock: 0,
        winner: null,
        legalMoves: getLegalMoves(chessBoard, 'w'), // white always moves first
      };
      break;
    }

    case 'flappyBird': {
      const BIRD_X = 60;
      const START_Y = 200;
      const birdState = {};
      for (const p of room.players) {
        birdState[p] = { x: BIRD_X, y: START_Y, vy: 0 };
      }
      room.gameData = {
        duration: 60000, // 60 seconds
        birds: birdState,
        pipes: [],
        alive: { [room.players[0]]: true, [room.players[1]]: true },
        pipeTimer: 0,
        tickInterval: null,
        startTime: null,
        pipeSpeed: 2.5,
      };
      break;
    }
  }

  return room;
}

/**
 * Start the game (called after countdown).
 */
export function startGame(roomId) {
  const room = rooms.get(roomId);
  if (!room) return null;
  room.state = 'playing';
  if (room.gameData) room.gameData.startTime = Date.now();
  return room;
}

/**
 * Process a game action (tap, answer, react).
 */
export function processAction(roomId, playerId, action) {
  const room = rooms.get(roomId);
  if (!room || room.state !== 'playing') return null;

  switch (room.gameType) {
    case 'rapidTap':
      return processRapidTap(room, playerId, action);
    case 'guessStation':
      return processGuessStation(room, playerId, action);
    case 'reactionDuel':
      return processReactionDuel(room, playerId, action);
    case 'ticTacToe':
      return processTicTacToe(room, playerId, action);
    case 'chess':
      return processChess(room, playerId, action);
    case 'flappyBird':
      return processFlappyBird(room, playerId, action);
  }
  return null;
}

function processRapidTap(room, playerId, _action) {
  const elapsed = Date.now() - room.gameData.startTime;
  if (elapsed > room.gameData.duration) return finishGame(room);

  room.gameData.taps[playerId] = (room.gameData.taps[playerId] || 0) + 1;
  room.scores[playerId] = room.gameData.taps[playerId];

  return {
    type: 'tap_update',
    scores: { ...room.scores },
    timeLeft: Math.max(0, room.gameData.duration - elapsed),
  };
}

function processGuessStation(room, playerId, action) {
  const { answer, questionIndex } = action;
  const gd = room.gameData;

  // Record answer
  if (!gd.answers[playerId]) gd.answers[playerId] = [];
  if (gd.answers[playerId].length > questionIndex) return null; // Already answered

  const correct = gd.questions[questionIndex]?.a === answer;
  gd.answers[playerId].push({ answer, correct, questionIndex });

  if (correct) {
    room.scores[playerId] = (room.scores[playerId] || 0) + 1;
  }

  // Check if both answered this question
  const bothAnswered = room.players.every(
    (p) => gd.answers[p] && gd.answers[p].length > questionIndex
  );

  if (bothAnswered) {
    gd.currentQ = questionIndex + 1;
    if (gd.currentQ >= gd.questions.length) {
      return finishGame(room);
    }
    return {
      type: 'next_question',
      currentQ: gd.currentQ,
      question: gd.questions[gd.currentQ],
      scores: { ...room.scores },
      correctAnswer: gd.questions[questionIndex].a,
    };
  }

  return {
    type: 'answer_recorded',
    playerId,
    correct,
    correctAnswer: gd.questions[questionIndex]?.a,
    scores: { ...room.scores },
  };
}

function processReactionDuel(room, playerId, _action) {
  const gd = room.gameData;
  if (!gd.roundActive || !gd.flashTime) return null;

  const reactionTime = Date.now() - gd.flashTime;

  if (gd.reacted[playerId]) return null; // Already reacted
  gd.reacted[playerId] = reactionTime;

  // First to react wins the round (if valid — not too fast)
  if (reactionTime < 100) {
    // False start — penalty
    return { type: 'false_start', playerId };
  }

  // Check if both reacted
  const bothReacted = room.players.every((p) => gd.reacted[p]);

  if (bothReacted || Object.keys(gd.reacted).length === 1) {
    // Wait a moment for second player
    if (!bothReacted) {
      return { type: 'reaction_recorded', playerId, time: reactionTime };
    }

    // Both reacted — determine round winner
    const [p1, p2] = room.players;
    const t1 = gd.reacted[p1] || 99999;
    const t2 = gd.reacted[p2] || 99999;
    const roundWinner = t1 < t2 ? p1 : p2;

    room.scores[roundWinner] = (room.scores[roundWinner] || 0) + 1;
    gd.roundResults.push({ round: gd.currentRound, winner: roundWinner, times: { [p1]: t1, [p2]: t2 } });
    gd.currentRound++;
    gd.roundActive = false;
    gd.reacted = {};

    if (gd.currentRound >= gd.rounds) {
      return finishGame(room);
    }

    return {
      type: 'round_result',
      roundWinner,
      scores: { ...room.scores },
      round: gd.currentRound,
      times: { [p1]: t1, [p2]: t2 },
    };
  }

  return { type: 'reaction_recorded', playerId, time: reactionTime };
}

/**
 * Trigger flash for reaction duel.
 */
export function triggerFlash(roomId) {
  const room = rooms.get(roomId);
  if (!room || room.gameType !== 'reactionDuel') return null;
  room.gameData.roundActive = true;
  room.gameData.flashTime = Date.now();
  room.gameData.reacted = {};
  return { type: 'flash', round: room.gameData.currentRound };
}

/**
 * Finish game — determine winner, record stats.
 */
function finishGame(room) {
  room.state = 'finished';
  const [p1, p2] = room.players;
  const s1 = room.scores[p1] || 0;
  const s2 = room.scores[p2] || 0;
  const winner = s1 > s2 ? p1 : s2 > s1 ? p2 : null;
  const duration = Math.round((Date.now() - (room.gameData.startTime || room.createdAt)) / 1000);

  // Persist to DB (skip for bot games)
  const isBot = p1 === BOT_ID || p2 === BOT_ID;
  try {
    if (!isBot) {
      gameStmts.record.run(room.roomId, room.gameType, p1, p2, winner, s1, s2, duration);
    }
    if (winner && winner !== BOT_ID) {
      userStmts.addWin.run(winner);
      const loser = winner === p1 ? p2 : p1;
      if (loser !== BOT_ID) userStmts.addLoss.run(loser);
      userStmts.addRep.run(3, winner);
      if (loser !== BOT_ID) userStmts.addRep.run(1, loser);
    } else if (!winner && !isBot) {
      userStmts.addLoss.run(p1);
      userStmts.addLoss.run(p2);
      userStmts.addRep.run(1, p1);
      userStmts.addRep.run(1, p2);
    }
    if (!isBot) friendStmts.incGames.run(p1, p2, p2, p1);
  } catch (e) {
    console.error('DB error recording game:', e.message);
  }

  const result = {
    type: 'game_over',
    winnerId: winner,
    winner,
    scores: { [p1]: s1, [p2]: s2 },
    duration,
    gameType: room.gameType,
  };

  // Clean up room after a delay
  setTimeout(() => rooms.delete(room.roomId), 60000);

  return result;
}

/**
 * Force-finish a game if a player disconnects.
 */
export function handleDisconnect(roomId, disconnectedPlayerId) {
  const room = rooms.get(roomId);
  if (!room || room.state === 'finished') return null;

  const winner = room.players.find((p) => p !== disconnectedPlayerId) || null;
  room.state = 'finished';

  if (winner) {
    try {
      userStmts.addWin.run(winner);
      userStmts.addRep.run(2, winner);
    } catch { /* ignore */ }
  }

  return {
    type: 'game_over',
    winnerId: winner,
    winner,
    reason: 'opponent_disconnected',
    scores: { ...room.scores },
  };
}

/**
 * Get user's game stats.
 */
export function getUserStats(userId) {
  const stats = gameStmts.getStats.get(userId, userId, userId, userId);
  const history = gameStmts.getByUser.all(userId, userId);
  return {
    total: stats?.total || 0,
    wins: stats?.wins || 0,
    losses: stats?.losses || 0,
    winRate: stats?.total > 0 ? Math.round((stats.wins / stats.total) * 100) : 0,
    history: history.slice(0, 10),
  };
}

/* ═══════════════════════════════════════════════════
 *  TIC TAC TOE
 * ═══════════════════════════════════════════════════ */

const TTT_WINS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6],         // diags
];

function checkTTTWinner(board) {
  for (const [a,b,c] of TTT_WINS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function processTicTacToe(room, playerId, action) {
  const gd = room.gameData;
  if (gd.winner || gd.currentTurn !== playerId) return null;

  const { cell } = action;
  if (cell < 0 || cell > 8 || gd.board[cell] !== null) return null;

  const sym = gd.symbols[playerId];
  gd.board[cell] = sym;
  gd.moveCount++;

  const winner = checkTTTWinner(gd.board);
  if (winner) {
    gd.winner = winner;
    room.scores[playerId] = 1;
    return finishGame(room);
  }
  if (gd.moveCount >= 9) {
    // Draw
    return finishGame(room);
  }

  // Switch turn
  gd.currentTurn = room.players.find((p) => p !== playerId);

  return {
    type: 'ttt_update',
    board: [...gd.board],
    currentTurn: gd.currentTurn,
    lastMove: { cell, symbol: sym, playerId },
    scores: { ...room.scores },
  };
}

/**
 * Bot AI for Tic Tac Toe — minimax (perfect play).
 */
export function botTTTMove(room) {
  const gd = room.gameData;
  if (gd.winner || gd.currentTurn !== BOT_ID) return null;

  const botSym = gd.symbols[BOT_ID];
  const oppSym = botSym === 'X' ? 'O' : 'X';

  function minimax(board, isMax, depth) {
    const w = checkTTTWinner(board);
    if (w === botSym) return 10 - depth;
    if (w === oppSym) return depth - 10;
    const empty = board.reduce((a, v, i) => v === null ? [...a, i] : a, []);
    if (empty.length === 0) return 0;

    if (isMax) {
      let best = -Infinity;
      for (const i of empty) {
        board[i] = botSym;
        best = Math.max(best, minimax(board, false, depth + 1));
        board[i] = null;
      }
      return best;
    } else {
      let best = Infinity;
      for (const i of empty) {
        board[i] = oppSym;
        best = Math.min(best, minimax(board, true, depth + 1));
        board[i] = null;
      }
      return best;
    }
  }

  const empty = gd.board.reduce((a, v, i) => v === null ? [...a, i] : a, []);
  let bestCell = empty[0];
  let bestScore = -Infinity;
  for (const i of empty) {
    gd.board[i] = botSym;
    const score = minimax(gd.board, false, 0);
    gd.board[i] = null;
    if (score > bestScore) { bestScore = score; bestCell = i; }
  }

  return processAction(room.roomId, BOT_ID, { cell: bestCell });
}

/* ═══════════════════════════════════════════════════
 *  CHESS (simplified — legal move validation, basic AI)
 * ═══════════════════════════════════════════════════ */

/**
 * Piece encoding: 'wP','wR','wN','wB','wQ','wK','bP','bR','bN','bB','bQ','bK'
 * Board is 8×8 = 64-element flat array (index 0 = a8 … index 63 = h1).
 * Row = Math.floor(i/8), Col = i%8.  Row 0 = rank 8 (black home), row 7 = rank 1 (white home).
 */
function createChessBoard() {
  const board = Array(64).fill(null);
  // Black pieces (row 0-1)
  const backRow = ['R','N','B','Q','K','B','N','R'];
  for (let c = 0; c < 8; c++) {
    board[c] = 'b' + backRow[c];       // row 0
    board[8 + c] = 'bP';               // row 1
    board[48 + c] = 'wP';              // row 6
    board[56 + c] = 'w' + backRow[c];  // row 7
  }
  return board;
}

function rc(i) { return [Math.floor(i / 8), i % 8]; }
function idx(r, c) { return r * 8 + c; }
function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function pieceColor(piece) { return piece ? piece[0] : null; }
function pieceType(piece) { return piece ? piece[1] : null; }

/**
 * Get all pseudo-legal moves for a color. Returns [{from, to}].
 * Does NOT check for leaving own king in check (that's filtered separately).
 */
function pseudoLegalMoves(board, color) {
  const moves = [];
  const opp = color === 'w' ? 'b' : 'w';
  const dir = color === 'w' ? -1 : 1; // pawn direction

  for (let i = 0; i < 64; i++) {
    const piece = board[i];
    if (!piece || pieceColor(piece) !== color) continue;
    const [r, c] = rc(i);
    const type = pieceType(piece);

    if (type === 'P') {
      // Forward
      const f1 = idx(r + dir, c);
      if (inBounds(r + dir, c) && !board[f1]) {
        moves.push({ from: i, to: f1 });
        // Double push from starting rank
        const startRank = color === 'w' ? 6 : 1;
        if (r === startRank) {
          const f2 = idx(r + 2 * dir, c);
          if (!board[f2]) moves.push({ from: i, to: f2 });
        }
      }
      // Captures
      for (const dc of [-1, 1]) {
        if (inBounds(r + dir, c + dc)) {
          const ci = idx(r + dir, c + dc);
          if (board[ci] && pieceColor(board[ci]) === opp) {
            moves.push({ from: i, to: ci });
          }
        }
      }
    } else if (type === 'N') {
      for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && pieceColor(board[idx(nr, nc)]) !== color) {
          moves.push({ from: i, to: idx(nr, nc) });
        }
      }
    } else if (type === 'K') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && pieceColor(board[idx(nr, nc)]) !== color) {
          moves.push({ from: i, to: idx(nr, nc) });
        }
      }
    } else {
      // Sliding pieces: R, B, Q
      const dirs = [];
      if (type === 'R' || type === 'Q') dirs.push([0,1],[0,-1],[1,0],[-1,0]);
      if (type === 'B' || type === 'Q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          const ti = idx(nr, nc);
          if (!board[ti]) {
            moves.push({ from: i, to: ti });
          } else {
            if (pieceColor(board[ti]) === opp) moves.push({ from: i, to: ti });
            break;
          }
          nr += dr; nc += dc;
        }
      }
    }
  }
  return moves;
}

function findKing(board, color) {
  return board.indexOf(color + 'K');
}

function isSquareAttacked(board, square, byColor) {
  // Check if any piece of byColor attacks the given square
  const moves = pseudoLegalMoves(board, byColor);
  return moves.some((m) => m.to === square);
}

function isInCheck(board, color) {
  const kingPos = findKing(board, color);
  if (kingPos === -1) return false;
  const opp = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, kingPos, opp);
}

function getLegalMoves(board, color) {
  const pseudo = pseudoLegalMoves(board, color);
  return pseudo.filter((m) => {
    // Make move on copy, check if own king is in check
    const copy = [...board];
    copy[m.to] = copy[m.from];
    copy[m.from] = null;
    return !isInCheck(copy, color);
  });
}

function processChess(room, playerId, action) {
  const gd = room.gameData;
  if (gd.winner || gd.currentTurn !== playerId) return null;

  const { from, to } = action;
  if (from === undefined || to === undefined) return null;

  const color = gd.colors[playerId];
  const legalMoves = getLegalMoves(gd.board, color);
  const move = legalMoves.find((m) => m.from === from && m.to === to);
  if (!move) return { type: 'chess_invalid_move' };

  // Execute move
  const captured = gd.board[to];
  if (captured) {
    gd.capturedPieces[pieceColor(captured)].push(captured);
  }
  gd.board[to] = gd.board[from];
  gd.board[from] = null;

  // Pawn promotion (auto-queen)
  const [toR] = rc(to);
  if (pieceType(gd.board[to]) === 'P' && (toR === 0 || toR === 7)) {
    gd.board[to] = color + 'Q';
  }

  gd.moveHistory.push({ from, to, captured, playerId });
  gd.halfMoveClock = captured || pieceType(gd.board[to]) === 'P' ? 0 : gd.halfMoveClock + 1;

  // Switch turn
  const oppPlayer = room.players.find((p) => p !== playerId);
  const oppColor = gd.colors[oppPlayer];
  gd.currentTurn = oppPlayer;

  // Check game end conditions
  const oppLegal = getLegalMoves(gd.board, oppColor);
  const oppInCheck = isInCheck(gd.board, oppColor);

  if (oppLegal.length === 0) {
    if (oppInCheck) {
      // Checkmate!
      gd.winner = playerId;
      gd.chessStatus = 'checkmate';
      room.scores[playerId] = 1;
      return finishGame(room);
    } else {
      // Stalemate
      gd.chessStatus = 'stalemate';
      return finishGame(room);
    }
  }

  if (gd.halfMoveClock >= 100) {
    gd.chessStatus = 'draw';
    return finishGame(room);
  }

  gd.chessStatus = oppInCheck ? 'check' : 'playing';

  return {
    type: 'chess_update',
    board: [...gd.board],
    currentTurn: gd.currentTurn,
    lastMove: { from, to, captured },
    chessStatus: gd.chessStatus,   // use chessStatus to avoid overwriting gameState.status
    capturedPieces: { ...gd.capturedPieces },
    scores: { ...room.scores },
    legalMoves: oppLegal, // send legal moves so client doesn't need to compute them
  };
}

/**
 * Bot AI for Chess — evaluates material + some positional value.
 */
const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

function evaluateBoard(board, botColor) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const val = PIECE_VALUES[pieceType(p)] || 0;
    score += pieceColor(p) === botColor ? val : -val;
  }
  return score;
}

export function botChessMove(room) {
  const gd = room.gameData;
  if (gd.winner || gd.currentTurn !== BOT_ID) return null;

  const color = gd.colors[BOT_ID];
  const legal = getLegalMoves(gd.board, color);
  if (legal.length === 0) return null;

  // Simple 1-ply search: pick the move with best evaluation
  let bestMove = legal[0];
  let bestScore = -Infinity;
  for (const m of legal) {
    const copy = [...gd.board];
    const captured = copy[m.to];
    copy[m.to] = copy[m.from];
    copy[m.from] = null;
    // Auto-promote
    const [tr] = rc(m.to);
    if (pieceType(copy[m.to]) === 'P' && (tr === 0 || tr === 7)) {
      copy[m.to] = color + 'Q';
    }
    let score = evaluateBoard(copy, color);
    // Bonus for captures
    if (captured) score += PIECE_VALUES[pieceType(captured)] * 1.1;
    // Bonus for giving check
    const opp = color === 'w' ? 'b' : 'w';
    if (isInCheck(copy, opp)) score += 50;
    // Small random factor for variety
    score += Math.random() * 20;
    if (score > bestScore) { bestScore = score; bestMove = m; }
  }

  return processAction(room.roomId, BOT_ID, { from: bestMove.from, to: bestMove.to });
}

/* ═══════════════════════════════════════════════════
 *  FLAPPY BIRD (2-player)
 * ═══════════════════════════════════════════════════ */

const FB_W = 320;
const FB_H = 480;
const FB_BIRD_R = 14;
const FB_PIPE_W = 44;
const FB_GAP = 120;
const FB_GROUND_H = 50;
const FB_GRAVITY = 0.45;
const FB_FLAP_VEL = -7;
const FB_PIPE_SPEED = 2.5;
const FB_PIPE_INTERVAL = 90; // ticks between new pipes (~3 seconds at 30fps)

function processFlappyBird(room, playerId, action) {
  const gd = room.gameData;
  if (!gd.alive[playerId]) return null;

  if (action?.type === 'flap') {
    gd.birds[playerId].vy = FB_FLAP_VEL;
  }
  return null; // State updates come from tick, not from actions
}

/**
 * Run one physics tick for FlappyBird. Called by socketHandler at ~30fps.
 * Returns the state update to broadcast, or a game_over result.
 */
export function flappyBirdTick(room) {
  const gd = room.gameData;
  if (room.state !== 'playing') return null;

  const elapsed = Date.now() - gd.startTime;

  // Update birds
  for (const pid of room.players) {
    if (!gd.alive[pid]) continue;
    const bird = gd.birds[pid];
    bird.vy += FB_GRAVITY;
    bird.y += bird.vy;

    // Ceiling
    if (bird.y - FB_BIRD_R < 0) {
      bird.y = FB_BIRD_R;
      bird.vy = 0;
    }

    // Ground collision
    if (bird.y + FB_BIRD_R >= FB_H - FB_GROUND_H) {
      bird.y = FB_H - FB_GROUND_H - FB_BIRD_R;
      gd.alive[pid] = false;
    }

    // Pipe collision
    for (const pipe of gd.pipes) {
      if (
        bird.x + FB_BIRD_R > pipe.x &&
        bird.x - FB_BIRD_R < pipe.x + FB_PIPE_W
      ) {
        if (bird.y - FB_BIRD_R < pipe.gapY || bird.y + FB_BIRD_R > pipe.gapY + FB_GAP) {
          gd.alive[pid] = false;
        }
      }
    }
  }

  // Move pipes left
  for (const pipe of gd.pipes) {
    pipe.x -= FB_PIPE_SPEED;
  }

  // Score: pipes that pass bird x=60
  for (const pipe of gd.pipes) {
    if (!pipe.scored && pipe.x + FB_PIPE_W < 60) {
      pipe.scored = true;
      for (const pid of room.players) {
        if (gd.alive[pid]) {
          room.scores[pid] = (room.scores[pid] || 0) + 1;
        }
      }
    }
  }

  // Remove off-screen pipes
  gd.pipes = gd.pipes.filter((p) => p.x + FB_PIPE_W > -10);

  // Spawn new pipes
  gd.pipeTimer++;
  if (gd.pipeTimer >= FB_PIPE_INTERVAL) {
    gd.pipeTimer = 0;
    const minGapY = 60;
    const maxGapY = FB_H - FB_GROUND_H - FB_GAP - 60;
    const gapY = minGapY + Math.random() * (maxGapY - minGapY);
    gd.pipes.push({ x: FB_W + 10, gapY, scored: false });
  }

  // Check if game over (both dead or time out)
  const anyAlive = room.players.some((p) => gd.alive[p]);
  if (!anyAlive || elapsed > gd.duration) {
    // Stop the tick interval
    if (gd.tickInterval) {
      clearInterval(gd.tickInterval);
      gd.tickInterval = null;
    }
    return finishGame(room);
  }

  // Return state update
  return {
    type: 'flappy_update',
    birds: { ...gd.birds },
    pipes: gd.pipes.map((p) => ({ x: p.x, gapY: p.gapY })),
    scores: { ...room.scores },
    alive: { ...gd.alive },
    elapsed,
  };
}

/**
 * Bot AI for Flappy Bird — flaps to avoid pipes with some imperfection.
 */
export function botFlappyBirdFlap(room) {
  if (room.state !== 'playing' || room.gameType !== 'flappyBird') return null;
  const gd = room.gameData;
  if (!gd.alive[BOT_ID]) return null;

  const bird = gd.birds[BOT_ID];
  if (!bird) return null;

  // Find the next pipe ahead of the bird
  let nextPipe = null;
  for (const pipe of gd.pipes) {
    if (pipe.x + FB_PIPE_W > bird.x) {
      nextPipe = pipe;
      break;
    }
  }

  // Target the center of the gap with some randomness
  let targetY = FB_H / 2; // default: middle of screen
  if (nextPipe) {
    targetY = nextPipe.gapY + FB_GAP / 2 + (Math.random() - 0.5) * 20;
  }

  // Flap if bird is below target or falling too fast
  if (bird.y > targetY || bird.vy > 2) {
    gd.birds[BOT_ID].vy = FB_FLAP_VEL;
  }
}

/**
 * Bot AI for Rapid Tap — simulates tapping at a moderate speed.
 */
export function botRapidTapTick(room) {
  if (room.state !== 'playing' || room.gameType !== 'rapidTap') return null;
  return processAction(room.roomId, BOT_ID, { type: 'tap' });
}

/**
 * Bot AI for Guess Station — answers with ~60% accuracy, slight delay.
 */
export function botGuessStationAnswer(room, questionIndex) {
  if (room.state !== 'playing' || room.gameType !== 'guessStation') return null;
  const gd = room.gameData;
  const q = gd.questions[questionIndex];
  if (!q) return null;
  // 60% chance correct
  const answer = Math.random() < 0.6 ? q.a : q.opts[Math.floor(Math.random() * q.opts.length)];
  return processAction(room.roomId, BOT_ID, { answer, questionIndex });
}

/**
 * Bot AI for Reaction Duel — reacts with variable timing.
 */
export function botReactionDuelReact(room) {
  if (room.state !== 'playing' || room.gameType !== 'reactionDuel') return null;
  return processAction(room.roomId, BOT_ID, { type: 'react' });
}

/**
 * Create a bot game room — creates room with a human player + bot.
 */
export function createBotGame(gameType, humanPlayerId) {
  const roomId = `bot_${uuidv4().slice(0, 8)}`;
  const room = {
    roomId,
    gameType,
    players: [humanPlayerId, BOT_ID],
    state: 'waiting',
    scores: { [humanPlayerId]: 0, [BOT_ID]: 0 },
    gameData: {},
    createdAt: Date.now(),
    isBot: true,
  };
  rooms.set(roomId, room);
  return room;
}
