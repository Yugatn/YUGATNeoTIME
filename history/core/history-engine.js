/* Исторический движок: загрузка независимых JSON-наборов и сборка модели.
 *
 * Фасад не знает ни об эпохах, ни о конкретных цивилизациях: магистрали, ветви, эпохи
 * и регионы читаются из data/meta.json. Добавление новой цивилизации = правка JSON-файла
 * (или нового файла магистрали, указанного в meta), без изменения ядра.
 *
 * Загрузка ленивая: meta и лёгкие индексы — сразу; тела магистралей — по требованию
 * (loadTrunk), с кэшированием на уровне модуля. */

import { createGraph, buildGraph } from './graph-engine.js';
import { axisYearSpan } from './chronology-engine.js';
import { createSourceRegistry } from './source-engine.js';
import { buildSearchIndex, deserializeIndex } from './search-engine.js';
import { buildRelationIndex } from './relationship-engine.js';

export function createHistoryModel({ meta, sources = [], trunks = [], relations = [], routes = [], eras = [], regions = [] }) {
  const allNodes = [];
  const trunkData = new Map();
  for (const trunk of trunks) {
    trunkData.set(trunk.id, trunk);
    for (const node of trunk.nodes || []) {
      allNodes.push({ ...node, trunk: node.trunk || trunk.id });
    }
  }
  const graph = buildGraph({ nodes: allNodes, relations });
  const sourceRegistry = createSourceRegistry(sources);
  const graphMeta = meta || { trunks: [], eras, regions };
  const routesList = routes;
  const trunkList = graphMeta.trunks || trunks.map((t) => ({ id: t.id, title: t.title, branches: t.branches || [] }));
  const eraList = eras.length ? eras : (graphMeta.eras || []);
  const regionList = regions.length ? regions : (graphMeta.regions || []);

  return {
    graph, trunkData, sources: sourceRegistry,
    meta: graphMeta, trunks: trunkList, eras: eraList, regions: regionList, routes: routesList,
    nodes: allNodes,
    /* Поиск: собранный в памяти индекс (в браузере может быть заменён сериализованным). */
    searchIndex: buildSearchIndex(allNodes),
    searchIndexFromJSON(data) { return deserializeIndex(data); },
    /* Публичные выборки */
    erasOf(node) {
      return eraList.filter((era) => eraContains(era, node.date)).map((era) => era.id);
    },
    trunkOf(id) { return trunkList.find((t) => t.id === id) || null; },
    /* Описание ветвей: сначала из meta.json (там есть названия), затем из файла магистрали. */
    branchDefs(trunkId) {
      const fromMeta = trunkList.find((t) => t.id === trunkId);
      if (fromMeta?.branches?.length) return fromMeta.branches;
      const t = trunkData.get(trunkId);
      return t?.branches || [];
    },
    branchTitle(trunkId, branchId) {
      const b = this.branchDefs(trunkId).find((x) => x.id === branchId);
      return b ? b.title : branchId;
    },
    /* Все ветви магистрали с количеством узлов. */
    branchesOf(trunkId) {
      const defs = this.branchDefs(trunkId);
      const nodes = graph.nodesByTrunk(trunkId);
      const list = [];
      const seen = new Set();
      for (const b of defs) { list.push({ id: b.id, title: b.title, subtitle: b.subtitle || '', nodeCount: 0 }); seen.add(b.id); }
      for (const n of nodes) {
        if (!seen.has(n.branch)) { list.push({ id: n.branch, title: n.branch, subtitle: '', nodeCount: 0 }); seen.add(n.branch); }
      }
      for (const item of list) item.nodeCount = nodes.filter((n) => n.branch === item.id).length;
      return list;
    },
    eraById(id) { return eraList.find((e) => e.id === id) || null; },
    regionById(id) { return regionList.find((r) => r.id === id) || null; },
    sourceRefs() {
      const refs = new Set();
      for (const node of allNodes) for (const s of node.sources || []) refs.add(s);
      for (const rel of graph.allRelations()) for (const s of rel.sources || []) refs.add(s);
      return [...refs];
    },
  };
}

/* Эра содержит дату, если интервалы пересекаются по упорядоченной оси axisYear
 * (bce_ce — исторические годы; deep-time — отрицательные yearsAgo; см. chronology-engine). */
export function eraContains(era, date) {
  if (!era || !date) return false;
  const s = axisYearSpan(date);
  if (!s) return false;
  const lo = Math.min(era.from, era.to), hi = Math.max(era.from, era.to);
  return s[1] >= lo && s[0] <= hi;
}

/* Загрузчик: fetch JSON с кэшем; принимает инъекцию fetch (для Node-тестов). */
export function createLoader({ fetchImpl, paths }) {
  const cache = new Map();
  const doFetch = fetchImpl || ((...args) => globalThis.fetch(...args));

  async function json(url, { optional = false } = {}) {
    if (cache.has(url)) return cache.get(url);
    try {
      const res = await doFetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      cache.set(url, Promise.resolve(data));
      return data;
    } catch (error) {
      if (optional) { cache.set(url, Promise.resolve(null)); return null; }
      throw error;
    }
  }

  return {
    json,
    async loadMeta() { return json(paths.meta); },
    async loadSources() { return json(paths.sources, { optional: true }); },
    async loadRoutes() { return json(paths.routes, { optional: true }); },
    /* Тело магистрали: файл trunks/<id>.json + связи из relations/<id>.json */
    async loadTrunk(id) {
      const [trunk, rel] = await Promise.all([
        json(paths.trunk(id)),
        json(paths.relations(`${id}.json`), { optional: true }),
      ]);
      return { trunk, relations: rel?.relations || [] };
    },
    /* Полная модель (используется в тестах и для прогрева кэша) */
    async loadAll(meta) {
      const ids = (meta?.trunks || []).map((t) => t.id);
      const [sources, routes, ...pairs] = await Promise.all([
        json(paths.sources, { optional: true }),
        json(paths.routes, { optional: true }),
        ...ids.map((id) => this.loadTrunk(id)),
      ]);
      const trunks = pairs.map((p) => p.trunk).filter(Boolean);
      const relations = pairs.flatMap((p) => p.relations || []);
      return createHistoryModel({
        meta, sources: sources?.sources || [], trunks, relations,
        routes: routes?.routes || [],
      });
    },
  };
}

/* Точечная модель: сборка из уже загруженных магистралей (ленивый режим браузера). */
export function mergeTrunkInto(store, { trunk, relations }) {
  store.trunks.push(trunk);
  store.relations.push(...relations);
  return store;
}

export function createLoadingStore() {
  return { trunks: [], relations: [], loaded: new Set() };
}

/* Применить фильтр к узлу (логика совпадает с search-engine.passesFilter, но по узлу). */
export function nodePassesFilter(node, filter, eras = []) {
  if (!filter) return true;
  if (filter.trunks?.length && !filter.trunks.includes(node.trunk)) return false;
  if (filter.types?.length && !filter.types.includes(node.type)) return false;
  if (filter.statuses?.length && !filter.statuses.includes(node.epistemicStatus)) return false;
  if (filter.regions?.length) {
    const regions = node.region || [];
    const ok = filter.regions.some((r) => regions.includes(r) || regions.includes('global'));
    if (!ok) return false;
  }
  if (filter.eras?.length) {
    const ok = filter.eras.some((eraId) => {
      const era = eras.find((e) => e.id === eraId);
      return era ? eraContains(era, node.date) : false;
    });
    if (!ok) return false;
  }
  if (filter.families?.length) {
    // фильтр по семействам связей применяется к рёбрам, а не к узлам — пропускаем
  }
  return true;
}

export { buildRelationIndex };
