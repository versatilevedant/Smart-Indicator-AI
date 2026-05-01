/**
 * ============================================================
 *  socketHandler.js — Socket.IO event handler for Journey Connect
 * ============================================================
 *
 *  All real-time game, chat, matchmaking, and presence events.
 */
import { authenticateSocket } from '../auth.js';
import { userStmts, friendStmts, messageStmts, circleStmts } from '../db.js';
import {
  createGameRoom, joinGameRoom, initGame, startGame,
  processAction, triggerFlash, handleDisconnect, getRoom, getUserStats,
  BOT_ID, BOT_NICKNAME, createBotGame,
  botTTTMove, botChessMove, botRapidTapTick, botGuessStationAnswer, botReactionDuelReact,
  flappyBirdTick, botFlappyBirdFlap,
} from './gameService.js';
import {
  registerOnline, removeOnline, getNearbyPlayers,
  enqueuePlayer, dequeuePlayer, findMatch, updatePlayerStatus, pingPlayer,
} from './matchmakingService.js';
import { cleanMessage, canSendInvite, canMatchmake, isBlocked, reportUser as reportUserFn, blockUser as blockUserFn } from './safetyService.js';

// Map userId → Set<socketId> (for multi-tab)
const userSockets = new Map();
// Map userId → current gameRoomId
const playerGameRooms = new Map();

export function setupSocketHandlers(io) {
  // Auth middleware
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const userId = socket.userId;
    const nickname = socket.nickname;

    // Track socket
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);

    // Join personal room so delivery notifications can reach this user via _io.to(userId)
    socket.join(userId);

    console.log(`🎮 [JC] ${nickname} connected (${socket.id})`);

    // ═══════════════════════════════════════════
    //  PRESENCE & DISCOVERY
    // ═══════════════════════════════════════════

    socket.on('jc:go_online', (data) => {
      const user = userStmts.getById.get(userId);
      registerOnline(userId, {
        socketId: socket.id,
        routeId: data?.routeId || null,
        lat: data?.lat || null,
        lng: data?.lng || null,
        coachNo: data?.coachNo || null,
        nickname: user?.nickname || nickname,
        avatarSeed: user?.avatar_seed || '',
        reputation: user?.reputation || 50,
      });
      socket.emit('jc:online_ok');
    });

    socket.on('jc:ping', (data) => {
      pingPlayer(userId, data || {});
    });

    socket.on('jc:discover', (data) => {
      const nearby = getNearbyPlayers(
        userId,
        data?.routeId || null,
        data?.lat || null,
        data?.lng || null,
        data?.radius || 5000
      );
      socket.emit('jc:nearby_players', nearby);
    });

    socket.on('jc:update_status', (data) => {
      updatePlayerStatus(userId, data?.status || 'online');
      // Notify friends
      broadcastToFriends(userId, 'jc:friend_status', {
        userId,
        status: data?.status,
        routeId: data?.routeId,
      });
    });

    // ═══════════════════════════════════════════
    //  MATCHMAKING
    // ═══════════════════════════════════════════

    socket.on('jc:find_match', (data) => {
      if (!canMatchmake(userId)) {
        return socket.emit('jc:error', { message: 'Please wait a moment before searching again' });
      }

      enqueuePlayer(userId, {
        socketId: socket.id,
        routeId: data?.routeId,
        lat: data?.lat,
        lng: data?.lng,
        nickname,
      });

      socket.emit('jc:matching', { status: 'searching' });

      // Try to find match immediately
      const matchId = findMatch(userId);
      if (matchId) {
        handleMatchFound(io, userId, matchId, data?.gameType || 'rapidTap');
      } else {
        // Retry after short delay
        setTimeout(() => {
          if (!playerGameRooms.has(userId)) {
            const retryMatch = findMatch(userId);
            if (retryMatch) {
              handleMatchFound(io, userId, retryMatch, data?.gameType || 'rapidTap');
            }
          }
        }, 3000);
      }
    });

    socket.on('jc:cancel_match', () => {
      dequeuePlayer(userId);
      socket.emit('jc:match_cancelled');
    });

    // ═══════════════════════════════════════════
    //  DIRECT INVITE
    // ═══════════════════════════════════════════

    socket.on('jc:invite', (data) => {
      const { targetUserId, gameType } = data;
      if (!canSendInvite(userId)) {
        return socket.emit('jc:error', { message: 'Wait before sending another invite' });
      }
      if (isBlocked(userId, targetUserId)) {
        return socket.emit('jc:error', { message: 'Cannot invite this player' });
      }

      const targetSockets = userSockets.get(targetUserId);
      if (!targetSockets || targetSockets.size === 0) {
        return socket.emit('jc:error', { message: 'Player is offline' });
      }

      const room = createGameRoom(gameType || 'rapidTap', userId);
      playerGameRooms.set(userId, room.roomId);
      socket.join(room.roomId);

      // Send invite to target
      for (const sid of targetSockets) {
        io.to(sid).emit('jc:invite_received', {
          from: { userId, nickname },
          roomId: room.roomId,
          gameType: room.gameType,
        });
      }

      socket.emit('jc:invite_sent', { roomId: room.roomId });
    });

    socket.on('jc:accept_invite', (data) => {
      const { roomId } = data;
      const room = joinGameRoom(roomId, userId);
      if (!room) {
        return socket.emit('jc:error', { message: 'Room no longer available' });
      }

      playerGameRooms.set(userId, roomId);
      socket.join(roomId);

      // Fetch player info
      const players = room.players.map((pId) => {
        const u = userStmts.getById.get(pId);
        return { userId: pId, nickname: u?.nickname, avatarSeed: u?.avatar_seed };
      });

      io.to(roomId).emit('jc:game_ready', {
        roomId,
        gameType: room.gameType,
        players,
      });

      // Start countdown → game
      startGameSequence(io, roomId);
    });

    socket.on('jc:decline_invite', (data) => {
      const { roomId } = data;
      io.to(roomId).emit('jc:invite_declined', { userId });
    });

    // ═══════════════════════════════════════════
    //  VS BOT
    // ═══════════════════════════════════════════

    socket.on('jc:play_bot', (data) => {
      const gameType = data?.gameType || 'ticTacToe';
      const room = createBotGame(gameType, userId);
      playerGameRooms.set(userId, room.roomId);
      socket.join(room.roomId);

      const players = [
        { userId, nickname, avatarSeed: '' },
        { userId: BOT_ID, nickname: BOT_NICKNAME, avatarSeed: 'bot' },
      ];

      socket.emit('jc:match_found', {
        roomId: room.roomId,
        gameType: room.gameType,
        players,
        isBot: true,
      });

      // Give client time to process match_found before starting countdown
      setTimeout(() => {
        startBotGameSequence(io, socket, room.roomId, gameType);
      }, 200);
    });

    // ═══════════════════════════════════════════
    //  GAMEPLAY
    // ═══════════════════════════════════════════

    socket.on('jc:game_action', (data) => {
      const roomId = playerGameRooms.get(userId);
      if (!roomId) return;

      // Client sends { roomId, action } — extract the action payload
      const action = data?.action || data;
      const result = processAction(roomId, userId, action);
      if (!result) return;

      const room = getRoom(roomId);

      if (result.type === 'game_over') {
        io.to(roomId).emit('jc:game_ended', result);
        cleanupGameRoom(roomId);

      } else if (result.type === 'round_result') {
        // Reaction duel: both players answered this round
        io.to(roomId).emit('jc:reaction_result', {
          winnerId: result.roundWinner,
          times: result.times,
          scores: result.scores,
        });
        io.to(roomId).emit('jc:game_update', result);
        // Schedule the next flash
        scheduleFlash(io, roomId, result.round);

      } else if (result.type === 'next_question') {
        // GuessStation: both players answered — advance
        io.to(roomId).emit('jc:game_update', result);
        if (room) {
          handleGuessNextQuestion(io, socket, roomId, result.currentQ, room.isBot);
        }

      } else if (result.type === 'answer_recorded') {
        // GuessStation: send individual answer feedback to the answering player
        socket.emit('jc:answer_result', {
          correct: result.correct,
          correctAnswer: result.correctAnswer,
        });
        io.to(roomId).emit('jc:game_update', result);
        // Bot response for turn-based games
        if (room?.isBot && room.state === 'playing') {
          scheduleBotMove(io, roomId, room.gameType);
        }

      } else {
        io.to(roomId).emit('jc:game_update', result);
        // Bot response (if playing vs bot and it's bot's turn)
        if (room?.isBot && room.state === 'playing') {
          scheduleBotMove(io, roomId, room.gameType);
        }
      }
    });

    // ═══════════════════════════════════════════
    //  CHAT
    // ═══════════════════════════════════════════

    socket.on('jc:send_message', (data) => {
      const { roomId, content } = data;
      if (!content || !roomId) return;

      const cleaned = cleanMessage(content);
      if (!cleaned) return;

      messageStmts.add.run(roomId, userId, cleaned, 'text');

      io.to(roomId).emit('jc:new_message', {
        senderId: userId,
        senderNick: nickname,
        content: cleaned,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('jc:join_chat', (data) => {
      const { roomId } = data;
      socket.join(roomId);
      const messages = messageStmts.getRecent.all(roomId);
      socket.emit('jc:chat_history', messages.reverse());
    });

    // ═══════════════════════════════════════════
    //  FRIENDS
    // ═══════════════════════════════════════════

    socket.on('jc:add_friend', (data) => {
      const { targetUserId } = data;
      if (isBlocked(userId, targetUserId)) return;

      friendStmts.add.run(userId, targetUserId);
      friendStmts.add.run(targetUserId, userId);

      socket.emit('jc:friend_added', { friendId: targetUserId });

      const targetSocks = userSockets.get(targetUserId);
      if (targetSocks) {
        for (const sid of targetSocks) {
          io.to(sid).emit('jc:friend_added', { friendId: userId });
        }
      }
    });

    socket.on('jc:get_friends', () => {
      const friends = friendStmts.getAll.all(userId);
      socket.emit('jc:friends_list', friends);
    });

    socket.on('jc:remove_friend', (data) => {
      friendStmts.remove.run(userId, data.friendId);
      friendStmts.remove.run(data.friendId, userId);
      socket.emit('jc:friend_removed', { friendId: data.friendId });
    });

    // ═══════════════════════════════════════════
    //  TRAVEL CIRCLES
    // ═══════════════════════════════════════════

    socket.on('jc:create_circle', (data) => {
      const circleId = Math.random().toString(36).substring(2, 14);
      circleStmts.create.run(circleId, data.name || `${nickname}'s Circle`, data.routeId || null, userId);
      circleStmts.addMember.run(circleId, userId);
      socket.join(`circle_${circleId}`);
      socket.emit('jc:circle_created', { circleId, name: data.name });
    });

    socket.on('jc:join_circle', (data) => {
      const { circleId } = data;
      const { cnt } = circleStmts.countMembers.get(circleId);
      const circle = circleStmts.get.get(circleId);
      if (!circle || cnt >= (circle.max_size || 10)) {
        return socket.emit('jc:error', { message: 'Circle is full or not found' });
      }
      circleStmts.addMember.run(circleId, userId);
      socket.join(`circle_${circleId}`);
      io.to(`circle_${circleId}`).emit('jc:member_joined', { userId, nickname });
    });

    socket.on('jc:get_circles', () => {
      const circles = circleStmts.getByUser.all(userId);
      socket.emit('jc:circles_list', circles);
    });

    socket.on('jc:leave_circle', (data) => {
      circleStmts.removeMember.run(data.circleId, userId);
      socket.leave(`circle_${data.circleId}`);
    });

    // ═══════════════════════════════════════════
    //  STATS
    // ═══════════════════════════════════════════

    socket.on('jc:get_stats', () => {
      const stats = getUserStats(userId);
      const user = userStmts.getById.get(userId);
      socket.emit('jc:stats', {
        ...stats,
        reputation: user?.reputation || 50,
        nickname: user?.nickname || nickname,
        avatarSeed: user?.avatar_seed || '',
      });
    });

    // ═══════════════════════════════════════════
    //  SAFETY
    // ═══════════════════════════════════════════

    socket.on('jc:report', (data) => {
      const result = reportUserFn(userId, data.targetUserId, data.reason);
      socket.emit('jc:report_submitted', result);
    });

    socket.on('jc:block', (data) => {
      blockUserFn(userId, data.targetUserId, data.reason);
      socket.emit('jc:blocked', { userId: data.targetUserId });
    });

    // ═══════════════════════════════════════════
    //  DISCONNECT
    // ═══════════════════════════════════════════

    socket.on('disconnect', () => {
      console.log(`🎮 [JC] ${nickname} disconnected`);

      const socks = userSockets.get(userId);
      if (socks) {
        socks.delete(socket.id);
        if (socks.size === 0) {
          userSockets.delete(userId);
          removeOnline(userId);

          // Handle game disconnect — skip for bot games (player can resume)
          const roomId = playerGameRooms.get(userId);
          if (roomId) {
            const room = getRoom(roomId);
            if (room && !room.isBot) {
              const result = handleDisconnect(roomId, userId);
              if (result) {
                io.to(roomId).emit('jc:game_ended', result);
              }
            }
            playerGameRooms.delete(userId);
          }
        }
      }
    });
  });

  // ─── Helper functions ───

  function handleMatchFound(io, player1Id, player2Id, gameType) {
    const room = createGameRoom(gameType, player1Id);
    joinGameRoom(room.roomId, player2Id);

    playerGameRooms.set(player1Id, room.roomId);
    playerGameRooms.set(player2Id, room.roomId);

    // Join both to socket room
    const p1Socks = userSockets.get(player1Id);
    const p2Socks = userSockets.get(player2Id);
    if (p1Socks) for (const sid of p1Socks) io.sockets.sockets.get(sid)?.join(room.roomId);
    if (p2Socks) for (const sid of p2Socks) io.sockets.sockets.get(sid)?.join(room.roomId);

    const players = room.players.map((pId) => {
      const u = userStmts.getById.get(pId);
      return { userId: pId, nickname: u?.nickname, avatarSeed: u?.avatar_seed };
    });

    io.to(room.roomId).emit('jc:match_found', {
      roomId: room.roomId,
      gameType: room.gameType,
      players,
    });

    // Give clients time to process match_found before starting countdown
    setTimeout(() => {
      startGameSequence(io, room.roomId);
    }, 200);
  }

  function startGameSequence(io, roomId) {
    const room = initGame(roomId);
    if (!room) return;

    // Countdown: 3, 2, 1, GO
    io.to(roomId).emit('jc:game_countdown', { count: 3 });
    setTimeout(() => io.to(roomId).emit('jc:game_countdown', { count: 2 }), 1000);
    setTimeout(() => io.to(roomId).emit('jc:game_countdown', { count: 1 }), 2000);
    setTimeout(() => {
      const started = startGame(roomId);
      if (!started) return;

      io.to(roomId).emit('jc:game_started', {
        gameType: started.gameType,
        ...sanitizeGameData(started),
      });

      // Game-specific timers
      if (started.gameType === 'rapidTap') {
        // Auto-end after duration
        setTimeout(() => {
          const r = getRoom(roomId);
          if (r && r.state === 'playing') {
            const result = processAction(roomId, r.players[0], { type: 'timeout' });
            if (result) io.to(roomId).emit('jc:game_ended', result);
            cleanupGameRoom(roomId);
          }
        }, started.gameData.duration + 500);
      }

      if (started.gameType === 'reactionDuel') {
        scheduleFlash(io, roomId, 0);
      }

      if (started.gameType === 'guessStation') {
        const q0 = started.gameData.questions[0];
        io.to(roomId).emit('jc:question', {
          question: q0.q,
          options: q0.opts,
          questionIndex: 0,
          round: 1,
          total: started.gameData.questions.length,
        });
      }

      if (started.gameType === 'flappyBird') {
        // Physics loop at ~30fps
        const tickInterval = setInterval(() => {
          const r = getRoom(roomId);
          if (!r || r.state !== 'playing') { clearInterval(tickInterval); return; }
          const result = flappyBirdTick(r);
          if (!result) return;
          if (result.type === 'game_over') {
            io.to(roomId).emit('jc:game_ended', result);
            cleanupGameRoom(roomId);
            clearInterval(tickInterval);
          } else {
            io.to(roomId).emit('jc:game_update', result);
          }
        }, 33);
        started.gameData.tickInterval = tickInterval;
      }
    }, 3000);
  }

  function scheduleFlash(io, roomId, round) {
    const delay = 2000 + Math.random() * 4000; // Random 2-6 seconds
    setTimeout(() => {
      const room = getRoom(roomId);
      if (!room || room.state !== 'playing') return;
      if (room.gameData.currentRound !== round) return;

      const flash = triggerFlash(roomId);
      if (flash) {
        io.to(roomId).emit('jc:flash', flash);

        // Bot reaction for bot games — bot reacts with random delay
        if (room.isBot) {
          const botReactDelay = 200 + Math.random() * 600;
          setTimeout(() => {
            const r = getRoom(roomId);
            if (!r || r.state !== 'playing' || !r.gameData.roundActive) return;
            const botRes = botReactionDuelReact(r);
            if (!botRes) return;
            if (botRes.type === 'game_over') {
              io.to(roomId).emit('jc:game_ended', botRes);
              cleanupGameRoom(roomId);
            } else if (botRes.type === 'round_result') {
              io.to(roomId).emit('jc:reaction_result', {
                winnerId: botRes.roundWinner,
                times: botRes.times,
                scores: botRes.scores,
              });
              io.to(roomId).emit('jc:game_update', botRes);
              scheduleFlash(io, roomId, botRes.round);
            } else {
              io.to(roomId).emit('jc:game_update', botRes);
            }
          }, botReactDelay);
        }

        // Timeout for reaction — 3 seconds
        setTimeout(() => {
          const r = getRoom(roomId);
          if (r && r.state === 'playing' && r.gameData.roundActive) {
            // Force end round — whoever reacted wins, others get penalty
            r.gameData.roundActive = false;
            r.gameData.currentRound++;
            if (r.gameData.currentRound < r.gameData.rounds) {
              io.to(roomId).emit('jc:round_timeout', { round: r.gameData.currentRound - 1 });
              scheduleFlash(io, roomId, r.gameData.currentRound);
            } else {
              // Game over
              const [p1, p2] = r.players;
              const s1 = r.scores[p1] || 0;
              const s2 = r.scores[p2] || 0;
              const winnerId = s1 > s2 ? p1 : s2 > s1 ? p2 : null;
              r.state = 'finished';
              io.to(roomId).emit('jc:game_ended', {
                type: 'game_over',
                winnerId,
                winner: winnerId,
                scores: { ...r.scores },
                gameType: 'reactionDuel',
              });
            }
          }
        }, 3000);
      }
    }, delay);
  }

  function cleanupGameRoom(roomId) {
    const room = getRoom(roomId);
    if (room) {
      // Clear any running tick intervals (e.g., flappyBird physics)
      if (room.gameData?.tickInterval) {
        clearInterval(room.gameData.tickInterval);
        room.gameData.tickInterval = null;
      }
      room.players.forEach((pId) => playerGameRooms.delete(pId));
    }
  }

  function sanitizeGameData(room) {
    const data = { ...room.gameData };
    // Never send internal timers/intervals to client
    delete data.tickInterval;
    delete data.startTime;
    // Don't send answers to clients
    if (room.gameType === 'guessStation') {
      data.questions = data.questions.map((q) => ({
        q: q.q,
        opts: q.opts,
        index: q.index,
      }));
      delete data.answers;
    }
    return data;
  }

  function broadcastToFriends(userId, event, data) {
    const friends = friendStmts.getAll.all(userId);
    friends.forEach((f) => {
      const socks = userSockets.get(f.friend_id);
      if (socks) {
        for (const sid of socks) {
          io.to(sid).emit(event, data);
        }
      }
    });
  }

  /* ─── Bot game helpers ─── */

  function startBotGameSequence(io, socket, roomId, gameType) {
    const room = initGame(roomId);
    if (!room) return;

    // Countdown: 3, 2, 1, GO
    socket.emit('jc:game_countdown', { count: 3 });
    setTimeout(() => socket.emit('jc:game_countdown', { count: 2 }), 1000);
    setTimeout(() => socket.emit('jc:game_countdown', { count: 1 }), 2000);
    setTimeout(() => {
      const started = startGame(roomId);
      if (!started) return;

      socket.emit('jc:game_started', {
        gameType: started.gameType,
        ...sanitizeGameData(started),
      });

      // Game-specific logic
      if (gameType === 'rapidTap') {
        // Bot taps at variable interval (200-500ms)
        const botInterval = setInterval(() => {
          const r = getRoom(roomId);
          if (!r || r.state !== 'playing') { clearInterval(botInterval); return; }
          const res = botRapidTapTick(r);
          if (res) io.to(roomId).emit('jc:game_update', res);
        }, 250 + Math.random() * 250);

        setTimeout(() => {
          clearInterval(botInterval);
          const r = getRoom(roomId);
          if (r && r.state === 'playing') {
            const result = processAction(roomId, r.players[0], { type: 'timeout' });
            if (result) io.to(roomId).emit('jc:game_ended', result);
            cleanupGameRoom(roomId);
          }
        }, started.gameData.duration + 500);
      }

      if (gameType === 'reactionDuel') {
        // scheduleFlash also handles the bot reaction for bot games
        scheduleFlash(io, roomId, 0);
      }

      if (gameType === 'guessStation') {
        // Emit properly shaped question event
        const q0 = started.gameData.questions[0];
        socket.emit('jc:question', {
          question: q0.q,
          options: q0.opts,
          questionIndex: 0,
          round: 1,
          total: started.gameData.questions.length,
        });
        // Bot answers question 0 after a delay
        setTimeout(() => {
          const r = getRoom(roomId);
          if (!r || r.state !== 'playing') return;
          const res = botGuessStationAnswer(r, 0);
          if (!res) return;
          if (res.type === 'game_over') {
            io.to(roomId).emit('jc:game_ended', res);
            cleanupGameRoom(roomId);
          } else if (res.type === 'next_question') {
            io.to(roomId).emit('jc:game_update', res);
            handleGuessNextQuestion(io, socket, roomId, res.currentQ, true);
          } else {
            io.to(roomId).emit('jc:game_update', res);
          }
        }, 2000 + Math.random() * 3000);
      }

      // For TTT/Chess: schedule bot first move AFTER game has started (state=playing)
      if ((gameType === 'ticTacToe' || gameType === 'chess') && started.gameData.currentTurn === BOT_ID) {
        scheduleBotMove(io, roomId, gameType);
      }

      // FlappyBird: physics loop + bot AI
      if (gameType === 'flappyBird') {
        const tickInterval = setInterval(() => {
          const r = getRoom(roomId);
          if (!r || r.state !== 'playing') { clearInterval(tickInterval); return; }
          // Bot decides whether to flap each tick
          botFlappyBirdFlap(r);
          const result = flappyBirdTick(r);
          if (!result) return;
          if (result.type === 'game_over') {
            socket.emit('jc:game_ended', result);
            cleanupGameRoom(roomId);
            clearInterval(tickInterval);
          } else {
            socket.emit('jc:game_update', result);
          }
        }, 33);
        started.gameData.tickInterval = tickInterval;
      }
    }, 3000);
  }

  function scheduleBotMove(io, roomId, gameType) {
    const delay = gameType === 'ticTacToe' ? 600 + Math.random() * 800
                : gameType === 'chess' ? 800 + Math.random() * 1200
                : 500;

    setTimeout(() => {
      const room = getRoom(roomId);
      if (!room || room.state !== 'playing') return;
      // For turn-based games, only move if it's bot's turn
      if ((gameType === 'ticTacToe' || gameType === 'chess') && room.gameData.currentTurn !== BOT_ID) return;

      let result;
      if (gameType === 'ticTacToe') result = botTTTMove(room);
      else if (gameType === 'chess') result = botChessMove(room);
      else return;

      if (!result) return;

      if (result.type === 'game_over') {
        io.to(roomId).emit('jc:game_ended', result);
        cleanupGameRoom(roomId);
      } else {
        io.to(roomId).emit('jc:game_update', result);
      }
    }, delay);
  }

  /**
   * Emit the next GuessStation question and (for bot games) schedule the bot answer.
   */
  function handleGuessNextQuestion(io, socket, roomId, currentQIndex, isBot) {
    const room = getRoom(roomId);
    if (!room) return;
    const q = room.gameData.questions[currentQIndex];
    if (!q) return;

    // Broadcast the new question to everyone in the room
    io.to(roomId).emit('jc:question', {
      question: q.q,
      options: q.opts,
      questionIndex: currentQIndex,
      round: currentQIndex + 1,
      total: room.gameData.questions.length,
    });

    if (!isBot) return;

    // Schedule bot answer for this question
    setTimeout(() => {
      const r = getRoom(roomId);
      if (!r || r.state !== 'playing') return;
      const res = botGuessStationAnswer(r, currentQIndex);
      if (!res) return;
      if (res.type === 'game_over') {
        io.to(roomId).emit('jc:game_ended', res);
        cleanupGameRoom(roomId);
      } else if (res.type === 'next_question') {
        io.to(roomId).emit('jc:game_update', res);
        handleGuessNextQuestion(io, socket, roomId, res.currentQ, true);
      } else {
        io.to(roomId).emit('jc:game_update', res);
      }
    }, 1500 + Math.random() * 2500);
  }
}
