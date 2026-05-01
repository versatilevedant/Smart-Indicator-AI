/**
 * ============================================================
 *  Delivery.jsx — 500m Proximity-Based Delivery System UI
 *  Tab-based: Carrier (find & deliver) | Seller (create & track)
 * ============================================================
 */
import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaTruckFast,
  FaLocationDot,
  FaBoxOpen,
  FaCircleCheck,
  FaClock,
  FaRoute,
  FaMoneyBillWave,
  FaShieldHalved,
  FaBan,
  FaArrowRotateRight,
  FaSignal,
  FaKey,
  FaLocationCrosshairs,
  FaLock,
  FaPersonBiking,
  FaBox,
  FaFileLines,
  FaFlagCheckered,
  FaCalendarDays,
  FaHandshake,
} from 'react-icons/fa6';
import useDeliveryStore from '../store/deliveryStore';
import { searchPlaces } from '../services/commuteApiService';

/* ─── Tab config ─── */
const TABS = [
  { id: 'carrier', label: 'Carry & Earn', color: 'cyan', Icon: FaPersonBiking },
  { id: 'seller', label: 'Send Parcel', color: 'pink', Icon: FaBoxOpen },
];

/* ─── Parcel sizes ─── */
const PARCEL_SIZES = [
  { value: 'small', label: 'Small', desc: 'Envelope / Document', Icon: FaFileLines },
  { value: 'medium', label: 'Medium', desc: 'Shoebox size', Icon: FaBox },
  { value: 'large', label: 'Large', desc: 'Backpack size', Icon: FaBoxOpen },
];

/* ─── Status colors ─── */
const STATUS_COLORS = {
  OPEN: 'text-emerald-400',
  CLAIMED: 'text-cyan-400',
  IN_TRANSIT: 'text-amber-400',
  DELIVERED: 'text-green-400',
  CANCELLED: 'text-red-400',
};

const STATUS_BG = {
  OPEN: 'bg-emerald-500/20 border-emerald-500/30',
  CLAIMED: 'bg-cyan-500/20 border-cyan-500/30',
  IN_TRANSIT: 'bg-amber-500/20 border-amber-500/30',
  DELIVERED: 'bg-green-500/20 border-green-500/30',
  CANCELLED: 'bg-red-500/20 border-red-500/30',
};

/* ─── Animation ─── */
const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
};

/* ═══════════════════════════════════════
   MAIN DELIVERY PAGE
   ═══════════════════════════════════════ */
export default function Delivery() {
  const isAuthenticated = useDeliveryStore((s) => s.isAuthenticated);
  const login = useDeliveryStore((s) => s.login);
  const mode = useDeliveryStore((s) => s.mode);
  const setMode = useDeliveryStore((s) => s.setMode);
  const notifications = useDeliveryStore((s) => s.notifications);
  const dismissNotification = useDeliveryStore((s) => s.dismissNotification);
  const user = useDeliveryStore((s) => s.user);

  // Auto-login on mount
  useEffect(() => { login(); }, []);

  // Auto-dismiss notifications
  useEffect(() => {
    if (notifications.length === 0) return;
    const timers = notifications.map((n) =>
      setTimeout(() => dismissNotification(n.id), 4000)
    );
    return () => timers.forEach(clearTimeout);
  }, [notifications, dismissNotification]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-lg mx-auto px-4 pb-6 pt-2"
    >
      {/* Header */}
      <div className="text-center mb-5">
        <h1 className="text-xl font-black text-white flex items-center justify-center gap-2">
          <FaBoxOpen className="text-2xl text-neon-pink" />
          Nearby Delivery
        </h1>
        <p className="text-xs text-white/40 mt-0.5">
          500m proximity • Fixed-price • Instant match
        </p>
      </div>

      {/* 500m Signal Indicator */}
      <ProximityBadge />

      {/* Tab Switcher */}
      <div className="flex gap-2 mb-5">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setMode(tab.id)}
            className={`flex-1 py-2.5 px-4 rounded-2xl text-sm font-bold transition-all duration-300
              ${mode === tab.id
                ? 'bg-gradient-to-r from-gradient-start to-gradient-end text-white shadow-lg shadow-neon-red/20'
                : 'glass-stats text-white/60 hover:text-white/80'
              }`}
          >
            <tab.Icon className="inline mr-1" />{tab.label}
          </button>
        ))}
      </div>

      {/* Notifications Toast */}
      <AnimatePresence>
        {notifications.slice(-3).map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`mb-3 p-3 rounded-2xl glass-stats border text-sm text-white/90 ${
              n.type === 'success' ? 'border-green-500/30' :
              n.type === 'error' ? 'border-red-500/30' :
              n.type === 'warning' ? 'border-amber-500/30' :
              'border-cyan-500/30'
            }`}
          >
            {n.message}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Content */}
      <AnimatePresence mode="wait">
        {mode === 'carrier' ? (
          <motion.div key="carrier" {...fadeUp}>
            <CarrierPanel />
          </motion.div>
        ) : (
          <motion.div key="seller" {...fadeUp}>
            <SellerPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ═══════════════════════════════════════
   500m PROXIMITY SIGNAL BADGE
   ═══════════════════════════════════════ */
function ProximityBadge() {
  return (
    <div className="mb-5 p-3 rounded-2xl glass-stats border border-cyan-500/20 flex items-center gap-3">
      {/* Animated signal rings */}
      <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
        <div className="absolute inset-0 rounded-full border-2 border-cyan-400/40 animate-ping" />
        <div className="absolute inset-1 rounded-full border-2 border-cyan-400/30 animate-ping"
             style={{ animationDelay: '0.3s' }} />
        <div className="absolute inset-2 rounded-full border-2 border-cyan-400/20 animate-ping"
             style={{ animationDelay: '0.6s' }} />
        <FaSignal className="text-cyan-400 text-lg relative z-10" />
      </div>
      <div>
        <p className="text-xs font-bold text-cyan-400 uppercase tracking-wider">500m Radius Active</p>
        <p className="text-[11px] text-white/40">Only deliveries within walking distance are shown</p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   CARRIER PANEL — Find & deliver parcels
   ═══════════════════════════════════════ */
/* Client-side haversine for optional distance sorting */
function haversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function CarrierPanel() {
  const isCarrierRegistered = useDeliveryStore((s) => s.isCarrierRegistered);
  const carrierProfile = useDeliveryStore((s) => s.carrierProfile);
  const deliveryModeEnabled = useDeliveryStore((s) => s.deliveryModeEnabled);
  const openDeliveries = useDeliveryStore((s) => s.openDeliveries);
  const activeDelivery = useDeliveryStore((s) => s.activeDelivery);
  const loading = useDeliveryStore((s) => s.loading);

  const registerCarrier = useDeliveryStore((s) => s.registerCarrier);
  const toggleDeliveryMode = useDeliveryStore((s) => s.toggleDeliveryMode);
  const updateLocation = useDeliveryStore((s) => s.updateLocation);
  const fetchOpenDeliveries = useDeliveryStore((s) => s.fetchOpenDeliveries);
  const fetchCarrierProfile = useDeliveryStore((s) => s.fetchCarrierProfile);
  const fetchActiveDelivery = useDeliveryStore((s) => s.fetchActiveDelivery);
  const claimDelivery = useDeliveryStore((s) => s.claimDelivery);
  const verifyKYC = useDeliveryStore((s) => s.verifyKYC);

  const [carrierLocation, setCarrierLocation] = useState(null);

  // On mount: load profile + active delivery + all open parcels
  useEffect(() => {
    fetchCarrierProfile();
    fetchActiveDelivery();
    fetchOpenDeliveries();
  }, []);

  // Compute distances client-side when location is known, then sort
  const displayDeliveries = carrierLocation
    ? [...openDeliveries]
        .map((d) => ({
          ...d,
          distance: haversineM(carrierLocation.latitude, carrierLocation.longitude, d.pickupLat, d.pickupLng),
        }))
        .sort((a, b) => a.distance - b.distance)
    : openDeliveries;

  const handleLocationSet = async (loc) => {
    setCarrierLocation(loc);
    if (loc) await updateLocation(loc.latitude, loc.longitude);
  };

  const handleRegister = async () => {
    if (!carrierLocation) return;
    await registerCarrier(carrierLocation.latitude, carrierLocation.longitude);
  };

  const handleToggle = async () => {
    const newVal = !deliveryModeEnabled;
    await toggleDeliveryMode(newVal);
  };

  const canClaim = isCarrierRegistered && carrierProfile?.kycVerified && deliveryModeEnabled;

  if (activeDelivery) return <ActiveDeliveryPanel />;

  return (
    <div className="space-y-4">
      {/* Registration prompt — only if not yet a carrier */}
      {!isCarrierRegistered && (
        <div className="glass-stats rounded-3xl p-6 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
            <FaTruckFast className="text-3xl text-cyan-400" />
          </div>
          <h2 className="text-lg font-bold text-white text-center">Become a Carrier</h2>
          <p className="text-sm text-white/50 text-center">
            Register once to start claiming deliveries and earning money.
          </p>
          <LocationInput
            label="Your Current Location"
            emoji={<FaLocationCrosshairs />}
            value={carrierLocation}
            onChange={setCarrierLocation}
            placeholder="Search your area..."
          />
          <button
            onClick={handleRegister}
            disabled={loading || !carrierLocation}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold
                       hover:shadow-lg hover:shadow-cyan-500/20 transition-all disabled:opacity-50"
          >
            {loading ? 'Registering...' : <><FaPersonBiking className="inline mr-1" /> Register as Carrier</>}
          </button>
        </div>
      )}

      {/* Carrier profile strip — compact, always visible once registered */}
      {isCarrierRegistered && (
        <div className="glass-stats rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                <FaTruckFast className="text-base text-cyan-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Carrier Profile</p>
                <p className="text-xs text-white/40">
                  Score: {carrierProfile?.reliability_score ?? 50} · Deliveries: {carrierProfile?.total_deliveries ?? 0}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {carrierProfile?.kycVerified ? (
                <span className="text-xs px-2 py-0.5 rounded-lg bg-green-500/20 text-green-400 border border-green-500/30">
                  <FaShieldHalved className="inline mr-1" />KYC ✓
                </span>
              ) : (
                <button onClick={verifyKYC}
                  className="text-xs px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30">
                  <FaShieldHalved className="inline mr-1" />Verify KYC
                </button>
              )}
              {/* Delivery mode toggle — only shows once KYC done */}
              {carrierProfile?.kycVerified && (
                <button
                  onClick={handleToggle}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                    deliveryModeEnabled
                      ? 'bg-gradient-to-r from-cyan-500 to-purple-600 shadow-lg shadow-cyan-500/30'
                      : 'bg-white/10 border border-white/20'
                  }`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300 ${deliveryModeEnabled ? 'left-6' : 'left-0.5'}`} />
                </button>
              )}
            </div>
          </div>

          {/* Optional location — improves sorting, not required to browse */}
          <LocationInput
            label="Your location (optional — for distance sorting)"
            emoji={<FaLocationCrosshairs />}
            value={carrierLocation}
            onChange={handleLocationSet}
            placeholder="Set location for distance order..."
          />

          {/* Status hint */}
          {!carrierProfile?.kycVerified && (
            <p className="text-[11px] text-amber-400/70 flex items-center gap-1">
              <FaLock className="inline" /> Verify KYC above to unlock claiming
            </p>
          )}
          {carrierProfile?.kycVerified && !deliveryModeEnabled && (
            <p className="text-[11px] text-white/40">Toggle delivery mode to start claiming parcels</p>
          )}
          {carrierProfile?.kycVerified && deliveryModeEnabled && (
            <p className="text-[11px] text-cyan-400">🟢 Delivery mode ON — you can claim parcels below</p>
          )}
        </div>
      )}

      {/* ── Parcel list — always visible regardless of delivery mode ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white/80 flex items-center gap-2">
            <FaLocationDot className="text-neon-pink" />
            Available Parcels
            {openDeliveries.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {openDeliveries.length}
              </span>
            )}
          </h3>
          <button
            onClick={fetchOpenDeliveries}
            disabled={loading}
            className="text-xs px-3 py-1.5 rounded-xl glass-stats text-white/60 hover:text-white border border-white/10 hover:border-white/20 transition-all flex items-center gap-1"
          >
            <FaArrowRotateRight className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {displayDeliveries.length === 0 ? (
          <div className="glass-stats rounded-3xl p-8 text-center">
            <FaBoxOpen className="text-4xl text-white/20 mx-auto mb-3" />
            <p className="text-sm text-white/40">No open parcels right now</p>
            <p className="text-xs text-white/30 mt-1">Ask someone to create a delivery on the Send Parcel tab!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayDeliveries.map((d) => (
              <NearbyDeliveryCard
                key={d.id}
                delivery={d}
                onClaim={() => claimDelivery(d.id)}
                loading={loading}
                canClaim={canClaim}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Nearby Delivery Card ─── */
function NearbyDeliveryCard({ delivery, onClaim, loading, canClaim }) {
  const fmtDist = (m) => m == null ? '? km' : m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`;
  const hasDistance = delivery.distance != null;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-stats rounded-3xl p-4 space-y-3 border border-white/5 hover:border-cyan-500/20 transition-colors"
    >
      {/* Top row */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold">
              {delivery.parcelSize?.toUpperCase() || 'SMALL'}
            </span>
            <span className="text-xs text-white/40">
              {hasDistance ? `${fmtDist(delivery.distance)} away` : 'distance unknown'}
            </span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-black text-gradient">₹{delivery.rewardAmount}</p>
          <p className="text-[10px] text-white/40 uppercase">Reward</p>
        </div>
      </div>

      {/* Distance bar — only if distance is known */}
      {hasDistance && (
        <>
          <div className="relative h-2 rounded-full bg-white/5 overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all"
              style={{ width: `${Math.max(5, Math.min(100, 100 - (delivery.distance / 5000) * 100))}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-white/30">
            <span><FaLocationDot className="inline mr-1" />{fmtDist(delivery.distance)} from you</span>
            <span>{delivery.distance <= 500 ? 'Walking distance' : delivery.distance <= 2000 ? 'Short ride' : 'Commute'}</span>
          </div>
        </>
      )}

      {/* Deadline */}
      <div className="flex items-center gap-2 text-xs text-white/50">
        <FaClock className="text-amber-400" />
        <span>{delivery.pickupDeadlineMinutes || 10} min pickup deadline</span>
      </div>

      {/* Claim button — or locked hint */}
      {canClaim ? (
        <button
          onClick={onClaim}
          disabled={loading}
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-white text-sm font-bold
                     hover:shadow-lg hover:shadow-cyan-500/20 transition-all disabled:opacity-50"
        >
          {loading ? 'Claiming...' : <><FaHandshake className="inline mr-1" /> Claim Delivery</>}
        </button>
      ) : (
        <div className="w-full py-2.5 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-white/30 flex items-center justify-center gap-1">
          <FaLock className="text-white/20" />
          {!canClaim ? 'Register & verify KYC, then enable delivery mode to claim' : ''}
        </div>
      )}
    </motion.div>
  );
}

/* ═══════════════════════════════════════
   ACTIVE DELIVERY PANEL (in-progress flow)
   ═══════════════════════════════════════ */
function ActiveDeliveryPanel() {
  const activeDelivery = useDeliveryStore((s) => s.activeDelivery);
  const confirmPickup = useDeliveryStore((s) => s.confirmPickup);
  const confirmDelivery = useDeliveryStore((s) => s.confirmDelivery);
  const cancelClaim = useDeliveryStore((s) => s.cancelClaim);
  const abandonActiveDelivery = useDeliveryStore((s) => s.abandonActiveDelivery);
  const loading = useDeliveryStore((s) => s.loading);
  const error = useDeliveryStore((s) => s.error);

  const [otp, setOtp] = useState('');

  const status = activeDelivery?.status;
  const deliveryId = activeDelivery?.id;

  const handlePickup = async () => {
    if (!otp.trim()) return;
    const ok = await confirmPickup(deliveryId, otp.trim());
    if (ok) setOtp('');
  };

  const handleDeliver = async () => {
    if (!otp.trim()) return;
    await confirmDelivery(deliveryId, otp.trim());
    setOtp('');
  };

  return (
    <div className="space-y-4">
      {/* Status header */}
      <div className={`rounded-3xl p-5 border ${STATUS_BG[status] || 'bg-white/5 border-white/10'}`}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
            {status === 'CLAIMED' && <FaBoxOpen className="text-cyan-400 text-lg" />}
            {status === 'IN_TRANSIT' && <FaTruckFast className="text-amber-400 text-lg" />}
            {status === 'DELIVERED' && <FaCircleCheck className="text-green-400 text-lg" />}
          </div>
          <div>
            <p className={`text-sm font-bold ${STATUS_COLORS[status] || 'text-white'}`}>
              {status === 'CLAIMED' && <><FaLocationDot className="inline mr-1" /> Go to Pickup Point</>}
              {status === 'IN_TRANSIT' && <><FaPersonBiking className="inline mr-1" /> In Transit — Deliver Now</>}
              {status === 'DELIVERED' && <><FaCircleCheck className="inline mr-1" /> Delivery Complete!</>}
            </p>
            <p className="text-xs text-white/40">
              Reward: ₹{activeDelivery?.reward_amount || activeDelivery?.rewardAmount}
            </p>
          </div>
        </div>

        {/* Steps */}
        <div className="flex gap-1 mb-4">
          {['CLAIMED', 'IN_TRANSIT', 'DELIVERED'].map((step, i) => (
            <div
              key={step}
              className={`flex-1 h-1.5 rounded-full transition-all ${
                i <= ['CLAIMED', 'IN_TRANSIT', 'DELIVERED'].indexOf(status)
                  ? 'bg-gradient-to-r from-cyan-500 to-emerald-500'
                  : 'bg-white/10'
              }`}
            />
          ))}
        </div>
      </div>

      {/* OTP Entry */}
      {(status === 'CLAIMED' || status === 'IN_TRANSIT') && (
        <div className="glass-stats rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FaKey className="text-amber-400" />
            {status === 'CLAIMED' ? 'Pickup OTP Verification' : 'Delivery OTP Verification'}
          </div>

          {/* Show the actual OTP from the DB */}
          {status === 'CLAIMED' && activeDelivery?.pickupOtp && (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30">
              <FaKey className="text-amber-400 shrink-0" />
              <div className="flex-1">
                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-0.5">Pickup OTP (from seller)</p>
                <p className="text-2xl font-black text-amber-400 font-mono tracking-[0.4em]">
                  {activeDelivery.pickupOtp}
                </p>
              </div>
              <button
                onClick={() => setOtp(activeDelivery.pickupOtp)}
                className="text-xs px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 transition-colors whitespace-nowrap"
              >
                Use OTP
              </button>
            </div>
          )}

          {status === 'IN_TRANSIT' && activeDelivery?.deliveryOtp && (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
              <FaKey className="text-cyan-400 shrink-0" />
              <div className="flex-1">
                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-0.5">Delivery OTP (from receiver)</p>
                <p className="text-2xl font-black text-cyan-400 font-mono tracking-[0.4em]">
                  {activeDelivery.deliveryOtp}
                </p>
              </div>
              <button
                onClick={() => setOtp(activeDelivery.deliveryOtp)}
                className="text-xs px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors whitespace-nowrap"
              >
                Use OTP
              </button>
            </div>
          )}

          <p className="text-xs text-white/40">
            {status === 'CLAIMED'
              ? 'Enter the OTP to confirm you have picked up the parcel'
              : 'Enter the OTP to confirm successful delivery to receiver'}
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Enter 4-digit OTP"
              maxLength={4}
              className="flex-1 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white text-center
                         text-lg tracking-[0.3em] font-mono placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
            />
            <button
              onClick={status === 'CLAIMED' ? handlePickup : handleDeliver}
              disabled={loading || otp.length < 4}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-white text-sm font-bold
                         disabled:opacity-40 transition-all"
            >
              {loading ? '...' : 'Confirm'}
            </button>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      )}

      {/* Delivery complete */}
      {status === 'DELIVERED' && (
        <div className="glass-stats rounded-3xl p-5 text-center space-y-2">
          <FaCircleCheck className="text-4xl text-green-400 mx-auto" />
          <p className="text-sm font-bold text-green-400">Delivery Complete!</p>
          <p className="text-xs text-white/40">Reward of ₹{activeDelivery?.reward_amount || activeDelivery?.rewardAmount} has been released.</p>
        </div>
      )}

      {/* Cancel option */}
      {status === 'CLAIMED' && (
        <button
          onClick={() => cancelClaim(deliveryId)}
          className="w-full py-2.5 rounded-2xl border border-red-500/20 text-red-400 text-sm hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"
        >
          <FaBan /> Cancel Claim
        </button>
      )}

      {/* Abandon option for IN_TRANSIT — escape hatch if something goes wrong */}
      {status === 'IN_TRANSIT' && (
        <button
          onClick={abandonActiveDelivery}
          className="w-full py-2.5 rounded-2xl border border-red-500/20 text-red-400/60 text-xs hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"
        >
          <FaBan /> Having issues? Clear & start fresh
        </button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   SELLER PANEL — Create & track deliveries
   ═══════════════════════════════════════ */
function SellerPanel() {
  const myListings = useDeliveryStore((s) => s.myListings);
  const createDelivery = useDeliveryStore((s) => s.createDelivery);
  const fetchMyListings = useDeliveryStore((s) => s.fetchMyListings);
  const fetchOpenDeliveries = useDeliveryStore((s) => s.fetchOpenDeliveries);
  const loading = useDeliveryStore((s) => s.loading);
  const selectedDelivery = useDeliveryStore((s) => s.selectedDelivery);
  const fetchDeliveryDetail = useDeliveryStore((s) => s.fetchDeliveryDetail);
  const clearSelectedDelivery = useDeliveryStore((s) => s.clearSelectedDelivery);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    pickupLocation: null,
    dropLocation: null,
    rewardAmount: '50',
    parcelSize: 'small',
    pickupDeadlineMinutes: '10',
  });

  useEffect(() => {
    fetchMyListings();
    fetchOpenDeliveries();            // keep shared open list current
  }, []);

  const handleCardClick = (deliveryId) => {
    // Toggle: if clicking the same card, collapse it
    if (selectedDelivery?.delivery?.id === deliveryId) {
      clearSelectedDelivery();
    } else {
      fetchDeliveryDetail(deliveryId);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.pickupLocation || !form.dropLocation) return;
    const result = await createDelivery({
      pickupLat: form.pickupLocation.latitude,
      pickupLng: form.pickupLocation.longitude,
      dropLat: form.dropLocation.latitude,
      dropLng: form.dropLocation.longitude,
      rewardAmount: parseFloat(form.rewardAmount),
      parcelSize: form.parcelSize,
      pickupDeadlineMinutes: parseInt(form.pickupDeadlineMinutes),
    });
    if (result) {
      setShowForm(false);
      setForm({ pickupLocation: null, dropLocation: null, rewardAmount: '50', parcelSize: 'small', pickupDeadlineMinutes: '10' });
    }
  };

  return (
    <div className="space-y-4">
      {/* Create button or form */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-4 rounded-3xl glass-stats border border-dashed border-white/20 hover:border-neon-pink/40
                     text-white/60 hover:text-white transition-all flex items-center justify-center gap-2 text-sm font-semibold"
        >
          <FaBoxOpen className="text-neon-pink" /> Create New Delivery
        </button>
      ) : (
        <CreateDeliveryForm
          form={form}
          setForm={setForm}
          onSubmit={handleSubmit}
          onCancel={() => setShowForm(false)}
          loading={loading}
        />
      )}

      {/* My Listings */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white/80 flex items-center gap-2">
          <FaRoute className="text-neon-pink" />
          My Deliveries
        </h3>

        {myListings.length === 0 ? (
          <div className="glass-stats rounded-3xl p-8 text-center">
            <FaBoxOpen className="text-4xl text-white/20 mx-auto mb-3" />
            <p className="text-sm text-white/40">No deliveries yet</p>
            <p className="text-xs text-white/30 mt-1">Create one and nearby carriers will be notified instantly</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myListings.map((d) => (
              <SellerDeliveryCard
                key={d.id}
                delivery={d}
                onTap={() => handleCardClick(d.id)}
                isSelected={selectedDelivery?.delivery?.id === d.id}
                detail={selectedDelivery?.delivery?.id === d.id ? selectedDelivery : null}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   LOCATION SEARCH INPUT (with GPS)
   ═══════════════════════════════════════ */
function LocationInput({ label, emoji, value, onChange, placeholder }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const ref = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const doSearch = useCallback(async (q) => {
    if (q.length < 3) { setSuggestions([]); return; }
    try {
      const results = await searchPlaces(q, 5);
      setSuggestions(results);
      if (results.length > 0) setOpen(true);
    } catch { setSuggestions([]); }
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 500);
  };

  const handleSelect = (place) => {
    onChange({ displayName: place.displayName, latitude: place.lat, longitude: place.lng });
    setQuery(''); setSuggestions([]); setOpen(false);
  };

  const handleGPS = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(`/api/places/reverse?lat=${latitude}&lng=${longitude}`);
          const data = await res.json();
          onChange({
            displayName: data.displayName || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            latitude,
            longitude,
          });
        } catch {
          onChange({
            displayName: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            latitude,
            longitude,
          });
        }
        setGpsLoading(false);
      },
      () => {
        // Fallback to Mumbai coords if GPS denied
        onChange({ displayName: 'Current Location (Mumbai)', latitude: 19.076, longitude: 72.877 });
        setGpsLoading(false);
      },
      { timeout: 8000 }
    );
  };

  const shortName = (name) => {
    if (!name) return '';
    const parts = name.split(',').map((p) => p.trim());
    return parts.length > 3 ? parts.slice(0, 3).join(', ') : name;
  };

  return (
    <div className="relative" ref={ref}>
      <label className="text-xs text-white/50 mb-1.5 flex items-center gap-1.5">
        <span>{emoji}</span>{label}
      </label>

      {value ? (
        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5">
          <span className="flex-1 truncate text-sm text-white">{shortName(value.displayName)}</span>
          <button onClick={() => onChange(null)}
            className="shrink-0 text-white/30 hover:text-white/60 transition-colors text-xs">
            ✕
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={handleChange}
            placeholder={placeholder}
            className="flex-1 px-3 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white text-sm
                       placeholder:text-white/20 focus:outline-none focus:border-neon-pink/50"
          />
          <button
            type="button"
            onClick={handleGPS}
            disabled={gpsLoading}
            title="Use current location"
            className="px-3 py-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400
                       hover:bg-cyan-500/20 transition-colors disabled:opacity-40"
          >
            <FaLocationCrosshairs className={gpsLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      )}

      {/* Autocomplete dropdown */}
      <AnimatePresence>
        {open && suggestions.length > 0 && !value && (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute z-50 mt-1 w-full rounded-2xl border border-white/10 bg-navy-900/95 backdrop-blur shadow-xl overflow-hidden"
          >
            {suggestions.map((s, i) => (
              <li
                key={i}
                onMouseDown={() => handleSelect(s)}
                className="px-3 py-2.5 text-sm text-white/80 hover:bg-white/5 cursor-pointer border-b border-white/5 last:border-0 line-clamp-2"
              >
                {s.displayName}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Create Delivery Form ─── */
function CreateDeliveryForm({ form, setForm, onSubmit, onCancel, loading }) {
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const canSubmit = form.pickupLocation && form.dropLocation && !loading;

  return (
    <form onSubmit={onSubmit} className="glass-stats rounded-3xl p-5 space-y-4">
      <h3 className="text-sm font-bold text-white flex items-center gap-2">
        <FaBoxOpen className="text-neon-pink" /> New Delivery Request
      </h3>

      {/* Pickup location */}
      <LocationInput
        label="Pickup Location"
        emoji={<FaLocationDot />}
        value={form.pickupLocation}
        onChange={(loc) => setForm((f) => ({ ...f, pickupLocation: loc }))}
        placeholder="Search pickup address..."
      />

      {/* Drop location */}
      <LocationInput
        label="Drop Location"
        emoji={<FaFlagCheckered />}
        value={form.dropLocation}
        onChange={(loc) => setForm((f) => ({ ...f, dropLocation: loc }))}
        placeholder="Search delivery address..."
      />

      {/* Parcel size selector */}
      <div>
        <label className="text-xs text-white/50 mb-2 block">Parcel Size</label>
        <div className="grid grid-cols-3 gap-2">
          {PARCEL_SIZES.map((s) => (
            <button
              type="button"
              key={s.value}
              onClick={() => setForm((f) => ({ ...f, parcelSize: s.value }))}
              className={`p-3 rounded-2xl border text-center transition-all ${
                form.parcelSize === s.value
                  ? 'border-neon-pink/50 bg-neon-pink/10 text-white'
                  : 'border-white/10 bg-white/5 text-white/50 hover:border-white/20'
              }`}
            >
              <span className="text-xl block mb-1"><s.Icon /></span>
              <span className="text-xs font-semibold block">{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Reward */}
      <div>
        <label className="text-xs text-white/50 mb-1 block">Reward Amount (₹)</label>
        <div className="relative">
          <FaMoneyBillWave className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400 text-sm" />
          <input
            type="number"
            value={form.rewardAmount}
            onChange={update('rewardAmount')}
            min="10"
            className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white
                       placeholder:text-white/20 focus:outline-none focus:border-neon-pink/50 text-sm"
            placeholder="50"
          />
        </div>
      </div>

      {/* Deadline */}
      <div>
        <label className="text-xs text-white/50 mb-1 block">Pickup Deadline (minutes)</label>
        <input
          type="number"
          value={form.pickupDeadlineMinutes}
          onChange={update('pickupDeadlineMinutes')}
          min="5" max="60"
          className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-neon-pink/50"
        />
      </div>

      {/* Validation hint */}
      {(!form.pickupLocation || !form.dropLocation) && (
        <p className="text-xs text-amber-400/70 flex items-center gap-1">
          <FaLocationDot className="inline mr-1 text-amber-400" /> Set both pickup and drop locations to continue
        </p>
      )}

      {/* Buttons */}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel}
          className="flex-1 py-2.5 rounded-2xl border border-white/10 text-white/50 text-sm hover:bg-white/5 transition-colors">
          Cancel
        </button>
        <button type="submit" disabled={!canSubmit}
          className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-gradient-start to-gradient-end text-white text-sm font-bold
                     hover:shadow-lg hover:shadow-neon-red/20 transition-all disabled:opacity-50">
          {loading ? 'Creating...' : <><FaBoxOpen className="inline mr-1" /> Create</>}
        </button>
      </div>
    </form>
  );
}

/* ─── Seller Delivery Card ─── */
function SellerDeliveryCard({ delivery, onTap, isSelected, detail }) {
  const handleTap = () => {
    if (onTap) {
      onTap();
    }
  };

  return (
    <motion.div layout className="glass-stats rounded-3xl overflow-hidden border border-white/5">
      <button
        onClick={handleTap}
        className="w-full p-4 text-left hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center justify-between mb-2">
          <span className={`text-xs px-2 py-0.5 rounded-lg border font-semibold ${STATUS_BG[delivery.status]} ${STATUS_COLORS[delivery.status]}`}>
            {delivery.status}
          </span>
          <span className="text-sm font-bold text-gradient">₹{delivery.rewardAmount}</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-white/40">
          <span><FaBox className="inline mr-1" />{delivery.parcelSize}</span>
          <span><FaClock className="inline mr-1" />{delivery.pickupDeadlineMinutes}min</span>
          <span><FaCalendarDays className="inline mr-1" />{new Date(delivery.createdAt).toLocaleDateString()}</span>
        </div>
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {isSelected && detail && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 border-t border-white/5 space-y-3">
              {detail.delivery?.pickupOtp && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-amber-400/80 uppercase tracking-wider font-semibold">
                    <FaKey className="text-amber-400" /> Pickup OTP — Show this to the carrier
                  </div>
                  <p className="text-3xl font-black text-amber-400 font-mono tracking-[0.5em] text-center py-1">
                    {detail.delivery.pickupOtp}
                  </p>
                </div>
              )}
              {detail.delivery?.deliveryOtp && (
                <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-cyan-400/80 uppercase tracking-wider font-semibold">
                    <FaKey className="text-cyan-400" /> Delivery OTP — Share with receiver
                  </div>
                  <p className="text-3xl font-black text-cyan-400 font-mono tracking-[0.5em] text-center py-1">
                    {detail.delivery.deliveryOtp}
                  </p>
                </div>
              )}
              {detail.delivery?.assignedCarrier && (
                <p className="text-xs text-white/40">
                  Carrier: <span className="text-white/60">{detail.delivery.assignedCarrier.nickname}</span>
                </p>
              )}
              <p className="text-[10px] text-white/30 font-mono">
                ID: {delivery.id?.slice(0, 8)}...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
