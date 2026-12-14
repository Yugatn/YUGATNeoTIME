/* Поисковый движок: инвертированный индекс по нормализованным токенам.
 * Не зависит от рендерера и DOM; может работать в Node (тесты) и в Web Worker. */

const STOP = new Set(['и', 'в', 'во', 'на', 'из', 'к', 'с', 'о', 'об', 'от', 'до', 'по', 'для', 'не', 'что', 'как', 'the', 'of', 'and', 'in', 'to', 'a']);

export function normalize(text) {
  return String(text || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function tokenize(text) {
  return normalize(text).split(' ').filter((t) => t.length >= 3 && !STOP.has(t));
}

/* Собирает индекс: Map<token, Map<nodeId, weight>> + поле документа. */
export function buildSearchIndex(nodes) {
  const postings = new Map();
  const docs = new Map();
  for (const node of nodes) {
    const fields = [
      [node.title, 5],
      [node.summary, 2],
      [(node.tags || []).join(' '), 3],
      [(node.actors || []).join(' '), 3],
      [(node.region || []).join(' '), 2],
      [node.branch, 1],
      [node.type, 1],
      [(node.locations || []).map((l) => `${l.name} ${l.modern || ''} ${(l.historicalNames || []).join(' ')}`).join(' '), 2],
      [node.date?.display || '', 2],
      [node.date?.alternatives?.join(' ') || '', 1],
      [node.id, 1],
      [String(node.date?.start ?? ''), 1],
    ];
    const text = fields.map(([t]) => t || '').join(' ');
    docs.set(node.id, {
      id: node.id, title: node.title, type: node.type, trunk: node.trunk, branch: node.branch,
      region: node.region || [], date: node.date || null, tags: node.tags || [],
      normalizedTitle: normalize(node.title), normalizedText: normalize(text),
    });
    const seen = new Set();
    for (const [value, weight] of fields) {
      for (const token of tokenize(value || '')) {
        const key = token;
        if (!postings.has(key)) postings.set(key, new Map());
        const posting = postings.get(key);
        if (seen.has(key + weight)) continue;
        seen.add(key + weight);
        posting.set(node.id, (posting.get(node.id) || 0) + weight);
      }
    }
  }
  return { postings, docs: [...docs.values()], size: nodes.length };
}

/* Поиск: все токены запроса должны встретиться (AND); ранжирование по весу + префиксы. */
export function searchIndex(index, query, { limit = 40, filters = null } = {}) {
  const tokens = tokenize(query);
  if (!tokens.length) return [];
  const scores = new Map();
  for (const token of tokens) {
    const exact = index.postings.get(token);
    const matched = new Map();
    if (exact) for (const [id, w] of exact) matched.set(id, w);
    for (const [key, posting] of index.postings) {
      if (key !== token && key.startsWith(token)) {
        for (const [id, w] of posting) matched.set(id, Math.max(matched.get(id) || 0, w * 0.55));
      }
    }
    if (!matched.size) {
      // фолбэк 1: усечённая основа слова (простая обработка словоформ: «печати» → «печат…»)
      if (token.length >= 5) {
        for (let cut = 1; cut <= 2 && !matched.size; cut++) {
          const stem = token.slice(0, token.length - cut);
          if (stem.length < 4) break;
          for (const [key, posting] of index.postings) {
            if (key !== token && key.startsWith(stem)) {
              for (const [id, w] of posting) matched.set(id, Math.max(matched.get(id) || 0, w * 0.45));
            }
          }
        }
      }
    }
    if (!matched.size) {
      // фолбэк 2: совпадение подстроки в заголовке (короткие/необычные формы)
      const needle = normalize(query);
      for (const doc of index.docs) {
        if (doc.normalizedTitle.includes(needle)) matched.set(doc.id, 2);
      }
      if (!matched.size) return [];
    }
    for (const [id, w] of matched) scores.set(id, (scores.get(id) || 0) + w);
  }
  const docsById = index.docsById || new Map(index.docs.map((d) => [d.id, d]));
  let results = [...scores.entries()].map(([id, score]) => ({ id, score, doc: docsById.get(id) })).filter((r) => r.doc);
  if (filters) results = results.filter((r) => passesFilter(r.doc, filters));
  results.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title, 'ru'));
  return results.slice(0, limit);
}

export function passesFilter(doc, filter) {
  if (!filter) return true;
  if (filter.trunks?.length && !filter.trunks.includes(doc.trunk)) return false;
  if (filter.types?.length && !filter.types.includes(doc.type)) return false;
  if (filter.regions?.length && !doc.region.some((r) => filter.regions.includes(r)) && !(filter.regions.includes('global') && doc.region.includes('global'))) return false;
  if (filter.statuses?.length && doc.epistemicStatus && !filter.statuses.includes(doc.epistemicStatus)) return false;
  if (filter.eras?.length) {
    const eraOk = filter.eras.some((eraId) => doc.eras?.includes(eraId));
    if (doc.eras && !eraOk) return false;
  }
  return true;
}

/* Компактный формат индекса для сохранения в JSON (без Map). */
export function serializeIndex(index) {
  const postings = {};
  for (const [token, posting] of index.postings) {
    postings[token] = [...posting.entries()];
  }
  return { version: 1, size: index.size, postings, docs: index.docs };
}

export function deserializeIndex(data) {
  const postings = new Map();
  for (const [token, entries] of Object.entries(data.postings || {})) {
    postings.set(token, new Map(entries));
  }
  return { postings, docs: data.docs || [], size: data.size || 0, docsById: new Map((data.docs || []).map((d) => [d.id, d])) };
}
