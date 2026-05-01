/**
 * authStore.js — Zustand store for user authentication
 * Persists login state in localStorage
 */
import { create } from 'zustand';

const STORAGE_KEY = 'smart-indicator-auth';

function loadAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveAuth(data) {
  if (data) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  else localStorage.removeItem(STORAGE_KEY);
}

const useAuthStore = create((set, get) => ({
  user: loadAuth(),
  isLoggedIn: !!loadAuth(),

  login: (userData) => {
    const user = { ...userData, loginAt: new Date().toISOString() };
    saveAuth(user);
    set({ user, isLoggedIn: true });
  },

  logout: () => {
    saveAuth(null);
    set({ user: null, isLoggedIn: false });
  },

  updateProfile: (changes) => {
    const updated = { ...get().user, ...changes };
    saveAuth(updated);
    set({ user: updated });
  },
}));

export default useAuthStore;
