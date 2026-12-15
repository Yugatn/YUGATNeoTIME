/* Статическая проверка архитектурных правил независимости (без запуска браузера):
 *   1) core/** не знает о DOM (не использует document/window/HTMLElement);
 *   2) в core/** и components/** нет захардкоженных исторических данных (id узлов, названий эпох);
 *   3) исторические данные живут только в data/*.json;
 *   4) relationship-engine не импортирует рендерер и наоборот. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');

async function jsFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await jsFiles(p));
    else if (entry.name.endsWith('.js')) out.push(p);
  }
  return out;
}

test('independence: core/** не использует DOM API', async () => {
  const files = await jsFiles(path.join(ROOT, 'core'));
  assert.ok(files.length >= 9);
  const banned = [/\bdocument\b/, /\bwindow\b/, /\bHTMLElement\b/, /\blocalStorage\b/];
  for (const file of files) {
    const src = await readFile(file, 'utf8');
    // убираем комментарии, чтобы не ловить слова в пояснениях
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const rx of banned) {
      assert.equal(rx.test(code), false, `${path.basename(file)}: не должен использовать ${rx}`);
    }
  }
});

test('independence: в core/** и components/** нет захардкоженных исторических названий', async () => {
  const files = [...await jsFiles(path.join(ROOT, 'core')), ...await jsFiles(path.join(ROOT, 'components')), ...await jsFiles(path.join(ROOT, 'assets'))];
  const historical = ['Шумер', 'Месопотам', 'Римская империя', 'Гутенберг', 'Наполеон', 'Хаммурапи', 'Аристотел', 'Клинопис', 'Возрождени', 'Кант', 'Ницше', 'Колумб'];
  for (const file of files) {
    const src = await readFile(file, 'utf8');
    for (const word of historical) {
      assert.equal(src.includes(word), false, `${path.relative(ROOT, file)}: найдено историческое название «${word}» — данные должны быть только в JSON`);
    }
  }
});

test('independence: в JS-коде нет id узлов данных (вида d-*, i-*, e-*)', async () => {
  const files = [...await jsFiles(path.join(ROOT, 'core')), ...await jsFiles(path.join(ROOT, 'components')), ...await jsFiles(path.join(ROOT, 'assets'))];
  const idRx = /['"`]([a-i])-(?:[a-z]+-){1,}[a-z-]+['"`]/g;
  for (const file of files) {
    const src = await readFile(file, 'utf8');
    const matches = [...src.matchAll(idRx)].map((m) => m[0]);
    // допустимые исключения: не исторические id (например 'graph-rel-…' не подходит под [a-i]-…-…; проверим вручную)
    for (const m of matches) {
      assert.fail(`${path.relative(ROOT, file)}: похоже на id данных ${m} — id должны приходить из JSON`);
    }
  }
});

test('independence: рендерер и поиск не импортируют друг друга; поиск не зависит от DOM-компонентов', async () => {
  const renderer = await readFile(path.join(ROOT, 'components', 'neural-network', 'network-renderer.js'), 'utf8');
  assert.equal(/search-engine|search\.js|information-panel/.test(renderer), false, 'рендерер не должен зависеть от поиска/панели');
  const search = await readFile(path.join(ROOT, 'components', 'search', 'search.js'), 'utf8');
  assert.equal(/network-renderer|graph-layout/.test(search), false, 'поиск не должен зависеть от рендерера');
  const searchEngine = await readFile(path.join(ROOT, 'core', 'search-engine.js'), 'utf8');
  assert.equal(/network-renderer|graph-state/.test(searchEngine), false);
  const chrono = await readFile(path.join(ROOT, 'core', 'chronology-engine.js'), 'utf8');
  assert.equal(/graph-|renderer|canvas/i.test(chrono), false, 'хронология не зависит от GUI/графа');
});

test('independence: исторические данные существуют только как JSON в data/', async () => {
  const dataDir = path.join(ROOT, 'data');
  const trunks = await readdir(path.join(dataDir, 'trunks'));
  assert.equal(trunks.filter((f) => f.endsWith('.json')).length, 9);
  const rels = await readdir(path.join(dataDir, 'relations'));
  assert.equal(rels.filter((f) => f.endsWith('.json')).length, 9);
  const meta = JSON.parse(await readFile(path.join(dataDir, 'meta.json'), 'utf8'));
  assert.equal(meta.trunks.length, 9);
  // в index.html нет встроенных данных (никаких больших <script type="application/json">)
  const html = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(/application\/json|ld\+json/.test(html), false, 'index.html не должен содержать встроенных данных');
});
