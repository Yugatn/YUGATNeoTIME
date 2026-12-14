/* Данные мини-аппа. Использует существующую курируемую базу history/data/ (204 объекта,
 * 264 связи, 228 источников) — без дублирования: мини-навигация (эпохи, разделы, места)
 * лежит в history/mini/data/, полные карточки и связи читаются из history/data по требованию. */

const BASE = '../';                     // history/mini/ -> history/
const MINI = './data/';

async function fetchJSON(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.json();
}

export function createData() {
  const cache = new Map();
  const nodesById = new Map();          // компактные записи из mini-index
  const trunkCache = new Map();         // id -> {trunk, relations}
  let sourcesById = null;

  const state = {
    loaded: false, meta: null, eras: [], sections: [], places: [], home: null,
    indexPath: MINI + 'mini-index.json',
  };

  async function loadCore() {
    const [meta, eras, sections, places, home, index] = await Promise.all([
      fetchJSON(BASE + 'data/meta.json'),
      fetchJSON(MINI + 'eras.json'),
      fetchJSON(MINI + 'sections.json'),
      fetchJSON(MINI + 'places.json'),
      fetchJSON(MINI + 'home.json'),
      fetchJSON(MINI + 'mini-index.json'),
    ]);
    state.meta = meta;
    state.eras = eras.eras || [];
    state.erasNotice = eras.notice || '';
    state.sections = sections.sections || [];
    state.sectionsNotice = sections.notice || '';
    state.places = places.places || [];
    state.placesNotice = places.notice || '';
    state.home = home;
    for (const node of index.nodes || []) nodesById.set(node.id, node);
    state.ids = [...nodesById.keys()];
    state.loaded = true;
    return state;
  }

  async function sources() {
    if (sourcesById) return sourcesById;
    const doc = await fetchJSON(BASE + 'data/sources.json');
    sourcesById = new Map((doc.sources || []).map((s) => [s.id, s]));
    return sourcesById;
  }

  /* Полная карточка объекта: компактные поля + context/causes/consequences/sources из магистрали. */
  async function fullNode(id) {
    const compact = nodesById.get(id);
    if (!compact) return null;
    const trunkId = compact.trunk;
    let bundle = trunkCache.get(trunkId);
    if (!bundle) {
      const [trunk, rel] = await Promise.all([
        fetchJSON(BASE + `data/trunks/${trunkId}.json`),
        fetchJSON(BASE + `data/relations/${trunkId}.json`).catch(() => ({ relations: [] })),
      ]);
      bundle = { trunk, relations: rel.relations || [] };
      trunkCache.set(trunkId, bundle);
    }
    const full = (bundle.trunk.nodes || []).find((n) => n.id === id) || compact;
    return full;
  }

  /* Все связи, где участвует узел (ищем по всем файлам relations, кэшируя их). */
  async function relationsOf(nodeId) {
    const compact = nodesById.get(nodeId);
    if (!compact) return [];
    const all = [];
    const seen = new Set();
    const trunksToScan = [compact.trunk];
    for (const t of trunksToScan) {
      let bundle = trunkCache.get(t);
      if (!bundle) {
        const [trunk, rel] = await Promise.all([
          fetchJSON(BASE + `data/trunks/${t}.json`),
          fetchJSON(BASE + `data/relations/${t}.json`).catch(() => ({ relations: [] })),
        ]);
        bundle = { trunk, relations: rel.relations || [] };
        trunkCache.set(t, bundle);
      }
      for (const r of bundle.relations) {
        if (seen.has(r.id)) continue;
        if (r.from === nodeId || r.to === nodeId) { all.push(r); seen.add(r.id); }
      }
    }
    // Связи из других магистралей (узел может быть целью/источником в чужом файле)
    const others = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].filter((t) => !trunksToScan.includes(t));
    const docs = await Promise.all(others.map((t) => fetchJSON(BASE + `data/relations/${t}.json`).catch(() => ({ relations: [] }))));
    for (const doc of docs) {
      for (const r of doc.relations || []) {
        if (seen.has(r.id)) continue;
        if (r.from === nodeId || r.to === nodeId) { all.push(r); seen.add(r.id); }
      }
    }
    return all;
  }

  /* Связи для «Глобального списка связей» — по требованию, с кэшем. */
  async function allRelations() {
    if (cache.has('relations-all')) return cache.get('relations-all');
    const trunks = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    const docs = await Promise.all(trunks.map((t) => fetchJSON(BASE + `data/relations/${t}.json`).catch(() => ({ relations: [] }))));
    const all = docs.flatMap((d) => d.relations || []);
    cache.set('relations-all', all);
    return all;
  }

  async function routes() {
    if (cache.has('routes')) return cache.get('routes');
    const doc = await fetchJSON(BASE + 'data/routes/routes.json').catch(() => ({ routes: [] }));
    cache.set('routes', doc.routes || []);
    return cache.get('routes');
  }

  async function route(id) {
    const list = await routes();
    return list.find((r) => r.id === id) || null;
  }

  function node(id) { return nodesById.get(id) || null; }
  function era(id) { return state.eras.find((e) => e.id === id) || null; }
  function section(id) { return state.sections.find((s) => s.id === id) || null; }
  function place(name) { return state.places.find((p) => p.name === name) || null; }
  function regionTitle(id) {
    const r = (state.meta?.regions || []).find((x) => x.id === id);
    return r ? r.title : id;
  }
  function trunkTitle(id) {
    const t = (state.meta?.trunks || []).find((x) => x.id === id);
    return t ? t.title : id;
  }
  function relation(relId) { return null; /* см. searchRelations */ }

  function allCompact() { return [...nodesById.values()]; }

  return {
    state, loadCore, node, era, section, place, regionTitle, trunkTitle, relation,
    fullNode, relationsOf, allRelations, routes, route, sources, allCompact,
  };
}

/* Типы объектов: подписи для интерфейса. */
export const TYPE_LABELS = Object.freeze({
  historical_event: 'Событие',
  scientific_process: 'Природный процесс',
  document: 'Документ',
  artifact: 'Артефакт',
  concept: 'Идея / концепция',
  technology: 'Технология',
  discovery: 'Открытие',
  civilization: 'Цивилизация',
  person: 'Личность',
  institution: 'Институт / организация',
});

export const TYPE_PLURALS = Object.freeze({
  historical_event: 'События',
  scientific_process: 'Природные процессы',
  document: 'Документы',
  artifact: 'Артефакты',
  concept: 'Идеи и концепции',
  technology: 'Технологии',
  discovery: 'Открытия',
  civilization: 'Цивилизации',
  person: 'Личности',
  institution: 'Институты и организации',
});

export function typeLabel(type) { return TYPE_LABELS[type] || type || 'Объект'; }

/* Человеческая подпись даты: берём display из данных (не выдумываем точность). */
export function dateText(date) {
  if (!date) return 'датировка отсутствует';
  if (date.display) return date.display;
  if (date.calendar === 'deep-time') return `ок. ${Math.round(date.start).toLocaleString('ru-RU')} лет назад`;
  const y = (v) => (v < 0 ? `${Math.abs(v)} до н. э.` : `${v} н. э.`);
  return date.end && date.end !== date.start ? `${y(date.start)} — ${y(date.end)}` : y(date.start);
}

/* «Мягкая» сортировка по времени: BP-ось (лет назад), только для порядка в списках. */
export function ageBP(date, nowYear = 2026) {
  if (!date) return null;
  if (date.calendar === 'deep-time') return date.start;
  const start = nowYear - date.start;
  const end = date.end ? nowYear - date.end : start;
  return Math.max(start, end); // старшая граница
}

export function sortByTime(nodes) {
  return [...nodes].sort((a, b) => {
    const da = ageBP(a.date), db = ageBP(b.date);
    if (da === null && db === null) return a.title.localeCompare(b.title, 'ru');
    if (da === null) return 1;
    if (db === null) return -1;
    return db - da;
  });
}
