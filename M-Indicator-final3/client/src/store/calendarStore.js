/**
 * calendarStore.js — Zustand store for travel calendar with reminders
 * Events persist in localStorage
 */
import { create } from 'zustand';

const STORAGE_KEY = 'smart-indicator-calendar';

function loadEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveEvents(events) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

const useCalendarStore = create((set, get) => ({
  events: loadEvents(),

  addEvent: (event) => {
    const id = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newEvent = { id, ...event, reminded: false };
    const updated = [...get().events, newEvent].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
    saveEvents(updated);
    set({ events: updated });
    return newEvent;
  },

  removeEvent: (id) => {
    const updated = get().events.filter(e => e.id !== id);
    saveEvents(updated);
    set({ events: updated });
  },

  updateEvent: (id, changes) => {
    const updated = get().events.map(e => e.id === id ? { ...e, ...changes } : e);
    saveEvents(updated);
    set({ events: updated });
  },

  markReminded: (id) => {
    const updated = get().events.map(e => e.id === id ? { ...e, reminded: true } : e);
    saveEvents(updated);
    set({ events: updated });
  },

  getUpcoming: () => {
    const now = new Date();
    return get().events.filter(e => new Date(e.dateTime) >= now).slice(0, 10);
  },

  getEventsForDate: (dateStr) => {
    return get().events.filter(e => e.dateTime.startsWith(dateStr));
  },
}));

export default useCalendarStore;
