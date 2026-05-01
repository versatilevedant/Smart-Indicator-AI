/**
 * ============================================================
 *  PlayerCard.jsx — Compact card for a nearby/online player
 * ============================================================
 */
import { motion } from 'framer-motion';
import { FaGamepad } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

const STATUS_MAP = {
  available: { label: 'Available', color: 'bg-green-400', dot: 'bg-green-400' },
  playing: { label: 'In Game', color: 'bg-yellow-400', dot: 'bg-yellow-400' },
  idle: { label: 'Idle', color: 'bg-gray-400', dot: 'bg-gray-400' },
};

export default function PlayerCard({ player, showInvite = true, showFriend = true }) {
  const invitePlayer = useJourneyStore((s) => s.invitePlayer);
  const addFriend = useJourneyStore((s) => s.addFriend);
  const matchState = useJourneyStore((s) => s.matchState);
  const friends = useJourneyStore((s) => s.friends);

  const isFriend = friends.some((f) => f.id === player.id);
  const status = STATUS_MAP[player.status] || STATUS_MAP.idle;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-3"
    >
      {/* Avatar */}
      <div className="relative">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
          {player.nickname?.[0]?.toUpperCase() || '?'}
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ${status.dot} border-2 border-[#0f172a]`} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="text-white text-sm font-medium truncate">{player.nickname}</div>
        <div className="flex items-center gap-2 text-xs text-white/50">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${status.dot}`} />
          <span>{status.label}</span>
          {player.route && <span>• {player.route}</span>}
          {player.reputation != null && <span>★ {player.reputation}</span>}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-1.5">
        {showInvite && player.status === 'available' && matchState === 'idle' && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => invitePlayer(player.id, 'rapid_tap')}
            className="px-2.5 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/30 rounded-lg text-[11px] font-medium text-cyan-300 transition-colors"
          >
            <FaGamepad className="inline mr-0.5" /> Play
          </motion.button>
        )}
        {showFriend && !isFriend && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => addFriend(player.id)}
            className="px-2.5 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg text-[11px] font-medium text-purple-300 transition-colors"
          >
            + Friend
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
