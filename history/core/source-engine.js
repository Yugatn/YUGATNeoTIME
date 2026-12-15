/* Движок источников: реестр, привязка к утверждениям, статусы достоверности.
 * Отделяет существование источника от подтверждения конкретного утверждения:
 * запись реестра содержит supports (что поддерживает) и limits (границы). */

export function createSourceRegistry(entries = []) {
  const byId = new Map();
  for (const entry of entries) byId.set(entry.id, entry);
  return {
    get(id) { return byId.get(id) || null; },
    all() { return [...byId.values()]; },
    has(id) { return byId.has(id); },
    size() { return byId.size; },
    /* Проверка целостности: каждый id из sources-массивов узлов и связей должен существовать. */
    missingIds(ids) { return [...new Set(ids)].filter((id) => !byId.has(id)); },
    /* Краткая карточка источника: для отображения. */
    describe(id) {
      const s = byId.get(id);
      if (!s) return null;
      return {
        id: s.id, title: s.title, author: s.author || null, organization: s.organization,
        url: s.url, sourceType: s.sourceType, published: s.published || null,
        accessed: s.accessed || null, supports: s.supports, limits: s.limits, language: s.language,
      };
    },
  };
}

export const SOURCE_TYPE_LABELS = Object.freeze({
  primary: 'первичный источник',
  archaeological: 'археологическая публикация',
  'scientific-publication': 'научная публикация',
  'peer-reviewed': 'рецензируемое исследование',
  monograph: 'монография',
  reference: 'справочное издание',
  encyclopedia: 'энциклопедия',
  archive: 'архив',
  dataset: 'набор данных',
  organization: 'материал организации',
  other: 'другое',
});

export function sourceTypeLabel(type) {
  return SOURCE_TYPE_LABELS[type] || type || 'источник';
}

/* Проверка гигиены записей источников (используется валидатором и тестами). */
export function checkSourceEntry(entry) {
  const problems = [];
  if (!entry || typeof entry !== 'object') return ['запись не объект'];
  for (const field of ['id', 'title', 'organization', 'url', 'sourceType', 'language', 'supports', 'limits']) {
    if (!entry[field]) problems.push(`нет поля ${field}`);
  }
  if (entry.url && !/^https?:\/\//.test(entry.url)) problems.push('url должен начинаться с http(s)://');
  if (entry.accessed && !/^\d{4}-\d{2}-\d{2}$/.test(entry.accessed)) problems.push('accessed должен быть YYYY-MM-DD');
  if (entry.supports && entry.supports.length < 5) problems.push('supports слишком короткое');
  if (entry.limits && entry.limits.length < 5) problems.push('limits слишком короткое');
  return problems;
}
