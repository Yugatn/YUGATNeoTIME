/* Тесты движка связей: реестр типов (15 + hypothesis), обходы, параллельные процессы. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RELATION_TYPES, relationInfo, relationLabel, relationTypesByFamily,
  buildRelationIndex, relationsOfNode, describeRelation, isWeakRelation,
  originWalk, consequenceWalk, chainWalk, parallelProcesses, groupedRelations,
} from '../core/relationship-engine.js';

const NEEDED_15 = [
  'chronological', 'caused_by', 'influenced_by', 'developed_from', 'independent_invention',
  'transmitted_through', 'trade_contact', 'migration', 'conflict', 'cooperation',
  'teacher_of', 'translated_from', 'adapted_from', 'contradicts', 'parallel_development',
];

test('relationships: все 15 требуемых типов присутствуют', () => {
  for (const t of NEEDED_15) assert.ok(RELATION_TYPES[t], `тип ${t} должен быть в реестре`);
  assert.ok(RELATION_TYPES.hypothesis, 'гипотеза — дополнительный тип для слабых связей');
  assert.equal(Object.keys(RELATION_TYPES).length >= 16, true);
});

test('relationships: причинные типы требуют источник, хронология — нет', () => {
  assert.equal(relationInfo('caused_by').requiresSource, true);
  assert.equal(relationInfo('influenced_by').requiresSource, true);
  assert.equal(relationInfo('teacher_of').requiresSource, true);
  assert.equal(relationInfo('translated_from').requiresSource, true);
  assert.equal(relationInfo('chronological').requiresSource, false);
  assert.equal(relationInfo('chronological').causal, false);
  assert.equal(relationInfo('unknown_type').family, 'unknown');
});

test('relationships: семейства и метки направлений', () => {
  assert.equal(relationInfo('caused_by').label, 'вызвано');
  assert.equal(relationInfo('caused_by').forward, 'стало причиной');
  assert.equal(relationInfo('parallel_development').symmetric, true);
  const byFam = relationTypesByFamily();
  assert.ok(byFam.get('causal').includes('caused_by'));
  assert.ok(byFam.get('contact').includes('trade_contact'));
  assert.equal(relationLabel('caused_by', 'in'), 'вызвано');
  assert.equal(relationLabel('caused_by', 'out'), 'стало причиной');
});

/* --- тестовый граф: A -caused_by-> B <-influenced_by- C, B -chronological-> D, C -parallel_development-> D --- */
const RELS = [
  { id: 'r1', from: 'A', to: 'B', type: 'caused_by', rationale: 'A вызвало B (тест)', sources: ['s'], confidence: 'high', epistemicStatus: 'CLAIMED' },
  { id: 'r2', from: 'C', to: 'B', type: 'influenced_by', rationale: 'C повлияло на B (тест)', sources: ['s'], confidence: 'medium', epistemicStatus: 'CLAIMED' },
  { id: 'r3', from: 'B', to: 'D', type: 'chronological', rationale: 'B раньше D', sources: [], confidence: 'medium', epistemicStatus: 'CLAIMED' },
  { id: 'r4', from: 'C', to: 'D', type: 'parallel_development', rationale: 'C и D параллельны', sources: [], confidence: 'low', epistemicStatus: 'NOT_TESTED' },
];
const index = buildRelationIndex(RELS);

test('relationships: индексы входящий/исходящий и описание относительно узла', () => {
  assert.equal(relationsOfNode(index, 'B').length, 3); // 2 входящих + 1 исходящая
  assert.equal(index.incoming.get('B').length, 2);
  assert.equal(index.outgoing.get('B').length, 1);
  const d = describeRelation(RELS[0], 'B');
  assert.equal(d.dir, 'in');
  assert.equal(d.otherId, 'A');
  assert.equal(d.label, 'вызвано');
  const d2 = describeRelation(RELS[0], 'A');
  assert.equal(d2.dir, 'out');
  assert.equal(d2.otherId, 'B');
  assert.equal(d2.label, 'стало причиной');
});

test('relationships: слабые связи распознаются', () => {
  assert.equal(isWeakRelation(RELS[0]), false);
  assert.equal(isWeakRelation(RELS[3]), true); // parallel + низкая уверенность
  assert.equal(isWeakRelation({ type: 'chronological', confidence: 'low', epistemicStatus: 'CLAIMED' }), true);
});

test('relationships: originWalk идёт по входящим причинным связям, игнорируя порядок', () => {
  const origin = originWalk(index, 'B');
  const ids = origin.map((x) => x.id).sort();
  assert.deepEqual(ids, ['A', 'C']);
  // хронологическая связь B→D не делает D «происхождением» B
  assert.equal(origin.some((x) => x.id === 'D'), false);
});

test('relationships: consequenceWalk идёт по исходящим, chronological не является последствием', () => {
  const res = consequenceWalk(index, 'A');
  assert.deepEqual(res.map((x) => x.id), ['B']);
  // из B по r3 (chronological) не идём, если includeOrder=false
  const fromB = consequenceWalk(index, 'B');
  assert.equal(fromB.length, 0);
  const withOrder = consequenceWalk(index, 'B', { includeOrder: true });
  assert.deepEqual(withOrder.map((x) => x.id), ['D']);
});

test('relationships: обходы защищены от циклов', () => {
  const cyc = buildRelationIndex([
    { id: 'c1', from: 'X', to: 'Y', type: 'caused_by', sources: [], confidence: 'medium', epistemicStatus: 'CLAIMED', rationale: 'т' },
    { id: 'c2', from: 'Y', to: 'X', type: 'caused_by', sources: [], confidence: 'medium', epistemicStatus: 'CLAIMED', rationale: 'т' },
  ]);
  const origin = originWalk(cyc, 'X');
  assert.deepEqual(origin.map((x) => x.id), ['Y']);
  assert.equal(origin[0].via.id, 'c2');
});

test('relationships: chainWalk возвращает узлы, рёбра и честные разрывы', () => {
  const res = chainWalk(index, 'B');
  assert.ok(res.nodes.includes('B'));
  assert.ok(res.nodes.includes('A') && res.nodes.includes('C'));
  assert.ok(Array.isArray(res.edges));
  // A и C не имеют входящих причинных связей → это разрывы (начала цепочек)
  assert.ok(res.gaps.includes('A'));
  assert.ok(res.gaps.includes('C'));
  assert.equal(res.gaps.includes('B'), false);
});

test('relationships: parallelProcesses — совпадение по времени, не по связи', () => {
  const nodes = [
    { id: 'x', branch: 'b1', date: { start: 1400, end: 1500, calendar: 'bce_ce' } },
    { id: 'y', branch: 'b2', date: { start: 1450, end: 1460, calendar: 'bce_ce' } },
    { id: 'same-branch', branch: 'b1', date: { start: 1450, end: 1460, calendar: 'bce_ce' } },
    { id: 'far', branch: 'b3', date: { start: -3000, calendar: 'bce_ce' } },
    { id: 'deep', branch: 'b4', date: { start: 40000000, calendar: 'deep-time' } },
  ];
  const res = parallelProcesses(nodes, nodes[0], 60);
  assert.deepEqual(res.map((x) => x.node.id), ['y']);
});

test('relationships: groupedRelations группирует по семействам', () => {
  const groups = groupedRelations(index, 'B');
  assert.ok(groups.get('causal').length === 2);
  assert.ok(groups.get('order').length === 1);
});
