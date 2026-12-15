/* Раскладка нейронной сети. Детерминированная, без физической симуляции.
 *
 * Геометрия: магистрали — кольцо вокруг центра. У каждой магистрали свой временной сектор:
 * время течёт по дуге от «старого» к «новому» (прогресс 0..1). Ветви — параллельные дуги
 * внутри сектора (радиальные дорожки). Узлы — на дуге своей ветви по дате + стабильный
 * детерминированный джиттер, чтобы близкие по времени узлы не сливались.
 *
 * Время переводится в «годы назад» (yearsAgo): deep-time — как есть; bce_ce — 2026 - год.
 * Для глубоких магистралей (A, B, C) шкала логарифмическая, для исторических — линейная.
 * Это только геометрия: доказательные шкалы дат при этом не смешиваются. */

import { midpoint } from './chronology-engine.js';

export const REFERENCE_YEAR = 2026;

export function yearsAgo(date) {
  if (!date) return null;
  if (date.calendar === 'deep-time') {
    const m = -midpoint(date); // midpoint deep-time = -yearsAgo
    return Number.isFinite(m) ? m : null;
  }
  const m = midpoint(date);
  return m === null ? null : REFERENCE_YEAR - m;
}

export function stableHash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

/* Временная ось магистрали: {scale, minYa, maxYa}. */
export function trunkTimeAxis(trunk, nodes) {
  let minYa = Infinity, maxYa = -Infinity;
  for (const node of nodes) {
    const ya = yearsAgo(node.date);
    if (ya === null) continue;
    minYa = Math.min(minYa, ya);
    maxYa = Math.max(maxYa, ya);
  }
  if (!Number.isFinite(minYa)) { minYa = 0; maxYa = 1; }
  if (minYa === maxYa) { minYa += 1; maxYa = Math.max(0, maxYa - 1); }
  const scale = trunk.time?.scale || (['A', 'B', 'C'].includes(trunk.id) ? 'log' : 'linear');
  if (trunk.time?.oldest !== undefined) minYa = Math.max(minYa, trunk.time.oldest);
  if (trunk.time?.newest !== undefined) maxYa = Math.min(maxYa, trunk.time.newest);
  return { scale, minYa, maxYa };
}

/* Прогресс времени 0..1 (0 — старое, 1 — новое). */
export function timeProgress(date, axis) {
  const ya = yearsAgo(date);
  if (ya === null || !axis) return 0.5;
  const { scale, minYa, maxYa } = axis;
  if (scale === 'log') {
    const lo = Math.log10(Math.max(0, minYa) + 1);
    const hi = Math.log10(Math.max(0, maxYa) + 1);
    if (hi === lo) return 0.5;
    // 0 — самое старое (maxYa), 1 — самое новое (minYa)
    return clamp01((hi - Math.log10(Math.max(0, ya) + 1)) / (hi - lo));
  }
  const span = maxYa - minYa;
  if (span === 0) return 0.5;
  return clamp01((maxYa - ya) / span);
}

/* Полная раскладка. meta: {trunks:[{id,title,color?,time?}], branches?} ; nodes: array. */
export function computeLayout(meta, nodes, options = {}) {
  const cfg = options.config || {};
  const L = {
    trunkRing: cfg.trunkRing ?? 1000,
    branchRing: cfg.branchRing ?? 250,
    nodeSpread: cfg.nodeSpread ?? 78,
    nodeSpacing: cfg.nodeSpacing ?? 34,
    nodeBaseRadius: cfg.nodeBaseRadius ?? 9,
    nodeMaxRadius: cfg.nodeMaxRadius ?? 22,
    clusterRadius: cfg.clusterRadius ?? 46,
  };

  const trunks = meta.trunks || [];
  const trunkById = new Map(trunks.map((t) => [t.id, t]));
  const nodesByTrunk = new Map(trunks.map((t) => [t.id, []]));
  for (const node of nodes) {
    if (nodesByTrunk.has(node.trunk)) nodesByTrunk.get(node.trunk).push(node);
  }

  const result = { trunks: [], branches: [], nodes: new Map(), axes: new Map() };

  // Секторы магистралей на кольце
  const sector = (Math.PI * 2 / Math.max(trunks.length, 1)) * 0.8;
  trunks.forEach((trunk, ti) => {
    const centerAngle = -Math.PI / 2 + (Math.PI * 2 * ti) / trunks.length;
    const angleStart = centerAngle - sector / 2;
    const angleEnd = centerAngle + sector / 2;
    const nodesOfTrunk = nodesByTrunk.get(trunk.id) || [];
    const axis = trunkTimeAxis(trunk, nodesOfTrunk);
    result.axes.set(trunk.id, axis);

    result.trunks.push({
      id: trunk.id, title: trunk.title, subtitle: trunk.subtitle || '',
      color: trunk.color || null,
      angleStart, angleEnd, centerAngle, midAngle: centerAngle,
      radius: L.trunkRing, nodeCount: nodesOfTrunk.length,
    });

    // Ветви магистрали
    const branchIds = [];
    const branchMeta = new Map();
    for (const b of trunk.branches || []) { branchIds.push(b.id); branchMeta.set(b.id, b); }
    for (const node of nodesOfTrunk) {
      if (!branchMeta.has(node.branch)) {
        branchMeta.set(node.branch, { id: node.branch, title: node.branch });
        branchIds.push(node.branch);
      }
    }
    const nB = Math.max(branchIds.length, 1);
    const laneWidth = Math.min(L.nodeSpread, L.branchRing / nB);
    branchIds.forEach((branchId, bi) => {
      const bNodes = nodesOfTrunk.filter((n) => n.branch === branchId);
      const meta2 = branchMeta.get(branchId) || {};
      let pMin = 1, pMax = 0;
      if (bNodes.length) {
        for (const node of bNodes) {
          const p = timeProgress(node.date, axis);
          pMin = Math.min(pMin, p); pMax = Math.max(pMax, p);
        }
      } else { pMin = 0; pMax = 1; }
      if (pMax - pMin < 0.035) { const mid = (pMin + pMax) / 2; pMin = Math.max(0, mid - 0.0175); pMax = Math.min(1, mid + 0.0175); }
      const radius = L.trunkRing + (bi - (nB - 1) / 2) * laneWidth;
      const branch = {
        key: `${trunk.id}:${branchId}`,
        id: branchId, trunkId: trunk.id,
        title: meta2.title || branchId,
        subtitle: meta2.subtitle || '',
        laneIndex: bi, lanes: nB, radius, laneWidth,
        angleStart: angleStart + pMin * (angleEnd - angleStart),
        angleEnd: angleStart + pMax * (angleEnd - angleStart),
        nodeCount: bNodes.length,
      };
      result.branches.push(branch);

      // Узлы ветви
      const n = bNodes.length;
      const spread = Math.min(24, 58 / Math.sqrt(Math.max(n, 1)) + 6);
      const angleSpan = branch.angleEnd - branch.angleStart;
      bNodes.forEach((node, ni) => {
        const p = timeProgress(node.date, axis);
        const angle = angleStart + p * (angleEnd - angleStart);
        const h = stableHash(node.id);
        const jitterAngle = ((h % 1000) / 1000 - 0.5) * Math.min(angleSpan * 0.9, 0.035);
        const jitterR = (((h >> 10) % 1000) / 1000 - 0.5) * Math.min(spread, laneWidth * 0.55);
        const radius = branch.radius + jitterR;
        const a = angle + jitterAngle;
        result.nodes.set(node.id, {
          id: node.id, x: Math.cos(a) * radius, y: Math.sin(a) * radius,
          angle: a, radius,
          trunkId: trunk.id, branchId, branchKey: branch.key,
          r: L.nodeBaseRadius,
          timeProgress: p,
        });
      });
    });
  });

  // Радиусы узлов: по числу связей (рисуются после загрузки связей через augmentLayoutRadii)
  result.bounds = {
    minX: -L.trunkRing - L.branchRing - 120, maxX: L.trunkRing + L.branchRing + 120,
    minY: -L.trunkRing - L.branchRing - 120, maxY: L.trunkRing + L.branchRing + 120,
  };
  result.config = L;
  return result;
}

/* Радиусы узлов зависят от степени (числа связей) — вызывается после сборки графа. */
export function augmentLayoutRadii(layout, graph) {
  const L = layout.config;
  let maxDegree = 1;
  for (const node of graph.allNodes()) {
    maxDegree = Math.max(maxDegree, graph.relationsOf(node.id).length);
  }
  for (const node of graph.allNodes()) {
    const pos = layout.nodes.get(node.id);
    if (!pos) continue;
    const degree = graph.relationsOf(node.id).length;
    pos.degree = degree;
    pos.r = L.nodeBaseRadius + (L.nodeMaxRadius - L.nodeBaseRadius) * Math.sqrt(degree / maxDegree);
    pos.r = Math.max(L.nodeBaseRadius, Math.min(L.nodeMaxRadius, pos.r));
  }
  return layout;
}

/* Кластеризация для отдалённого масштаба: узлы ветви, близкие по дуге (< eps), объединяются.
 * Возвращает [{key, trunkId, branchKey, x, y, radius, count, ids}] — используется, когда
 * ветвь раскрыта, но масштаб слишком мал для отдельных узлов. */
export function clusterBranch(layout, branchKey, nodes, eps = 0.05) {
  const items = [];
  for (const node of nodes) {
    const pos = layout.nodes.get(node.id);
    if (pos && pos.branchKey === branchKey) items.push(pos);
  }
  items.sort((a, b) => a.angle - b.angle);
  const clusters = [];
  for (const pos of items) {
    const last = clusters[clusters.length - 1];
    if (last && Math.abs(pos.angle - last.minAngle) < eps) {
      last.ids.push(pos.id); last.items.push(pos);
      last.minAngle = Math.min(last.minAngle, pos.angle);
      last.sumX += pos.x; last.sumY += pos.y;
    } else {
      clusters.push({ ids: [pos.id], items: [pos], minAngle: pos.angle, sumX: pos.x, sumY: pos.y });
    }
  }
  return clusters
    .filter((c) => c.ids.length > 1)
    .map((c, i) => ({
      key: `${branchKey}#cluster-${i}`,
      branchKey,
      trunkId: c.items[0].trunkId,
      x: c.sumX / c.items.length, y: c.sumY / c.items.length,
      radius: layout.config.clusterRadius * (0.75 + 0.25 * Math.min(c.ids.length, 8) / 8),
      count: c.ids.length, ids: c.ids,
    }));
}
