"use strict";
// Аудит шкал: порядковые (ordinal), интервальные (interval) и номинальные (nominal) шкалы.
// Психогеометрия Деллингер — ранжирование 5 фигур: проценты по рангам недопустимы,
// результат должен быть порядком предпочтений (1–5 место). roundShares100() корректна
// только для интервальных шкал.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function extractFn(src, name) {
  // Вытаскиваем самодостаточную функцию roundShares100/rank из inline-скрипта страницы.
  const start = src.indexOf("function " + name);
  assert.ok(start !== -1, name + " найдена в файле");
  let depth = 0, i = src.indexOf("{", start);
  for (let k = i; k < src.length; k++) {
    if (src[k] === "{") depth++;
    else if (src[k] === "}") { depth--; if (depth === 0) return src.slice(start, k + 1); }
  }
  throw new Error(name + ": brace mismatch");
}

// Извлечём shapes/ids/validOrder/rank из inline-скрипта психогеометрии и построим результат.
function psychogeometryRank(order) {
  const src = read("psychology/psychogeometry/index.html");
  const a = src.indexOf("const shapes=[");
  assert.ok(a !== -1, "shapes найден");
  const b = src.indexOf("const ids=shapes.map(s=>s.id);");
  assert.ok(b !== -1, "ids найден");
  const chunk = src.slice(a, b) + "const ids=shapes.map(s=>s.id);\n" + extractFn(src, "validOrder") + "\n" + extractFn(src, "rank") + "\nglobalThis.__rank = rank;";
  const sandbox = { globalThis: null };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(chunk, sandbox);
  return sandbox.__rank(order);
}

test("психогеометрия: результат — ранги 1–5, без share/percent/intensity", () => {
  const order = ["circle", "square", "triangle", "zigzag", "rectangle"];
  const r = psychogeometryRank(order);
  assert.equal(r.length, 5, "пять фигур");
  assert.deepEqual(r.map(s => s.rank), [1, 2, 3, 4, 5], "ранги идут от 1-го до 5-го места по порядку");
  assert.deepEqual(r.map(s => s.id), order, "порядок фигур соответствует вводу");
  for (const s of r) {
    assert.ok(!("share" in s), "нет поля share");
    assert.ok(!("percent" in s), "нет поля percent");
    assert.ok(!("intensity" in s), "нет поля intensity");
    assert.equal(typeof s.rank, "number", "ранг — число");
  }
  // Ненаправленный порядок и неполный ввод отвергаются
  assert.equal(psychogeometryRank(["circle", "circle"]), null, "дубли фигур — нет результата");
  assert.equal(psychogeometryRank(["circle", "square", "triangle"]), null, "нет всех 5 фигур — нет результата");
});

test("психогеометрия: визуализация и экспорт привязаны к рангу, текст без процентов", () => {
  const src = read("psychology/psychogeometry/index.html");
  // Радиус сектора = 26 * (6 - rank): 1 место — 5 делений, 5 место — 1 деление
  assert.match(src, /let n=6-result\.find\(q=>q\.id===s\.id\)\.rank;/, "радиус сектора — функция ранга");
  assert.match(src, /26\*n/, "радиус пропорционален рангу");
  assert.match(src, /26\*\(6-result\.find\(q=>q\.id===s\.id\)\.rank\)/, "радиус петель — функция ранга");
  assert.match(src, /R\*\(6-q\.rank\)\/5/, "радиус в экспорте PNG — функция ранга");
  // Экспорт TXT и результат: ранг, не процент
  assert.match(src, /s\.rank\+'\. '\+s\.name/, "TXT-экспорт выводит ранг");
  assert.match(src, /n\.textContent=s\.rank\+' место'/, "список результата подписан «N место»");
  // В тексте результата нет формулировок «доля»/«выраженность в %»
  const resultSection = src.slice(src.indexOf('<section id="result"'));
  assert.ok(!/доля/i.test(resultSection), "в блоке результата нет слова «доля»");
  assert.ok(!/выраженность в/i.test(resultSection), "в блоке результата нет «выраженность в %»");
  assert.match(resultSection, /порядок предпочтений/, "описание результата — порядок предпочтений");
  assert.match(resultSection, /ранг/, "описание упоминает ранг");
  // Негативные формулировки («не проценты») допустимы
});

test("психогеометрия и Деллингер не вызывают roundShares100 из engine", () => {
  for (const rel of ["psychology/psychogeometry/index.html", "dellinger/index.html", "psychology/luscher-color/index.html"]) {
    const src = read(rel);
    assert.ok(!/roundShares100/.test(src), rel + " не использует roundShares100 (ранговые шкалы)");
    assert.ok(!/computeResult\(/.test(src), rel + " не использует engine.computeResult");
  }
});

test("engine interval: доли суммируются в 100 % с учётом округления", () => {
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  const cfg = {
    slug: "interval-probe",
    scales: [
      { id: "a", name: "A", short: "A", color: "#f00", desc: "", tip: "" },
      { id: "b", name: "B", short: "B", color: "#0f0", desc: "", tip: "" },
      { id: "c", name: "C", short: "C", color: "#00f", desc: "", tip: "" }
    ],
    items: [
      { s: "a" }, { s: "a" }, { s: "a" }, { s: "a" },
      { s: "b" }, { s: "b" }, { s: "b" }, { s: "b" },
      { s: "c" }, { s: "c" }, { s: "c" }, { s: "c" }
    ]
  };
  const res = engine.computeResult(cfg, [5, 4, 3, 2, 5, 5, 4, 4, 2, 2, 1, 1]);
  assert.equal(res.scaleType, "interval", "тип шкалы по умолчанию — interval");
  const sum = engine.sumShares(res.scales);
  assert.ok(Math.abs(sum - 100) <= 0.05, "сумма долей равна 100 %: " + sum);
  // Интенсивности: A=63, B=88, C=13 → ранг B=1, A=2, C=3; доля B≈53.7 %
  assert.deepEqual(res.scales.map(s => s.rank), [2, 1, 3], "ранги по интенсивности шкал");
  assert.equal(res.topId, "b", "ведущая ось — B");
  assert.equal(res.scales[1].share, 53.7, "доля ведущей оси ~53.7 %");
});

test("engine interval: пропуски (Остаток) не обнуляют шкалу и не искажают итог", () => {
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  const cfg = {
    slug: "unk-probe",
    scales: [{ id: "a", name: "A", short: "A", color: "#f00", desc: "", tip: "" }],
    items: new Array(10).fill(null).map(() => ({ s: "a" }))
  };
  const res = engine.computeResult(cfg, [5, 4, 3, 2, 5, 4, 0, 0, 0, 0]);
  assert.equal(res.dataQuality, "partial", "пропуски помечены частичным качеством данных");
  assert.equal(res.unkCount, 4, "считаются пропущенные пункты");
  assert.equal(res.scales[0].answered, 6, "в шкалу попадают только отвеченные пункты");
  assert.equal(res.scales[0].unk, 4, "в шкале зафиксирован Остаток");
  // Интенсивность считается только по отвеченным: (23-6)/(4*6) = 70.83 -> 71
  assert.equal(res.scales[0].intensity, 71, "пропуски не обнуляют и не снижают интенсивность");
  assert.ok(Math.abs(engine.sumShares(res.scales) - 100) <= 0.05, "доли всё ещё в сумме 100 %");
  // Всё в Остатке — шкала не оценена, итог null
  const none = engine.computeResult(cfg, new Array(10).fill(0));
  assert.equal(none.scales[0].intensity, null, "всё в Остатке — интенсивность null, не 0");
  assert.equal(none.overallPct, null, "итоговый процент null при полном Остатке");
  assert.equal(none.dataQuality, "none");
});

test("engine ordinal: roundShares100 отключена, вывод — только ранги", () => {
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  const cfg = {
    slug: "ordinal-probe",
    scaleType: "ordinal",
    scales: [
      { id: "a", name: "A", short: "A", color: "#f00", desc: "", tip: "" },
      { id: "b", name: "B", short: "B", color: "#0f0", desc: "", tip: "" },
      { id: "c", name: "C", short: "C", color: "#00f", desc: "", tip: "" }
    ],
    items: [
      { s: "a" }, { s: "a" }, { s: "a" },
      { s: "b" }, { s: "b" }, { s: "b" },
      { s: "c" }, { s: "c" }, { s: "c" }
    ]
  };
  const res = engine.computeResult(cfg, [5, 5, 4, 3, 3, 3, 2, 2, 1]);
  assert.equal(res.scaleType, "ordinal");
  assert.deepEqual(res.scales.map(s => s.rank), [1, 2, 3], "ранги по интенсивности шкал");
  for (const s of res.scales) {
    assert.equal(s.share, null, "доля на порядковой шкале — null");
    assert.equal(s.shareDeprecated, true, "поле share помечено deprecated");
    assert.equal(s.intensity, null, "интенсивность в % на порядковой шкале — null");
  }
  assert.equal(res.overallPct, null, "общий процент на порядковой шкале не определён");
  assert.equal(res.topShare, null, "topShare — null");
  assert.equal(res.topRank, 1, "ранг ведущей оси доступен");
  assert.match(res.band, /Порядок предпочтений/, "баннер результата — порядок, не процент");
  assert.equal(engine.sumShares(res.scales), 0, "суммарная доля на ordinal — 0 (процентов нет)");
});

test("engine nominal: проценты только как доля ответов", () => {
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  const cfg = {
    slug: "nominal-probe",
    scaleType: "nominal",
    scales: [
      { id: "a", name: "A", short: "A", color: "#f00", desc: "", tip: "" },
      { id: "b", name: "B", short: "B", color: "#0f0", desc: "", tip: "" }
    ],
    items: [{ s: "a" }, { s: "a" }, { s: "b" }, { s: "b" }]
  };
  const res = engine.computeResult(cfg, [4, 4, 2, 2]);
  assert.equal(res.scaleType, "nominal");
  assert.ok(Math.abs(engine.sumShares(res.scales) - 100) <= 0.05, "доля ответов в сумме 100 %");
  // Интенсивности: A=(8-2)/(4*2)=75, B=(4-2)/(4*2)=25 → доли 75/25
  assert.equal(res.scales[0].share, 75, "доля ответов по интенсивности");
  assert.equal(res.scales[1].share, 25, "доля ответов по интенсивности");
});

test("engine: некорректный scaleType игнорируется (обратная совместимость interval)", () => {
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  const cfg = {
    slug: "compat-probe",
    scaleType: "weird",
    scales: [{ id: "a", name: "A", short: "A", color: "#f00", desc: "", tip: "" }],
    items: [{ s: "a" }, { s: "a" }]
  };
  const res = engine.computeResult(cfg, [5, 5]);
  assert.equal(res.scaleType, "interval", "неизвестный тип шкалы -> interval по умолчанию");
  assert.equal(typeof res.scales[0].share, "number", "доля сохраняется");
  assert.equal(engine.normalizeScaleType({ scaleType: "ordinal" }), "ordinal");
  assert.deepEqual(engine.SCALE_TYPES, ["ordinal", "interval", "nominal"]);
});

test("Герчиков и Белова: локальный roundShares100 даёт сумму 100 %", () => {
  for (const rel of ["psychology/gerchikov-modern/index.html", "psychology/belov-modern/index.html"]) {
    const src = read(rel);
    const fn = extractFn(src, "roundShares100");
    const sandbox = { globalThis: null, Math };
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fn + "\nglobalThis.__shares = roundShares100;", sandbox);
    const shares = sandbox.__shares([33.3, 33.3, 33.4]);
    const sum = shares.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 100) <= 0.05, rel + ": сумма долей 100 %, получилось " + sum);
    // Пропуски (Остаток) не попадают в сумму шкалы — считаем только отвеченные
    assert.match(src, /unk\++/, rel + ": пункты в Остатке фиксируются отдельно");
  }
});

test("engine mount: для ordinal рендерер показывает ранги, а не проценты", () => {
  const src = read("assets/psy-engine.js");
  assert.match(src, /function renderRankList/, "есть рендер списка рангов");
  assert.match(src, /id="rankList"/, "список рангов в шаблоне результата");
  assert.match(src, /Порядок предпочтений/, "заголовок результата для ordinal");
  assert.match(src, /if \(ordinal\) \{\s*\/\/ Порядковая шкала: круг \(100 %\)/, "круг и радар отключаются для ordinal");
  assert.match(src, /s\.rank \+ " место"/, "KPI показывает «N место»");
  assert.match(src, /Порядок предпочтений: " \+ ranked/, "формула результата — порядок, не доли");
  assert.match(src, /rows = lastResult\.scaleType === "ordinal"/, "CSV-экспорт для ordinal — ранги");
});

test("реестр: scale_type зафиксирован для ранговых и интервальных методик", () => {
  const registry = JSON.parse(read("data/tools-registry.json"));
  const byId = Object.fromEntries(registry.tools.map(t => [t.id, t]));
  assert.equal(byId.psychogeometry.scale_type, "ordinal", "психогеометрия — ordinal");
  assert.equal(byId.dellinger.scale_type, "ordinal", "Деллингер — ordinal");
  assert.equal(byId["luscher-color"].scale_type, "ordinal", "Люшер — ordinal");
  assert.equal(byId["moreno-sociometry"].scale_type, "nominal", "социометрия Морено — nominal (доля выборов)");
  assert.equal(byId["gerchikov-modern"].scale_type, "interval", "Герчиков — interval");
  assert.equal(byId["belov-modern"].scale_type, "interval", "Белова — interval");
});
