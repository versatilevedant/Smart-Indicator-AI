/**
 * ============================================================
 *  journeyStore.js — Zustand store for Journey Connect
 * ============================================================
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as socketService from '../services/socketService';

const useJourneyStore = create(
  persist(
    (set, get) => ({
      /* ─── Auth ─── */
      token: null,
      user: null,
      isAuthenticated: false,

      login: async () => {
        try {
          const existingToken = get().token;
          const body = existingToken ? { token: existingToken } : {};
          const res = await fetch('/api/jc/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          const data = await res.json();
          if (data.token) {
            set({ token: data.token, user: data.user, isAuthenticated: true, _listenersReady: false });
            socketService.connectSocket(data.token);
            get()._setupSocketListeners();
          }
        } catch (err) {
          console.error('JC Auth failed', err);
        }
      },

      logout: () => {
        socketService.disconnectSocket();
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          nearbyPlayers: [],
          matchState: 'idle',
          gameState: null,
          friends: [],
          chatMessages: [],
          circles: [],
        });
      },

      /* ─── Connection ─── */
      isConnected: false,

      /* ─── Nearby Players ─── */
      nearbyPlayers: [],
      discoverInterval: null,

      goOnline: (location, route) => {
        socketService.emit('jc:go_online', { location, route });
      },

      discoverPlayers: (radius) => {
        socketService.emit('jc:discover', { radius });
      },

      startDiscovery: (radius = 5000) => {
        get().discoverPlayers(radius);
        const id = setInterval(() => get().discoverPlayers(radius), 5000);
        set({ discoverInterval: id });
      },

      stopDiscovery: () => {
        const id = get().discoverInterval;
        if (id) clearInterval(id);
        set({ discoverInterval: null });
      },

      /* ─── Matchmaking ─── */
      matchState: 'idle', // idle | searching | matched | inviteSent | inviteReceived
      matchInfo: null,
      pendingInvite: null,

      findMatch: (gameType) => {
        set({ matchState: 'searching' });
        socketService.emit('jc:find_match', { gameType });
      },

      cancelMatch: () => {
        set({ matchState: 'idle', matchInfo: null });
        socketService.emit('jc:cancel_match');
      },

      invitePlayer: (targetUserId, gameType) => {
        set({ matchState: 'inviteSent' });
        socketService.emit('jc:invite', { targetUserId, gameType });
      },

      acceptInvite: (roomId) => {
        set({ matchState: 'matched', pendingInvite: null });
        socketService.emit('jc:accept_invite', { roomId });
      },

      declineInvite: (roomId) => {
        set({ pendingInvite: null, matchState: 'idle' });
        socketService.emit('jc:decline_invite', { roomId });
      },

      playBot: (gameType) => {
        const sock = socketService.getSocket();
        if (!sock?.connected) {
          // Socket not connected yet — retry once after a short wait
          get().addNotification({ type: 'info', message: 'Connecting… retrying in a moment' });
          setTimeout(() => {
            const retrySock = socketService.getSocket();
            if (retrySock?.connected) {
              socketService.emit('jc:play_bot', { gameType });
              set({ matchState: 'matched' });
            } else {
              get().addNotification({ type: 'error', message: 'Not connected to server. Please refresh the page.' });
            }
          }, 1500);
          return;
        }
        socketService.emit('jc:play_bot', { gameType });
        set({ matchState: 'matched' });
      },

      /* ─── Game ─── */
      gameState: null,
      /* gameState shape:
        {
          roomId, gameType, status,
          players: [...],
          countdown, timeRemaining,
          myScore, opponentScore,
          question, options, round,
          flashActive, result
        }
      */

      gameAction: (action) => {
        const gs = get().gameState;
        if (gs?.roomId) {
          socketService.emit('jc:game_action', { roomId: gs.roomId, action });
        }
      },

      clearGame: () => set({ gameState: null, matchState: 'idle' }),

      /* ─── Friends ─── */
      friends: [],

      loadFriends: () => {
        socketService.emit('jc:get_friends');
      },

      addFriend: (targetUserId) => {
        socketService.emit('jc:add_friend', { targetUserId });
      },

      removeFriend: (targetUserId) => {
        socketService.emit('jc:remove_friend', { targetUserId });
      },

      /* ─── Chat ─── */
      chatMessages: [],
      activeChat: null,

      sendMessage: (targetUserId, text) => {
        socketService.emit('jc:send_message', { targetUserId, text });
      },

      joinChat: (targetUserId) => {
        set({ activeChat: targetUserId, chatMessages: [] });
        socketService.emit('jc:join_chat', { targetUserId });
      },

      /* ─── Travel Circles ─── */
      circles: [],

      createCircle: (name, route) => {
        socketService.emit('jc:create_circle', { name, route });
      },

      joinCircle: (circleId) => {
        socketService.emit('jc:join_circle', { circleId });
      },

      leaveCircle: (circleId) => {
        socketService.emit('jc:leave_circle', { circleId });
      },

      loadCircles: (route) => {
        socketService.emit('jc:get_circles', { route });
      },

      /* ─── Stats ─── */
      stats: null,

      loadStats: () => {
        socketService.emit('jc:get_stats');
      },

      /* ─── Report / Block ─── */
      reportUser: (targetUserId, reason) => {
        socketService.emit('jc:report', { targetUserId, reason });
      },

      blockUser: (targetUserId) => {
        socketService.emit('jc:block', { targetUserId });
      },

      /* ─── Notifications ─── */
      notifications: [],

      addNotification: (notification) => {
        set((s) => ({
          notifications: [
            { id: Date.now(), ts: Date.now(), ...notification },
            ...s.notifications,
          ].slice(0, 20),
        }));
      },

      dismissNotification: (id) => {
        set((s) => ({
          notifications: s.notifications.filter((n) => n.id !== id),
        }));
      },

      /* ─── Tab ─── */
      activeTab: 'play', // play | social | circles | stats

      setActiveTab: (tab) => set({ activeTab: tab }),

      /* ─── Internal: Socket Listeners ─── */
      _listenersReady: false,
      _setupSocketListeners: () => {
        const sock = socketService.getSocket();
        if (!sock) return;

        // Prevent duplicate listeners on repeated login() calls
        if (get()._listenersReady && sock._jcListenersAttached) return;
        sock._jcListenersAttached = true;
        set({ _listenersReady: true });

        sock.on('connect', () => set({ isConnected: true }));
        sock.on('disconnect', () => set({ isConnected: false }));

        /* nearby */
        sock.on('jc:nearby_players', (data) => {
          set({ nearbyPlayers: data.players || [] });
        });

        /* match found */
        sock.on('jc:match_found', (data) => {
          set({
            matchState: 'matched',
            matchInfo: data,
            gameState: {
              roomId: data.roomId,
              gameType: data.gameType,
              status: 'waiting',
              players: data.players || [],
              myScore: 0,
              opponentScore: 0,
            },
          });
          get().addNotification({ type: 'match', message: 'Match found! Get ready…' });
        });

        /* invite received */
        sock.on('jc:invite_received', (data) => {
          set({ matchState: 'inviteReceived', pendingInvite: data });
          get().addNotification({
            type: 'invite',
            message: `${data.fromNickname} wants to play!`,
          });
        });

        sock.on('jc:invite_declined', () => {
          set({ matchState: 'idle' });
          get().addNotification({ type: 'info', message: 'Invite declined.' });
        });

        sock.on('jc:invite_expired', () => {
          set({ matchState: 'idle', pendingInvite: null });
        });

        /* game events */
        sock.on('jc:game_countdown', (data) => {
          set((s) => ({
            gameState: { ...s.gameState, status: 'countdown', countdown: data.count },
          }));
        });

        sock.on('jc:game_started', (data) => {
          set((s) => ({
            gameState: {
              ...s.gameState,
              status: 'playing',
              countdown: null,
              timeRemaining: data.duration / 1000,
              ...data,
            },
          }));
        });

        sock.on('jc:game_update', (data) => {
          const userId = get().user?.id;
          set((s) => {
            const gs = { ...s.gameState, ...data };
            if (data.scores && userId) {
              gs.myScore = data.scores[userId] || 0;
              const opId = Object.keys(data.scores).find((k) => k !== userId);
              gs.opponentScore = opId ? data.scores[opId] : 0;
            }
            return { gameState: gs };
          });
        });

        sock.on('jc:question', (data) => {
          set((s) => ({
            gameState: {
              ...s.gameState,
              question: data.question,
              options: data.options || [],
              questionIndex: data.questionIndex ?? 0,
              round: data.round ?? (data.questionIndex ?? 0) + 1,
              answerResult: null,         // clear previous answer result
              questionStartTime: Date.now(),
            },
          }));
        });

        sock.on('jc:answer_result', (data) => {
          set((s) => ({
            gameState: {
              ...s.gameState,
              answerResult: data,
            },
          }));
        });

        sock.on('jc:flash', (data) => {
          set((s) => ({
            gameState: {
              ...s.gameState,
              flashActive: true,
              round: data.round,
              flashStartTime: Date.now(),
            },
          }));
        });

        sock.on('jc:reaction_result', (data) => {
          set((s) => ({
            gameState: {
              ...s.gameState,
              flashActive: false,
              reactionResult: data,
            },
          }));
        });

        sock.on('jc:game_ended', (data) => {
          const userId = get().user?.id;
          const myResult =
            data.winnerId === null
              ? 'draw'
              : data.winnerId === userId
                ? 'win'
                : 'loss';

          set((s) => ({
            gameState: {
              ...s.gameState,
              status: 'finished',
              result: { ...data, myResult },
            },
          }));

          get().addNotification({
            type: 'game',
            message:
              myResult === 'win'
                ? '🏆 You won!'
                : myResult === 'loss'
                  ? 'Better luck next time!'
                  : "It's a draw!",
          });
        });

        sock.on('jc:opponent_disconnected', () => {
          get().addNotification({ type: 'info', message: 'Opponent disconnected.' });
          set((s) => ({
            gameState: { ...s.gameState, status: 'finished', result: { myResult: 'win', reason: 'disconnect' } },
          }));
        });

        /* friends */
        sock.on('jc:friends_list', (data) => {
          set({ friends: data.friends || [] });
        });

        sock.on('jc:friend_added', (data) => {
          get().addNotification({ type: 'social', message: `${data.nickname} added as friend!` });
          get().loadFriends();
        });

        sock.on('jc:friend_online', (data) => {
          get().addNotification({
            type: 'social',
            message: `${data.nickname} is online nearby!`,
          });
        });

        /* chat */
        sock.on('jc:new_message', (data) => {
          set((s) => ({
            chatMessages: [...s.chatMessages, data].slice(-100),
          }));
        });

        sock.on('jc:chat_history', (data) => {
          set({ chatMessages: data.messages || [] });
        });

        /* circles */
        sock.on('jc:circles_list', (data) => {
          set({ circles: data.circles || [] });
        });

        sock.on('jc:circle_created', (data) => {
          get().addNotification({ type: 'circle', message: `Circle "${data.name}" created!` });
          get().loadCircles();
        });

        /* stats */
        sock.on('jc:stats', (data) => {
          set({ stats: data });
        });

        /* errors */
        sock.on('jc:error', (data) => {
          get().addNotification({ type: 'error', message: data.message || 'Something went wrong' });
          if (data.code === 'MATCH_TIMEOUT') set({ matchState: 'idle' });
        });
      },
    }),
    {
      name: 'jc-store',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useJourneyStore;
