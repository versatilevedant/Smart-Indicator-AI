/**
 * ============================================================
 *  deliveryRoutes.js — Express REST Routes for Delivery System
 * ============================================================
 *
 *  All routes require JWT auth (authMiddleware).
 *
 *  SELLER ENDPOINTS:
 *    POST   /api/delivery/create          — Create a new delivery listing
 *    GET    /api/delivery/my-listings      — List seller's deliveries
 *    GET    /api/delivery/:id/seller-view  — Detailed seller view (OTPs, carrier info)
 *    GET    /api/delivery/:id/events       — Event log for a delivery
 *
 *  CARRIER ENDPOINTS:
 *    POST   /api/delivery/carrier/register — Register as carrier (+ location)
 *    POST   /api/delivery/carrier/location — Update live location
 *    POST   /api/delivery/carrier/toggle   — Enable/disable delivery mode
 *    POST   /api/delivery/carrier/kyc      — Mark KYC as verified
 *    GET    /api/delivery/carrier/profile  — Get carrier profile
 *    GET    /api/delivery/carrier/active   — Get current active delivery
 *    GET    /api/delivery/nearby           — Browse open deliveries near me
 *
 *  CLAIM / FLOW:
 *    POST   /api/delivery/claim/:id              — Claim a delivery
 *    POST   /api/delivery/:id/cancel-claim       — Cancel own claim
 *    POST   /api/delivery/:id/confirm-pickup     — Confirm pickup via OTP
 *    POST   /api/delivery/:id/confirm-delivery   — Confirm delivery via OTP
 */

import { Router } from 'express';
import { authMiddleware } from '../auth.js';
import {
  createDeliveryRequest,
  claimDelivery,
  confirmPickup,
  confirmDelivery,
  cancelClaim,
  getDeliveryForSeller,
  getDeliveryForCarrier,
  getSellerDeliveries,
  getActiveDelivery,
  getDeliveryEvents,
  registerCarrier,
  updateCarrierLocation,
  toggleDeliveryMode,
  verifyCarrierKYC,
  getCarrierProfile,
  findNearbyCarriers,
  haversineDistance,
} from './deliveryService.js';
import {
  notifyNearbyCarriers,
  notifySellerStatusChange,
  notifyCarrierUpdate,
} from './deliveryNotificationService.js';

import db from '../db.js';

const router = Router();

// All delivery routes require authentication
router.use(authMiddleware);

// ═══════════════════════════════════════════════
//  SELLER ENDPOINTS
// ═══════════════════════════════════════════════

/**
 * POST /api/delivery/create
 * Body: { pickupLat, pickupLng, dropLat, dropLng, rewardAmount, parcelSize, pickupDeadlineMinutes }
 */
router.post('/create', (req, res) => {
  try {
    const { pickupLat, pickupLng, dropLat, dropLng, rewardAmount, parcelSize, pickupDeadlineMinutes } = req.body;

    // Validation
    if (pickupLat == null || pickupLng == null || dropLat == null || dropLng == null) {
      return res.status(400).json({ error: 'Missing coordinates (pickupLat, pickupLng, dropLat, dropLng)' });
    }
    if (!rewardAmount || rewardAmount <= 0) {
      return res.status(400).json({ error: 'rewardAmount must be a positive number' });
    }
    const validSizes = ['small', 'medium', 'large'];
    if (parcelSize && !validSizes.includes(parcelSize)) {
      return res.status(400).json({ error: `parcelSize must be one of: ${validSizes.join(', ')}` });
    }

    const result = createDeliveryRequest({
      sellerId: req.userId,
      pickupLat: Number(pickupLat),
      pickupLng: Number(pickupLng),
      dropLat: Number(dropLat),
      dropLng: Number(dropLng),
      rewardAmount: Number(rewardAmount),
      parcelSize: parcelSize || 'small',
      pickupDeadlineMinutes: Number(pickupDeadlineMinutes) || 10,
    });

    // Push notifications to nearby carriers via Socket.IO
    const notified = notifyNearbyCarriers(
      result.delivery.id,
      Number(pickupLat),
      Number(pickupLng),
      Number(rewardAmount),
      Number(pickupDeadlineMinutes) || 10
    );

    res.json({
      delivery: result.delivery,
      nearbyCarriersNotified: notified,
    });
  } catch (err) {
    console.error('Create delivery error:', err);
    res.status(500).json({ error: 'Failed to create delivery listing' });
  }
});

/**
 * GET /api/delivery/my-listings
 */
router.get('/my-listings', (req, res) => {
  try {
    const deliveries = getSellerDeliveries(req.userId);
    res.json({ deliveries });
  } catch (err) {
    console.error('Get listings error:', err);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

/**
 * GET /api/delivery/:id/seller-view
 */
router.get('/:id/seller-view', (req, res) => {
  try {
    const result = getDeliveryForSeller(req.params.id, req.userId);
    if (result.error) return res.status(403).json(result);
    res.json(result);
  } catch (err) {
    console.error('Seller view error:', err);
    res.status(500).json({ error: 'Failed to fetch delivery details' });
  }
});

/**
 * GET /api/delivery/:id/events
 */
router.get('/:id/events', (req, res) => {
  try {
    const events = getDeliveryEvents(req.params.id);
    res.json({ events });
  } catch (err) {
    console.error('Events error:', err);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// ═══════════════════════════════════════════════
//  CARRIER ENDPOINTS
// ═══════════════════════════════════════════════

/**
 * POST /api/delivery/carrier/register
 * Body: { lat, lng }
 */
router.post('/carrier/register', (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (lat == null || lng == null) {
      return res.status(400).json({ error: 'Missing lat/lng' });
    }
    const carrier = registerCarrier(req.userId, Number(lat), Number(lng));
    res.json({ carrier });
  } catch (err) {
    console.error('Register carrier error:', err);
    res.status(500).json({ error: 'Failed to register carrier' });
  }
});

/**
 * POST /api/delivery/carrier/location
 * Body: { lat, lng }
 */
router.post('/carrier/location', (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (lat == null || lng == null) {
      return res.status(400).json({ error: 'Missing lat/lng' });
    }
    updateCarrierLocation(req.userId, Number(lat), Number(lng));
    res.json({ updated: true });
  } catch (err) {
    console.error('Update location error:', err);
    res.status(500).json({ error: 'Failed to update location' });
  }
});

/**
 * POST /api/delivery/carrier/toggle
 * Body: { enabled: true/false }
 */
router.post('/carrier/toggle', (req, res) => {
  try {
    const { enabled } = req.body;
    const carrier = toggleDeliveryMode(req.userId, !!enabled);
    if (carrier?.error) return res.status(400).json(carrier);
    res.json({ carrier });
  } catch (err) {
    console.error('Toggle delivery mode error:', err);
    res.status(500).json({ error: 'Failed to toggle delivery mode' });
  }
});

/**
 * POST /api/delivery/carrier/kyc
 * (In production, this would verify documents. Here we just mark verified.)
 */
router.post('/carrier/kyc', (req, res) => {
  try {
    const carrier = verifyCarrierKYC(req.userId);
    if (carrier?.error) return res.status(400).json(carrier);
    res.json({ verified: true, carrier });
  } catch (err) {
    console.error('KYC error:', err);
    res.status(500).json({ error: 'KYC verification failed' });
  }
});

/**
 * GET /api/delivery/carrier/profile
 */
router.get('/carrier/profile', (req, res) => {
  try {
    const profile = getCarrierProfile(req.userId);
    // Return { exists: false } (not 404) so the client store can distinguish
    // "not registered yet" from a real server error
    if (!profile) return res.json({ exists: false });
    res.json(profile);
  } catch (err) {
    console.error('Carrier profile error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * GET /api/delivery/carrier/active
 */
router.get('/carrier/active', (req, res) => {
  try {
    const active = getActiveDelivery(req.userId);
    res.json({ delivery: active });
  } catch (err) {
    console.error('Active delivery error:', err);
    res.status(500).json({ error: 'Failed to fetch active delivery' });
  }
});

/**
 * GET /api/delivery/open
 * Returns ALL open deliveries (no location filter). Used to sync both tabs.
 */
router.get('/open', (req, res) => {
  try {
    const openStmt = db.prepare("SELECT * FROM deliveries WHERE status = 'OPEN' ORDER BY created_at DESC");
    const rows = openStmt.all();
    const deliveries = rows.map((d) => ({
      id:                    d.id,
      sellerId:              d.seller_id,
      pickupLat:             d.pickup_lat,
      pickupLng:             d.pickup_lng,
      dropLat:               d.drop_lat,
      dropLng:               d.drop_lng,
      rewardAmount:          d.reward_amount,
      parcelSize:            d.parcel_size,
      pickupDeadlineMinutes: d.pickup_deadline_minutes,
      createdAt:             d.created_at,
    }));
    res.json({ deliveries });
  } catch (err) {
    console.error('Open deliveries error:', err);
    res.status(500).json({ error: 'Failed to fetch open deliveries' });
  }
});

/**
 * GET /api/delivery/nearby?lat=...&lng=...
 * Returns open deliveries within 500m of given coordinates.
 */
router.get('/nearby', (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (lat == null || lng == null) {
      return res.status(400).json({ error: 'Missing lat/lng query params' });
    }

    const userLat = Number(lat);
    const userLng = Number(lng);

    // Get all open deliveries and filter by distance (table name matches deliveryService schema)
    const openStmt = db.prepare("SELECT * FROM deliveries WHERE status = 'OPEN' ORDER BY created_at DESC");
    const openDeliveries = openStmt.all();

    const nearby = openDeliveries
      .map((d) => ({
        id:                    d.id,
        pickupLat:             d.pickup_lat,
        pickupLng:             d.pickup_lng,
        dropLat:               d.drop_lat,
        dropLng:               d.drop_lng,
        rewardAmount:          d.reward_amount,
        parcelSize:            d.parcel_size,
        pickupDeadlineMinutes: d.pickup_deadline_minutes,
        createdAt:             d.created_at,
        distance:              Math.round(haversineDistance(userLat, userLng, d.pickup_lat, d.pickup_lng)),
      }))
      .filter((d) => d.distance <= 10000) // 10 km radius
      .sort((a, b) => a.distance - b.distance);

    res.json({ deliveries: nearby });
  } catch (err) {
    console.error('Nearby deliveries error:', err);
    res.status(500).json({ error: 'Failed to fetch nearby deliveries' });
  }
});

// ═══════════════════════════════════════════════
//  CLAIM / FLOW ENDPOINTS
// ═══════════════════════════════════════════════

/**
 * POST /api/delivery/claim/:id
 */
router.post('/claim/:id', (req, res) => {
  try {
    const result = claimDelivery(req.params.id, req.userId);
    if (result.error) return res.status(409).json(result);

    // Notify seller
    notifySellerStatusChange(result.delivery.sellerId, result.delivery.id, 'CLAIMED', {
      carrierNickname: req.nickname,
    });

    res.json(result);
  } catch (err) {
    console.error('Claim error:', err);
    res.status(500).json({ error: 'Failed to claim delivery' });
  }
});

/**
 * POST /api/delivery/:id/cancel-claim
 */
router.post('/:id/cancel-claim', (req, res) => {
  try {
    const result = cancelClaim(req.params.id, req.userId);
    if (result.error) return res.status(400).json(result);

    // Notify seller
    notifySellerStatusChange(req.userId, req.params.id, 'OPEN', {
      message: 'Carrier cancelled. Delivery back to open.',
    });

    res.json(result);
  } catch (err) {
    console.error('Cancel claim error:', err);
    res.status(500).json({ error: 'Failed to cancel claim' });
  }
});

/**
 * POST /api/delivery/:id/confirm-pickup
 * Body: { otp }
 */
router.post('/:id/confirm-pickup', (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) return res.status(400).json({ error: 'Missing OTP' });

    const result = confirmPickup(req.params.id, req.userId, otp);
    if (result.error) return res.status(400).json(result);

    // Notify seller
    notifySellerStatusChange(result.delivery.sellerId, result.delivery.id, 'IN_TRANSIT');

    res.json(result);
  } catch (err) {
    console.error('Confirm pickup error:', err);
    res.status(500).json({ error: 'Failed to confirm pickup' });
  }
});

/**
 * POST /api/delivery/:id/confirm-delivery
 * Body: { otp }
 */
router.post('/:id/confirm-delivery', (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) return res.status(400).json({ error: 'Missing OTP' });

    const result = confirmDelivery(req.params.id, req.userId, otp);
    if (result.error) return res.status(400).json(result);

    // Notify both parties
    notifySellerStatusChange(result.delivery.sellerId, result.delivery.id, 'DELIVERED', {
      paymentReleased: true,
      amount: result.amount,
    });
    if (result.delivery.carrierId) {
      notifyCarrierUpdate(result.delivery.carrierId, 'delivery:completed', {
        deliveryId: result.delivery.id,
        amount: result.amount,
        message: `Delivery completed! ₹${result.amount} released.`,
      });
    }

    res.json(result);
  } catch (err) {
    console.error('Confirm delivery error:', err);
    res.status(500).json({ error: 'Failed to confirm delivery' });
  }
});

export default router;
