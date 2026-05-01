/**
 * ============================================================
 *  JourneyConnect.jsx — Main page for the Journey Connect module
 *  Tab-based layout: Play | Social | Circles | Stats
 * ============================================================
 */
import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaGamepad, FaUsers, FaCircle, FaChartBar, FaTrain } from 'react-icons/fa6';
import useJourneyStore from '../store/journeyStore';

import GameLobby from '../components/journey/GameLobby';
import GameArena from '../components/journey/GameArena';
import NearbyPlayers from '../components/journey/NearbyPlayers';
import FriendList from '../components/journey/FriendList';
import ChatPanel from '../components/journey/ChatPanel';
import TravelCircle from '../components/journey/TravelCircle';
import StatsPanel from '../components/journey/StatsPanel';

const TABS = [
  { id: 'play', label: 'Play', color: 'cyan', Icon: FaGamepad },
  { id: 'social', label: 'Social', color: 'purple', Icon: FaUsers },
  { id: 'circles', label: 'Circles', color: 'blue', Icon: FaCircle },
  { id: 'stats', label: 'Stats', color: 'yellow', Icon: FaChartBar },
];

export default function JourneyConnect() {
  const isAuthenticated = useJourneyStore((s) => s.isAuthenticated);
  const isConnected = useJourneyStore((s) => s.isConnected);
  const login = useJourneyStore((s) => s.login);
  const gameState = useJourneyStore((s) => s.gameState);
  const activeTab = useJourneyStore((s) => s.activeTab);
  const setActiveTab = useJourneyStore((s) => s.setActiveTab);
  const notifications = useJourneyStore((s) => s.notifications);
  const dismissNotification = useJourneyStore((s) => s.dismissNotification);
  const user = useJourneyStore((s) => s.user);
  const goOnline = useJourneyStore((s) => s.goOnline);

  const [chatTarget, setChatTarget] = useState(null);

  // Auto-dismiss notifications after 3.5 seconds
  useEffect(() => {
    if (notifications.length === 0) return;
    const timers = notifications.map((n) =>
      setTimeout(() => dismissNotification(n.id), 3500)
    );
    return () => timers.forEach(clearTimeout);
  }, [notifications, dismissNotification]);

  // Auto-login on mount (always call — handles token reuse + socket reconnect)
  useEffect(() => {
    login();
  }, []);

  // Go online once connected
  useEffect(() => {
    if (isConnected) {
      // Use a simulated location (Mumbai area)
      goOnline(
        { lat: 19.076 + Math.random() * 0.05, lng: 72.877 + Math.random() * 0.05 },
        'Western Line'
      );
    }
  }, [isConnected, goOnline]);

  // If a game is active, show the game arena
  const inGame = gameState && ['countdown', 'playing', 'waiting', 'finished'].includes(gameState.status);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full px-4 pb-8 pt-4"
    >
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-3xl font-black text-white flex items-center justify-center gap-3">
          <FaTrain className="text-3xl text-cyan-400" />
          Journey Connect
        </h1>
        <p className="text-sm text-white/50 mt-1">Play, chat & connect with fellow commuters</p>
        {/* Connection Status */}
        <div className="flex items-center justify-center gap-2 mt-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
          <span className="text-xs text-white/50 font-medium">
            {isConnected ? `Online as ${user?.nickname || 'Anonymous'}` : 'Connecting…'}
          </span>
        </div>
      </div>

      {/* Notifications Toast */}
      <div className="fixed top-16 right-4 z-50 space-y-2 max-w-xs">
        <AnimatePresence>
          {notifications.slice(0, 3).map((n) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 40, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.9 }}
              onClick={() => dismissNotification(n.id)}
              className={`
                cursor-pointer px-4 py-2.5 rounded-xl backdrop-blur-md border text-sm text-white shadow-lg
                ${n.type === 'error'
                  ? 'bg-red-500/20 border-red-500/30'
                  : n.type === 'match' || n.type === 'game'
                    ? 'bg-cyan-500/20 border-cyan-500/30'
                    : n.type === 'invite'
                      ? 'bg-yellow-500/20 border-yellow-500/30'
                      : 'bg-white/10 border-white/20'
                }
              `}
            >
              {n.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Chat Overlay */}
      <AnimatePresence>
        {chatTarget && (
          <div className="fixed inset-0 z-40 flex items-end justify-center p-4 bg-black/50">
            <div className="w-full max-w-lg">
              <ChatPanel
                targetUserId={chatTarget.id}
                targetNickname={chatTarget.nickname}
                onClose={() => setChatTarget(null)}
              />
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      {inGame ? (
        <GameArena />
      ) : (
        <>
          {/* Tab Bar */}
          <div className="flex bg-white/5 backdrop-blur-sm rounded-2xl p-1.5 mb-6 border border-white/10">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex-1 py-3 px-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2
                  ${activeTab === tab.id
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-white/40 hover:text-white/70'
                  }
                `}
              >
                <tab.Icon className="text-base" />{tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'play' && (
                <div className="space-y-6">
                  <GameLobby />
                  <NearbyPlayers />
                </div>
              )}

              {activeTab === 'social' && (
                <div className="space-y-4">
                  <FriendList />
                </div>
              )}

              {activeTab === 'circles' && <TravelCircle />}

              {activeTab === 'stats' && <StatsPanel />}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </motion.div>
  );
}
