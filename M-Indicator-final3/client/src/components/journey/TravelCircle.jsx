/**
 * ============================================================
 *  TravelCircle.jsx — Micro-community for a route
 * ============================================================
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaCircle, FaTrain } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function TravelCircle() {
  const circles = useJourneyStore((s) => s.circles);
  const loadCircles = useJourneyStore((s) => s.loadCircles);
  const createCircle = useJourneyStore((s) => s.createCircle);
  const joinCircle = useJourneyStore((s) => s.joinCircle);
  const leaveCircle = useJourneyStore((s) => s.leaveCircle);
  const isConnected = useJourneyStore((s) => s.isConnected);
  const user = useJourneyStore((s) => s.user);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [route, setRoute] = useState('');

  useEffect(() => {
    if (isConnected) loadCircles();
  }, [isConnected, loadCircles]);

  const handleCreate = () => {
    if (name.trim() && route.trim()) {
      createCircle(name.trim(), route.trim());
      setName('');
      setRoute('');
      setShowCreate(false);
    }
  };

  const isMember = (circle) =>
    circle.members?.some?.((m) => m.userId === user?.id || m.id === user?.id);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white"><FaCircle className="inline mr-1 text-blue-400" /> Travel Circles</h3>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowCreate(!showCreate)}
          className="text-xs px-2.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg border border-cyan-500/30 transition-colors"
        >
          {showCreate ? '✕ Cancel' : '+ Create'}
        </motion.button>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Circle name (e.g., Morning Churchgate Crew)"
                maxLength={50}
                className="w-full bg-white/10 text-white text-sm rounded-lg px-3 py-2 outline-none placeholder-white/30 focus:ring-1 focus:ring-cyan-500/50"
              />
              <input
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                placeholder="Route (e.g., Borivali → Churchgate)"
                maxLength={100}
                className="w-full bg-white/10 text-white text-sm rounded-lg px-3 py-2 outline-none placeholder-white/30 focus:ring-1 focus:ring-cyan-500/50"
              />
              <button
                onClick={handleCreate}
                disabled={!name.trim() || !route.trim()}
                className="w-full py-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-sm font-medium disabled:opacity-30 transition-colors"
              >
                Create Circle
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Circle List */}
      {circles.length === 0 && !showCreate ? (
        <div className="text-center py-8 text-white/40 text-sm">
          <div className="text-3xl mb-2"><FaCircle className="text-blue-400 mx-auto" /></div>
          <p>No circles yet</p>
          <p className="text-xs mt-1">Create one for your daily route!</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          {circles.map((circle) => {
            const memberCount = circle.memberCount || circle.members?.length || 0;
            const joined = isMember(circle);
            return (
              <motion.div
                key={circle.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/5 border border-white/10 rounded-xl p-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="text-white text-sm font-medium">{circle.name}</div>
                    <div className="text-xs text-white/50 flex items-center gap-2 mt-0.5">
                      <span><FaTrain className="inline mr-0.5" />{circle.route}</span>
                      <span>• {memberCount} members</span>
                    </div>
                    {circle.expiresAt && (
                      <div className="text-[10px] text-white/30 mt-1">
                        Expires: {new Date(circle.expiresAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => joined ? leaveCircle(circle.id) : joinCircle(circle.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      joined
                        ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30'
                        : 'bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/30'
                    }`}
                  >
                    {joined ? 'Leave' : 'Join'}
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
