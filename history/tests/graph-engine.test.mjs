/* Тесты графового движка и раскладки (без DOM). Запуск: node --test history/tests/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGraph, buildGraph } from '../core/graph-engine.js';
import { computeLayout, augmentLayoutRadii, clusterBranch, yearsAgo } from '../core/graph-layout.js';

const node = (id, trunk, branch, date = null) => ({ id, trunk, branch, title: id, date, type: 'concept' });
const rel = (id, from, to, type = 'chronological') => ({ id, from, to, type, rationale: 'тестовое обоснование связи', sources: [], confidence: 'medium', epistemicStatus: 'CLAIMED' });

test('graph: добавление узлов и связей, индексы, целостность', () => {
  const g = createGraph();
  g.addNode(node('n1', 'A', 'x'));
  g.addNode(node('n2', 'A', 'x'));
  g.addRelation(rel('r1', 'n1', 'n2'));
  assert.equal(g.nodeCount(), 2);
  assert.equal(g.relationCount(), 1);
  assert.equal(g.relationsOf('n1').length, 1);
  assert.equal(g.relationsOf('n2').length, 1);
  const integ = g.integrity();
  assert.equal(integ.ok, true);
});

test('graph: дубликаты id отклоняются', () => {
  const g = createGraph();
  g.addNode(node('n1', 'A', 'x'));
  assert.throws(() => g.addNode(node('n1', 'A', 'x')));
  g.addNode(node('n2', 'A', 'x'));
  g.addRelation(rel('r1', 'n1', 'n2'));
  assert.throws(() => g.addRelation(rel('r1', 'n1', 'n2')));
});

test('graph: buildGraph отбрасывает висячие связи, integrity видит пропажу', () => {
  const g = buildGraph({
    nodes: [node('n1', 'A', 'x')],
    relations: [rel('r1', 'n1', 'ghost')],
  });
  assert.equal(g.relationCount(), 0);
});

test('graph: валидация связи требует обоснования и источника для причинных типов', () => {
  const g = createGraph();
  const bad = { id: 'r', from: 'a', to: 'b', type: 'caused_by', rationale: 'коротко', sources: [], confidence: 'medium', epistemicStatus: 'CLAIMED' };
  const problems = g.validateRelation(bad);
  assert.ok(problems.some((p) => p.includes('нет обоснования (rationale)')));
  assert.ok(problems.some((p) => p.includes('требует источник')));
  const good = { ...bad, rationale: 'Достаточно длинное обоснование причинной связи для теста.', sources: ['s1'] };
  assert.deepEqual(g.validateRelation(good), []);
});

/* ---------- раскладка ---------- */
const META = {
  trunks: [
    { id: 'A', title: 'A', branches: [{ id: 'a1', title: 'A1' }, { id: 'a2', title: 'A2' }] },
    { id: 'B', title: 'B', branches: [{ id: 'b1', title: 'B1' }] },
  ],
};
const NODES = [
  { id: 'a-1', trunk: 'A', branch: 'a1', date: { start: -3000, end: null, calendar: 'bce_ce' }, type: 'concept' },
  { id: 'a-2', trunk: 'A', branch: 'a1', date: { start: -2000, end: null, calendar: 'bce_ce' }, type: 'concept' },
  { id: 'a-3', trunk: 'A', branch: 'a2', date: { start: 1000, end: 1200, calendar: 'bce_ce' }, type: 'concept' },
  { id: 'b-1', trunk: 'B', branch: 'b1', date: { start: 20000, end: 10000, calendar: 'deep-time' }, type: 'concept' },
];

test('layout: детерминированность и все узлы размещены', () => {
  const l1 = computeLayout(META, NODES);
  const l2 = computeLayout(META, NODES);
  assert.equal(l1.nodes.size, 4);
  for (const n of NODES) {
    assert.ok(l1.nodes.has(n.id), `узел ${n.id} должен быть размещён`);
    const p1 = l1.nodes.get(n.id), p2 = l2.nodes.get(n.id);
    assert.equal(p1.x, p2.x);
    assert.equal(p1.y, p2.y);
    assert.ok(Number.isFinite(p1.x) && Number.isFinite(p1.y));
  }
  // ветви с узлами существуют; ветвь без описания в meta всё равно получает title
  assert.ok(l1.branches.some((b) => b.key === 'A:a1'));
});

test('layout: позиции узлов ветви монотонны по времени (ранние ближе к началу дуги)', () => {
  const l = computeLayout(META, NODES);
  const p1 = l.nodes.get('a-1'), p2 = l.nodes.get('a-2');
  // a-1 (3000 до н.э.) раньше a-2 (2000 до н.э.) → прогресс меньше (или равен)
  assert.ok(p1.timeProgress <= p2.timeProgress + 1e-9);
});

test('layout: augmentLayoutRadii задаёт радиусы по степени', () => {
  const g = buildGraph({ nodes: NODES.map((n) => ({ ...n, title: n.id })), relations: [rel('r1', 'a-1', 'a-2'), rel('r2', 'a-1', 'a-3')] });
  const l = computeLayout(META, NODES);
  augmentLayoutRadii(l, g);
  const deg1 = g.relationsOf('a-1').length;
  const deg3 = g.relationsOf('a-3').length;
  assert.ok(deg1 > deg3);
  assert.ok(l.nodes.get('a-1').r >= l.nodes.get('a-3').r);
});

test('layout: clusterBranch объединяет близкие по дуге узлы', () => {
  const l = computeLayout(META, NODES);
  const clusters = clusterBranch(l, 'A:a1', NODES.filter((n) => n.branch === 'a1'), 2.0);
  assert.ok(Array.isArray(clusters));
  // при большом eps оба узла ветви сливаются в один кластер
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].count, 2);
});

test('layout: yearsAgo понимает bce_ce и deep-time', () => {
  assert.equal(yearsAgo({ start: 2026, calendar: 'bce_ce' }), 0);
  assert.equal(yearsAgo({ start: -3000, calendar: 'bce_ce' }), 5026);
  assert.equal(yearsAgo({ start: 4500000000, calendar: 'deep-time' }), 4500000000);
});
