/* Поиск мини-аппа: объекты — через существующий движок history/core/search-engine.js
 * (инвертированный индекс, ё→е, словоформы), дополнительно — эпохи, разделы и места.
 * Возвращает единый список результатов с типом и коротким описанием. */

import { buildSearchIndex, searchIndex, normalize } from '../../core/search-engine.js';

export function createSearch(data) {
  let index = null;

  function ensureIndex() {
    if (index) return index;
    // mini-index содержит title/summary/tags/region/branch/type/date/locations — достаточно для индекса
    index = buildSearchIndex(data.state.loaded ? data.allCompact() : []);
    return index;
  }

  function searchObjects(query, { limit = 30, types = null } = {}) {
    ensureIndex();
    const q = String(query || '').trim();
    if (q.length < 2) return [];
    const filters = types && types.length ? { types } : null;
    return searchIndex(index, q, { limit: Math.max(limit, 60), filters }).map((r) => ({
      kind: 'object', id: r.id, doc: r.doc, score: r.score,
    }));
  }

  function searchEras(query) {
    const q = normalize(query);
    if (q.length < 2) return [];
    return data.state.eras
      .filter((e) => normalize(e.title).includes(q) || normalize(e.display).includes(q) || normalize(e.summary).includes(q))
      .map((e) => ({ kind: 'era', id: e.id, title: e.title, subtitle: e.display, text: e.summary }));
  }

  function searchSections(query) {
    const q = normalize(query);
    if (q.length < 2) return [];
    return data.state.sections
      .filter((s) => normalize(s.title).includes(q) || normalize(s.summary).includes(q))
      .map((s) => ({ kind: 'section', id: s.id, title: s.title, subtitle: 'Раздел', text: s.summary }));
  }

  function searchPlaces(query) {
    const q = normalize(query);
    if (q.length < 2) return [];
    return data.state.places
      .filter((p) => normalize(p.name).includes(q) || normalize(p.modern).includes(q))
      .slice(0, 8)
      .map((p) => ({ kind: 'place', id: p.name, title: p.name, subtitle: p.modern || 'Место', text: `${p.nodeIds.length} объектов` }));
  }

  /* Единый поиск. Возвращает { eras, sections, places, objects, total, objectTotal }.
   * types — необязательный фильтр типов объектов (например ['person']); эпохи,
   * разделы и места фильтром не затрагиваются. */
  function search(query, { limit = 12, types = null } = {}) {
    const q = String(query || '').trim();
    const objects = searchObjects(q, { limit, types });
    const eras = searchEras(q);
    const sections = searchSections(q);
    const places = searchPlaces(q);
    return {
      query: q, objects: objects.slice(0, limit), objectTotal: objects.length,
      eras, sections, places,
      total: objects.length + eras.length + sections.length + places.length,
    };
  }

  /* Дополнительные подписи для результата: тип, дата, короткое описание. */
  function describeObject(doc) {
    const n = data.node(doc.id) || {};
    return {
      id: doc.id,
      title: n.title || doc.title,
      type: n.type || doc.type,
      subtitle: [n.date?.display || '', data.trunkTitle(n.trunk)].filter(Boolean).join(' · '),
      text: n.summary || '',
    };
  }

  return { search, describeObject };
}
