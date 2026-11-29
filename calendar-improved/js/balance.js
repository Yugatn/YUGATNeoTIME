/**
 * Balance wheel — IndexedDB per-day rows.
 */
(function (global) {
  'use strict';

  const SPHERES = [
    { id: 'health', label: 'Здоровье' },
    { id: 'work', label: 'Работа / учёба' },
    { id: 'relations', label: 'Отношения' },
    { id: 'growth', label: 'Развитие' },
    { id: 'rest', label: 'Отдых' },
    { id: 'meaning', label: 'Смысл / ценности' },
    { id: 'finance', label: 'Ресурсы' },
    { id: 'energy', label: 'Энергия' }
  ];

  function emptyScores() {
    const o = {};
    SPHERES.forEach((s) => { o[s.id] = 5; });
    return o;
  }

  function clampScore(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 5;
    return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
  }

  function average(scores) {
    const vals = SPHERES.map((s) => clampScore(scores[s.id]));
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  }

  async function getDay(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const row = await YTStorage.balanceGet(iso);
    if (!row) return null;
    return {
      scores: row.scores || emptyScores(),
      average: row.average != null ? row.average : average(row.scores || {}),
      note: row.note || '',
      savedAt: row.savedAt || null
    };
  }

  async function setDay(iso, scores, note) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error('Некорректная дата');
    const clean = emptyScores();
    for (const s of SPHERES) clean[s.id] = clampScore(scores && scores[s.id]);
    const row = {
      scores: clean,
      average: average(clean),
      note: String(note || '').slice(0, 2000),
      savedAt: new Date().toISOString()
    };
    await YTStorage.balanceSet(iso, row);
    return row;
  }

  async function mapForMonth(year, month) {
    const map = await YTStorage.balanceMonth(year, month);
    const out = Object.create(null);
    Object.entries(map || {}).forEach(([iso, row]) => {
      out[iso] = {
        scores: row.scores,
        average: row.average,
        note: row.note,
        savedAt: row.savedAt
      };
    });
    return out;
  }

  async function load() {
    const map = await YTStorage.balanceMonth(new Date().getFullYear(), new Date().getMonth());
    return { days: map, version: 2 };
  }

  async function trend(iso, days = 14) {
    const end = YTCalendar.parseISODate(iso);
    if (Number.isNaN(end.getTime())) return [];
    const points = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = YTCalendar.addDays(end, -i);
      const key = YTCalendar.toISODate(d);
      const row = await YTStorage.balanceGet(key);
      points.push({ iso: key, average: row ? row.average : null });
    }
    return points;
  }

  global.YTBalance = {
    SPHERES, emptyScores, load, getDay, setDay, average, mapForMonth, trend
  };
})(window);
