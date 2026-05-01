/**
 * ============================================================
 *  NearbyPlayers.jsx — Discover players on same route
 * ============================================================
 */
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSatelliteDish } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';
import PlayerCard from './PlayerCard';

export default function NearbyPlayers() {
  const nearbyPlayers = useJourneyStore((s) => s.nearbyPlayers);
  const startDiscovery = useJourneyStore((s) => s.startDiscovery);
  const stopDiscovery = useJourneyStore((s) => s.stopDiscovery);
  const isConnected = useJourneyStore((s) => s.isConnected);

  useEffect(() => {
    if (isConnected) {
      startDiscovery(5000);
    }
    return () => stopDiscovery();
  }, [isConnected, startDiscovery, stopDiscovery]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500" />
          </span>
          Nearby Players
        </h3>
        <span className="text-sm text-white/40 font-medium">{nearbyPlayers.length} found</span>
      </div>

      {nearbyPlayers.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12 text-white/40"
        >
          <div className="text-5xl mb-4"><FaSatelliteDish className="mx-auto" /></div>
          <p className="text-base font-medium">Scanning for players nearby…</p>
          <p className="text-sm mt-1.5">Share your route to be discoverable</p>
        </motion.div>
      ) : (
        <AnimatePresence>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scroll">
            {nearbyPlayers.map((player) => (
              <PlayerCard key={player.id} player={player} />
            ))}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
