"use strict";
// Реестр инструментов (data/tools-registry.json) — единый источник правды.
// Тест следит, чтобы меню, каталог и файлы на диске не разъезжались с реестром.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname, "..");

const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "data/tools-registry.json"), "utf8"));
const menu = require(path.join(ROOT, "assets/psy-menu.js"));

function exists(rel) {
  const clean = rel.split("?")[0];
  if (clean === "") return fs.existsSync(path.join(ROOT, "index.html"));
  const target = clean.endsWith("/") ? path.join(ROOT, clean, "index.html") : path.join(ROOT, clean);
  return fs.existsSync(target);
}

test("data/tools-registry.json: схема, уникальность путей и наличие файлов на диске", () => {
  assert.equal(registry.schema, "psy-tools-registry-v1");
  assert.ok(Array.isArray(registry.tools) && registry.tools.length >= 120, "реестр содержит все инструменты");

  const seen = new Set();
  for (const t of registry.tools) {
    assert.ok(t.id && t.path_clean, `запись ${JSON.stringify(t).slice(0, 80)} имеет id и path_clean`);
    assert.ok(!seen.has(t.path_clean), `дубликат пути в реестре: ${t.path_clean}`);
    seen.add(t.path_clean);
    assert.ok(exists(t.path_clean), `файл из реестра существует: ${t.path_clean}`);
    assert.ok(t.new_section && t.new_section_title, `${t.id} привязан к разделу`);
  }

  const sections = new Set(registry.tools.map(t => t.new_section_title));
  assert.equal(sections.size, 7, "реестр покрывает 7 содержательных разделов (плюс «Главная» в меню)");
  for (const s of ["Психология", "Развитие навыков", "Тренажёры", "Колёса баланса", "Исследовательская лаборатория", "Личный кабинет", "Академия"]) {
    assert.ok(sections.has(s), `в реестре есть раздел «${s}»`);
  }
});

test("реестр ↔ меню: каждый пункт меню есть в реестре и наоборот", () => {
  const menuPaths = new Set();
  for (const sec of menu.MENU_SECTIONS) {
    for (const it of sec.items) {
      if (it.group) continue;
      menuPaths.add(it.path.split("?")[0]);
    }
  }
  const regPaths = new Set(registry.tools.map(t => t.path_clean));

  for (const p of menuPaths) {
    if (p === "" || p === "psychology/") continue; // входные точки раздела «Главная»
    assert.ok(regPaths.has(p), `пункт меню ${p} описан в реестре`);
  }
  for (const p of regPaths) {
    assert.ok(menuPaths.has(p), `инструмент реестра ${p} доступен в меню`);
  }
});

test("реестр ↔ ключи localStorage: ключи перенесены без потерь", () => {
  const withKeys = registry.tools.filter(t => (t.menu_keys || []).length > 0);
  assert.ok(withKeys.length >= 90, "ключи localStorage перенесены почти для всех анкет");
  for (const t of withKeys) {
    assert.ok(t.menu_keys.every(k => typeof k === "string" && k.length > 2), `${t.id}: ключи — непустые строки`);
  }
  const psyKeys = registry.tools.filter(t => t.new_section_title === "Психология" && (t.menu_keys || []).length);
  assert.ok(psyKeys.length >= 30, "психологические анкеты имеют ключи истории");
});

test("реестр: подразделы психологии покрывают все 81 инструмент раздела", () => {
  const psy = registry.tools.filter(t => t.new_section_title === "Психология");
  assert.equal(psy.length, 81, "в разделе «Психология» 81 инструмент");
  const groups = {};
  for (const t of psy) {
    assert.ok(t.new_subsection, `${t.id} имеет подраздел`);
    groups[t.new_subsection] = (groups[t.new_subsection] || 0) + 1;
  }
  assert.equal(Object.keys(groups).length, 8, "8 подразделов психологии");
  const total = Object.values(groups).reduce((a, b) => a + b, 0);
  assert.equal(total, 81, "все инструменты разложены по подразделам");
});
