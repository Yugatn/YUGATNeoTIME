#!/usr/bin/env node
/* Валидатор данных модуля history/ — без внешних зависимостей.
 *
 * Проверяет:
 *   1) структуру JSON Schema (подмножество Draft 2020-12, используемое в schemas/*.json);
 *   2) целостность графа: дубликаты id, висячие связи, самоссылки;
 *   3) источники: каждый ref существует в реестре; реестр проходит схему source;
 *   4) связи: причинные типы требуют источник; неизвестный тип — предупреждение;
 *   5) маршруты: все ссылки ведут на реальные узлы;
 *   6) даты: календарь bce_ce не содержит года 0, интервалы согласованы.
 *
 * Запуск: node history/tools/validate-data.mjs [--json]
 * Выход: 0 — ok, 1 — есть ошибки. */
import { readFile } from 'node:fs/promises';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(here, '..', 'data');
const SCHEMAS = path.join(here, '..', 'schemas');

const TRUNKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
const KNOWN_TYPES = new Set(['historical_event', 'scientific_process', 'document', 'artifact', 'concept', 'technology', 'discovery', 'civilization', 'person', 'institution']);
const KNOWN_REL_TYPES = new Set(['chronological', 'caused_by', 'influenced_by', 'developed_from', 'independent_invention', 'transmitted_through', 'trade_contact', 'migration', 'conflict', 'cooperation', 'teacher_of', 'translated_from', 'adapted_from', 'contradicts', 'parallel_development', 'coexistence', 'hypothesis']);
const CAUSAL_TYPES = new Set(['caused_by', 'influenced_by', 'developed_from', 'transmitted_through', 'teacher_of', 'translated_from', 'adapted_from']);
const EPISTEMIC = new Set(['OBSERVED', 'DERIVED', 'CLAIMED', 'NOT_TESTED', 'CONFLICTED', 'RESIDUAL']);
const CONFIDENCE = new Set(['high', 'medium', 'low', 'unverified']);

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

async function json(p) { return JSON.parse(await readFile(p, 'utf8')); }

/* ---------- мини-валидатор JSON Schema (подмножество) ---------- */
function validateSchema(value, schema, root, at = '$') {
  const out = [];
  if (!schema || typeof schema !== 'object') return out;
  if (schema.$ref) {
    const ref = schema.$ref; // "#/$defs/date" или внешний файл (не разворачиваем — проверяем через allOf на месте)
    if (ref.startsWith('#/')) {
      const parts = ref.slice(2).split('/');
      let target = root;
      for (const part of parts) target = target?.[part];
      if (target) out.push(...validateSchema(value, target, root, at));
    }
    // внешние ссылки на другие файлы схем здесь не разворачиваются: соответствующие ограничения
    // проверяются отдельно (см. validateNode)
    return out;
  }
  if (schema.allOf) for (const sub of schema.allOf) out.push(...validateSchema(value, sub, root, at));
  if (schema.const !== undefined && value !== schema.const) out.push(`${at}: ожидалось const ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) out.push(`${at}: значение ${JSON.stringify(value)} не входит в enum`);
  if (schema.type) {
    const types = [].concat(schema.type);
    const ok = types.some((t) => typeOk(value, t));
    if (!ok) { out.push(`${at}: ожидался тип ${types.join('|')}, получено ${typeOf(value)}`); return out; }
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) out.push(`${at}: строка короче ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) out.push(`${at}: строка длиннее ${schema.maxLength}`);
    if (schema.pattern && !(new RegExp(schema.pattern).test(value))) out.push(`${at}: не соответствует шаблону ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) out.push(`${at}: меньше ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) out.push(`${at}: больше ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) out.push(`${at}: элементов меньше ${schema.minItems}`);
    if (schema.items) value.forEach((item, i) => out.push(...validateSchema(item, schema.items, root, `${at}[${i}]`)));
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const req of schema.required || []) if (!(req in value)) out.push(`${at}: нет обязательного поля "${req}"`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (k in props) out.push(...validateSchema(v, props[k], root, `${at}.${k}`));
      else if (schema.additionalProperties === false) out.push(`${at}: неразрешённое поле "${k}"`);
    }
  }
  return out;
}
function typeOf(v) { return v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v; }
function typeOk(v, t) {
  if (t === 'null') return v === null;
  if (t === 'array') return Array.isArray(v);
  if (t === 'integer') return Number.isInteger(v);
  if (t === 'number') return typeof v === 'number' && Number.isFinite(v);
  if (t === 'object') return v !== null && typeof v === 'object' && !Array.isArray(v);
  return typeof v === t;
}

/* ---------- загрузка ---------- */
const meta = await json(path.join(DATA, 'meta.json'));
const sourcesDoc = await json(path.join(DATA, 'sources.json'));
const routesDoc = await json(path.join(DATA, 'routes', 'routes.json'));
const eventSchema = await json(path.join(SCHEMAS, 'event.schema.json'));
const sourceSchema = await json(path.join(SCHEMAS, 'source.schema.json'));
const relSchema = await json(path.join(SCHEMAS, 'relationship.schema.json'));

/* ---------- источники ---------- */
const sourceIds = new Set();
for (const s of sourcesDoc.sources || []) {
  if (sourceIds.has(s.id)) err(`sources: дубликат id "${s.id}"`);
  sourceIds.add(s.id);
  const problems = validateSchema(s, sourceSchema, sourceSchema, `source:${s.id}`);
  for (const p of problems) err(p);
}

/* ---------- магистрали и узлы ---------- */
const nodes = new Map();
const trunkIds = new Set(meta.trunks.map((t) => t.id));
for (const t of TRUNKS) {
  if (!trunkIds.has(t)) err(`meta.json: нет описания магистрали ${t}`);
  const trunk = await json(path.join(DATA, 'trunks', `${t}.json`));
  const branchIds = new Set((meta.trunks.find((x) => x.id === t)?.branches || []).map((b) => b.id));
  for (const node of trunk.nodes || []) {
    if (nodes.has(node.id)) err(`trunk ${t}: дубликат id узла "${node.id}"`);
    nodes.set(node.id, node);
    const problems = validateSchema(node, eventSchema, eventSchema, `node:${node.id}`);
    for (const p of problems) err(p);
    if (node.trunk !== t) err(`node:${node.id}: trunk=${node.trunk}, но лежит в файле ${t}`);
    if (!branchIds.has(node.branch)) warn(`node:${node.id}: ветвь "${node.branch}" не описана в meta.json (будет показана по данным)`);
    for (const s of node.sources || []) if (!sourceIds.has(s)) err(`node:${node.id}: источник "${s}" отсутствует в реестре`);
    if (!EPISTEMIC.has(node.epistemicStatus)) err(`node:${node.id}: неизвестный epistemicStatus`);
    if (!CONFIDENCE.has(node.confidence)) err(`node:${node.id}: неизвестная confidence`);
    if (node.date) {
      const d = node.date;
      if (d.calendar === 'bce_ce') {
        if (d.start === 0 || d.end === 0) err(`node:${node.id}: год 0 не существует в исторической хронологии (bce_ce)`);
        if (d.end !== null && d.end !== undefined && d.end < d.start) err(`node:${node.id}: end < start в bce_ce (ожидается start <= end)`);
      }
      if (d.calendar === 'deep-time') {
        if (d.start < 0) err(`node:${node.id}: deep-time start должен быть положительным числом лет назад`);
        if (d.end !== null && d.end !== undefined && d.end > d.start) err(`node:${node.id}: end > start в deep-time (глубже = больше лет)`);
      }
    }
  }
}

/* ---------- связи ---------- */
const relIds = new Set();
let relCount = 0;
for (const t of TRUNKS) {
  const doc = await json(path.join(DATA, 'relations', `${t}.json`));
  for (const rel of doc.relations || []) {
    relCount++;
    if (relIds.has(rel.id)) err(`relations ${t}: дубликат id "${rel.id}"`);
    relIds.add(rel.id);
    const problems = validateSchema(rel, relSchema, relSchema, `rel:${rel.id}`);
    for (const p of problems) err(p);
    if (!nodes.has(rel.from)) err(`rel:${rel.id}: from "${rel.from}" не найден`);
    if (!nodes.has(rel.to)) err(`rel:${rel.id}: to "${rel.to}" не найден`);
    if (rel.from === rel.to) err(`rel:${rel.id}: связь узла с собой`);
    if (!KNOWN_REL_TYPES.has(rel.type)) warn(`rel:${rel.id}: неизвестный тип "${rel.type}" (будет семейство unknown)`);
    if (CAUSAL_TYPES.has(rel.type) && (!rel.sources || rel.sources.length === 0)) err(`rel:${rel.id}: причинный тип ${rel.type} требует источника`);
    for (const s of rel.sources || []) if (!sourceIds.has(s)) err(`rel:${rel.id}: источник "${s}" отсутствует в реестре`);
    if (!EPISTEMIC.has(rel.epistemicStatus)) err(`rel:${rel.id}: неизвестный epistemicStatus`);
    if (!CONFIDENCE.has(rel.confidence)) err(`rel:${rel.id}: неизвестная confidence`);
    if (['low', 'unverified'].includes(rel.confidence) && !rel.alternatives?.length && CAUSAL_TYPES.has(rel.type)) {
      warn(`rel:${rel.id}: слабая причинная связь без alternatives (рекомендуется оговорка)`);
    }
  }
}

/* ---------- маршруты ---------- */
for (const route of routesDoc.routes || []) {
  if (!route.nodeIds?.length) err(`route:${route.id}: пустой маршрут`);
  for (const id of route.nodeIds || []) if (!nodes.has(id)) err(`route:${route.id}: узел "${id}" не найден`);
}

/* ---------- итог ---------- */
const report = {
  ok: errors.length === 0,
  counts: { nodes: nodes.size, relations: relCount, sources: sourceIds.size, trunks: TRUNKS.length, routes: (routesDoc.routes || []).length },
  errors: errors.slice(0, 200),
  warnings: warnings.slice(0, 200),
};
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`history data: ${report.counts.nodes} nodes, ${report.counts.relations} relations, ${report.counts.sources} sources, ${report.counts.trunks} trunks, ${report.counts.routes} routes`);
  if (warnings.length) console.log(`WARNINGS (${warnings.length}):\n  ` + warnings.slice(0, 40).join('\n  '));
  if (errors.length) { console.log(`ERRORS (${errors.length}):\n  ` + errors.slice(0, 60).join('\n  ')); process.exit(1); }
  console.log('PASS: history data validation (структурная проверка не заменяет историческую экспертизу)');
}
process.exit(errors.length ? 1 : 0);
