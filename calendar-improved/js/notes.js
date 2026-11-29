/**
 * Notes — uses normalized IndexedDB store when available.
 */
(function (global) {
  'use strict';

  const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  const reminderTimers = new Map();

  function uid() {
    return 'n_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function normalizeNote(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const date = String(raw.date || '');
    if (!ISO_DATE.test(date)) return null;
    const priority = ['high', 'medium', 'low'].includes(raw.priority) ? raw.priority : 'medium';
    return {
      id: String(raw.id || uid()),
      date,
      title: String(raw.title || '').slice(0, 200),
      body: String(raw.body || '').slice(0, 20000),
      priority,
      time: String(raw.time || '').slice(0, 8),
      remindAt: raw.remindAt ? String(raw.remindAt) : '',
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || null
    };
  }

  async function load() {
    const notes = (await YTStorage.notesAll()).map(normalizeNote).filter(Boolean);
    return { notes, version: 2 };
  }

  async function list({ date, q, priority } = {}) {
    let notes;
    if (date) notes = await YTStorage.notesByDate(date);
    else notes = await YTStorage.notesAll();
    notes = notes.map(normalizeNote).filter(Boolean);
    if (priority) notes = notes.filter((n) => n.priority === priority);
    if (q) {
      const s = String(q).toLowerCase();
      notes = notes.filter((n) =>
        (n.title || '').toLowerCase().includes(s) ||
        (n.body || '').toLowerCase().includes(s) ||
        (n.date || '').includes(s)
      );
    }
    notes.sort((a, b) => {
      const pr = { high: 0, medium: 1, low: 2 };
      const dp = (pr[a.priority] ?? 3) - (pr[b.priority] ?? 3);
      if (dp) return dp;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    return notes;
  }

  async function byDateMap() {
    const notes = await YTStorage.notesAll();
    const map = Object.create(null);
    for (const raw of notes) {
      const n = normalizeNote(raw);
      if (!n) continue;
      if (!map[n.date]) map[n.date] = [];
      map[n.date].push(n);
    }
    return map;
  }

  function clearReminder(id) {
    const t = reminderTimers.get(id);
    if (t) {
      clearTimeout(t);
      reminderTimers.delete(id);
    }
  }

  function scheduleReminder(note) {
    if (!note || !note.id) return;
    clearReminder(note.id);
    if (!note.remindAt || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    const when = Date.parse(note.remindAt);
    if (!Number.isFinite(when)) return;
    const delay = when - Date.now();
    if (delay <= 0 || delay > 1000 * 60 * 60 * 24 * 7) return;
    const timer = setTimeout(() => {
      reminderTimers.delete(note.id);
      try {
        new Notification(note.title || 'Напоминание', {
          body: (note.body || note.date || '').slice(0, 180),
          tag: note.id
        });
      } catch {}
    }, delay);
    reminderTimers.set(note.id, timer);
  }

  async function upsert(input) {
    const note = normalizeNote({ ...input, id: input.id || uid() });
    if (!note) throw new Error('Некорректная дата заметки');
    if (!note.title && !note.body) throw new Error('Пустая заметка');
    const existing = await YTStorage.noteGet(note.id);
    if (existing) {
      note.createdAt = existing.createdAt || note.createdAt;
      note.updatedAt = new Date().toISOString();
    } else {
      note.createdAt = new Date().toISOString();
      note.updatedAt = note.createdAt;
    }
    await YTStorage.notesPutMany([note]);
    scheduleReminder(note);
    return note;
  }

  async function remove(id) {
    clearReminder(id);
    await YTStorage.noteDelete(id);
  }

  async function get(id) {
    const row = await YTStorage.noteGet(id);
    return normalizeNote(row);
  }

  async function rescheduleAll() {
    const notes = await YTStorage.notesAll();
    notes.forEach((n) => scheduleReminder(normalizeNote(n)));
  }

  async function requestPermission() {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    try { return await Notification.requestPermission(); } catch { return 'error'; }
  }

  global.YTNotes = {
    load, list, byDateMap, upsert, remove, get, rescheduleAll, requestPermission
  };
})(window);
