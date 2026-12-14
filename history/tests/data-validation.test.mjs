/* Тесты данных: валидатор, целостность, покрытие магистралей, источники, маршруты. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileP = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
const DATA = path.join(ROOT, 'data');
const TRUNKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
const json = async (p) => JSON.parse(await readFile(p, 'utf8'));

test('data: валидатор проходит без ошибок', async () => {
  const { stdout } = await execFileP(process.execPath, [path.join(ROOT, 'tools', 'validate-data.mjs'), '--json']);
  const report = JSON.parse(stdout);
  assert.equal(report.ok, true, `ошибки валидатора: ${report.errors?.slice(0, 5).join('; ')}`);
  assert.equal(report.errors.length, 0);
  assert.ok(report.counts.nodes >= 150, 'ожидается не менее 150 узлов в стартовой базе');
  assert.ok(report.counts.relations >= 150);
  assert.ok(report.counts.sources >= 200);
});

test('data: все 9 магистралей существуют, непусты и соответствуют meta.json', async () => {
  const meta = await json(path.join(DATA, 'meta.json'));
  assert.deepEqual(meta.trunks.map((t) => t.id), TRUNKS);
  for (const id of TRUNKS) {
    const trunk = await json(path.join(DATA, 'trunks', `${id}.json`));
    assert.equal(trunk.id, id);
    assert.ok(trunk.nodes.length > 0, `магистраль ${id} пуста`);
    for (const n of trunk.nodes) {
      assert.equal(n.trunk, id);
      assert.ok(n.title && n.summary, `узел ${n.id} без заголовка/сводки`);
      assert.ok(['OBSERVED', 'DERIVED', 'CLAIMED', 'NOT_TESTED', 'CONFLICTED', 'RESIDUAL'].includes(n.epistemicStatus), `статус ${n.id}`);
      assert.ok(n.sources.length > 0, `узел ${n.id} без источников`);
    }
  }
});

test('data: у каждой магистрали есть связи; суммы совпадают с файлами relations', async () => {
  let totalNodes = 0, totalRels = 0;
  for (const id of TRUNKS) {
    const trunk = await json(path.join(DATA, 'trunks', `${id}.json`));
    const rel = await json(path.join(DATA, 'relations', `${id}.json`));
    totalNodes += trunk.nodes.length;
    totalRels += rel.relations.length;
    assert.ok(rel.relations.length > 0, `нет связей в ${id}`);
    assert.equal(rel.trunk, id);
  }
  assert.ok(totalNodes >= 150 && totalRels >= 150);
});

test('data: все id уникальны, связи не висят и не ссылаются на себя', async () => {
  const ids = new Set();
  const rels = [];
  for (const id of TRUNKS) {
    const trunk = await json(path.join(DATA, 'trunks', `${id}.json`));
    for (const n of trunk.nodes) { assert.equal(ids.has(n.id), false, `дубликат ${n.id}`); ids.add(n.id); }
    rels.push(...(await json(path.join(DATA, 'relations', `${id}.json`))).relations);
  }
  const relIds = new Set();
  for (const r of rels) {
    assert.equal(relIds.has(r.id), false, `дубликат связи ${r.id}`);
    relIds.add(r.id);
    assert.ok(ids.has(r.from), `from ${r.from} не найден`);
    assert.ok(ids.has(r.to), `to ${r.to} не найден`);
    assert.notEqual(r.from, r.to, `самоссылка ${r.id}`);
    assert.ok(r.rationale.length >= 15, `короткое обоснование ${r.id}`);
  }
});

test('data: источники — каждый ref существует в реестре, URL абсолютные https', async () => {
  const sources = await json(path.join(DATA, 'sources.json'));
  const byId = new Map(sources.sources.map((s) => [s.id, s]));
  for (const s of sources.sources) {
    assert.match(s.url, /^https:\/\//, `url источника ${s.id}`);
    assert.ok(s.limits && s.limits.length > 5, `источник ${s.id} без указания ограничений`);
  }
  for (const id of TRUNKS) {
    const trunk = await json(path.join(DATA, 'trunks', `${id}.json`));
    for (const n of trunk.nodes) for (const sid of n.sources) assert.ok(byId.has(sid), `узел ${n.id}: источник ${sid} отсутствует`);
    for (const r of (await json(path.join(DATA, 'relations', `${id}.json`))).relations) {
      for (const sid of r.sources) assert.ok(byId.has(sid), `связь ${r.id}: источник ${sid} отсутствует`);
    }
  }
});

test('data: даты — календарь, отсутствие года 0, согласованность интервалов', async () => {
  for (const id of TRUNKS) {
    for (const n of (await json(path.join(DATA, 'trunks', `${id}.json`))).nodes) {
      const d = n.date;
      assert.ok(d && ['bce_ce', 'deep-time'].includes(d.calendar), `${n.id}: календарь`);
      assert.ok(typeof d.start === 'number' && Number.isFinite(d.start), `${n.id}: start`);
      assert.ok(d.display && d.display.length > 0, `${n.id}: display`);
      if (d.calendar === 'bce_ce') {
        assert.notEqual(d.start, 0, `${n.id}: год 0 не существует`);
        if (d.end !== null && d.end !== undefined) assert.ok(d.end >= d.start, `${n.id}: end < start`);
      } else {
        assert.ok(d.start >= 0, `${n.id}: deep-time start >= 0`);
        if (d.end !== null && d.end !== undefined) assert.ok(d.end <= d.start, `${n.id}: end > start (глубже = больше)`);
      }
    }
  }
});

test('data: маршруты ссылаются только на реальные узлы', async () => {
  const ids = new Set();
  for (const id of TRUNKS) for (const n of (await json(path.join(DATA, 'trunks', `${id}.json`))).nodes) ids.add(n.id);
  const routes = await json(path.join(DATA, 'routes', 'routes.json'));
  assert.ok(routes.routes.length >= 5);
  for (const r of routes.routes) {
    assert.ok(r.nodeIds.length >= 4, `маршрут ${r.id} слишком короткий`);
    for (const id of r.nodeIds) assert.ok(ids.has(id), `маршрут ${r.id}: узел ${id} не найден`);
  }
});

test('data: поисковый индекс в data/core синхронизирован с данными', async () => {
  const idx = await json(path.join(DATA, 'core', 'search-index.json'));
  const ids = new Set();
  for (const id of TRUNKS) for (const n of (await json(path.join(DATA, 'trunks', `${id}.json`))).nodes) ids.add(n.id);
  assert.equal(idx.docs.length, ids.size, 'docs в search-index.json должны совпадать с числом узлов');
  for (const d of idx.docs) assert.ok(ids.has(d.id), `индекс содержит несуществующий id ${d.id}`);
  const stats = await json(path.join(DATA, 'core', 'stats.json'));
  assert.equal(stats.totals.nodes, ids.size);
});
