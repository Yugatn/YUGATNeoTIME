/* Хронологический движок: чистая логика дат, без DOM и без конкретных эпох в коде.
 *
 * Модель даты (см. schemas/event.schema.json):
 *   { start, end, calendar: 'bce_ce' | 'deep-time', precision, display, alternatives? }
 *   bce_ce:    знаковые исторические годы; отрицательные = до н. э.; года 0 не существует.
 *              Внутри модуля 1 до н. э. = -1, 1 н. э. = +1 (нуля нет).
 *   deep-time: годы назад от настоящего (положительные числа).
 *
 * Для сравнения и сортировки используется «астрономическая ось» astroYears:
 *   bce_ce   -> исторический год как есть (…, -2, -1, +1, +2, …)
 *   deep-time-> отрицательное число (-N): чем глубже прошлое, тем меньше значение.
 * Сравнивать astroYears между календарями bce_ce и deep-time нельзя — это разные
 * доказательные шкалы; функции, которым нужен общий порядок, требуют одну шкалу. */

export const CALENDARS = Object.freeze(['bce_ce', 'deep-time']);

export function isBceCe(date) { return !!date && date.calendar === 'bce_ce'; }
export function isDeepTime(date) { return !!date && date.calendar === 'deep-time'; }

/* Astro-ось для сортировки; null для «глубокого времени», чтобы случайно не смешать шкалы. */
export function astroYear(date) {
  if (!date || typeof date !== 'object') return null;
  if (date.calendar === 'bce_ce' && Number.isFinite(date.start)) return date.start;
  return null;
}

/* Диапазон [lo, hi] по astro-оси (bce_ce), либо null. */
export function span(date) {
  const a = astroYear(date);
  if (a === null) return null;
  const b = Number.isFinite(date.end) ? date.end : a;
  return [Math.min(a, b), Math.max(a, b)];
}

/* Нормализация запроса года: пользователь вводит до н.э./н.э. раздельно, как в атласе репозитория. */
export function parseYearInput(value, era = 'ce') {
  const s = String(value ?? '').trim();
  if (!/^\d{1,7}$/.test(s)) return null;
  const n = Number(s);
  if (n < 1) return null;
  return era === 'bce' ? -n : n;
}

export function formatHistoricalYear(y) {
  if (!Number.isFinite(y)) return '—';
  return y < 0 ? `${-y} до н. э.` : `${y} н. э.`;
}

export function formatDeepTimeYears(yearsAgo) {
  if (!Number.isFinite(yearsAgo)) return '—';
  if (yearsAgo >= 1e9) return `ок. ${(yearsAgo / 1e9).toFixed(1).replace('.', ',')} млрд лет назад`;
  if (yearsAgo >= 1e6) return `ок. ${(yearsAgo / 1e6).toFixed(1).replace('.', ',')} млн лет назад`;
  if (yearsAgo >= 1e4) return `ок. ${Math.round(yearsAgo / 1e3)} тыс. лет назад`;
  return `ок. ${Math.round(yearsAgo)} лет назад`;
}

/* Пересечение интервала даты с [from, to] (astro-ось, bce_ce).
 * Глубокое время в сравнение с bce_ce-окном не попадает (другая шкала) — возвращает false. */
export function overlapsWindow(date, from, to) {
  const s = span(date);
  if (!s) return false;
  return s[1] >= from && s[0] <= to;
}

/* Середина интервала по astro-оси; для deep-time возвращает -start (условная точка). */
export function midpoint(date) {
  if (!date) return null;
  if (date.calendar === 'deep-time' && Number.isFinite(date.start)) {
    const end = Number.isFinite(date.end) ? date.end : date.start;
    return -(Math.min(date.start, end) + Math.max(date.start, end)) / 2;
  }
  const s = span(date);
  return s ? (s[0] + s[1]) / 2 : null;
}

/* Длительность в годах по astro-оси (0, если точка). */
export function duration(date) {
  const s = span(date);
  return s ? s[1] - s[0] : null;
}

/* Разность возрастов: насколько «a» позже «b» (положительное — a позже). Только bce_ce. */
export function yearsBetween(afterDate, beforeDate) {
  const a = midpoint(afterDate), b = midpoint(beforeDate);
  if (a === null || b === null) return null;
  return a - b;
}

/* Отображаемая строка даты: display из данных, иначе вычисление. */
export function dateDisplay(date) {
  if (!date) return 'датировка отсутствует';
  if (date.display) return date.display;
  if (date.calendar === 'deep-time') {
    const end = Number.isFinite(date.end) ? date.end : null;
    return end && end !== date.start
      ? `${formatDeepTimeYears(date.start)} — ${formatDeepTimeYears(end)}`
      : formatDeepTimeYears(date.start);
  }
  const s = span(date);
  if (!s) return 'датировка отсутствует';
  return s[0] === s[1] ? formatHistoricalYear(s[0]) : `${formatHistoricalYear(s[0])} — ${formatHistoricalYear(s[1])}`;
}

/* Все варианты датировки для карточки (основная + альтернативы + originalText). */
export function dateAlternatives(date) {
  if (!date) return [];
  const out = [];
  if (Array.isArray(date.alternatives)) out.push(...date.alternatives);
  if (date.originalText) out.push(`в источнике: ${date.originalText}`);
  return out;
}

/* Человекочитаемая точность. */
export const PRECISION_LABELS = Object.freeze({
  day: 'до дня', year: 'до года', decade: 'до десятилетия', century: 'до века',
  millennium: 'до тысячелетия', approximate: 'приблизительно', range: 'интервал',
  unknown: 'неизвестно',
});

export function precisionLabel(precision) {
  return PRECISION_LABELS[precision] || precision || 'не указана';
}

/* Упорядоченная «ось времени» для геометрии и эпох: годы относительно начала н. э.
 * bce_ce -> исторический год как есть; deep-time -> -yearsAgo (глубже = меньше).
 * Это НЕ доказательная шкала дат: для содержательных сравнений используйте calendar. */
export function axisYearSpan(date) {
  if (!date) return null;
  if (date.calendar === 'bce_ce' && Number.isFinite(date.start)) {
    const b = Number.isFinite(date.end) ? date.end : date.start;
    return [Math.min(date.start, b), Math.max(date.start, b)];
  }
  if (date.calendar === 'deep-time' && Number.isFinite(date.start)) {
    const a = -date.start;
    const b = Number.isFinite(date.end) ? -date.end : a;
    return [Math.min(a, b), Math.max(a, b)];
  }
  return null;
}

/* Сравнение двух дат по оси одного календаря: -1 / 0 / 1 (или null, если шкалы разные). */
export function compareDates(a, b) {
  if (!a || !b || a.calendar !== b.calendar) return null;
  const ma = midpoint(a), mb = midpoint(b);
  if (ma === null || mb === null) return null;
  return ma < mb ? -1 : ma > mb ? 1 : 0;
}

/* Параллельные процессы: окно вокруг середины даты выбранного объекта.
 * Для bce_ce — в годах; для deep-time — в годах назад (абсолютные границы). */
export function parallelWindow(date, halfWidthYears) {
  if (!date) return null;
  if (date.calendar === 'deep-time') {
    const m = -(midpoint(date));
    return { calendar: 'deep-time', from: m - halfWidthYears, to: m + halfWidthYears };
  }
  const m = midpoint(date);
  if (m === null) return null;
  return { calendar: 'bce_ce', from: m - halfWidthYears, to: m + halfWidthYears };
}

export function dateInWindow(date, win) {
  if (!date || !win || date.calendar !== win.calendar) return false;
  const m = date.calendar === 'deep-time' ? -midpoint(date) : midpoint(date);
  return m !== null && m >= win.from && m <= win.to;
}
