/**
 * ============================================================
 *  socketService.js — Socket.IO client for Journey Connect
 * ============================================================
 */
import { io } from 'socket.io-client';

let socket = null;

/**
 * Connect to the Journey Connect WebSocket server.
 */
export function connectSocket(token) {
  if (socket?.connected) return socket;

  // Clean up any stale socket before creating a new one
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  socket = io(window.location.origin, {
    path: '/socket.io',
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  });

  socket.on('connect', () => {
    console.log('🎮 [JC] Socket connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('🎮 [JC] Socket disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.error('🎮 [JC] Socket error:', err.message);
  });

  return socket;
}

/**
 * Get the current socket instance.
 */
export function getSocket() {
  return socket;
}

/**
 * Disconnect and cleanup.
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Emit an event with optional acknowledgement.
 */
export function emit(event, data) {
  if (socket?.connected) {
    socket.emit(event, data);
  }
}

/**
 * Listen for an event.
 */
export function on(event, callback) {
  if (socket) {
    socket.on(event, callback);
  }
}

/**
 * Remove listener.
 */
export function off(event, callback) {
  if (socket) {
    socket.off(event, callback);
  }
}
