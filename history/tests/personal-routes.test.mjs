/* Тесты личных маршрутов: только реальные id узлов, localStorage-совместимое хранилище,
 * маршрут — ссылки на объекты, а не копии данных. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPersonalRoutes } from '../components/routes/personal-routes.js';
import { createGraphState } from '../core/graph-state.js';
import { createEventBus } from '../assets/js/event-bus.js';

function memoryStorage() {
  const map = new Map();
  return {
    get(k, d = null) { return map.has(k) ? JSON.parse(map.get(k)) : d; },
    set(k, v) { map.set(k, JSON.stringify(v)); },
    remove(k) { map.delete(k); },
  };
}
function fakeState(ids) {
  const graph = { hasNode: (id) => ids.has(id) };
  const state = createGraphState();
  state.model = { graph };
  return state;
}

test('personal-routes: добавление только реальных узлов, повтор отклоняется', () => {
  const storage = memoryStorage();
  const bus = createEventBus();
  const state = fakeState(new Set(['i-printing-press', 'd-rome-republic']));
  const pr = createPersonalRoutes({ state, bus, storage });
  assert.equal(pr.add('i-printing-press'), true);
  assert.equal(pr.add('i-printing-press'), false);       // дубликат
  assert.equal(pr.add('ghost-node'), false);              // несуществующий узел
  assert.equal(pr.count(), 1);
  assert.equal(pr.has('i-printing-press'), true);
  assert.equal(pr.remove('i-printing-press'), true);
  assert.equal(pr.remove('i-printing-press'), false);
});

test('personal-routes: сохранение в хранилище и восстановление', () => {
  const storage = memoryStorage();
  const state = fakeState(new Set(['a', 'b', 'c']));
  const bus = createEventBus();
  let emitted = 0;
  bus.on('personal-routes', () => emitted++);
  const pr1 = createPersonalRoutes({ state, bus, storage });
  pr1.add('a'); pr1.add('b');
  assert.equal(emitted, 2);
  // новый экземпляр поверх того же хранилища
  const pr2 = createPersonalRoutes({ state, bus, storage });
  assert.equal(pr2.count(), 2);
  assert.equal(pr2.has('a'), true);
  // toRoute → формат маршрута данных
  const route = pr2.toRoute();
  assert.equal(route.id, 'personal-route');
  assert.deepEqual(route.nodeIds, ['a', 'b']);
  assert.equal(route.personal, true);
  assert.ok(route.notice.includes('не обязательно связаны'));
});

test('personal-routes: toggle и clear', () => {
  const storage = memoryStorage();
  const state = fakeState(new Set(['x', 'y']));
  const pr = createPersonalRoutes({ state, bus: createEventBus(), storage });
  assert.equal(pr.toggle('x'), true);
  assert.equal(pr.has('x'), true);
  assert.equal(pr.toggle('x'), false);
  assert.equal(pr.has('x'), false);
  pr.add('y');
  pr.clear();
  assert.equal(pr.count(), 0);
  assert.equal(pr.toRoute(), null);
});

test('personal-routes: повреждённые данные хранилища не ломают модуль', () => {
  const storage = memoryStorage();
  storage.set('personal-route', 'not-an-array');
  const pr = createPersonalRoutes({ state: fakeState(new Set(['x'])), bus: createEventBus(), storage });
  assert.equal(pr.count(), 0);
  storage.set('personal-route', [{ nodeId: 'x' }, { bad: 1 }, null, { nodeId: 42 }]);
  const pr2 = createPersonalRoutes({ state: fakeState(new Set(['x'])), bus: createEventBus(), storage });
  assert.equal(pr2.count(), 1);
  assert.equal(pr2.has('x'), true);
});
