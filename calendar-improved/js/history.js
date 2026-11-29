/**
 * Historical events from YUGATNeoTIME century JSON + local sample.
 * Array format: [dateOrYear, country, title, summary, url, topic]
 */
(function (global) {
  'use strict';

  const CENTURIES = ['1200', '1700', '1800', '1900'];
  let cache = null;
  let loading = null;

  function normalizeEvent(row, century) {
    if (Array.isArray(row)) {
      const [dateOrYear, country, title, summary, url, topic] = row;
      let date = String(dateOrYear || '');
      let yearOnly = false;
      if (/^\d{4}$/.test(date)) {
        yearOnly = true;
        date = date + '-01-01';
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
      return {
        id: 'h-' + date + '-' + String(title || '').slice(0, 24),
        date,
        yearOnly,
        country: country || '',
        title: title || 'Событие',
        summary: summary || '',
        url: url || '',
        topics: topic ? [topic] : [],
        century: century || date.slice(0, 2) + '00'
      };
    }
    if (row && typeof row === 'object' && row.date && row.title) {
      return {
        id: row.id || ('h-' + row.date + '-' + String(row.title).slice(0, 24)),
        date: row.date,
        yearOnly: !!row.yearOnly,
        country: row.place || row.country || '',
        title: row.title,
        summary: row.summary || '',
        url: row.url || '',
        topics: row.topics || [],
        century: row.century || ''
      };
    }
    return null;
  }

  async function load() {
    if (cache) return cache;
    if (loading) return loading;
    loading = (async () => {
      const events = [];
      try {
        const res = await fetch('./data/history-sample.json', { cache: 'force-cache' });
        if (res.ok) {
          const data = await res.json();
          (data.events || []).forEach((e) => {
            const n = normalizeEvent(e);
            if (n) events.push(n);
          });
        }
      } catch {}
      for (const c of CENTURIES) {
        try {
          const res = await fetch('./data/history/' + c + '.v1.json', { cache: 'force-cache' });
          if (!res.ok) continue;
          const data = await res.json();
          (data.events || []).forEach((row) => {
            const n = normalizeEvent(row, c);
            if (n) events.push(n);
          });
        } catch {}
      }
      const map = new Map();
      events.forEach((e) => map.set(e.id, e));
      cache = { events: [...map.values()] };
      loading = null;
      return cache;
    })();
    return loading;
  }

  function monthDay(iso) {
    return String(iso).slice(5, 10);
  }

  async function forDate(iso) {
    const data = await load();
    const md = monthDay(iso);
    const year = String(iso).slice(0, 4);
    const exact = [];
    const anniversary = [];
    const yearMatch = [];
    for (const e of data.events) {
      if (e.date === iso) exact.push({ ...e, kind: 'exact' });
      else if (!e.yearOnly && monthDay(e.date) === md) anniversary.push({ ...e, kind: 'anniversary' });
      else if (e.yearOnly && e.date.slice(0, 4) === year) yearMatch.push({ ...e, kind: 'year' });
    }
    return exact.concat(anniversary).concat(yearMatch).slice(0, 40);
  }

  async function search(q) {
    const data = await load();
    const s = String(q || '').toLowerCase().trim();
    if (!s) return (data.events || []).slice(0, 40);
    return (data.events || []).filter((e) =>
      (e.title || '').toLowerCase().includes(s) ||
      (e.summary || '').toLowerCase().includes(s) ||
      (e.country || '').toLowerCase().includes(s) ||
      (e.topics || []).some((t) => String(t).toLowerCase().includes(s)) ||
      (e.date || '').includes(s)
    ).slice(0, 50);
  }

  async function forYear(year) {
    const data = await load();
    const y = String(year);
    return (data.events || []).filter((e) => (e.date || '').startsWith(y));
  }

  global.YTHistory = { load, forDate, search, forYear };
})(window);
