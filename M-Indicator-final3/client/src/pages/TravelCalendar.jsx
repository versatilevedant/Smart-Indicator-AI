import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineCalendarDays,
  HiOutlineClock,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineBell,
  HiOutlineMapPin,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from 'react-icons/hi2';
import { FaTrainSubway, FaBus, FaPersonWalking, FaCar } from 'react-icons/fa6';
import useCalendarStore from '../store/calendarStore';
import Toast from '../components/Toast';

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const TRAVEL_MODES = [
  { value: 'train', label: 'Train', icon: FaTrainSubway, color: 'text-amber-500' },
  { value: 'bus', label: 'Bus', icon: FaBus, color: 'text-blue-500' },
  { value: 'walk', label: 'Walk', icon: FaPersonWalking, color: 'text-green-500' },
  { value: 'cab', label: 'Cab', icon: FaCar, color: 'text-purple-500' },
];

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export default function TravelCalendar() {
  const { events, addEvent, removeEvent, markReminded, getEventsForDate } = useCalendarStore();

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(formatDate(now));
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(formatDate(now));
  const [formTime, setFormTime] = useState('09:00');
  const [formFrom, setFormFrom] = useState('');
  const [formTo, setFormTo] = useState('');
  const [formMode, setFormMode] = useState('train');
  const [formTravelMins, setFormTravelMins] = useState(30);
  const [formReminder, setFormReminder] = useState(15); // minutes before

  // Reminder checker — runs every 30s
  useEffect(() => {
    const checkReminders = () => {
      const nowMs = Date.now();
      events.forEach(ev => {
        if (ev.reminded) return;
        const evTime = new Date(ev.dateTime).getTime();
        const reminderMs = (ev.reminderMins || 15) * 60 * 1000;
        const diff = evTime - nowMs;
        if (diff > 0 && diff <= reminderMs) {
          markReminded(ev.id);
          const msg = `Reminder: "${ev.title}" at ${formatTime12h(ev.dateTime.split('T')[1]?.slice(0,5))} — Leave in ${Math.ceil(diff / 60000)} min!`;
          setToast({ visible: true, message: msg, type: 'warning' });

          // Browser notification
          if (Notification.permission === 'granted') {
            new Notification('Travel Reminder', { body: msg, icon: '/favicon.ico' });
          }

          setTimeout(() => setToast(p => ({ ...p, visible: false })), 8000);
        }
      });
    };

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    checkReminders();
    const interval = setInterval(checkReminders, 30000);
    return () => clearInterval(interval);
  }, [events, markReminded]);

  const dayEvents = getEventsForDate(selectedDate);

  const handleAddEvent = () => {
    if (!formTitle.trim()) return;
    const dateTime = `${formDate}T${formTime}`;
    addEvent({
      title: formTitle.trim(),
      dateTime,
      from: formFrom.trim(),
      to: formTo.trim(),
      travelMode: formMode,
      travelMins: formTravelMins,
      reminderMins: formReminder,
    });
    setFormTitle('');
    setFormFrom('');
    setFormTo('');
    setShowForm(false);
    setToast({ visible: true, message: `"${formTitle}" added to calendar`, type: 'success' });
    setTimeout(() => setToast(p => ({ ...p, visible: false })), 3000);
  };

  const handleDelete = (id, title) => {
    removeEvent(id);
    setToast({ visible: true, message: `Removed "${title}"`, type: 'info' });
    setTimeout(() => setToast(p => ({ ...p, visible: false })), 3000);
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);
  const todayStr = formatDate(now);

  // Count events per day for dots
  const eventCountMap = {};
  events.forEach(ev => {
    const d = ev.dateTime.split('T')[0];
    eventCountMap[d] = (eventCountMap[d] || 0) + 1;
  });

  return (
    <motion.section variants={pageFade} initial="hidden" animate="show" className="pb-12 space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-1">
          <span className="text-gradient">Travel Calendar</span>
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Plan trips, set travel times & get reminders before departure
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ═══ CALENDAR GRID ═══ */}
        <div className="lg:col-span-3 rounded-2xl p-5 glass-light dark:glass shadow-card-light dark:shadow-card-dark">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-4">
            <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition">
              <HiOutlineChevronLeft className="text-xl text-gray-600 dark:text-gray-300" />
            </button>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {MONTHS[viewMonth]} {viewYear}
            </h2>
            <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition">
              <HiOutlineChevronRight className="text-xl text-gray-600 dark:text-gray-300" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {DAYS.map(d => (
              <div key={d} className="text-center text-[10px] font-bold uppercase tracking-wider text-gray-400 py-1">{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells before first day */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="h-12" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const evCount = eventCountMap[dateStr] || 0;

              return (
                <button
                  key={day}
                  onClick={() => { setSelectedDate(dateStr); setFormDate(dateStr); }}
                  className={`relative h-12 rounded-xl text-sm font-semibold transition-all
                    ${isSelected
                      ? 'bg-gradient-to-br from-gradient-start to-gradient-end text-white shadow-glow-red'
                      : isToday
                        ? 'ring-2 ring-indigo-500 text-indigo-600 dark:text-indigo-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10'
                    }`}
                >
                  {day}
                  {evCount > 0 && (
                    <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5`}>
                      {Array.from({ length: Math.min(evCount, 3) }).map((_, j) => (
                        <span key={j} className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-gradient-start'}`} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ═══ SELECTED DATE EVENTS ═══ */}
        <div className="lg:col-span-2 space-y-4">
          {/* Date label + Add button */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <HiOutlineCalendarDays className="text-indigo-500" />
              {new Date(selectedDate + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
            </h3>
            <button
              onClick={() => setShowForm(f => !f)}
              className="flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-indigo-700 transition active:scale-95"
            >
              <HiOutlinePlus /> {showForm ? 'Cancel' : 'Add Trip'}
            </button>
          </div>

          {/* New Event Form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3 dark:border-indigo-500/20 dark:bg-indigo-500/5">
                  <input
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Trip title (e.g. Office commute)"
                    className="w-full rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Date</label>
                      <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/50" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Time</label>
                      <input type="time" value={formTime} onChange={e => setFormTime(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/50" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <input value={formFrom} onChange={e => setFormFrom(e.target.value)} placeholder="From (e.g. Andheri)"
                      className="rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-400/50" />
                    <input value={formTo} onChange={e => setFormTo(e.target.value)} placeholder="To (e.g. Churchgate)"
                      className="rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400/50" />
                  </div>

                  {/* Travel mode selector */}
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Travel Mode</label>
                    <div className="flex gap-2">
                      {TRAVEL_MODES.map(mode => {
                        const Icon = mode.icon;
                        const active = formMode === mode.value;
                        return (
                          <button key={mode.value} onClick={() => setFormMode(mode.value)}
                            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                              active
                                ? 'bg-indigo-600 text-white shadow'
                                : 'bg-white dark:bg-navy-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5'
                            }`}>
                            <Icon className={active ? 'text-white' : mode.color} /> {mode.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Travel Time (min)</label>
                      <input type="number" min={1} max={300} value={formTravelMins} onChange={e => setFormTravelMins(Number(e.target.value))}
                        className="w-full rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/50" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Remind Before (min)</label>
                      <select value={formReminder} onChange={e => setFormReminder(Number(e.target.value))}
                        className="w-full rounded-xl bg-white dark:bg-navy-700 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50">
                        <option value={5}>5 min</option>
                        <option value={10}>10 min</option>
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                        <option value={60}>1 hour</option>
                        <option value={120}>2 hours</option>
                      </select>
                    </div>
                  </div>

                  <button onClick={handleAddEvent} disabled={!formTitle.trim()}
                    className="w-full rounded-xl bg-gradient-to-r from-gradient-start to-gradient-end py-2.5 text-sm font-bold text-white shadow-glow-red hover:shadow-glow-pink transition disabled:opacity-40">
                    <HiOutlinePlus className="inline mr-1" /> Add to Calendar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Events for selected date */}
          {dayEvents.length === 0 && !showForm && (
            <div className="rounded-2xl p-6 glass-light dark:glass shadow-card-light dark:shadow-card-dark text-center">
              <HiOutlineCalendarDays className="text-4xl text-gray-300 dark:text-gray-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">No trips planned for this day</p>
              <p className="text-[11px] text-gray-400 mt-1">Tap "Add Trip" to plan your commute</p>
            </div>
          )}

          <div className="space-y-3">
            {dayEvents.map(ev => {
              const modeInfo = TRAVEL_MODES.find(m => m.value === ev.travelMode) || TRAVEL_MODES[0];
              const ModeIcon = modeInfo.icon;
              const timeStr = ev.dateTime.split('T')[1]?.slice(0, 5);
              const isPast = new Date(ev.dateTime) < now;

              return (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  className={`rounded-2xl border p-4 transition-all ${
                    isPast
                      ? 'border-gray-200 bg-gray-50/50 dark:border-white/5 dark:bg-white/2 opacity-60'
                      : 'border-indigo-200 bg-white dark:border-indigo-500/20 dark:bg-white/5 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-500/15`}>
                        <ModeIcon className={`text-sm ${modeInfo.color}`} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">{ev.title}</h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <HiOutlineClock /> {formatTime12h(timeStr)}
                          <span className="mx-1">·</span>
                          <HiOutlineBell /> {ev.reminderMins}m before
                        </p>
                      </div>
                    </div>
                    <button onClick={() => handleDelete(ev.id, ev.title)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 transition">
                      <HiOutlineTrash />
                    </button>
                  </div>

                  {(ev.from || ev.to) && (
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 ml-10">
                      <HiOutlineMapPin className="text-green-500" />
                      <span>{ev.from || '?'}</span>
                      <span className="text-gray-300 dark:text-gray-600">→</span>
                      <HiOutlineMapPin className="text-red-500" />
                      <span>{ev.to || '?'}</span>
                      {ev.travelMins > 0 && (
                        <span className="ml-auto rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                          ~{ev.travelMins} min
                        </span>
                      )}
                    </div>
                  )}

                  {isPast && (
                    <span className="inline-block mt-2 ml-10 text-[10px] font-bold uppercase tracking-wider text-gray-400">Completed</span>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Upcoming events summary */}
          {events.filter(e => new Date(e.dateTime) >= now).length > 0 && (
            <div className="rounded-2xl p-4 glass-light dark:glass shadow-card-light dark:shadow-card-dark">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
                <HiOutlineBell className="text-amber-500" /> Upcoming Reminders
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {events.filter(e => new Date(e.dateTime) >= now).slice(0, 5).map(ev => {
                  const modeInfo = TRAVEL_MODES.find(m => m.value === ev.travelMode) || TRAVEL_MODES[0];
                  const ModeIcon = modeInfo.icon;
                  const d = new Date(ev.dateTime);
                  return (
                    <div key={ev.id} className="flex items-center gap-2 text-xs">
                      <ModeIcon className={`text-sm ${modeInfo.color}`} />
                      <span className="font-semibold text-gray-800 dark:text-gray-200 flex-1 truncate">{ev.title}</span>
                      <span className="text-gray-400 font-mono text-[10px]">
                        {d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} {formatTime12h(ev.dateTime.split('T')[1]?.slice(0,5))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <Toast message={toast.message} type={toast.type} visible={toast.visible} onClose={() => setToast(p => ({ ...p, visible: false }))} />
    </motion.section>
  );
}
