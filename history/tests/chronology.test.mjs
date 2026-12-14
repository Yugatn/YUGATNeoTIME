/* Тесты хронологического движка: календари, интервалы, альтернативные датировки. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  astroYear, span, parseYearInput, formatHistoricalYear, formatDeepTimeYears,
  overlapsWindow, midpoint, duration, yearsBetween, dateDisplay, dateAlternatives,
  precisionLabel, axisYearSpan, compareDates, parallelWindow, dateInWindow, CALENDARS,
} from '../core/chronology-engine.js';

test('chronology: bce_ce год 0 не существует, знак = эра', () => {
  assert.equal(astroYear({ start: -1, calendar: 'bce_ce' }), -1);
  assert.equal(astroYear({ start: 1, calendar: 'bce_ce' }), 1);
  assert.equal(astroYear({ start: 0, calendar: 'bce_ce' }), 0); // движок не падает; запрет года 0 проверяет валидатор данных
  assert.equal(formatHistoricalYear(-3500), '3500 до н. э.');
  assert.equal(formatHistoricalYear(2026), '2026 н. э.');
});

test('chronology: deep-time не сравнивается с bce_ce в astroYear', () => {
  assert.equal(astroYear({ start: 13800000000, calendar: 'deep-time' }), null);
  assert.equal(span({ start: 13800000000, calendar: 'deep-time' }), null);
  assert.equal(compareDates({ start: 100, calendar: 'bce_ce' }, { start: 100, calendar: 'deep-time' }), null);
});

test('chronology: axisYearSpan — единая упорядоченная ось для геометрии', () => {
  assert.deepEqual(axisYearSpan({ start: -3500, end: -3000, calendar: 'bce_ce' }), [-3500, -3000]);
  assert.deepEqual(axisYearSpan({ start: 5000000000, calendar: 'deep-time' }), [-5000000000, -5000000000]);
  assert.deepEqual(axisYearSpan({ start: 500, end: 100, calendar: 'bce_ce' }), [100, 500]); // порядок нормализуется
  assert.equal(axisYearSpan(null), null);
});

test('chronology: интервалы, середина, длительность', () => {
  const d = { start: -100, end: 50, calendar: 'bce_ce', precision: 'range' };
  assert.deepEqual(span(d), [-100, 50]);
  assert.equal(midpoint(d), -25);
  assert.equal(duration(d), 150);
  assert.equal(yearsBetween({ start: 100, calendar: 'bce_ce' }, { start: -100, calendar: 'bce_ce' }), 200);
});

test('chronology: parseYearInput: до н.э. отрицательно, н.э. положительно', () => {
  assert.equal(parseYearInput('3500', 'bce'), -3500);
  assert.equal(parseYearInput('1000', 'ce'), 1000);
  assert.equal(parseYearInput('0', 'ce'), null);
  assert.equal(parseYearInput('abc'), null);
});

test('chronology: окна и параллельные процессы', () => {
  const date = { start: 1450, end: 1500, calendar: 'bce_ce', midpoint: null };
  assert.equal(overlapsWindow(date, 1400, 1460), true);
  assert.equal(overlapsWindow(date, 1501, 1600), false);
  assert.equal(overlapsWindow({ start: 4500000000, calendar: 'deep-time' }, -4000, 2026), false); // разные шкалы
  const w = parallelWindow(date, 25);
  assert.equal(w.calendar, 'bce_ce');
  assert.equal(dateInWindow(date, w), true);
  assert.equal(dateInWindow({ start: 1450, calendar: 'deep-time' }, w), false);
});

test('chronology: отображение и альтернативные датировки', () => {
  assert.equal(dateDisplay({ start: -500, end: -400, calendar: 'bce_ce' }), '500 до н. э. — 400 до н. э.');
  assert.equal(dateDisplay({ start: -100, calendar: 'bce_ce', display: 'ок. 100 до н. э.' }), 'ок. 100 до н. э.');
  assert.match(dateDisplay({ start: 4500000000, calendar: 'deep-time' }), /млрд|млн|лет/);
  const alts = dateAlternatives({ start: 1, calendar: 'bce_ce', alternatives: ['IV–III вв. до н. э.'], originalText: 'ок. 300 г.' });
  assert.ok(alts.some((a) => a.includes('IV–III')));
  assert.ok(alts.some((a) => a.includes('в источнике')));
  assert.equal(precisionLabel('century'), 'до века');
  assert.equal(precisionLabel('disputed'), 'disputed');
  assert.deepEqual(CALENDARS, ['bce_ce', 'deep-time']);
});
