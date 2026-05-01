import { create } from 'zustand';

/**
 * Zustand store for favorite trains (persisted in localStorage).
 */
const STORAGE_KEY = 'smart-indicator-favorites';

const load = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const useFavoritesStore = create((set, get) => ({
  favorites: load(),

  addFavorite: (train) =>
    set((state) => {
      if (state.favorites.some((f) => f.id === train.id)) return state;
      const next = [...state.favorites, train];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return { favorites: next };
    }),

  removeFavorite: (trainId) =>
    set((state) => {
      const next = state.favorites.filter((f) => f.id !== trainId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return { favorites: next };
    }),

  isFavorite: (trainId) => get().favorites.some((f) => f.id === trainId),
}));

export default useFavoritesStore;
