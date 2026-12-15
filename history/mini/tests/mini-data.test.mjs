/* Тесты мини-аппа: целостность данных (23 эпохи, 22 раздела, места, регионы),
 * хранилище (избранное, эпохи, история, заметки), роутер, поиск по реальным данным. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createStorage, memoryBackend } from '../js/storage.js';
import { createRouter } from '../js/router.js';
import { createSearch } from '../js/search.js';
import { TYPE_LABELS, dateText, ageBP, sortByTime } from '../js/data.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const MINI = path.join(here, '..');
const json = async (p) => JSON.parse(await readFile(path.join(MINI, 'data', p), 'utf8'));

const erasDoc = await json('eras.json');
const sectionsDoc = await json('sections.json');
const indexDoc = await json('mini-index.json');
const homeDoc = await json('home.json');
const placesDoc = await json('places.json');
const regionsDoc = await json('regions.json');

const NODE_IDS = new Set(indexDoc.nodes.map((n) => n.id));

/* ---------- данные ---------- */

test('mini data: 23 эпохи, уникальные id, все ссылки ведут на реальные объекты', () => {
  const eras = erasDoc.eras;
  assert.equal(eras.length, 23);
  const ids = new Set();
  for (const e of eras) {
    assert.ok(e.id && !ids.has(e.id), `дубликат или пустой id эпохи: ${e.id}`);
    ids.add(e.id);
    for (const f of ['title', 'display', 'summary', 'icon']) assert.ok(e[f], `${e.id}: нет поля ${f}`);
    assert.ok(Array.isArray(e.nodeIds) && e.nodeIds.length > 0, `${e.id}: пустая эпоха`);
    for (const nid of e.nodeIds) assert.ok(NODE_IDS.has(nid), `${e.id}: узел ${nid} отсутствует в базе`);
    assert.ok(e.categories.length >= 12, `${e.id}: ожидается 12 категорий`);
  }
  assert.ok(erasDoc.notice.includes('регион'), 'в notice должна быть оговорка о региональных различиях');
});

test('mini data: 22 раздела, все непустые, ссылки валидны', () => {
  const sections = sectionsDoc.sections;
  assert.equal(sections.length, 22);
  const ids = new Set();
  for (const s of sections) {
    assert.ok(s.id && !ids.has(s.id), `дубликат id раздела: ${s.id}`);
    ids.add(s.id);
    assert.ok(s.title && s.icon && s.summary, `${s.id}: неполные поля`);
    assert.ok(s.nodeIds.length > 0, `${s.id}: раздел пуст`);
    for (const nid of s.nodeIds) assert.ok(NODE_IDS.has(nid), `${s.id}: узел ${nid} отсутствует`);
    assert.equal(s.nodeCount, s.nodeIds.length);
  }
});

test('mini data: каждый объект входит хотя бы в одну эпоху и один раздел', () => {
  const inEras = new Set();
  for (const e of erasDoc.eras) for (const id of e.nodeIds) inEras.add(id);
  const inSections = new Set();
  for (const s of sectionsDoc.sections) for (const id of s.nodeIds) inSections.add(id);
  const missedEra = [...NODE_IDS].filter((id) => !inEras.has(id));
  const missedSec = [...NODE_IDS].filter((id) => !inSections.has(id));
  assert.deepEqual(missedEra, [], `объекты вне эпох: ${missedEra.slice(0, 5)}`);
  assert.deepEqual(missedSec, [], `объекты вне разделов: ${missedSec.slice(0, 5)}`);
});

test('mini data: home.json ссылается на существующие связи, разделы, открытия, маршруты', async () => {
  assert.ok(erasDoc.eras.some((e) => e.id === homeDoc.startEra), 'startEra должна существовать');
  const sectionIds = new Set(sectionsDoc.sections.map((s) => s.id));
  for (const sid of homeDoc.featuredSections) assert.ok(sectionIds.has(sid), `раздел ${sid} не найден`);
  for (const did of homeDoc.featuredDiscoveries) {
    const n = indexDoc.nodes.find((x) => x.id === did);
    assert.ok(n && n.type === 'discovery', `открытие ${did} не найдено или не discovery`);
  }
  // связи проверим по настоящим файлам relations
  const rels = new Set();
  for (const t of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']) {
    const doc = JSON.parse(await readFile(path.join(MINI, '..', 'data', 'relations', `${t}.json`), 'utf8'));
    for (const r of doc.relations) rels.add(r.id);
  }
  for (const rid of homeDoc.featuredRelations) assert.ok(rels.has(rid), `связь ${rid} не найдена`);
  const routes = JSON.parse(await readFile(path.join(MINI, '..', 'data', 'routes', 'routes.json'), 'utf8'));
  const routeIds = new Set(routes.routes.map((r) => r.id));
  for (const rid of homeDoc.suggestedRoutes) assert.ok(routeIds.has(rid), `маршрут ${rid} не найден`);
});

test('mini data: места и регионы — только реальные данные, якоря в процентах', () => {
  assert.ok(placesDoc.places.length >= 50);
  for (const p of placesDoc.places) {
    assert.ok(p.name && p.nodeIds.length > 0, 'место без названия или объектов');
    for (const nid of p.nodeIds) assert.ok(NODE_IDS.has(nid), `место ${p.name}: узел ${nid}`);
  }
  assert.ok(regionsDoc.regions.length >= 10);
  for (const r of regionsDoc.regions) {
    assert.ok(r.anchorX >= 0 && r.anchorX <= 100, `${r.id}: anchorX вне 0..100`);
    assert.ok(r.anchorY >= 0 && r.anchorY <= 100, `${r.id}: anchorY вне 0..100`);
    for (const nid of r.nodeIds) assert.ok(NODE_IDS.has(nid), `регион ${r.id}: узел ${nid}`);
  }
  assert.ok(regionsDoc.notice.includes('не географические координаты'));
});

/* ---------- хранилище ---------- */

test('storage: избранное, эпохи, заметки, последний экран — в памяти', () => {
  const backend = memoryBackend();
  const s = createStorage({ prefix: 'test.', backend });
  assert.equal(s.isFavorite('a'), false);
  assert.equal(s.toggleFavorite('a'), true);
  assert.equal(s.isFavorite('a'), true);
  assert.deepEqual(s.favorites(), ['a']);
  assert.equal(s.toggleFavorite('a'), false);
  assert.deepEqual(s.favorites(), []);

  assert.equal(s.toggleSavedEra('antiquity'), true);
  assert.deepEqual(s.savedEras(), ['antiquity']);

  s.setNote('e-dna', '  проверить статью  ');
  assert.equal(s.getNote('e-dna'), 'проверить статью');
  assert.equal(s.notes().length, 1);
  s.setNote('e-dna', '');
  assert.equal(s.getNote('e-dna'), '');

  s.setLast('object', 'e-dna', 'ДНК');
  assert.equal(s.getLast().id, 'e-dna');

  s.clearAll();
  assert.equal(s.getLast(), null);
  assert.deepEqual(s.notes(), []);
});

test('storage: история просмотра без повторов, свежие сверху, ограничение 40', () => {
  const s = createStorage({ prefix: 'test.', backend: memoryBackend() });
  s.pushHistory('object', 'a', 'A');
  s.pushHistory('object', 'b', 'B');
  s.pushHistory('object', 'a', 'A');
  const list = s.history();
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'a');
  assert.equal(list[0].kind, 'object');
  for (let i = 0; i < 60; i++) s.pushHistory('object', `id-${i}`, `T${i}`);
  assert.equal(s.history().length, 40);
  s.clearHistory();
  assert.equal(s.history().length, 0);
});

test('storage: повреждённые данные не ломают модуль', () => {
  const backend = memoryBackend();
  backend.setItem('t.favorites', '{not json');
  const s = createStorage({ prefix: 't.', backend });
  assert.deepEqual(s.favorites(), []);
  backend.setItem('t.notes', '"строка"');
  assert.equal(s.getNote('x'), '');
});

/* ---------- роутер ---------- */

test('router: разбор и сборка основных маршрутов', () => {
  const router = createRouter({});
  assert.deepEqual(router.parse(''), { name: 'home', params: {}, query: {}, path: '/' });
  assert.equal(router.parse('#/').name, 'home');
  assert.equal(router.parse('#/eras').name, 'eras');
  const era = router.parse('#/era/antiquity');
  assert.equal(era.name, 'era');
  assert.equal(era.params.id, 'antiquity');
  const obj = router.parse('#/object/e-dna');
  assert.equal(obj.name, 'object');
  assert.equal(obj.params.id, 'e-dna');
  const search = router.parse('#/search?q=%D0%94%D0%9D%D0%9A');
  assert.equal(search.name, 'search');
  assert.equal(search.query.q, 'ДНК');
  assert.equal(router.parse('#/connections/d-rome-empire').params.id, 'd-rome-empire');
  assert.equal(router.parse('#/unknown/x').name, 'notfound');
  assert.equal(router.format({ path: '/era/antiquity', query: {} }), '#/era/antiquity');
  assert.equal(router.format({ path: '/search', query: { q: 'ДНК' } }), '#/search?q=%D0%94%D0%9D%D0%9A');
  assert.equal(router.format({ path: '/', query: {} }), '#/');
});

/* ---------- поиск ---------- */

test('search: объекты через history/core/search-engine + эпохи, разделы, места', () => {
  const compact = indexDoc.nodes;
  const fakeData = {
    state: {
      loaded: true, eras: erasDoc.eras, sections: sectionsDoc.sections, places: placesDoc.places,
    },
    allCompact: () => compact,
    node: (id) => compact.find((n) => n.id === id) || null,
    trunkTitle: () => '',
  };
  const search = createSearch(fakeData);

  const gutenberg = search.search('Гутенберг');
  assert.ok(gutenberg.objects.length >= 1, 'должен найтись Гутенберг');
  assert.ok(gutenberg.objects.some((r) => r.id === 'i-printing-press'), 'i-printing-press в результатах');

  const dna = search.search('ДНК');
  assert.ok(dna.objects.some((r) => r.id === 'e-dna'), 'e-dna в результатах по «ДНК»');

  const eraHit = search.search('Античность');
  assert.ok(eraHit.eras.some((e) => e.id === 'antiquity'), 'эпоха Античность находится');

  const placeHit = search.search('Багдад');
  assert.ok(placeHit.places.some((p) => p.id === 'Багдад'), 'место Багдад находится');

  const empty = search.search('ыыыыыыы');
  assert.equal(empty.total, 0);

  // регистронезависимость и ё→е
  const yozh = search.search('египет');
  assert.ok(yozh.objects.length > 0, 'поиск без ё должен находить «Египет»');
});

/* ---------- утилиты ---------- */

test('data utils: подписи типов, даты и сортировка по времени', () => {
  assert.equal(TYPE_LABELS.person, 'Личность');
  assert.equal(TYPE_LABELS.civilization, 'Цивилизация');
  assert.equal(dateText({ display: '476 н. э.', calendar: 'bce_ce', start: 476 }), '476 н. э.');
  assert.equal(dateText(null), 'датировка отсутствует');
  assert.ok(ageBP({ calendar: 'deep-time', start: 13800000000 }) === 13800000000);
  assert.ok(ageBP({ calendar: 'bce_ce', start: -500, end: -400 }) === 2526);
  const sorted = sortByTime([
    { id: 'b', title: 'B', date: { calendar: 'bce_ce', start: 1500, end: 1600, display: 'x' } },
    { id: 'a', title: 'A', date: { calendar: 'bce_ce', start: -3000, end: -2000, display: 'y' } },
  ]);
  assert.equal(sorted[0].id, 'a', 'более древний должен идти первым');
});

/* ---------- роутер: стек навигации с моком location/history ---------- */

test('router: переходы без перезагрузки, back() и системное «назад» (popstate)', () => {
  // Мини-модель браузерной истории: записи {hash, state}; back() — переход на предыдущую запись.
  const entries = [{ hash: '', state: null }];
  let pointer = 0;
  const handlers = {};
  const win = { addEventListener: (name, fn) => { (handlers[name] ||= []).push(fn); } };
  const fire = (name) => { for (const fn of handlers[name] || []) fn({}); };
  const loc = { get hash() { return entries[pointer].hash; }, set hash(v) { entries[pointer].hash = v; } };
  const hist = {
    get state() { return entries[pointer].state; },
    replaceState: (st, _title, url) => { entries[pointer].state = st; entries[pointer].hash = url; },
    pushState: (st, _title, url) => { entries.splice(pointer + 1); entries.push({ hash: url, state: st }); pointer = entries.length - 1; },
    back: () => { if (pointer > 0) { pointer -= 1; fire('popstate'); fire('hashchange'); } },
    forward: () => { if (pointer < entries.length - 1) { pointer += 1; fire('popstate'); fire('hashchange'); } },
  };
  globalThis.window = win;
  globalThis.location = loc;
  globalThis.history = hist;

  try {
    const events = [];
    const router = createRouter({ onRoute: (route, meta) => events.push({ name: route.name, id: route.params.id || null, back: !!meta.back, hash: loc.hash }) });
    router.start();
    assert.equal(events.at(-1).name, 'home');
    assert.equal(events.at(-1).back, false);

    router.navigate('/eras');         // pushState
    assert.equal(loc.hash, '#/eras');
    router.navigate('/era/antiquity');
    assert.equal(loc.hash, '#/era/antiquity');
    router.navigate('/object/e-dna');
    assert.equal(loc.hash, '#/object/e-dna');
    assert.equal(events.at(-1).name, 'object');
    assert.equal(events.at(-1).back, false);

    // «Назад»: object -> era -> eras (направление определяется по history.state.idx)
    assert.equal(router.back(), true);
    assert.equal(loc.hash, '#/era/antiquity');
    assert.equal(events.at(-1).name, 'era');
    assert.equal(events.at(-1).back, true);

    assert.equal(router.back(), true);
    assert.equal(loc.hash, '#/eras');
    assert.equal(events.at(-1).name, 'eras');
    assert.equal(events.at(-1).back, true);

    // Системное «вперёд»: eras -> antiquity -> object, затем снова назад — стек согласован
    hist.forward();
    assert.equal(loc.hash, '#/era/antiquity');
    assert.equal(events.at(-1).name, 'era');
    assert.equal(events.at(-1).back, false);
    hist.forward();
    assert.equal(events.at(-1).name, 'object');
    hist.back();
    assert.equal(events.at(-1).name, 'era');
    assert.equal(events.at(-1).back, true);

    // Клик по ссылке <a href="#/map">: браузер меняет hash и шлёт hashchange без state
    entries[pointer].hash = '#/map';
    fire('popstate');
    fire('hashchange'); // дубль не должен перерисовать экран дважды
    const mapEvents = events.filter((e) => e.name === 'map');
    assert.equal(mapEvents.length, 1, 'дубль hashchange/popstate не должен давать повторный рендер');
    assert.equal(mapEvents[0].back, false);

    // Назад до главной доводит индекс до нуля, дальше back() возвращает false
    while (router.canGoBack()) { router.back(); }
    assert.equal(loc.hash, '#/');
    assert.equal(router.back(), false, 'на главной back() сообщает, что истории больше нет');
  } finally {
    delete globalThis.window; delete globalThis.location; delete globalThis.history;
  }
});

/* ---------- независимость: код мини-аппа без захардкоженных исторических данных ---------- */

test('mini independence: в js/** и modules/** нет исторических названий и id объектов', async () => {
  const { readdir } = await import('node:fs/promises');
  async function jsFiles(dir) {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...await jsFiles(p));
      else if (entry.name.endsWith('.js')) out.push(p);
    }
    return out;
  }
  const files = [...await jsFiles(path.join(MINI, 'js')), ...await jsFiles(path.join(MINI, 'modules'))];
  assert.ok(files.length >= 14, `ожидается не менее 14 JS-файлов, найдено ${files.length}`);
  const historical = ['Шумер', 'Месопотам', 'Римская империя', 'Гутенберг', 'Наполеон', 'Хаммурапи', 'Аристотел', 'Клинопис', 'Возрождени', 'Кант', 'Ницше', 'Колумб'];
  const idRx = /['"`]([a-i])-(?:[a-z]+-){1,}[a-z-]+['"`]/g;
  for (const file of files) {
    const src = await readFile(file, 'utf8');
    for (const word of historical) {
      assert.equal(src.includes(word), false, `${path.relative(MINI, file)}: историческое название «${word}» в коде — данные должны быть только в JSON`);
    }
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const m of code.matchAll(idRx)) {
      assert.fail(`${path.relative(MINI, file)}: похоже на id объекта ${m[0]} — id должны приходить из JSON/данных`);
    }
  }
});

test('mini independence: модули не импортируют друг друга напрямую (связь через app.js)', async () => {
  const { readdir } = await import('node:fs/promises');
  async function jsFiles(dir) {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...await jsFiles(p));
      else if (entry.name.endsWith('.js')) out.push(p);
    }
    return out;
  }
  const files = await jsFiles(path.join(MINI, 'modules'));
  for (const file of files) {
    const src = await readFile(file, 'utf8');
    const mods = [...src.matchAll(/from\s+['"]\.\.\/(?!\.\.\/js\/|\.\.\/core\/)([^'"]+)['"]/g)];
    for (const m of mods) {
      assert.fail(`${path.relative(MINI, file)}: прямой импорт другого модуля ${m[1]} — используйте общие js/ и данные`);
    }
  }
});

/* ---------- поиск с фильтром по типу ---------- */

test('search: фильтр по типу объекта работает и не ломает остальные группы', () => {
  const compact = indexDoc.nodes;
  const fakeData = {
    state: { loaded: true, eras: erasDoc.eras, sections: sectionsDoc.sections, places: placesDoc.places },
    allCompact: () => compact,
    node: (id) => compact.find((n) => n.id === id) || null,
    trunkTitle: () => '',
  };
  const search = createSearch(fakeData);
  const all = search.search('Рим');
  assert.ok(all.objects.length >= 4);
  const civ = search.search('Рим', { types: ['civilization'] });
  assert.ok(civ.objects.length >= 1 && civ.objects.length < all.objects.length, 'фильтр должен сократить выдачу');
  assert.ok(civ.objects.every((r) => r.doc.type === 'civilization'), 'все результаты — цивилизации');
  assert.equal(civ.eras.length, all.eras.length, 'эпохи фильтром не затрагиваются');
  const persons = search.search('Рим', { types: ['person'] });
  assert.ok(persons.objects.every((r) => r.doc.type === 'person'));
  const none = search.search('ДНК', { types: ['person'] });
  assert.equal(none.objectTotal, 0, 'у «ДНК» нет личностей — фильтр должен давать пустую выдачу');
});

test('mini data: у регионов есть короткие подписи и якоря в границах схемы', () => {
  for (const r of regionsDoc.regions) {
    assert.ok(r.short && r.short.length <= 20, `${r.id}: нет короткой подписи`);
    assert.ok(r.anchorX >= 5 && r.anchorX <= 95 && r.anchorY >= 5 && r.anchorY <= 95, `${r.id}: якорь у края схемы`);
  }
});
