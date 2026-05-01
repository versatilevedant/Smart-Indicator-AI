/**
 * ============================================================
 *  FriendList.jsx — Friends management panel
 * ============================================================
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaUsers, FaHandshake, FaComment, FaGamepad } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function FriendList() {
  const friends = useJourneyStore((s) => s.friends);
  const loadFriends = useJourneyStore((s) => s.loadFriends);
  const removeFriend = useJourneyStore((s) => s.removeFriend);
  const invitePlayer = useJourneyStore((s) => s.invitePlayer);
  const joinChat = useJourneyStore((s) => s.joinChat);
  const isConnected = useJourneyStore((s) => s.isConnected);
  const [confirmRemove, setConfirmRemove] = useState(null);

  useEffect(() => {
    if (isConnected) loadFriends();
  }, [isConnected, loadFriends]);

  const handleRemove = (id) => {
    if (confirmRemove === id) {
      removeFriend(id);
      setConfirmRemove(null);
    } else {
      setConfirmRemove(id);
      setTimeout(() => setConfirmRemove(null), 3000);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white"><FaUsers className="inline mr-1" /> Friends</h3>
        <span className="text-xs text-white/40">{friends.length} total</span>
      </div>

      {friends.length === 0 ? (
        <div className="text-center py-8 text-white/40 text-sm">
          <div className="text-3xl mb-2"><FaHandshake className="mx-auto" /></div>
          <p>No friends yet</p>
          <p className="text-xs mt-1">Play games to meet people!</p>
        </div>
      ) : (
        <AnimatePresence>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {friends.map((friend) => (
              <motion.div
                key={friend.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3"
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center text-white font-bold text-xs">
                  {friend.nickname?.[0]?.toUpperCase() || '?'}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-medium truncate">
                    {friend.nickname}
                  </div>
                  <div className="text-xs text-white/40">
                    {friend.gamesPlayed || 0} games played
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1">
                  <button
                    onClick={() => joinChat(friend.id)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-white/60 hover:text-cyan-300 transition-colors text-xs"
                    title="Chat"
                  >
                    <FaComment />
                  </button>
                  <button
                    onClick={() => invitePlayer(friend.id, 'rapid_tap')}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-green-500/20 text-white/60 hover:text-green-300 transition-colors text-xs"
                    title="Invite to play"
                  >
                    <FaGamepad />
                  </button>
                  <button
                    onClick={() => handleRemove(friend.id)}
                    className={`p-1.5 rounded-lg text-xs transition-colors ${
                      confirmRemove === friend.id
                        ? 'bg-red-500/30 text-red-300'
                        : 'bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300'
                    }`}
                    title={confirmRemove === friend.id ? 'Tap again to confirm' : 'Remove friend'}
                  >
                    {confirmRemove === friend.id ? '✓' : '✕'}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
