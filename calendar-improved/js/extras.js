/**
 * Extras: calculator, unit converter, ICS export, agenda helpers.
 */
(function (global) {
  'use strict';

  function calcEval(expr) {
    const s = String(expr || '').replace(/\s+/g, '').replace(/,/g, '.');
    if (!s) return '';
    if (!/^[0-9+\-*/().%]+$/.test(s)) throw new Error('Допустимы только цифры и + - * / ( ) %');
    const normalized = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
    const val = Function('"use strict"; return (' + normalized + ')')();
    if (!Number.isFinite(val)) throw new Error('Некорректное выражение');
    return Math.round(val * 1e10) / 1e10;
  }

  const UNITS = {
    length: { label: 'Длина', base: 'm', items: { m: 1, km: 1000, mi: 1609.344, ft: 0.3048, cm: 0.01 } },
    mass: { label: 'Масса', base: 'kg', items: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.0283495231 } },
    temp: { label: 'Температура', special: true }
  };

  function convertUnit(kind, from, to, value) {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new Error('Число');
    if (kind === 'temp') {
      let c;
      if (from === 'C') c = n;
      else if (from === 'F') c = (n - 32) * 5 / 9;
      else if (from === 'K') c = n - 273.15;
      else throw new Error('Единица');
      if (to === 'C') return Math.round(c * 100) / 100;
      if (to === 'F') return Math.round((c * 9 / 5 + 32) * 100) / 100;
      if (to === 'K') return Math.round((c + 273.15) * 100) / 100;
      throw new Error('Единица');
    }
    const table = UNITS[kind];
    if (!table || !table.items[from] || !table.items[to]) throw new Error('Единица');
    const base = n * table.items[from];
    return Math.round((base / table.items[to]) * 1e8) / 1e8;
  }

  function icsEscape(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  function notesToIcs(notes) {
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0',
      'PRODID:-//YUGATNeoTIME//Calendar Improved//RU', 'CALSCALE:GREGORIAN'
    ];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    for (const n of notes || []) {
      if (!n.date) continue;
      const uid = (n.id || Math.random().toString(36).slice(2)) + '@yugatneotime.local';
      if (n.time && /^\d{2}:\d{2}/.test(n.time)) {
        const t = n.time.replace(':', '') + '00';
        const dtStart = n.date.replace(/-/g, '') + 'T' + t.slice(0, 6);
        lines.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp, 'DTSTART:' + dtStart);
        lines.push('SUMMARY:' + icsEscape(n.title || 'Заметка'));
        if (n.body) lines.push('DESCRIPTION:' + icsEscape(n.body));
        lines.push('END:VEVENT');
      } else {
        const d = n.date.replace(/-/g, '');
        lines.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d);
        lines.push('SUMMARY:' + icsEscape(n.title || 'Заметка'));
        if (n.body) lines.push('DESCRIPTION:' + icsEscape(n.body));
        lines.push('END:VEVENT');
      }
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  async function agenda(daysAhead = 14) {
    const map = await YTNotes.byDateMap();
    const start = YTCalendar.parseISODate(YTCalendar.todayISO());
    const out = [];
    for (let i = 0; i <= daysAhead; i++) {
      const d = YTCalendar.addDays(start, i);
      const iso = YTCalendar.toISODate(d);
      (map[iso] || []).forEach((n) => out.push({ ...n, _offset: i }));
    }
    out.sort((a, b) => {
      const c = a.date.localeCompare(b.date);
      if (c) return c;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
    return out;
  }

  global.YTExtras = { calcEval, UNITS, convertUnit, notesToIcs, agenda };
})(window);
