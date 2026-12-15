/* Общие подписи и форматирование для экранов мини-аппа.
 * Вынесено из модулей, чтобы экраны не зависели друг от друга. */

export const REL_LABELS = Object.freeze({
  chronological: 'хронологически предшествует',
  caused_by: 'вызвано',
  influenced_by: 'испытало влияние',
  developed_from: 'развилось из',
  transmitted_through: 'передано через',
  adapted_from: 'адаптировано из',
  translated_from: 'переведено с',
  teacher_of: 'учитель / преемник',
  independent_invention: 'независимое изобретение',
  parallel_development: 'параллельное развитие',
  trade_contact: 'торговый контакт',
  migration: 'миграция',
  cooperation: 'сотрудничество',
  conflict: 'конфликт',
  contradicts: 'противоречит',
  hypothesis: 'гипотеза',
});

export function confidenceLabel(c) {
  return { high: 'высокая', medium: 'средняя', low: 'низкая', unverified: 'не проверена' }[c] || c;
}

export const EPISTEMIC_LABELS = Object.freeze({
  OBSERVED: 'наблюдалось', DERIVED: 'выведено', CLAIMED: 'заявлено источником',
  NOT_TESTED: 'не проверено', CONFLICTED: 'противоречивые данные', RESIDUAL: 'неизвестное / остаток',
});

export const PRECISION_LABELS = Object.freeze({
  approximate: 'приблизительно', range: 'интервал', year: 'до года', century: 'до века',
  day: 'до дня', decade: 'до десятилетия', millennium: 'до тысячелетия', unknown: 'неизвестно',
});

export const BASIS_LABELS = Object.freeze({
  documented: 'документированная дата', 'scientific-estimate': 'научная оценка (датирование)',
  'scholarly-estimate': 'научная реконструкция', 'traditional-date': 'традиционная датировка', unknown: 'неизвестно',
});

/* Короткая подпись даты для плотных списков (не меняет смысл точности). */
export function shortDate(date, max = 13) {
  if (!date) return '—';
  const display = date.display || (date.start !== undefined ? String(date.start) : '—');
  return display.length > max ? display.slice(0, max - 1).trim() + '…' : display;
}

const CAUSAL = new Set(['caused_by', 'influenced_by', 'developed_from', 'transmitted_through', 'adapted_from', 'translated_from', 'teacher_of']);

/* Классификация связей относительно выбранного узла.
 * Семантика: «to <тип> from». Входящая причинная связь (узел = to) — причина;
 * исходящая (узел = from) — последствие/влияние. Параллельные и контактные — связанные.
 * Связи не создаются и не достраиваются: используются только записи из данных. */
export function classifyRelations(rels, nodeId) {
  const out = { involved: [], causes: [], consequences: [], related: [] };
  for (const rel of rels) {
    const dir = rel.to === nodeId ? 'in' : 'out';
    const otherId = dir === 'in' ? rel.from : rel.to;
    const label = REL_LABELS[rel.type] || rel.type;
    let fam = 'related';
    if (CAUSAL.has(rel.type) || rel.type === 'chronological') fam = dir === 'in' ? 'causes' : 'consequences';
    const arrow = fam === 'causes' ? '←' : fam === 'consequences' ? '→' : '↔';
    out[fam].push({ rel, otherId, dir, label, arrow });
  }
  const order = { high: 0, medium: 1, low: 2, unverified: 3 };
  for (const fam of Object.keys(out)) {
    out[fam].sort((a, b) => (order[a.rel.confidence] ?? 4) - (order[b.rel.confidence] ?? 4));
  }
  return out;
}
