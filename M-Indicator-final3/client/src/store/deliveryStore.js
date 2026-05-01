/**
 * ============================================================
 *  deliveryStore.js — Zustand store for Delivery System
 *  Manages carrier/seller state, nearby deliveries, active flow
 * ============================================================
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as socketService from '../services/socketService';

const API = '/api/delivery';

const useDeliveryStore = create(
  persist(
    (set, get) => ({
      /* ─── Auth (reuse Journey Connect auth) ─── */
      token: null,
      user: null,
      isAuthenticated: false,

      /* ─── Role mode ─── */
      mode: 'seller', // 'seller' | 'carrier'

      /* ─── Carrier state ─── */
      carrierProfile: null,
      isCarrierRegistered: false,
      deliveryModeEnabled: false,
      currentLocation: null,
      nearbyDeliveries: [],
      openDeliveries: [],    // shared live list — both tabs use this
      activeDelivery: null,

      /* ─── Seller state ─── */
      myListings: [],
      selectedDelivery: null,
      deliveryEvents: [],

      /* ─── Notifications ─── */
      notifications: [],
      _notifId: 0,

      /* ─── Loading ─── */
      loading: false,
      error: null,

      /* ─── Socket listeners flag ─── */
      _listenersReady: false,

      // ═════════════════════════════
      //  AUTH — reuse JC auth token
      // ═════════════════════════════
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
            set({ token: data.token, user: data.user, isAuthenticated: true });
            socketService.connectSocket(data.token);
            get()._setupSocketListeners();
          }
        } catch (err) {
          console.error('Delivery Auth failed', err);
        }
      },

      // ═════════════════════════════
      //  MODE SWITCH
      // ═════════════════════════════
      setMode: (mode) => set({ mode }),

      // ═════════════════════════════
      //  NOTIFICATIONS
      // ═════════════════════════════
      addNotification: (message, type = 'info') => {
        const id = get()._notifId + 1;
        set((s) => ({
          _notifId: id,
          notifications: [...s.notifications, { id, message, type, time: Date.now() }],
        }));
        return id;
      },
      dismissNotification: (id) =>
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

      // ═════════════════════════════
      //  SOCKET LISTENERS
      // ═════════════════════════════
      _setupSocketListeners: () => {
        if (get()._listenersReady) return;
        const socket = socketService.getSocket();
        if (!socket) return;

        socket.on('delivery:new_nearby', (data) => {
          get().addNotification(
            `📦 New delivery nearby! ₹${data.rewardAmount} reward — ${data.pickupDeadlineMinutes}min deadline`,
            'delivery'
          );
          // Refresh both open list and nearby list
          get().fetchOpenDeliveries();
          const loc = get().currentLocation;
          if (loc) get().fetchNearbyDeliveries(loc.lat, loc.lng);
        });

        socket.on('delivery:status_changed', (data) => {
          get().addNotification(
            `📦 Delivery ${data.deliveryId}: status → ${data.status}`,
            'status'
          );
          get().fetchMyListings();
        });

        socket.on('delivery:completed', (data) => {
          get().addNotification(data.message || 'Delivery completed!', 'success');
          set({ activeDelivery: null });
        });

        socket.on('delivery:claim_expired', (data) => {
          get().addNotification(
            `⏰ Claim expired for delivery ${data.deliveryId}. Back to open.`,
            'warning'
          );
          set({ activeDelivery: null });
        });

        set({ _listenersReady: true });
      },

      // ═════════════════════════════
      //  CARRIER — Register
      // ═════════════════════════════
      registerCarrier: async (lat, lng) => {
        try {
          set({ loading: true, error: null });
          const res = await fetch(`${API}/carrier/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
            body: JSON.stringify({ lat, lng }),
          });
          const data = await res.json();
          if (data.carrier) {
            set({
              carrierProfile: data.carrier,
              isCarrierRegistered: true,
              currentLocation: { lat, lng },
              loading: false,
            });
          } else {
            set({ error: data.error, loading: false });
          }
        } catch (err) {
          set({ error: err.message, loading: false });
        }
      },

      // ═════════════════════════════
      //  CARRIER — Toggle delivery mode
      // ═════════════════════════════
      toggleDeliveryMode: async (enabled) => {
        try {
          const res = await fetch(`${API}/carrier/toggle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
            body: JSON.stringify({ enabled }),
          });
          const data = await res.json();
          if (data.carrier) {
            set({ carrierProfile: data.carrier, deliveryModeEnabled: !!data.carrier.isDeliveryEnabled });
          } else {
            // Refetch to sync
            await get().fetchCarrierProfile();
            set({ deliveryModeEnabled: enabled });
          }
        } catch (err) {
          console.error('Toggle delivery mode error:', err);
        }
      },

      // ═════════════════════════════
      //  CARRIER — Update location
      // ═════════════════════════════
      updateLocation: async (lat, lng) => {
        try {
          set({ currentLocation: { lat, lng } });
          await fetch(`${API}/carrier/location`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
            body: JSON.stringify({ lat, lng }),
          });
        } catch (err) {
          console.error('Update location error:', err);
        }
      },

      // ═════════════════════════════
      //  CARRIER — Get profile
      // ═════════════════════════════
      fetchCarrierProfile: async () => {
        try {
          const res = await fetch(`${API}/carrier/profile`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          if (res.ok) {
            const data = await res.json();
            if (data.exists === false) {
              // Carrier not registered — reset state so UI shows registration screen
              set({
                carrierProfile: null,
                isCarrierRegistered: false,
                deliveryModeEnabled: false,
              });
              return;
            }
            // Force a new object reference to trigger React re-render
            set({
              carrierProfile: { ...data },
              isCarrierRegistered: true,
              deliveryModeEnabled: !!data.isDeliveryEnabled,
            });
          } else {
            console.error('Failed to fetch carrier profile:', res.status, res.statusText);
          }
        } catch (err) {
          console.error('Fetch carrier profile error:', err);
        }
      },

      // ═════════════════════════════
      //  SHARED — All open deliveries (no location filter)
      // ═════════════════════════════
      fetchOpenDeliveries: async () => {
        try {
          const res = await fetch(`${API}/open`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          set({ openDeliveries: data.deliveries || [] });
        } catch (err) {
          console.error('Fetch open deliveries error:', err);
        }
      },

      // ═════════════════════════════
      //  CARRIER — Nearby deliveries
      // ═════════════════════════════
      fetchNearbyDeliveries: async (lat, lng) => {
        try {
          set({ loading: true });
          const res = await fetch(`${API}/nearby?lat=${lat}&lng=${lng}`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          set({ nearbyDeliveries: data.deliveries || [], loading: false });
        } catch (err) {
          set({ loading: false });
          console.error('Fetch nearby error:', err);
        }
      },

      // ═════════════════════════════
      //  CARRIER — Claim delivery
      // ═════════════════════════════
      claimDelivery: async (deliveryId) => {
        try {
          set({ loading: true, error: null });
          const res = await fetch(`${API}/claim/${deliveryId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          if (data.error) {
            set({ error: data.error, loading: false });
            get().addNotification(data.error, 'error');
            return false;
          }
          set({ activeDelivery: data.delivery, loading: false });
          get().addNotification('✅ Delivery claimed! Head to pickup point.', 'success');
          return true;
        } catch (err) {
          set({ error: err.message, loading: false });
          return false;
        }
      },

      // ═════════════════════════════
      //  CARRIER — Cancel claim
      // ═════════════════════════════
      cancelClaim: async (deliveryId) => {
        try {
          const res = await fetch(`${API}/${deliveryId}/cancel-claim`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          if (!data.error) {
            set({ activeDelivery: null });
            get().addNotification('Claim cancelled.', 'warning');
          }
        } catch (err) {
          console.error('Cancel claim error:', err);
        }
      },

      // ═════════════════════════════
      //  CARRIER — Confirm pickup (OTP)
      // ═════════════════════════════
      confirmPickup: async (deliveryId, otp) => {
        try {
          set({ loading: true, error: null });
          const res = await fetch(`${API}/${deliveryId}/confirm-pickup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
            body: JSON.stringify({ otp }),
          });
          const data = await res.json();
          if (data.error) {
            set({ error: data.error, loading: false });
            get().addNotification(data.error, 'error');
            return false;
          }
          set({ activeDelivery: data.delivery, loading: false });
          get().addNotification('📦 Pickup confirmed! Deliver to drop point.', 'success');
          return true;
        } catch (err) {
          set({ error: err.message, loading: false });
          return false;
        }
      },

      // ═════════════════════════════
      //  CARRIER — Confirm delivery (OTP)
      // ═════════════════════════════
      confirmDelivery: async (deliveryId, otp) => {
        try {
          set({ loading: true, error: null });
          const res = await fetch(`${API}/${deliveryId}/confirm-delivery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
            body: JSON.stringify({ otp }),
          });
          const data = await res.json();
          if (data.error) {
            set({ error: data.error, loading: false });
            get().addNotification(data.error, 'error');
            return false;
          }
          set({ activeDelivery: null, loading: false });
          get().addNotification(`🎉 Delivery complete! ₹${data.amount} released.`, 'success');
          return true;
        } catch (err) {
          set({ error: err.message, loading: false });
          return false;
        }
      },

      // ═════════════════════════════
      //  CARRIER — Active delivery
      // ═════════════════════════════
      fetchActiveDelivery: async () => {
        try {
          const res = await fetch(`${API}/carrier/active`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          // Always sync — clear stale persisted delivery if server has none
          set({ activeDelivery: data.delivery || null });
        } catch (err) {
          console.error('Fetch active delivery error:', err);
        }
      },

      // ═════════════════════════════
      //  CARRIER — Force-clear stuck active delivery (local reset)
      // ═════════════════════════════
      abandonActiveDelivery: () => {
        set({ activeDelivery: null });
        get().addNotification('Active delivery cleared. You can now pick up new ones.', 'warning');
      },

      // ═════════════════════════════
      //  CARRIER — KYC verify
      // ═════════════════════════════
      verifyKYC: async () => {
        try {
          const res = await fetch(`${API}/carrier/kyc`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          if (!data.error && data.carrier) {
            // Use the carrier data directly from the response
            set({
              carrierProfile: { ...data.carrier },
              isCarrierRegistered: true,
              deliveryModeEnabled: !!data.carrier.isDeliveryEnabled,
            });
            get().addNotification('✅ KYC Verified! You can now enable delivery mode.', 'success');
          } else {
            get().addNotification(data.error || 'KYC verification failed', 'error');
          }
        } catch (err) {
          console.error('KYC error:', err);
          get().addNotification('Failed to verify KYC. Please try again.', 'error');
        }
      },

      // ═════════════════════════════
      //  SELLER — Create delivery
      // ═════════════════════════════
      createDelivery: async (formData) => {
        try {
          set({ loading: true, error: null });
          const res = await fetch(`${API}/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get().token}` },
            body: JSON.stringify(formData),
          });
          const data = await res.json();
          if (data.error) {
            set({ error: data.error, loading: false });
            return null;
          }
          set({ loading: false });
          get().addNotification(
            `📦 Delivery created! ${data.nearbyCarriersNotified} carriers notified within 500m.`,
            'success'
          );
          // Refresh both seller list AND shared open list so carrier tab syncs
          get().fetchMyListings();
          get().fetchOpenDeliveries();
          return data;
        } catch (err) {
          set({ error: err.message, loading: false });
          return null;
        }
      },

      // ═════════════════════════════
      //  SELLER — My listings
      // ═════════════════════════════
      fetchMyListings: async () => {
        try {
          const res = await fetch(`${API}/my-listings`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          set({ myListings: data.deliveries || [] });
        } catch (err) {
          console.error('Fetch listings error:', err);
        }
      },

      // ═════════════════════════════
      //  SELLER — Detailed view
      // ═════════════════════════════
      fetchDeliveryDetail: async (id) => {
        try {
          const res = await fetch(`${API}/${id}/seller-view`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          if (!data.error) set({ selectedDelivery: data });
        } catch (err) {
          console.error('Delivery detail error:', err);
        }
      },

      // ═════════════════════════════
      //  SELLER — Clear selected delivery
      // ═════════════════════════════
      clearSelectedDelivery: () => {
        set({ selectedDelivery: null });
      },

      // ═════════════════════════════
      //  SELLER — Delivery events
      // ═════════════════════════════
      fetchDeliveryEvents: async (id) => {
        try {
          const res = await fetch(`${API}/${id}/events`, {
            headers: { Authorization: `Bearer ${get().token}` },
          });
          const data = await res.json();
          set({ deliveryEvents: data.events || [] });
        } catch (err) {
          console.error('Events error:', err);
        }
      },
    }),
    {
      name: 'delivery-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        mode: state.mode,
        currentLocation: state.currentLocation,
        isCarrierRegistered: state.isCarrierRegistered,
      }),
    }
  )
);

export default useDeliveryStore;
