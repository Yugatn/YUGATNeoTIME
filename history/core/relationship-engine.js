/* Движок связей: реестр типов, классификация по семействам, выборки и обходы.
 *
 * Направление связи: from — источник/происхождение, to — цель/результат.
 * Семантика читается как «to <тип> from»: to influenced_by from — «to испытало влияние from».
 * Новый тип добавляется в RELATION_TYPES (или остаётся неизвестным — тогда попадёт в
 * семейство unknown и не сломает существующие связи). */

import { astroYear, midpoint } from './chronology-engine.js';

export const RELATION_TYPES = Object.freeze({
  // Хронологическая последовательность (не причинность!)
  chronological:       { family: 'order',      label: 'хронологически ранее',           forward: 'предшествует',        backward: 'следует за',            directional: true,  causal: false, requiresSource: false },
  // Причинные и развивающие
  caused_by:           { family: 'causal',     label: 'вызвано',                         forward: 'стало причиной',      backward: 'вызвано',               directional: true,  causal: true,  requiresSource: true },
  influenced_by:       { family: 'causal',     label: 'испытало влияние',                forward: 'повлияло на',         backward: 'испытало влияние',      directional: true,  causal: true,  requiresSource: true },
  developed_from:      { family: 'causal',     label: 'развилось из',                    forward: 'дало развитие',       backward: 'развилось из',          directional: true,  causal: true,  requiresSource: true },
  transmitted_through: { family: 'contact',    label: 'передано через',                  forward: 'послужило каналом',   backward: 'передано через',        directional: true,  causal: true,  requiresSource: true },
  adapted_from:        { family: 'causal',     label: 'адаптировано из',                 forward: 'адаптировано в',      backward: 'адаптировано из',       directional: true,  causal: true,  requiresSource: true },
  translated_from:     { family: 'contact',    label: 'переведено с',                    forward: 'переведено на',       backward: 'переведено с',          directional: true,  causal: true,  requiresSource: true },
  teacher_of:          { family: 'causal',     label: 'ученик / преемник',               forward: 'учитель',             backward: 'ученик',                directional: true,  causal: true,  requiresSource: true },
  // Параллельное и независимое
  independent_invention:{ family: 'parallel',  label: 'независимое изобретение',         forward: 'независимо изобретено также', backward: 'независимо изобретено также', directional: false, causal: false, requiresSource: false, symmetric: true },
  parallel_development:{ family: 'parallel',   label: 'параллельное развитие',           forward: 'параллельно',         backward: 'параллельно',           directional: false, causal: false, requiresSource: false, symmetric: true },
  // Контакты и конфликты
  trade_contact:       { family: 'contact',    label: 'торговый контакт',                forward: 'торговый контакт',    backward: 'торговый контакт',      directional: false, causal: false, requiresSource: false, symmetric: true },
  migration:           { family: 'contact',    label: 'миграция',                        forward: 'миграция',            backward: 'миграция',              directional: true,  causal: false, requiresSource: false },
  cooperation:         { family: 'contact',    label: 'сотрудничество',                   forward: 'сотрудничество',      backward: 'сотрудничество',        directional: false, causal: false, requiresSource: false, symmetric: true },
  conflict:            { family: 'conflict',   label: 'конфликт',                         forward: 'конфликт',            backward: 'конфликт',              directional: false, causal: false, requiresSource: false, symmetric: true },
  // Спорное
  contradicts:         { family: 'dispute',    label: 'противоречит',                     forward: 'противоречит',        backward: 'противоречит',          directional: false, causal: false, requiresSource: false, symmetric: true },
  hypothesis:          { family: 'hypothesis', label: 'гипотеза',                         forward: 'гипотеза о связи',    backward: 'гипотеза о связи',      directional: false, causal: false, requiresSource: false, symmetric: true },
});

export function relationInfo(type) {
  return RELATION_TYPES[type] || { family: 'unknown', label: type || 'неизвестный тип', forward: type || 'связь', backward: type || 'связь', directional: true, causal: false, requiresSource: false };
}

export function relationLabel(type, direction = 'in') {
  const info = relationInfo(type); // direction 'in' — читаем от to к from (для карточки узла)
  return direction === 'in' ? info.label : info.forward;
}

export function relationTypesByFamily() {
  const groups = new Map();
  for (const [type, info] of Object.entries(RELATION_TYPES)) {
    if (!groups.has(info.family)) groups.set(info.family, []);
    groups.get(info.family).push(type);
  }
  return groups;
}

/* Индекс связей: по узлу -> исходящие/входящие. */
export function buildRelationIndex(relations) {
  const outgoing = new Map();
  const incoming = new Map();
  const byId = new Map();
  for (const rel of relations) {
    byId.set(rel.id, rel);
    if (!outgoing.has(rel.from)) outgoing.set(rel.from, []);
    outgoing.get(rel.from).push(rel);
    if (!incoming.has(rel.to)) incoming.set(rel.to, []);
    incoming.get(rel.to).push(rel);
  }
  return { outgoing, incoming, byId };
}

export function relationsOfNode(index, nodeId) {
  return [...(index.incoming.get(nodeId) || []), ...(index.outgoing.get(nodeId) || [])];
}

/* Классификация связи «относительно узла»: возвращает {rel, otherId, dir, label, info}. */
export function describeRelation(rel, nodeId) {
  const dir = rel.to === nodeId ? 'in' : 'out';
  const otherId = dir === 'in' ? rel.from : rel.to;
  const info = relationInfo(rel.type);
  const label = dir === 'in' ? info.label : info.forward;
  return { rel, otherId, dir, label, info };
}

/* Слабая ли связь (для визуального стиля и оговорок). */
export function isWeakRelation(rel) {
  const info = relationInfo(rel.type);
  return info.family === 'hypothesis' || info.family === 'dispute' || info.family === 'parallel'
    || rel.confidence === 'low' || rel.confidence === 'unverified'
    || rel.epistemicStatus === 'NOT_TESTED' || rel.epistemicStatus === 'RESIDUAL'
    || rel.epistemicStatus === 'CONFLICTED';
}

/* --- Обходы графа (без DOM, с защитой от циклов) --- */

/* «Происхождение»: обратный обход от узла по связям, входящим в узел
 * (т.е. связи, где узел — to: «вызвано», «испытало влияние», «развилось из» ...).
 * Возвращает уровни: [{depth, id, via}] где via — связь, по которой пришли. */
export function originWalk(index, nodeId, { maxDepth = 6, includeOrder = false, limit = 400 } = {}) {
  return typedWalk(index, nodeId, 'backward', { maxDepth, includeOrder, limit });
}

/* «Последствия»: прямой обход по исходящим связям (узел — from). */
export function consequenceWalk(index, nodeId, { maxDepth = 6, includeOrder = false, limit = 400 } = {}) {
  return typedWalk(index, nodeId, 'forward', { maxDepth, includeOrder, limit });
}

function typedWalk(index, startId, direction, { maxDepth, includeOrder, limit }) {
  const seen = new Map([[startId, -1]]);
  const levels = [];
  let queue = [{ id: startId, depth: 0 }];
  let visited = 0;
  while (queue.length && visited < limit) {
    const next = [];
    for (const item of queue) {
      if (item.depth >= maxDepth) continue;
      const rels = direction === 'backward'
        ? (index.incoming.get(item.id) || [])
        : (index.outgoing.get(item.id) || []);
      for (const rel of rels) {
        const info = relationInfo(rel.type);
        if (!includeOrder && info.family === 'order') continue; // хронология сама по себе не происхождение
        if (info.family === 'dispute' || info.family === 'structure') continue;
        const other = direction === 'backward' ? rel.from : rel.to;
        if (seen.has(other)) continue;
        seen.set(other, item.depth + 1);
        levels.push({ depth: item.depth + 1, id: other, via: rel });
        next.push({ id: other, depth: item.depth + 1 });
        visited++;
        if (visited >= limit) break;
      }
      if (visited >= limit) break;
    }
    queue = next;
  }
  return levels;
}

/* «Вся цепочка»: все предпосылки (originWalk) + сам объект; разрывы фиксируются там,
 * где у предпосылки нет входящих причинных связей. Возвращает {nodes, edges, gaps}. */
export function chainWalk(index, nodeId, { maxDepth = 6, limit = 300 } = {}) {
  const origin = originWalk(index, nodeId, { maxDepth, limit });
  const ids = new Set([nodeId, ...origin.map((x) => x.id)]);
  const edges = [];
  for (const level of origin) edges.push(level.via);
  // рёбра между самими предпосылками (чтобы маршрут был связным)
  for (const id of ids) {
    for (const rel of index.outgoing.get(id) || []) {
      if (ids.has(rel.to) && !edges.includes(rel)) edges.push(rel);
    }
  }
  const gaps = [];
  for (const level of origin) {
    const incoming = (index.incoming.get(level.id) || []).filter((r) => {
      const f = relationInfo(r.type).family;
      return f === 'causal' || f === 'contact';
    });
    if (incoming.length === 0) gaps.push(level.id);
  }
  return { nodes: [...ids], edges, gaps, root: nodeId };
}

/* «Параллельные процессы»: объекты того же временного окна в других ветвях/регионах. */
export function parallelProcesses(nodes, node, halfWidthYears, { excludeSameBranch = true, limit = 60 } = {}) {
  const origin = node.date;
  if (!origin) return [];
  const w = parallelWindowFor(origin, halfWidthYears);
  if (!w) return [];
  const mid = origin.calendar === 'deep-time' ? -(midpoint(origin)) : midpoint(origin);
  const out = [];
  for (const other of nodes) {
    if (other.id === node.id) continue;
    if (!other.date || other.date.calendar !== w.calendar) continue;
    if (excludeSameBranch && other.branch === node.branch) continue;
    const m = other.date.calendar === 'deep-time' ? -(midpoint(other.date)) : midpoint(other.date);
    if (m === null || m < w.from || m > w.to) continue;
    out.push({ node: other, distance: Math.abs(m - mid) });
  }
  out.sort((a, b) => a.distance - b.distance || a.node.id.localeCompare(b.node.id));
  return out.slice(0, limit);
}

function parallelWindowFor(date, halfWidthYears) {
  if (date.calendar === 'deep-time') {
    const m = -(midpoint(date));
    return { calendar: 'deep-time', from: m - halfWidthYears, to: m + halfWidthYears };
  }
  const m = midpoint(date);
  if (m === null) return null;
  return { calendar: 'bce_ce', from: m - halfWidthYears, to: m + halfWidthYears };
}

/* Группировка связей узла для карточки: входящие/исходящие по семействам. */
export function groupedRelations(index, nodeId) {
  const items = relationsOfNode(index, nodeId).map((rel) => describeRelation(rel, nodeId));
  const groups = new Map();
  for (const item of items) {
    const family = item.info.family;
    if (!groups.has(family)) groups.set(family, []);
    groups.get(family).push(item);
  }
  return groups;
}

export { astroYear };
