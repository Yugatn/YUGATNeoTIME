/**
 * Calendar grid logic: month/week/day navigation, date helpers.
 */
(function (global) {
  'use strict';

  const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const MONTHS = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  function pad(n) { return String(n).padStart(2, '0'); }

  function toISODate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseISODate(s) {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function startOfWeek(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return d;
  }

  function addDays(date, n) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + n);
    return d;
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function monthMatrix(year, month) {
    const first = new Date(year, month, 1);
    const start = startOfWeek(first);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i);
      cells.push({
        date: d,
        iso: toISODate(d),
        outside: d.getMonth() !== month,
        dow: (d.getDay() + 6) % 7
      });
    }
    return cells;
  }

  function weekDays(anchor) {
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      return { date: d, iso: toISODate(d) };
    });
  }

  function formatMonthTitle(date) {
    return MONTHS[date.getMonth()] + ' ' + date.getFullYear() + ' г.';
  }

  function formatLong(date) {
    return date.toLocaleDateString('ru-RU', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  global.YTCalendar = {
    WEEKDAYS,
    MONTHS,
    toISODate,
    parseISODate,
    startOfWeek,
    addDays,
    sameDay,
    monthMatrix,
    weekDays,
    formatMonthTitle,
    formatLong,
    todayISO() { return toISODate(new Date()); }
  };
})(window);
