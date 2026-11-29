(function (global) {
  'use strict';
  const META_KEY = 'yugatneotime.calendar.meta.v1';
  const SETTINGS_KEY = 'yugatneotime.calendar.settings.v2';
  const NOTES_KEY = 'yugatneotime.calendar.notes.v2';
  const BALANCE_KEY = 'yugatneotime.calendar.balance.v2';
  const listeners = new Set();
  function sp(r, f) { if (r == null || r === '') return f; try { return JSON.parse(r); } catch { return f; } }
  function ss(v) { try { return JSON.stringify(v); } catch { return null; } }
  function lsG(k) { try { return sp(localStorage.getItem(k), undefined); } catch { return undefined; } }
  function lsS(k, v) { const r = ss(v); if (!r) return false; try { localStorage.setItem(k, r); return true; } catch { return false; } }
  function bc(msg) { listeners.forEach(fn => { try { fn(msg); } catch {} }); }
  async function get(key, fb) { const v = lsG(key); return v === undefined ? fb : v; }
  async function set(key, value) { lsS(key, value); bc({ type: 'kv', key }); return true; }
  async function remove(key) { try { localStorage.removeItem(key); } catch {} bc({ type: 'kv', key }); }
  async function notesAll() { const b = lsG(NOTES_KEY); return (b && b.notes) || []; }
  async function notesByDate(iso) { return (await notesAll()).filter(n => n && n.date === iso); }
  async function noteGet(id) { return (await notesAll()).find(n => n.id === id) || null; }
  async function notesPutMany(list) {
    const all = await notesAll(); const map = new Map(all.map(n => [n.id, n]));
    list.forEach(n => map.set(n.id, n));
    lsS(NOTES_KEY, { notes: [...map.values()], version: 2 }); bc({ type: 'notes' }); return true;
  }
  async function notesReplaceAll(list) { lsS(NOTES_KEY, { notes: list, version: 2 }); bc({ type: 'notes' }); return true; }
  async function noteDelete(id) {
    lsS(NOTES_KEY, { notes: (await notesAll()).filter(n => n.id !== id), version: 2 }); bc({ type: 'notes' });
  }
  async function balanceGet(iso) {
    const b = lsG(BALANCE_KEY) || { days: {} }; const d = b.days && b.days[iso];
    return d ? { date: iso, ...d } : null;
  }
  async function balanceSet(iso, row) {
    const b = lsG(BALANCE_KEY) || { days: {}, version: 2 }; if (!b.days) b.days = {};
    b.days[iso] = row; lsS(BALANCE_KEY, b); bc({ type: 'balance', date: iso });
  }
  async function balanceMonth(year, month) {
    const prefix = year + '-' + String(month + 1).padStart(2, '0');
    const b = lsG(BALANCE_KEY) || { days: {} }; const out = Object.create(null);
    Object.entries(b.days || {}).forEach(([iso, row]) => { if (iso.startsWith(prefix)) out[iso] = { date: iso, ...row }; });
    return out;
  }
  async function cacheSet(key, value) { lsS('yugatneotime.cache.' + key, { value, t: Date.now() }); return true; }
  async function cacheGet(key) { const r = lsG('yugatneotime.cache.' + key); return r ? r.value : undefined; }
  async function cachePurgeExpired() { return 0; }
  async function exportAll() {
    return { schema: 'YUGATNeoTIME.CalendarBackup/3.0', exportedAt: new Date().toISOString(), storage: 'localStorage',
      data: { [SETTINGS_KEY]: lsG(SETTINGS_KEY) || {}, [META_KEY]: lsG(META_KEY) || {}, notes: { version: 2, notes: await notesAll() }, balance: lsG(BALANCE_KEY) || { days: {} } } };
  }
  async function importAll(payload) {
    const data = (payload && payload.data) || payload || {};
    if (data[SETTINGS_KEY]) lsS(SETTINGS_KEY, data[SETTINGS_KEY]);
    if (data[META_KEY]) lsS(META_KEY, data[META_KEY]);
    let notes = [];
    if (Array.isArray(data.notes)) notes = data.notes;
    else if (data.notes && Array.isArray(data.notes.notes)) notes = data.notes.notes;
    if (notes.length) lsS(NOTES_KEY, { notes, version: 2 });
    if (data.balance) lsS(BALANCE_KEY, data.balance);
    bc({ type: 'import' }); return true;
  }
  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  async function init() {
    const meta = lsG(META_KEY) || {}; meta.lastOpen = new Date().toISOString(); meta.storageMode = 'localStorage';
    lsS(META_KEY, meta); return { useIdb: false, meta, dbVersion: 1 };
  }
  global.YTStorage = {
    init, get, set, remove, exportAll, importAll, onChange, cacheGet, cacheSet, cachePurgeExpired,
    notesAll, notesByDate, noteGet, notesPutMany, notesReplaceAll, noteDelete,
    balanceGet, balanceSet, balanceMonth,
    META_KEY, NOTES_KEY, BALANCE_KEY, SETTINGS_KEY, HISTORY_FAV_KEY: 'yugatneotime.calendar.history-fav.v1', DB_VERSION: 1
  };
})(window);
