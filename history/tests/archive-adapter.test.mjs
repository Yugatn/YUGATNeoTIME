/* Тесты архивного адаптера: календарная запись архива нормализуется, помечается
 * «машинный перевод / не классифицировано» и НЕ попадает в граф и причинные связи. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ARCHIVE_NOTICE, parseArchiveYear, adaptArchiveEvent, searchArchive, createArchiveLoader,
} from '../core/archive-adapter.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.join(here, '..', '..');
const CAL = path.join(REPO, 'calendar', 'history');

test('archive: parseArchiveYear понимает форматы архива', () => {
  assert.deepEqual(parseArchiveYear('1903'), { year: 1903, precision: 'year' });
  assert.deepEqual(parseArchiveYear('0417-01-01'), { year: 417, precision: 'day' });
  assert.deepEqual(parseArchiveYear('1789-07'), { year: 1789, precision: 'month' });
  assert.equal(parseArchiveYear(''), null);
  assert.equal(parseArchiveYear(null), null);
  assert.equal(parseArchiveYear('неизвестно'), null);
});

test('archive: адаптация записи и обязательная пометка', () => {
  const r = adaptArchiveEvent(['1903', 'RU', 'Работа Циолковского', 'Описание.', 'https://example.org/x', 'technology'], '1900', 0);
  assert.equal(r.year, 1903);
  assert.equal(r.region, 'RU');
  assert.equal(r.category, 'technology');
  assert.equal(r.notice, ARCHIVE_NOTICE);
  assert.match(r.notice, /машинный перевод/i);
  assert.match(r.notice, /требуют проверки/i);
  assert.equal(r.archiveId, 'archive:1900:0');
  // у записи архива нет полей графа: id узла, типа связи, типизированных источников
  assert.equal('type' in r, false);
  assert.equal('epistemicStatus' in r, false);
});

test('archive: searchArchive ищет подстроку без учёта регистра и ё', () => {
  const recs = [
    adaptArchiveEvent(['1903', 'RU', 'Работа Циолковского', 'Реактивное движение', null, 'technology'], '1900', 0),
    adaptArchiveEvent(['1917', 'RU', 'Революция', 'События в Петрограде', null, 'politics'], '1900', 1),
  ];
  const r1 = searchArchive(recs, 'циолковск');
  assert.equal(r1.length, 1);
  assert.equal(r1[0].category, 'technology');
  assert.deepEqual(searchArchive(recs, 'а'), []); // слишком короткий запрос
  assert.equal(searchArchive(recs, 'Петроград').length, 1);
});

test('archive: загрузчик читает реальный файл архива через инъекцию fetch и не смешивается с графом', async () => {
  const fetchImpl = async (url) => {
    const file = decodeURIComponent(String(url).split('/').pop());
    try {
      const data = JSON.parse(await readFile(path.join(CAL, file), 'utf8'));
      return { ok: true, status: 200, json: async () => data };
    } catch { return { ok: false, status: 404, json: async () => null }; }
  };
  const loader = createArchiveLoader({ fetchImpl, base: 'file://archive/', centuries: ['early'], curatedUrl: null });
  const recs = await loader.loadCentury('early');
  assert.ok(recs.length > 100, 'в early.v1.json должно быть много записей');
  for (const r of recs.slice(0, 50)) {
    assert.ok(r.notice.includes('машинный перевод'));
    assert.ok(typeof r.title === 'string' && r.title.length > 0);
  }
  const found = await loader.search('Гонорий', { limit: 5 });
  assert.ok(Array.isArray(found));
  // архивный адаптер не импортирует графовые движки
  const src = await readFile(path.join(REPO, 'history', 'core', 'archive-adapter.js'), 'utf8');
  assert.equal(/graph-engine|relationship-engine|history-engine/.test(src), false);
});
