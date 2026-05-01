/**
 * ============================================================
 *  deliveryNotificationService.js — Real-time Delivery Notifications
 * ============================================================
 *
 *  Pushes Socket.IO events to nearby carriers when:
 *   - A new delivery is created
 *   - A delivery is reassigned (previous claimer missed pickup)
 *   - Status changes (claimed, in-transit, delivered)
 *
 *  Also runs the auto-reassignment background job and dispatches
 *  notifications for reopened deliveries.
 */

import {
  findNearbyCarriers,
  runReassignmentScan,
  REASSIGN_INTERVAL_MS,
} from './deliveryService.js';

let _io = null;
let _reassignTimer = null;

// ═══════════════════════════════════════════════
//  INIT — call once from index.js after Socket.IO is ready
// ═══════════════════════════════════════════════

export function initDeliveryNotifications(io) {
  _io = io;

  // Start the auto-reassignment background job
  _reassignTimer = setInterval(() => {
    try {
      const reopened = runReassignmentScan();
      for (const item of reopened) {
        notifyNearbyCarriers(item.deliveryId, item.pickupLat, item.pickupLng, item.rewardAmount);

        // Notify previous carrier that they lost the claim
        emitToUser(item.previousCarrier, 'delivery:claim_expired', {
          deliveryId: item.deliveryId,
          message: 'Pickup deadline expired. Delivery reassigned.',
        });
      }
      if (reopened.length > 0) {
        console.log(`[Delivery] Auto-reassigned ${reopened.length} expired claim(s)`);
      }
    } catch (err) {
      console.error('[Delivery] Reassignment scan error:', err.message);
    }
  }, REASSIGN_INTERVAL_MS);

  console.log('[Delivery] Notification service initialized (reassign interval: 1min)');
}

/**
 * Stop the background job (for graceful shutdown).
 */
export function stopDeliveryNotifications() {
  if (_reassignTimer) {
    clearInterval(_reassignTimer);
    _reassignTimer = null;
  }
}

/**
 * Send a Socket.IO event to a specific user via their personal room (userId).
 * Each socket joins a room named after its userId in socketHandler.js, so
 * _io.to(userId) reaches all tabs/devices for that user simultaneously.
 */
function emitToUser(userId, event, data) {
  if (!_io || !userId) return;
  _io.to(userId).emit(event, data);
}

/**
 * Notify carriers near a pickup location about a new/reopened delivery.
 */
export function notifyNearbyCarriers(deliveryId, pickupLat, pickupLng, rewardAmount, pickupDeadlineMinutes) {
  const nearby = findNearbyCarriers(pickupLat, pickupLng);

  for (const carrier of nearby) {
    emitToUser(carrier.userId, 'delivery:new_nearby', {
      deliveryId,
      rewardAmount,
      pickupDeadlineMinutes,
      distance: Math.round(carrier.distance),
      message: `₹${rewardAmount} delivery available nearby. Pickup within ${pickupDeadlineMinutes || 10} minutes.`,
    });
  }

  return nearby.length;
}

/**
 * Notify seller about status changes.
 */
export function notifySellerStatusChange(sellerId, deliveryId, status, extra = {}) {
  emitToUser(sellerId, 'delivery:status_changed', {
    deliveryId,
    status,
    ...extra,
  });
}

/**
 * Notify carrier about their claim status.
 */
export function notifyCarrierUpdate(carrierId, event, data) {
  emitToUser(carrierId, event, data);
}
