/**
 * ============================================================
 *  deliveryService.js — Delivery system backend logic
 *  500m proximity-based peer-to-peer delivery
 * ============================================================
 */
import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';

// ─── Schema ───
db.exec(`
  CREATE TABLE IF NOT EXISTS carriers (
    user_id             TEXT PRIMARY KEY,
    lat                 REAL DEFAULT 0,
    lng                 REAL DEFAULT 0,
    reliability_score   INTEGER DEFAULT 50,
    total_deliveries    INTEGER DEFAULT 0,
    total_earnings      REAL DEFAULT 0,
    is_delivery_enabled INTEGER DEFAULT 0,
    kyc_verified        INTEGER DEFAULT 0,
    created_at          TEXT DEFAULT (datetime('now')),
    updated_at          TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS deliveries (
    id                     TEXT PRIMARY KEY,
    seller_id              TEXT NOT NULL,
    carrier_id             TEXT,
    pickup_lat             REAL NOT NULL,
    pickup_lng             REAL NOT NULL,
    drop_lat               REAL NOT NULL,
    drop_lng               REAL NOT NULL,
    reward_amount          REAL NOT NULL DEFAULT 50,
    parcel_size            TEXT DEFAULT 'small',
    pickup_deadline_minutes INTEGER DEFAULT 10,
    status                 TEXT DEFAULT 'OPEN',
    pickup_otp             TEXT,
    delivery_otp           TEXT,
    claimed_at             TEXT,
    picked_up_at           TEXT,
    delivered_at           TEXT,
    created_at             TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS delivery_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    delivery_id TEXT NOT NULL,
    type        TEXT NOT NULL,
    message     TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id)
  );
`);

// ─── Prepared statements ───
const carrierStmts = {
  create:       db.prepare('INSERT OR IGNORE INTO carriers (user_id, lat, lng) VALUES (?, ?, ?)'),
  get:          db.prepare('SELECT * FROM carriers WHERE user_id = ?'),
  updateLoc:    db.prepare("UPDATE carriers SET lat = ?, lng = ?, updated_at = datetime('now') WHERE user_id = ?"),
  toggle:       db.prepare("UPDATE carriers SET is_delivery_enabled = ?, updated_at = datetime('now') WHERE user_id = ?"),
  verifyKyc:    db.prepare("UPDATE carriers SET kyc_verified = 1, updated_at = datetime('now') WHERE user_id = ?"),
  addDelivery:  db.prepare("UPDATE carriers SET total_deliveries = total_deliveries + 1, total_earnings = total_earnings + ?, reliability_score = MIN(100, reliability_score + 2), updated_at = datetime('now') WHERE user_id = ?"),
};

const deliveryStmts = {
  create:           db.prepare('INSERT INTO deliveries (id, seller_id, pickup_lat, pickup_lng, drop_lat, drop_lng, reward_amount, parcel_size, pickup_deadline_minutes, pickup_otp, delivery_otp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
  getById:          db.prepare('SELECT * FROM deliveries WHERE id = ?'),
  getBySeller:      db.prepare('SELECT * FROM deliveries WHERE seller_id = ? ORDER BY created_at DESC'),
  getByCarrier:     db.prepare("SELECT * FROM deliveries WHERE carrier_id = ? AND status IN ('CLAIMED', 'IN_TRANSIT') LIMIT 1"),
  claim:            db.prepare("UPDATE deliveries SET carrier_id = ?, status = 'CLAIMED', claimed_at = datetime('now') WHERE id = ? AND status = 'OPEN'"),
  cancelClaim:      db.prepare("UPDATE deliveries SET carrier_id = NULL, status = 'OPEN', claimed_at = NULL WHERE id = ? AND carrier_id = ?"),
  confirmPickup:    db.prepare("UPDATE deliveries SET status = 'IN_TRANSIT', picked_up_at = datetime('now') WHERE id = ?"),
  confirmDelivery:  db.prepare("UPDATE deliveries SET status = 'DELIVERED', delivered_at = datetime('now') WHERE id = ?"),
  getOpenNearby:    db.prepare("SELECT * FROM deliveries WHERE status = 'OPEN' ORDER BY created_at DESC"),
  countOpenNearby:  db.prepare("SELECT COUNT(*) as cnt FROM deliveries WHERE status = 'OPEN'"),
};

const eventStmts = {
  add:        db.prepare('INSERT INTO delivery_events (delivery_id, type, message) VALUES (?, ?, ?)'),
  getByDelivery: db.prepare('SELECT * FROM delivery_events WHERE delivery_id = ? ORDER BY created_at ASC'),
};

// ─── Helpers ───
function generateOTP() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

/** Haversine distance in meters */
function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ═══════════════════════════════════════
//  CARRIER FUNCTIONS
// ═══════════════════════════════════════

export function registerCarrier(userId, lat, lng) {
  carrierStmts.create.run(userId, lat, lng);
  const carrier = carrierStmts.get.get(userId);
  return formatCarrier(carrier);
}

export function getCarrierProfile(userId) {
  const row = carrierStmts.get.get(userId);
  if (!row) return null;
  return formatCarrier(row);
}

export function updateCarrierLocation(userId, lat, lng) {
  carrierStmts.updateLoc.run(lat, lng, userId);
  return { updated: true };
}

export function toggleDeliveryMode(userId, enabled) {
  carrierStmts.toggle.run(enabled ? 1 : 0, userId);
  const carrier = carrierStmts.get.get(userId);
  return formatCarrier(carrier);
}

export function verifyKYC(userId) {
  carrierStmts.verifyKyc.run(userId);
  const carrier = carrierStmts.get.get(userId);
  return formatCarrier(carrier);
}

export function getActiveDeliveryForCarrier(userId) {
  const row = deliveryStmts.getByCarrier.get(userId);
  if (!row) return null;
  const formatted = formatDelivery(row);
  // Expose OTPs so carrier can complete the flow in the same app session
  formatted.pickupOtp   = row.pickup_otp;
  formatted.deliveryOtp = row.delivery_otp;
  return formatted;
}

function formatCarrier(row) {
  if (!row) return null;
  return {
    userId: row.user_id,
    lat: row.lat,
    lng: row.lng,
    reliability_score: row.reliability_score,
    total_deliveries: row.total_deliveries,
    total_earnings: row.total_earnings,
    isDeliveryEnabled: !!row.is_delivery_enabled,
    kycVerified: !!row.kyc_verified,
  };
}

// ═══════════════════════════════════════
//  DELIVERY FUNCTIONS
// ═══════════════════════════════════════

export function createDelivery(dataOrSellerId, legacyData) {
  // Support both createDelivery(objectWithSellerId) and createDelivery(sellerId, data)
  let sellerId, opts;
  if (typeof dataOrSellerId === 'object' && dataOrSellerId !== null) {
    ({ sellerId, ...opts } = dataOrSellerId);
  } else {
    sellerId = dataOrSellerId;
    opts = legacyData || {};
  }

  const id = uuidv4();
  const pickupOtp = generateOTP();
  const deliveryOtp = generateOTP();

  deliveryStmts.create.run(
    id,
    sellerId,
    opts.pickupLat,
    opts.pickupLng,
    opts.dropLat,
    opts.dropLng,
    opts.rewardAmount || 50,
    opts.parcelSize || 'small',
    opts.pickupDeadlineMinutes || 10,
    pickupOtp,
    deliveryOtp
  );

  eventStmts.add.run(id, 'CREATED', 'Delivery request created');

  return {
    delivery: formatDelivery(deliveryStmts.getById.get(id)),
    nearbyCarriers: [],        // populated by caller after socket notification
    nearbyCarriersNotified: 0, // updated by caller
  };
}

export function fetchNearbyDeliveries(lat, lng, radiusMeters = 500, excludeUserId = null) {
  const allOpen = deliveryStmts.getOpenNearby.all();

  // Map with distance, exclude carrier's own seller listings
  const nearby = allOpen
    .filter((d) => !excludeUserId || d.seller_id !== excludeUserId)
    .map((d) => {
      const dist = haversineMeters(lat, lng, d.pickup_lat, d.pickup_lng);
      return { ...formatDelivery(d), distance: Math.round(dist) };
    })
    .sort((a, b) => a.distance - b.distance);

  return nearby;
}

export function claimDelivery(deliveryId, carrierId) {
  const delivery = deliveryStmts.getById.get(deliveryId);
  if (!delivery) return { error: 'Delivery not found' };
  if (delivery.status !== 'OPEN') return { error: 'Delivery is no longer available' };

  // Check carrier doesn't have an active delivery
  const active = deliveryStmts.getByCarrier.get(carrierId);
  if (active) return { error: 'You already have an active delivery. Complete it first.' };

  const result = deliveryStmts.claim.run(carrierId, deliveryId);
  if (result.changes === 0) return { error: 'Could not claim — may already be taken' };

  eventStmts.add.run(deliveryId, 'CLAIMED', 'Carrier claimed the delivery');

  const claimed = deliveryStmts.getById.get(deliveryId);
  const formatted = formatDelivery(claimed);
  // Expose OTPs in claim response so carrier can complete the flow
  formatted.pickupOtp   = claimed.pickup_otp;
  formatted.deliveryOtp = claimed.delivery_otp;
  return { delivery: formatted };
}

export function cancelClaim(deliveryId, carrierId) {
  const delivery = deliveryStmts.getById.get(deliveryId);
  if (!delivery) return { error: 'Delivery not found' };
  if (delivery.carrier_id !== carrierId) return { error: 'Not your delivery' };

  deliveryStmts.cancelClaim.run(deliveryId, carrierId);
  eventStmts.add.run(deliveryId, 'CLAIM_CANCELLED', 'Carrier cancelled the claim');

  return { cancelled: true };
}

export function confirmPickup(deliveryId, carrierId, otp) {
  const delivery = deliveryStmts.getById.get(deliveryId);
  if (!delivery) return { error: 'Delivery not found' };
  if (delivery.carrier_id !== carrierId) return { error: 'Not your delivery' };
  if (delivery.status !== 'CLAIMED') return { error: 'Delivery not in CLAIMED status' };
  if (delivery.pickup_otp !== otp) return { error: 'Invalid OTP' };

  deliveryStmts.confirmPickup.run(deliveryId);
  eventStmts.add.run(deliveryId, 'PICKED_UP', 'Parcel picked up by carrier');

  const updated = deliveryStmts.getById.get(deliveryId);
  const formatted = formatDelivery(updated);
  // Keep delivery OTP visible so carrier can complete the drop-off step
  formatted.deliveryOtp = updated.delivery_otp;
  return { delivery: formatted };
}

export function confirmDeliveryComplete(deliveryId, carrierId, otp) {
  const delivery = deliveryStmts.getById.get(deliveryId);
  if (!delivery) return { error: 'Delivery not found' };
  if (delivery.carrier_id !== carrierId) return { error: 'Not your delivery' };
  if (delivery.status !== 'IN_TRANSIT') return { error: 'Delivery not in transit' };
  if (delivery.delivery_otp !== otp) return { error: 'Invalid OTP' };

  deliveryStmts.confirmDelivery.run(deliveryId);
  eventStmts.add.run(deliveryId, 'DELIVERED', 'Parcel delivered successfully');

  // Update carrier stats
  carrierStmts.addDelivery.run(delivery.reward_amount, carrierId);

  const updatedDelivery = deliveryStmts.getById.get(deliveryId);
  return {
    amount: delivery.reward_amount,
    delivery: formatDelivery(updatedDelivery),
  };
}

export function getSellerListings(sellerId) {
  const rows = deliveryStmts.getBySeller.all(sellerId);
  return rows.map(formatDelivery);
}

export function getSellerView(deliveryId, sellerId) {
  const delivery = deliveryStmts.getById.get(deliveryId);
  if (!delivery) return { error: 'Not found' };
  if (delivery.seller_id !== sellerId) return { error: 'Not your delivery' };

  const formatted = formatDelivery(delivery);

  // Include OTPs for seller
  formatted.pickupOtp = delivery.pickup_otp;
  formatted.deliveryOtp = delivery.delivery_otp;

  // Include carrier info if assigned
  if (delivery.carrier_id) {
    const carrier = carrierStmts.get.get(delivery.carrier_id);
    if (carrier) {
      // Get the user's nickname
      const userRow = db.prepare('SELECT nickname FROM users WHERE id = ?').get(delivery.carrier_id);
      formatted.assignedCarrier = {
        userId: carrier.user_id,
        nickname: userRow?.nickname || 'Unknown',
        reliability_score: carrier.reliability_score,
      };
    }
  }

  return { delivery: formatted };
}

export function getDeliveryEvents(deliveryId) {
  return eventStmts.getByDelivery.all(deliveryId);
}

// ─── Route-compatible aliases ────────────────────────────────────────────────
// deliveryRoutes.js imports these names; they map 1-to-1 to the implementations
// above. Named consistently so refactoring either side never breaks the other.
export const createDeliveryRequest = createDelivery;
export const getDeliveryForSeller  = getSellerView;
export const getSellerDeliveries   = getSellerListings;
export const getActiveDelivery     = getActiveDeliveryForCarrier;
export const verifyCarrierKYC      = verifyKYC;
export const haversineDistance     = haversineMeters;

// ─── Auto-reassignment (stub — claimed-but-not-picked-up deliveries reopen) ──
export const REASSIGN_INTERVAL_MS = 60_000; // scan every minute

/**
 * Scan for deliveries that were CLAIMED but not picked up within their deadline.
 * Returns array of { deliveryId, pickupLat, pickupLng, rewardAmount, previousCarrier }
 * for the notification service to rebroadcast.
 */
export function runReassignmentScan() {
  const stmt = db.prepare(`
    SELECT * FROM deliveries
    WHERE status = 'CLAIMED'
      AND picked_up_at IS NULL
      AND datetime(claimed_at, '+' || pickup_deadline_minutes || ' minutes') < datetime('now')
  `);
  const expired = stmt.all();
  const reopened = [];
  for (const row of expired) {
    deliveryStmts.cancelClaim.run(row.id, row.carrier_id);
    eventStmts.add.run(row.id, 'CLAIM_EXPIRED', 'Carrier missed pickup deadline — delivery reopened');
    reopened.push({
      deliveryId:       row.id,
      pickupLat:        row.pickup_lat,
      pickupLng:        row.pickup_lng,
      rewardAmount:     row.reward_amount,
      previousCarrier:  row.carrier_id,
    });
  }
  return reopened;
}

export function confirmDelivery(deliveryId, carrierId, otp) {
  return confirmDeliveryComplete(deliveryId, carrierId, otp);
}

export function getDeliveryForCarrier(deliveryId, carrierId) {
  const d = deliveryStmts.getById.get(deliveryId);
  if (!d) return { error: 'Not found' };
  if (d.carrier_id !== carrierId) return { error: 'Not your delivery' };
  const formatted = formatDelivery(d);
  formatted.pickupOtp   = d.pickup_otp;
  formatted.deliveryOtp = d.delivery_otp;
  return { delivery: formatted };
}

export function findNearbyCarriers(lat, lng, radiusMeters = 500) {
  const all = db.prepare('SELECT * FROM carriers WHERE is_delivery_enabled = 1').all();
  return all
    .map(c => ({ ...formatCarrier(c), distance: Math.round(haversineMeters(lat, lng, c.lat, c.lng)) }))
    .filter(c => c.distance <= radiusMeters);
}

function formatDelivery(row) {
  if (!row) return null;
  return {
    id: row.id,
    sellerId: row.seller_id,
    carrierId: row.carrier_id,
    pickupLat: row.pickup_lat,
    pickupLng: row.pickup_lng,
    dropLat: row.drop_lat,
    dropLng: row.drop_lng,
    rewardAmount: row.reward_amount,
    parcelSize: row.parcel_size,
    pickupDeadlineMinutes: row.pickup_deadline_minutes,
    status: row.status,
    claimedAt: row.claimed_at,
    pickedUpAt: row.picked_up_at,
    deliveredAt: row.delivered_at,
    createdAt: row.created_at,
  };
}
