#!/usr/bin/env node
/* Собирает лёгкие файлы ядра из магистральных данных:
 *   data/core/search-index.json  — индекс поиска (docs + postings), используется поиском в Worker
 *   data/core/trunk-bundles.json — агрегированные межмагистральные «пучки» (парные счётчики связей)
 *   data/core/stats.json         — сводка по магистралям (кол-во узлов/связей для обзора)
 *
 * Запуск: node history/tools/build-core-data.mjs
 * Данные читаются из history/data/**, пересборка детерминирована. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSearchIndex, serializeIndex } from '../core/search-engine.js';
import { eraContains } from '../core/history-engine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(here, '..', 'data');
const CORE = path.join(DATA, 'core');
const TRUNKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const meta = await readJson(path.join(DATA, 'meta.json'));

const nodes = [];
const relations = [];
const stats = {};
for (const t of TRUNKS) {
  const trunk = await readJson(path.join(DATA, 'trunks', `${t}.json`));
  const relDoc = await readJson(path.join(DATA, 'relations', `${t}.json`));
  stats[t] = { nodes: (trunk.nodes || []).length, relations: (relDoc.relations || []).length };
  for (const n of trunk.nodes || []) nodes.push(n);
  for (const r of relDoc.relations || []) relations.push(r);
}

/* --- поисковый индекс --- */
const index = buildSearchIndex(nodes);
const serialized = serializeIndex(index);
const nodeById = new Map(nodes.map((n) => [n.id, n]));
serialized.docs = serialized.docs.map((doc) => {
  const node = nodeById.get(doc.id);
  return { ...doc, eras: (meta.eras || []).filter((era) => eraContains(era, node.date)).map((era) => era.id),
    epistemicStatus: node.epistemicStatus, confidence: node.confidence };
});
await mkdir(CORE, { recursive: true });
await writeFile(path.join(CORE, 'search-index.json'), JSON.stringify(serialized), 'utf8');

/* --- межмагистральные пучки --- */
const trunkOf = new Map(nodes.map((n) => [n.id, n.trunk]));
const bundles = new Map();
for (const rel of relations) {
  const a = trunkOf.get(rel.from), b = trunkOf.get(rel.to);
  if (!a || !b || a === b) continue;
  const key = [a, b].sort().join('-');
  if (!bundles.has(key)) bundles.set(key, { a: [a, b].sort()[0], b: [a, b].sort()[1], count: 0, relations: [] });
  bundles.get(key).count++;
  bundles.get(key).relations.push(rel.id);
}
const bundlesDoc = {
  schema: 'YUGATNeoTIME.HistoryTrunkBundles/1.0',
  notice: 'Агрегированные межмагистральные связи: счётчик связей между магистралями (для обзорного вида). Детальные связи — в data/relations/*.json.',
  bundles: [...bundles.values()].sort((x, y) => y.count - x.count),
};
await writeFile(path.join(CORE, 'trunk-bundles.json'), JSON.stringify(bundlesDoc, null, 1), 'utf8');

/* --- статистика --- */
const statsDoc = {
  schema: 'YUGATNeoTIME.HistoryStats/1.0',
  generatedAt: new Date().toISOString().slice(0, 10),
  totals: { nodes: nodes.length, relations: relations.length },
  trunks: Object.fromEntries(TRUNKS.map((t) => {
    const m = meta.trunks.find((x) => x.id === t);
    return [t, { title: m?.title || t, ...stats[t] }];
  })),
};
await writeFile(path.join(CORE, 'stats.json'), JSON.stringify(statsDoc, null, 1), 'utf8');

console.log(`core data built: index docs=${serialized.docs.length}, postings=${Object.keys(serialized.postings).length}, bundles=${bundlesDoc.bundles.length}`);
