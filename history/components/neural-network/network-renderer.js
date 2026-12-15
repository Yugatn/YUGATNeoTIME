/* Рендерер нейронной карты (Canvas 2D).
 *
 * Не содержит исторических данных: получает модель (граф), раскладку и состояние.
 * Режимы:
 *   overview — магистрали-пучки на кольце, ганглии, межмагистральные пучки;
 *   branch   — раскрытая магистраль: ветви-дуги с подписями, узлы (или кластеры при отдалении);
 *   detail   — выбран узел: его связи и соседи подсвечены, остальное приглушено;
 *   focus    — подсветка происхождения/последствий/цепочки/параллельных процессов.
 *
 * Камера: world → screen = (world - cam) * zoom + center. */

import { CONFIG } from '../../assets/js/config.js';
import { drawNode, shapeOf } from './node-renderer.js';
import { drawEdge, drawEdgeLabel, drawTrunkBundle, drawBranchArc, styleForRelation, bezierControl } from './edge-renderer.js';
import { drawCluster, hexToRgba } from './cluster-renderer.js';
import { clusterBranch } from '../../core/graph-layout.js';
import { relationInfo } from '../../core/relationship-engine.js';

const TYPES_WITH_SMALL_DOT = new Set(['historical_event', 'scientific_process', 'concept', 'discovery', 'technology', 'document', 'artifact', 'institution', 'person', 'civilization']);

export function createNetworkRenderer({ canvas, state, bus, reducedMotion = false }) {
  const ctx = canvas.getContext('2d');
  let model = null;      // подставляется через setData (ленивая загрузка магистралей)
  let layout = null;
  let fitted = false;
  const cam = { x: 0, y: 0, zoom: CONFIG.view.initialZoom };
  let W = 0, H = 0, dpr = 1;
  let hover = null;           // {type, id}
  let raf = null;
  let anim = null;            // {from, to, start, ms}
  let destroyed = false;
  let showEdgesAlways = false;
  let labelDensity = 'auto';  // auto | all | none
  const view = { clusters: new Map(), hitNodes: [], hitTrunks: [], hitBranches: [], hitClusters: [], hitEdges: [] };
  /* Локальные смещения узлов (перетаскивание): не меняют раскладку и данные; сбрасываются кнопкой. */
  const offsets = new Map();
  function posOf(id) {
    const p = layout?.nodes.get(id);
    if (!p) return null;
    const o = offsets.get(id);
    return o ? { ...p, x: p.x + o.dx, y: p.y + o.dy } : p;
  }

  /* ---------- геометрия ---------- */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = Math.max(1, rect.width); H = Math.max(1, rect.height);
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    invalidate();
  }
  function worldToScreen(wx, wy) { return [(wx - cam.x) * cam.zoom + W / 2, (wy - cam.y) * cam.zoom + H / 2]; }
  function screenToWorld(sx, sy) { return [(sx - W / 2) / cam.zoom + cam.x, (sy - H / 2) / cam.zoom + cam.y]; }

  function trunkColor(trunkId) {
    const t = model.trunks.find((x) => x.id === trunkId);
    return t?.color || CONFIG.colors.trunk[trunkId] || '#34d399';
  }

  /* Все узлы магистрали (по данным модели). */
  function trunkNodes(trunkId) { return model.graph.nodesByTrunk(trunkId); }

  /* ---------- вспомогательные выборки состояния ---------- */
  function isNodeVisible(node) {
    const s = state.snapshot;
    // При фильтре часть узлов скрывается
    const f = s.filter;
    if (f.trunks?.length && !f.trunks.includes(node.trunk)) return false;
    if (f.types?.length && !f.types.includes(node.type)) return false;
    if (f.statuses?.length && !f.statuses.includes(node.epistemicStatus)) return false;
    if (f.regions?.length) {
      const regs = node.region || [];
      if (!f.regions.some((r) => regs.includes(r) || regs.includes('global'))) return false;
    }
    if (f.eras?.length) {
      const nodeEras = model.erasOf ? model.erasOf(node) : [];
      if (nodeEras.length && !f.eras.some((e) => nodeEras.includes(e))) return false;
    }
    // окно времени по шкале bce_ce (глубокое время в окно не попадает)
    const wFrom = state.windowFrom, wTo = state.windowTo;
    if (wFrom !== null && wFrom !== undefined || wTo !== null && wTo !== undefined) {
      const d = node.date;
      if (!d || d.calendar !== 'bce_ce') return false;
      const a = d.start, b = Number.isFinite(d.end) ? d.end : d.start;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const wl = wFrom ?? -Infinity, wh = wTo ?? Infinity;
      if (hi < wl || lo > wh) return false;
    }
    return true;
  }

  /* В каком «режиме видимости» находится узел при текущем раскрытии. */
  function nodeExposure(node) {
    const s = state.snapshot;
    const trunkExpanded = state.isTrunkExpanded(node.trunk);
    const branchKey = `${node.trunk}:${node.branch}`;
    const branchExpanded = state.isBranchExpanded(branchKey);
    const anyTrunkExpanded = s.expandedTrunks.size > 0;
    if (branchExpanded) return 'full';
    if (trunkExpanded) return 'small';
    if (anyTrunkExpanded) return 'dim';
    return 'overview';
  }

  /* ---------- отрисовка ---------- */
  function drawBackground() {
    ctx.fillStyle = CONFIG.colors.background;
    ctx.fillRect(0, 0, W, H);
    // едва заметная сетка
    ctx.save();
    ctx.strokeStyle = CONFIG.colors.grid;
    ctx.lineWidth = 1;
    const step = 140 * cam.zoom;
    if (step > 14) {
      const ox = ((W / 2 - cam.x * cam.zoom) % step + step) % step;
      const oy = ((H / 2 - cam.y * cam.zoom) % step + step) % step;
      ctx.beginPath();
      for (let x = ox; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = oy; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.globalAlpha = 0.5; ctx.stroke();
    }
    ctx.restore();
  }

  function drawOverview() {
    const s = state.snapshot;
    view.hitTrunks = [];
    const centers = new Map();
    // Межмагистральные пучки (агрегат) — тонкие дуги между ганглиями
    if (model.bundles?.length) {
      for (const bundle of model.bundles) {
        const a = layout.trunks.find((t) => t.id === bundle.a);
        const b = layout.trunks.find((t) => t.id === bundle.b);
        if (!a || !b) continue;
        const [ax, ay] = worldToScreen(Math.cos(a.midAngle) * a.radius, Math.sin(a.midAngle) * a.radius);
        const [bx, by] = worldToScreen(Math.cos(b.midAngle) * b.radius, Math.sin(b.midAngle) * b.radius);
        const dim = s.selectedTrunk && s.selectedTrunk !== bundle.a && s.selectedTrunk !== bundle.b;
        const alpha = dim ? 0.06 : 0.14 + Math.min(0.14, bundle.count * 0.01);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = Math.max(1, Math.min(4, bundle.count * 0.22)) * Math.max(0.7, cam.zoom * 1.4);
        const { cx, cy } = bezierControl(ax, ay, bx, by, 0.28);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx, cy, bx, by); ctx.stroke();
        ctx.restore();
      }
    }
    // Пучки-магистрали
    for (const trunk of layout.trunks) {
      const [gx, gy] = worldToScreen(Math.cos(trunk.midAngle) * trunk.radius, Math.sin(trunk.midAngle) * trunk.radius);
      centers.set(trunk.id, [gx, gy]);
      const expanded = state.isTrunkExpanded(trunk.id);
      const active = s.selectedTrunk === trunk.id;
      const hovered = hover?.type === 'trunk' && hover.id === trunk.id;
      const anyExpanded = s.expandedTrunks.size > 0;
      const dimmed = (s.selectedTrunk && s.selectedTrunk !== trunk.id) || (anyExpanded && !expanded);
      // экранные коэффициенты: радиус в экранных пикселях
      const R = trunk.radius * cam.zoom;
      const bundle = {
        angleStart: trunk.angleStart, angleEnd: trunk.angleEnd, radius: R,
        title: trunk.title, nodeCount: state.stats?.trunks?.[trunk.id]?.nodes ?? trunk.nodeCount,
        branchCount: (model.trunkOf(trunk.id)?.branches || []).length,
      };
      // рисуем в экранных координатах относительно центра камеры
      drawTrunkBundle(ctx, bundle, {
        cx: W / 2 - cam.x * cam.zoom, cy: H / 2 - cam.y * cam.zoom,
        color: trunkColor(trunk.id),
        alpha: dimmed ? 0.2 : expanded ? 0.42 : 0.95,
        active, hovered,
      });
      view.hitTrunks.push({ id: trunk.id, x: gx, y: gy, r: 24 });
    }
  }

  /* Ветви раскрытых магистралей + узлы/кластеры. */
  function drawExpandedTrunks() {
    const s = state.snapshot;
    view.hitBranches = []; view.hitNodes = []; view.hitClusters = [];
    view.clusters.clear();
    const [cxs, cys] = [W / 2 - cam.x * cam.zoom, H / 2 - cam.y * cam.zoom];

    for (const trunkId of s.expandedTrunks) {
      const color = trunkColor(trunkId);
      const branches = layout.branches.filter((b) => b.trunkId === trunkId);
      // ветви
      for (const branch of branches) {
        if (branch.nodeCount === 0) continue; // ветви без узлов не рисуем (иначе занимают весь сектор)
        const R = branch.radius * cam.zoom;
        const hovered = hover?.type === 'branch' && hover.id === branch.key;
        const active = s.selectedBranch === branch.id && s.selectedTrunk === trunkId;
        const isOpen = state.isBranchExpanded(branch.key);
        const showBranchLabel = isOpen || active || hovered || cam.zoom < 0.9;
        drawBranchArc(ctx, {
          angleStart: branch.angleStart, angleEnd: branch.angleEnd, radius: R,
          title: showBranchLabel ? branch.title : '', nodeCount: branch.nodeCount,
        }, { cx: cxs, cy: cys, color, alpha: isOpen || active ? 1 : 0.8, active, hovered });
        // регистрируем для hit-test несколько точек дуги
        const samples = 7;
        for (let i = 0; i <= samples; i++) {
          const a = branch.angleStart + (branch.angleEnd - branch.angleStart) * (i / samples);
          const [sx, sy] = worldToScreen(Math.cos(a) * branch.radius, Math.sin(a) * branch.radius);
          view.hitBranches.push({ key: branch.key, trunkId, id: branch.id, x: sx, y: sy });
        }
      }
    }

    // Узлы и кластеры
    const s2 = state.snapshot;
    const showLabels = labelDensity === 'all' || (labelDensity === 'auto' && cam.zoom >= CONFIG.view.labelZoom) || s2.selectedId !== null;

    // 1) Кластеры ветвей, раскрытых до уровня «магистраль» при малом зуме
    const clusterMode = cam.zoom < CONFIG.view.clusterZoom;
    const clusterBranches = new Set();
    if (clusterMode) {
      for (const node of model.nodes) {
        const pos = layout.nodes.get(node.id);
        if (!pos) continue;
        if (nodeExposure(node) !== 'small') continue;
        if (!isNodeVisible(node)) continue;
        clusterBranches.add(pos.branchKey);
      }
      for (const key of clusterBranches) {
        const bNodes = model.nodes.filter((n) => layout.nodes.get(n.id)?.branchKey === key && nodeExposure(n) === 'small' && isNodeVisible(n));
        const clusters = clusterBranch(layout, key, bNodes);
        for (const c of clusters) {
          const [scx, scy] = worldToScreen(c.x, c.y);
          view.hitClusters.push({ ...c, sx: scx, sy: scy });
        }
      }
    }

    // 2) Бюджет подписей: выбранный + не более 6 ближайших соседей (иначе в плотной ветви подписи сливаются)
    const labelNeighbors = new Set();
    if (s2.selectedId) {
      const selPos = posOf(s2.selectedId);
      const neighbors = [];
      for (const id of (s2.emphasisIds || [])) {
        if (id === s2.selectedId) continue;
        const p = posOf(id);
        if (p && selPos) neighbors.push({ id, d: Math.hypot(p.x - selPos.x, p.y - selPos.y) });
      }
      neighbors.sort((a, b) => a.d - b.d);
      for (const n of neighbors.slice(0, 6)) labelNeighbors.add(n.id);
    }
    for (const id of s2.focusIds) if (s2.focusIds.size <= 12) labelNeighbors.add(id);

    // 3) Узлы
    for (const node of model.nodes) {
      const pos = posOf(node.id);
      if (!pos) continue;
      const exposure = nodeExposure(node);
      if (exposure === 'overview' || exposure === 'dim') continue;
      if (exposure === 'small' && clusterMode) continue; // заменено кластером
      if (!isNodeVisible(node)) continue;

      const [sx, sy] = worldToScreen(pos.x, pos.y);
      if (sx < -80 || sy < -80 || sx > W + 80 || sy > H + 80) continue;

      const selected = s2.selectedId === node.id;
      const inFocus = s2.focusIds.has(node.id);
      const neighbor = s2.emphasisIds?.has(node.id);
      const hasEmphasis = (s2.emphasisIds && s2.emphasisIds.size > 0) || s2.focusMode;
      const dimmedByFocus = hasEmphasis && !selected && !inFocus && !neighbor;
      const rWorld = exposure === 'full' ? pos.r : Math.max(4.5, pos.r * 0.62);
      const r = Math.max(3.2, rWorld * cam.zoom * 1.35);

      const otherBranchDim = s2.selectedBranch && exposure !== 'full' && !selected && !neighbor;
      const alpha = selected ? 1 : (dimmedByFocus ? 0.16 : (exposure === 'full' ? 0.98 : (otherBranchDim ? 0.3 : 0.78)));
      const labelEligible = selected || labelNeighbors.has(node.id) || inFocus || (exposure === 'full' && cam.zoom >= CONFIG.view.labelZoom && !hasEmphasis);
      const showLabel = labelEligible && showLabels && r >= 3;

      drawNode(ctx, sx, sy, r, node, {
        alpha,
        color: trunkColor(node.trunk),
        fill: selected ? hexToRgba(trunkColor(node.trunk), 0.42) : hexToRgba(trunkColor(node.trunk), 0.16),
        selected,
        focus: inFocus || (neighbor && !selected),
        conflicted: node.epistemicStatus === 'CONFLICTED',
        residual: node.epistemicStatus === 'RESIDUAL',
        notTested: node.epistemicStatus === 'NOT_TESTED' || node.confidence === 'low' || node.confidence === 'unverified',
        showLabel,
        label: node.title,
        labelSize: selected ? 13 : 11.5,
        labelWrap: selected ? 200 : 118,
        labelColor: selected ? '#ffffff' : (neighbor ? '#c9f7e4' : '#d7e6df'),
        sublabel: selected || inFocus ? node.date?.display : null,
      }, cam.zoom);
      view.hitNodes.push({ id: node.id, x: sx, y: sy, r: Math.max(9, r + 4) });
    }
    // Кластеры рисуем после узлов, чтобы не перекрывались
    for (const c of view.hitClusters) {
      drawCluster(ctx, { x: c.sx, y: c.sy, radius: CONFIG.layout.clusterRadius * cam.zoom * 1.6, count: c.count },
        { color: trunkColor(c.trunkId), alpha: 0.95, hovered: hover?.type === 'cluster' && hover.id === c.key });
    }
  }

  /* Связи: внутренние связи раскрытых магистралей + все связи выбранного/фокусных узлов. */
  function drawRelationEdges() {
    const s = state.snapshot;
    view.hitEdges = [];
    const anyExpanded = s.expandedTrunks.size > 0;
    const visibleNodes = new Set();
    for (const node of model.nodes) {
      const e = nodeExposure(node);
      if (e === 'full' || e === 'small') visibleNodes.add(node.id);
    }
    const focusIds = s.focusIds;
    const selected = s.selectedId;
    const emphasis = new Set(s.emphasisIds || []);
    if (selected) emphasis.add(selected);

    const edges = model.graph.allRelations();
    const drawnEdgeIds = new Set();

    const famFilter = s.filter.families;
    const shouldDraw = (rel) => {
      if (famFilter?.length && !famFilter.includes(relationInfo(rel.type).family)) return false;
      const bothVisible = visibleNodes.has(rel.from) && visibleNodes.has(rel.to);
      const touchesEmphasis = emphasis.has(rel.from) || emphasis.has(rel.to);
      const bothFocus = focusIds.has(rel.from) && focusIds.has(rel.to);
      return bothVisible || touchesEmphasis || bothFocus || showEdgesAlways || (anyExpanded && (visibleNodes.has(rel.from) || visibleNodes.has(rel.to)));
    };

    // Сначала приглушённые, потом яркие — чтобы яркие были поверх
    const list = edges.filter(shouldDraw);
    const weight = (rel) => {
      let w = 0;
      if (s.focusEdges.has(rel.id)) w += 4;
      if (emphasis.has(rel.from) && emphasis.has(rel.to)) w += 3;
      else if (emphasis.has(rel.from) || emphasis.has(rel.to)) w += 1;
      return w;
    };
    list.sort((a, b) => weight(a) - weight(b));

    // сколько рёбер будет подсвечено — чтобы не залепить карту подписями
    let highlightedCount = 0;
    for (const rel of list) {
      const inc = emphasis.has(rel.from) || emphasis.has(rel.to);
      if (s.focusEdges.has(rel.id) || (inc && emphasis.has(rel.from) && emphasis.has(rel.to))) highlightedCount++;
    }
    const allowEdgeLabels = cam.zoom >= 1.45 || highlightedCount <= 5;

    for (const rel of list) {
      const pa = posOf(rel.from), pb = posOf(rel.to);
      if (!pa || !pb) continue;
      // Не рисуем связи между узлами, полностью скрытыми обзором
      const ea = nodeExposure(model.graph.getNode(rel.from)), eb = nodeExposure(model.graph.getNode(rel.to));
      const aVisible = ea === 'full' || ea === 'small', bVisible = eb === 'full' || eb === 'small';
      const isFocus = s.focusEdges.has(rel.id);
      const isIncident = emphasis.has(rel.from) || emphasis.has(rel.to);
      const bothFocus = focusIds.has(rel.from) && focusIds.has(rel.to);
      if (!aVisible && !bVisible && !isIncident && !bothFocus) continue;

      const [x1, y1] = worldToScreen(pa.x, pa.y);
      const [x2, y2] = worldToScreen(pb.x, pb.y);
      const style = styleForRelation(rel);
      const weak = ['hypothesis', 'dispute', 'parallel'].includes(style.family);
      const highlighted = isFocus || (isIncident && (emphasis.has(rel.from) && emphasis.has(rel.to)));
      const baseAlpha = isIncident || isFocus ? 0.95 : bothFocus ? 0.8 : 0.32;
      const alpha = (s.focusMode || selected) && !isIncident && !isFocus && !bothFocus ? 0.07 : baseAlpha;

      drawEdge(ctx, null, {
        x1, y1, x2, y2, style, alpha,
        widthScale: Math.max(0.7, Math.min(1.6, cam.zoom * 0.75)),
        highlighted,
        bend: weak ? 0.22 : 0.1,
        shrinkEnd: Math.max(6, (pb.r || 8) * cam.zoom + 3),
      });
      drawnEdgeIds.add(rel.id);
      view.hitEdges.push({ id: rel.id, x1, y1, x2, y2 });
      if (highlighted && allowEdgeLabels && cam.zoom >= 0.55) {
        drawEdgeLabel(ctx, null, {
          x1, y1, x2, y2, style, text: relationInfo(rel.type).label, alpha: 0.95,
          bend: weak ? 0.22 : 0.1,
        });
      }
    }
  }

  /* Подписи ганглиев раскрытых магистралей повторяем поверх, чтобы не терялись. */
  function drawExpandedTitles() {
    const s = state.snapshot;
    for (const trunkId of s.expandedTrunks) {
      const t = layout.trunks.find((x) => x.id === trunkId);
      if (!t) continue;
      const [sx, sy] = worldToScreen(Math.cos(t.midAngle) * (t.radius + 120), Math.sin(t.midAngle) * (t.radius + 120));
      ctx.save();
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(230,241,234,0.85)';
      ctx.fillText(t.title, sx, sy);
      ctx.restore();
    }
  }

  function render() {
    raf = null;
    if (destroyed) return;
    drawBackground();
    if (!model || !layout) return;
    const s = state.snapshot;

    // 1) обзорные пучки (все магистрали; раскрытые — тусклее)
    drawOverview();
    // 2) ветви и узлы раскрытых магистралей
    drawExpandedTrunks();
    // 3) связи
    drawRelationEdges();

    // Подсветка выбранного узла — поверх всего
    if (s.selectedId) {
      const pos = posOf(s.selectedId);
      if (pos) {
        const [sx, sy] = worldToScreen(pos.x, pos.y);
        const r = Math.max(6, pos.r * cam.zoom * 1.35);
        drawNode(ctx, sx, sy, r + 1.5, model.graph.getNode(s.selectedId), {
          alpha: 1, color: trunkColor(pos.trunkId), fill: hexToRgba(trunkColor(pos.trunkId), 0.5),
          selected: true, showLabel: false,
        }, cam.zoom);
      }
    }
  }

  function invalidate() {
    if (raf || destroyed) return;
    raf = requestAnimationFrame(render);
  }

  /* ---------- камера ---------- */
  function clampZoom(z) { return Math.max(CONFIG.view.minZoom, Math.min(CONFIG.view.maxZoom, z)); }

  function animateTo(to, ms = CONFIG.view.animationMs) {
    if (reducedMotion || ms <= 0) { Object.assign(cam, to); invalidate(); return; }
    anim = { from: { ...cam }, to: { ...to }, start: performance.now(), ms };
    const step = (now) => {
      if (!anim) return;
      const t = Math.min(1, (now - anim.start) / anim.ms);
      const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      cam.x = anim.from.x + (anim.to.x - anim.from.x) * k;
      cam.y = anim.from.y + (anim.to.y - anim.from.y) * k;
      cam.zoom = anim.from.zoom + (anim.to.zoom - anim.from.zoom) * k;
      invalidate();
      if (t < 1) requestAnimationFrame(step); else anim = null;
    };
    requestAnimationFrame(step);
  }

  function zoomAt(factor, sx, sy) {
    const [wx, wy] = screenToWorld(sx, sy);
    const nz = clampZoom(cam.zoom * factor);
    cam.zoom = nz;
    // сохранить мировую точку под курсором
    cam.x = wx - (sx - W / 2) / nz;
    cam.y = wy - (sy - H / 2) / nz;
    invalidate();
  }

  function fitView(padding = 1.12) {
    if (!layout) return { x: 0, y: 0, zoom: CONFIG.view.initialZoom };
    const b = layout.bounds;
    const spanX = (b.maxX - b.minX) * padding;
    const spanY = (b.maxY - b.minY) * padding;
    // оставляем место снизу под шкалу эпох (≈120 px), сверху — под панель/крошки
    const availH = Math.max(220, H - 150);
    const z = clampZoom(Math.min(W / spanX, availH / spanY));
    // центр bounds помещаем в центр доступной области (чуть выше середины экрана)
    const shiftScreen = 52; // px вверх
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 + shiftScreen / z, zoom: z };
  }

  function focusOnWorld(wx, wy, zoom = null, ms = CONFIG.view.animationMs) {
    const z = zoom !== null ? clampZoom(zoom) : cam.zoom;
    animateTo({ x: wx, y: wy, zoom: z }, ms);
  }

  function focusOnNode(nodeId, minZoom = 1.15) {
    const pos = layout.nodes.get(nodeId);
    if (!pos) return;
    focusOnWorld(pos.x, pos.y, Math.max(cam.zoom, minZoom));
  }

  function focusOnBranch(branchKey) {
    if (!layout) return;
    const b = layout.branches.find((x) => x.key === branchKey);
    if (!b) return;
    const mid = (b.angleStart + b.angleEnd) / 2;
    const px = Math.cos(mid) * b.radius, py = Math.sin(mid) * b.radius;
    const span = Math.max(b.angleEnd - b.angleStart, 0.08) * b.radius;
    const z = clampZoom(Math.min(W * 0.8, H * 0.8) / (span * 2.1 + 460));
    animateTo({ x: px, y: py, zoom: Math.max(0.75, Math.min(1.6, z)) });
  }

  function focusOnTrunk(trunkId) {
    const t = layout.trunks.find((x) => x.id === trunkId);
    if (!t) return;
    const mx = Math.cos(t.midAngle) * (t.radius + 40), my = Math.sin(t.midAngle) * (t.radius + 40);
    const span = Math.max(t.angleEnd - t.angleStart, 0.5) * t.radius;
    const z = clampZoom(Math.min(W, H) / (span * 2.3 + 520));
    animateTo({ x: mx, y: my, zoom: Math.max(0.55, Math.min(1.25, z)) });
  }

  function resetView() { offsets.clear(); animateTo(fitView()); }

  /* ---------- hit-test ---------- */
  function hitTest(sx, sy) {
    const hitR = CONFIG.view.hitRadius;
    // 1) узлы (только видимые)
    let best = null, bestD = Infinity;
    for (const n of view.hitNodes) {
      const d = Math.hypot(n.x - sx, n.y - sy);
      if (d <= Math.max(hitR, n.r) && d < bestD) { best = { type: 'node', id: n.id }; bestD = d; }
    }
    if (best) return best;
    // 2) кластеры
    for (const c of view.hitClusters) {
      const d = Math.hypot(c.sx - sx, c.sy - sy);
      if (d <= CONFIG.layout.clusterRadius * cam.zoom * 1.6) return { type: 'cluster', id: c.key, ids: c.ids };
    }
    // 3) ганглии магистралей
    for (const t of view.hitTrunks) {
      const d = Math.hypot(t.x - sx, t.y - sy);
      if (d <= t.r + 4) return { type: 'trunk', id: t.id };
    }
    // 4) дуги ветвей
    let bestB = null, bestBD = Infinity;
    for (const b of view.hitBranches) {
      const d = Math.hypot(b.x - sx, b.y - sy);
      if (d <= hitR && d < bestBD) { bestB = { type: 'branch', key: b.key, trunkId: b.trunkId, id: b.id }; bestBD = d; }
    }
    if (bestB) return bestB;
    // 5) связи
    for (const e of view.hitEdges) {
      const d = distToSegment(sx, sy, e.x1, e.y1, e.x2, e.y2);
      if (d <= 5) return { type: 'edge', id: e.id };
    }
    return null;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  /* ---------- подписки ---------- */
  const unsubs = [
    bus.on('state', invalidate),
    bus.on('navigate', invalidate),
    bus.on('select', invalidate),
    bus.on('focus', invalidate),
    bus.on('filter', invalidate),
  ];

  function setHover(h) { hover = h; invalidate(); }
  function getCamera() { return { ...cam }; }
  function setCamera(c) { Object.assign(cam, c); invalidate(); }
  function setOptions(o = {}) {
    if ('showEdgesAlways' in o) showEdgesAlways = !!o.showEdgesAlways;
    if ('labelDensity' in o) labelDensity = o.labelDensity;
    invalidate();
  }
  function getViewport() { return { W, H }; }

  /* Локальное смещение узла (перетаскивание); не влияет на раскладку/данные. */
  function setNodeOffset(id, dx, dy) {
    if (!id) return;
    if (!dx && !dy) offsets.delete(id); else offsets.set(id, { dx, dy });
    invalidate();
  }
  function getNodeOffset(id) { return offsets.get(id) || { dx: 0, dy: 0 }; }
  function clearOffsets() { offsets.clear(); invalidate(); }

  /* Динамическая подстановка данных (после догрузки магистрали). */
  function setData(newModel, newLayout) {
    model = newModel; layout = newLayout;
    if (!fitted && layout) { Object.assign(cam, fitView()); fitted = true; }
    invalidate();
  }

  return {
    setData, setNodeOffset, getNodeOffset, clearOffsets,
    resize, invalidate, render,
    worldToScreen, screenToWorld,
    zoomAt, fitView, focusOnWorld, focusOnNode, focusOnTrunk, focusOnBranch, resetView, animateTo,
    hitTest, setHover, getCamera, setCamera, setOptions, getViewport,
    isAnimating: () => !!anim,
    destroy() { destroyed = true; for (const u of unsubs) u(); },
  };
}
