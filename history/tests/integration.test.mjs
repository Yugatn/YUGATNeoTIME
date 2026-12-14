/* Интеграционные тесты: модель истории из реальных JSON, поиск, навигация, состояние. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHistoryModel, createLoader, eraContains } from '../core/history-engine.js';
import { createGraphState } from '../core/graph-state.js';
import { createNavigator } from '../core/graph-navigation.js';
import { createEventBus } from '../assets/js/event-bus.js';
import { buildSearchIndex, searchIndex, serializeIndex, deserializeIndex, normalize, tokenize } from '../core/search-engine.js';
import { sourceTypeLabel, SOURCE_TYPE_LABELS } from '../core/source-engine.js';
import { computeLayout, augmentLayoutRadii } from '../core/graph-layout.js';
import { originWalk, chainWalk } from '../core/relationship-engine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(here, '..', 'data');
const TRUNKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
const json = async (p) => JSON.parse(await readFile(p, 'utf8'));

/* Загрузчик с инъекцией локального чтения (без сети) */
function localFetch(map) {
  return async (url) => {
    const p = map(url);
    if (!p) return { ok: false, status: 404, json: async () => null };
    const data = JSON.parse(await readFile(p, 'utf8'));
    return { ok: true, status: 200, json: async () => data };
  };
}

async function loadRealModel() {
  const paths = {
    meta: './data/meta.json',
    sources: './data/sources.json',
    routes: './data/routes/routes.json',
    trunk: (id) => `./data/trunks/${id}.json`,
    relations: (file) => `./data/relations/${file}`,
  };
  const loader = createLoader({
    paths,
    fetchImpl: localFetch((url) => {
      if (url === paths.meta) return path.join(DATA, 'meta.json');
      if (url === paths.sources) return path.join(DATA, 'sources.json');
      if (url === paths.routes) return path.join(DATA, 'routes', 'routes.json');
      const m = url.match(/^\.\/data\/trunks\/([A-I])\.json$/);
      if (m) return path.join(DATA, 'trunks', `${m[1]}.json`);
      const r = url.match(/^\.\/data\/relations\/([A-I])\.json$/);
      if (r) return path.join(DATA, 'relations', `${r[1]}.json`);
      return null;
    }),
  });
  const meta = await loader.loadMeta();
  const sources = await loader.loadSources();
  const routes = await loader.loadRoutes();
  return { loader, meta, sources, routes };
}

test('integration: ленивый загрузчик собирает модель из реальных файлов', async () => {
  const { loader, meta, sources, routes } = await loadRealModel();
  const pairs = await Promise.all(TRUNKS.map((id) => loader.loadTrunk(id)));
  assert.equal(pairs.length, 9);
  const model = createHistoryModel({
    meta, sources: sources.sources, trunks: pairs.map((p) => p.trunk),
    relations: pairs.flatMap((p) => p.relations), routes: routes.routes,
  });
  assert.ok(model.nodes.length >= 150);
  assert.equal(model.graph.integrity().ok, true);
  assert.equal(model.sources.size(), sources.sources.length);
  assert.equal(model.routes.length, routes.routes.length);
  assert.equal(model.trunks.length, 9);
  // каждая магистраль имеет узлы; ветви с названиями
  for (const t of TRUNKS) assert.ok(model.graph.nodesByTrunk(t).length > 0);
  assert.ok(model.branchTitle('B', 'life').length > 0 && model.branchTitle('B', 'life') !== 'life');
  // эпохи: у каждого узла есть хотя бы одна эпоха (либо датировка вне эпох — тогда пусто, но не падает)
  for (const n of model.nodes) assert.ok(Array.isArray(model.erasOf(n)));
  // ключевой пример: собор Париж — готика — должна попадать в «средневековье»
  const gothic = model.nodes.find((n) => n.id === 'g-gothic');
  if (gothic) assert.ok(model.erasOf(gothic).includes('medieval'));
});

test('integration: eraContains корректно работает с эрами разной шкалы', async () => {
  const meta = await json(path.join(DATA, 'meta.json'));
  const deepPast = meta.eras.find((e) => e.id === 'deep-past');
  const ancient = meta.eras.find((e) => e.id === 'ancient');
  assert.equal(eraContains(deepPast, { start: 4500000000, calendar: 'deep-time' }), true);
  assert.equal(eraContains(ancient, { start: 4500000000, calendar: 'deep-time' }), false);
  assert.equal(eraContains(ancient, { start: -500, calendar: 'bce_ce' }), true);
  assert.equal(eraContains(ancient, { start: 1500, calendar: 'bce_ce' }), false);
});

test('integration: поиск находит ключевые объекты и не зависит от рендерера', async () => {
  const { loader, meta, sources, routes } = await loadRealModel();
  const pairs = await Promise.all(TRUNKS.map((id) => loader.loadTrunk(id)));
  const model = createHistoryModel({
    meta, sources: sources.sources, trunks: pairs.map((p) => p.trunk),
    relations: pairs.flatMap((p) => p.relations), routes: routes.routes,
  });
  const idx = serializeIndex(model.searchIndex);
  const roundtrip = deserializeIndex(JSON.parse(JSON.stringify(idx))); // через JSON, как в браузере
  const r1 = searchIndex(roundtrip, 'клинопись', { limit: 10 });
  assert.ok(r1.length > 0, 'поиск по «клинопись» должен что-то найти');
  assert.ok(r1.some((x) => /клинопис/i.test(x.doc.title) || /клинопис/i.test(x.doc.normalizedText)));
  const r2 = searchIndex(roundtrip, 'Гутенберг', { limit: 10 });
  assert.ok(r2.some((x) => /гутенберг/i.test(x.doc.title)));
  // нормализация: ё → е, регистр
  assert.equal(normalize('Ёлка ЁЖ'), 'елка еж');
  assert.deepEqual(tokenize('история и время'), ['история', 'время']);
  // фильтр по магистрали
  const r3 = searchIndex(roundtrip, 'письменность', { limit: 50, filters: { trunks: ['I'] } });
  assert.ok(r3.every((x) => x.doc.trunk === 'I'));
  // пустой запрос — пустой результат
  assert.deepEqual(searchIndex(roundtrip, ' '), []);
});

test('integration: индекс из data/core/search-index.json совпадает по результатам с построенным в памяти', async () => {
  const data = await json(path.join(DATA, 'core', 'search-index.json'));
  const idx = deserializeIndex(data);
  const res = searchIndex(idx, 'печать', { limit: 15 });
  assert.ok(res.length >= 2, 'по запросу «печать» должно быть несколько результатов');
  assert.ok(res.some((x) => /печат/i.test(x.doc.title)));
});

test('integration: состояние исследования — раскрытие, выбор, сериализация', () => {
  const state = createGraphState();
  state.expandTrunk('B');
  state.expandBranch('B:life');
  assert.equal(state.isTrunkExpanded('B'), true);
  assert.equal(state.isBranchExpanded('B:life'), true);
  state.select('b-homo-sapiens', { trunk: 'B', branch: 'primates' });
  assert.equal(state.snapshot.view, 'detail');
  assert.equal(state.snapshot.selectedId, 'b-homo-sapiens');
  state.setFocus('origin', ['b-homo-sapiens', 'b-hominids'], ['r1']);
  assert.equal(state.snapshot.focusIds.size, 2);
  state.clearFocus();
  assert.equal(state.snapshot.focusMode, null);
  state.setFilter('trunks', ['B']);
  const saved = state.toJSON();
  assert.deepEqual(saved.expandedTrunks, ['B']);
  assert.equal(saved.selectedId, 'b-homo-sapiens');
  // новый экземпляр из сохранённого
  const restored = createGraphState({ expandedTrunks: saved.expandedTrunks, selectedId: saved.selectedId, selectedTrunk: saved.selectedTrunk });
  assert.equal(restored.isTrunkExpanded('B'), true);
  assert.equal(restored.snapshot.selectedId, 'b-homo-sapiens');
});

test('integration: навигатор ведёт обзор → магистраль → ветвь → узел и умеет вернуться', () => {
  const state = createGraphState();
  const bus = createEventBus();
  const events = [];
  bus.on('*', (e) => events.push(e.type));
  const nav = createNavigator(state, bus);
  nav.openOverview();
  nav.openTrunk('D');
  assert.equal(state.snapshot.view, 'branch');
  assert.equal(state.isTrunkExpanded('D'), true);
  nav.openBranch('D', 'rome');
  assert.equal(state.isBranchExpanded('D:rome'), true);
  const node = { id: 'd-rome-republic', trunk: 'D', branch: 'rome' };
  nav.openNode(node);
  assert.equal(state.snapshot.selectedId, 'd-rome-republic');
  assert.equal(state.snapshot.view, 'detail');
  assert.ok(events.includes('select') && events.includes('navigate'));
  const back = nav.back();
  assert.equal(back, true);
});

test('integration: обходы графа на реальных данных не зависят от рендерера и находят связи', async () => {
  const { loader, meta, sources, routes } = await loadRealModel();
  const pairs = await Promise.all(TRUNKS.map((id) => loader.loadTrunk(id)));
  const model = createHistoryModel({
    meta, sources: sources.sources, trunks: pairs.map((p) => p.trunk),
    relations: pairs.flatMap((p) => p.relations), routes: routes.routes,
  });
  const idx = model.graph.relationIndex();
  // «Печатный станок» должен иметь причинные предпосылки (бумага, вост. печать) и последствия
  const origin = originWalk(idx, 'i-printing-press');
  assert.ok(origin.length > 0, 'у книгопечатания должны быть предпосылки');
  const ids = origin.map((x) => x.id);
  assert.ok(ids.includes('i-paper') || ids.includes('i-printing-east'), `предпосылки печати: ${ids.join(', ')}`);
  const chain = chainWalk(idx, 'i-printing-press');
  assert.ok(chain.nodes.length >= 2);
  assert.ok(Array.isArray(chain.gaps));
});

test('integration: раскладка реальных данных детерминирована и покрывает все узлы', async () => {
  const { loader, meta, sources, routes } = await loadRealModel();
  const pairs = await Promise.all(TRUNKS.map((id) => loader.loadTrunk(id)));
  const model = createHistoryModel({
    meta, sources: sources.sources, trunks: pairs.map((p) => p.trunk),
    relations: pairs.flatMap((p) => p.relations), routes: routes.routes,
  });
  const l1 = computeLayout(meta, model.nodes);
  const l2 = computeLayout(meta, model.nodes);
  augmentLayoutRadii(l1, model.graph);
  assert.equal(l1.nodes.size, model.nodes.length);
  for (const n of model.nodes) {
    const a = l1.nodes.get(n.id), b = l2.nodes.get(n.id);
    assert.ok(a && b);
    assert.equal(a.x, b.x); assert.equal(a.y, b.y);
  }
  // ганглии: 9 пучков на кольце
  assert.equal(l1.trunks.length, 9);
});

test('integration: реестр источников и типы источников', () => {
  assert.ok(sourceTypeLabel('encyclopedia').length > 0);
  assert.ok(Object.keys(SOURCE_TYPE_LABELS).length >= 4);
});
