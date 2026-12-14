/* YUGATNeoTIME · Нейронная история — точка сборки (bootstrap).
 *
 * Оркестрирует: загрузку данных (ленивую, по магистралям), модель истории, состояние,
 * раскладку, рендерер и компоненты. Исторических данных в коде нет — только логика. */

import { CONFIG } from './config.js';
import { createEventBus } from './event-bus.js';
import { el, clear, safeStorage, debounce } from './dom.js';
import { createLoader, createHistoryModel, mergeTrunkInto, createLoadingStore } from '../../core/history-engine.js';
import { createGraphState } from '../../core/graph-state.js';
import { createNavigator } from '../../core/graph-navigation.js';
import { computeLayout, augmentLayoutRadii } from '../../core/graph-layout.js';
import {
  buildRelationIndex, originWalk, consequenceWalk, chainWalk, parallelProcesses, relationInfo,
} from '../../core/relationship-engine.js';
import { deserializeIndex } from '../../core/search-engine.js';
import { axisYearSpan } from '../../core/chronology-engine.js';
import { createNetworkRenderer } from '../../components/neural-network/network-renderer.js';
import { attachNetworkInteraction } from '../../components/neural-network/network-interaction.js';
import { createSearchComponent } from '../../components/search/search.js';
import { createSidebar } from '../../components/navigation/sidebar.js';
import { createInfoPanel } from '../../components/information-panel/info-panel.js';
import { createTimeline } from '../../components/timeline/timeline.js';
import { createFilters } from '../../components/filters/filters.js';
import { createComparison } from '../../components/comparison/comparison.js';
import { createGeography } from '../../components/geography/geography.js';
import { createRouteRunner } from '../../components/routes/route-runner.js';
import { createMapOverlay } from '../../components/navigation/map-overlay.js';
import { createArchiveLoader } from '../../core/archive-adapter.js';
import { createPersonalRoutes } from '../../components/routes/personal-routes.js';

const boot = document.getElementById('boot');
const stage = document.getElementById('stage');
const canvas = document.getElementById('network-canvas');
const topbarEl = document.getElementById('topbar');
const toastEl = document.getElementById('toast');
const storage = safeStorage(CONFIG.storagePrefix);
const bus = createEventBus();
const state = createGraphState();
state.model = null;
state.stats = null;
state.loadedTrunks = new Set();
state.windowFrom = null;
state.windowTo = null;
state.neighborIds = new Set();
let model = null;        // живая модель (пересобирается при догрузке магистрали)
let layout = null;
let renderer = null;
let navigatorCtl = null;
let searchCtl = null;

/* ---------- тосты ---------- */
function toast(text, ms = 2600) {
  if (!toastEl) return;
  const item = el('div', { class: 'toast-item', role: 'status', text });
  toastEl.append(item);
  setTimeout(() => item.remove(), ms);
}
bus.on('toast', (p) => toast(p?.text || ''));

/* ---------- загрузка ---------- */
const loader = createLoader({ paths: CONFIG.paths });
const loadingStore = createLoadingStore();
const loadingTrunks = new Map(); // id → Promise (защита от двойной загрузки)

async function loadTrunkData(id) {
  if (state.loadedTrunks.has(id)) return true;
  if (loadingTrunks.has(id)) return loadingTrunks.get(id).then(() => true).catch(() => false);
  const p = (async () => {
    const { trunk, relations } = await loader.loadTrunk(id);
    if (!trunk?.nodes) throw new Error(`Пустая магистраль ${id}`);
    mergeTrunkInto(loadingStore, { trunk, relations });
    state.loadedTrunks.add(id);
  })();
  loadingTrunks.set(id, p);
  try { await p; return true; } catch (error) { console.error('loadTrunk', id, error); bus.emit('toast', { text: `Не удалось загрузить магистраль ${id}: ${error.message}` }); return false; }
  finally { loadingTrunks.delete(id); }
}

/* Пересборка модели и раскладки из загруженных магистралей. Раскладка детерминирована,
 * позиции уже показанных узлов не меняются при догрузке новых магистралей. */
function rebuildModel() {
  const prevSelected = state.snapshot.selectedId;
  model = createHistoryModel({
    meta: state.meta,
    sources: state.sources?.sources || [],
    trunks: loadingStore.trunks,
    relations: loadingStore.relations,
    routes: state.routes?.routes || [],
  });
  state.model = model;
  layout = computeLayout(state.meta, model.nodes);
  augmentLayoutRadii(layout, model.graph);
  // восстановить выбранный узел (его данные могли догрузиться)
  if (prevSelected && model.graph.hasNode(prevSelected)) state.snapshot.selectedId = prevSelected;
  renderer?.setData(model, layout);
  bus.emit('data', { model });
  return model;
}

/* Ленивая догрузка магистралей по мере надобности. */
async function ensureTrunkLoaded(id) {
  const ok = await loadTrunkData(id);
  if (!ok) return false;
  rebuildModel();
  refreshNeighbors();
  return true;
}

/* Полная догрузка: нужна для честных обходов (происхождение/последствия/цепочка — транзитивно
 * через все магистрали). Данные компактны (~0,4 МБ JSON суммарно), поэтому грузим один раз. */
let allLoadedPromise = null;
async function ensureAllTrunksLoaded() {
  const missing = state.meta.trunks.map((t) => t.id).filter((id) => !state.loadedTrunks.has(id));
  if (!missing.length) return true;
  if (!allLoadedPromise) {
    allLoadedPromise = (async () => {
      toast('Догрузка всех магистралей для полного обхода…');
      const results = await Promise.all(missing.map((id) => loadTrunkData(id)));
      rebuildModel();
      refreshNeighbors();
      return results.every(Boolean);
    })().finally(() => { allLoadedPromise = null; });
  }
  return allLoadedPromise;
}

/* Все магистрали, упомянутые в связях с выбранным узлом, тоже нужны (для связей). */
async function ensureNeighborsLoaded(nodeId) {
  if (!model.graph.hasNode(nodeId)) return false;
  const rels = model.graph.relationsOf(nodeId);
  const need = new Set();
  for (const rel of rels) {
    const other = rel.from === nodeId ? rel.to : rel.from;
    const n = model.graph.getNode(other);
    if (!n) {
      const trunk = other.split('-')[0].toUpperCase();
      if (state.meta.trunks.some((t) => t.id === trunk)) need.add(trunk);
    }
  }
  if (!need.size) return true;
  const results = await Promise.all([...need].map((id) => loadTrunkData(id)));
  if (results.every(Boolean)) { rebuildModel(); return true; }
  return false;
}

/* ---------- действия ---------- */
function refreshNeighbors() {
  const sel = state.snapshot.selectedId;
  if (!sel || !model) { state.neighborIds = new Set(); state.clearEmphasis(); return; }
  const rels = model.graph.relationsOf(sel);
  const ids = new Set(); const relIds = new Set();
  for (const rel of rels) {
    ids.add(rel.from); ids.add(rel.to);
    relIds.add(rel.id);
  }
  ids.add(sel);
  state.neighborIds = ids;
  state.setEmphasis([...ids], [...relIds]);
}

const actions = {
  async selectNode(id, { focus = false, fromRoute = false } = {}) {
    if (!model?.graph.hasNode(id)) {
      // узел ещё не загружен — определить магистраль по префиксу id
      const trunk = String(id).split('-')[0].toUpperCase();
      if (state.meta.trunks.some((t) => t.id === trunk)) {
        const ok = await ensureTrunkLoaded(trunk);
        if (!ok) return;
      }
    }
    const node = model.graph.getNode(id);
    if (!node) { toast(`Объект «${id}» не найден в базе.`); return; }
    // догрузить соседние магистрали, чтобы связи были полными
    await ensureNeighborsLoaded(id);
    const fresh = model.graph.getNode(id);
    state.clearFocus();
    // раскрываем магистраль и ветвь объекта, чтобы окружение было видно на карте
    state.expandTrunk(fresh.trunk);
    state.expandBranch(`${fresh.trunk}:${fresh.branch}`);
    navigatorCtl.openNode(fresh);
    refreshNeighbors();
    renderer?.focusOnNode(id);
    syncFocusBanner();
    if (!fromRoute) bus.emit('focus');
  },

  async openBranch(trunkId, branchId) {
    const ok = await ensureTrunkLoaded(trunkId);
    if (!ok) return;
    state.clearFocus();
    state.clearEmphasis();
    navigatorCtl.openBranch(trunkId, branchId);
    renderer?.focusOnBranch(`${trunkId}:${branchId}`);
    bus.emit('filter');
    syncFocusBanner();
  },

  async toggleTrunk(trunkId) {
    if (state.isTrunkExpanded(trunkId)) {
      navigatorCtl.toggleTrunk(trunkId);
      // схлопнуть ветви этой магистрали
      for (const key of [...state.snapshot.expandedBranches]) if (key.startsWith(trunkId + ':')) state.collapseBranch(key);
      bus.emit('navigate', {});
      return;
    }
    const ok = await ensureTrunkLoaded(trunkId);
    if (!ok) return;
    if (state.snapshot.selectedId) { state.clearSelection(); state.snapshot.view = 'branch'; bus.emit('select', { id: null }); }
    navigatorCtl.openTrunk(trunkId);
    renderer?.focusOnTrunk(trunkId);
    syncFocusBanner();
    bus.emit('navigate', { trunkId });
  },

  async toggleBranch(key, trunkId) {
    const [tId, bId] = key.split(':');
    const tid = trunkId || tId;
    const ok = await ensureTrunkLoaded(tid);
    if (!ok) return;
    if (state.isBranchExpanded(key)) {
      state.collapseBranch(key);
      bus.emit('navigate', {});
    } else {
      navigatorCtl.openBranch(tid, bId);
      renderer?.focusOnBranch(key);
      syncFocusBanner();
    }
  },

  async handleMapClick(hit) {
    if (!hit) { if (state.snapshot.selectedId) actions.clearSelection(); return; }
    if (hit.type === 'node') { await actions.selectNode(hit.id); return; }
    if (hit.type === 'trunk') { await actions.toggleTrunk(hit.id); return; }
    if (hit.type === 'branch') { await actions.toggleBranch(hit.key, hit.trunkId); return; }
    if (hit.type === 'cluster') {
      // приблизить к кластеру
      let x = 0, y = 0, n = 0;
      for (const id of hit.ids || []) { const pos = layout?.nodes.get(id); if (pos) { x += pos.x; y += pos.y; n++; } }
      if (n) renderer?.focusOnWorld(x / n, y / n, Math.max(renderer.getCamera().zoom * 2.2, 0.9));
      return;
    }
    if (hit.type === 'edge') {
      const rel = model.graph.getRelation(hit.id);
      if (rel) {
        const other = state.snapshot.selectedId === rel.from ? rel.to : rel.from;
        await actions.selectNode(other);
      }
    }
  },

  async handleNodeActivate(id, { double = false } = {}) {
    const node = model?.graph.getNode(id);
    if (node && double && !state.isTrunkExpanded(node.trunk)) await ensureTrunkLoaded(node.trunk);
    await actions.selectNode(id);
  },

  async openRoute(routeId) {
    let route = (state.model?.routes || []).find((r) => r.id === routeId);
    if (routeId === 'personal-route') {
      route = personalRoutes.toRoute();
      if (!route) { toast('Личный маршрут пуст: откройте карточку объекта и нажмите «☆ В мой маршрут».'); return; }
    }
    if (!route) return;
    // догрузить магистрали, упомянутые в маршруте, чтобы все шаги были кликабельны
    const need = new Set();
    for (const id of route.nodeIds) {
      const trunk = String(id).split('-')[0].toUpperCase();
      if (state.meta.trunks.some((t) => t.id === trunk) && !state.loadedTrunks.has(trunk)) need.add(trunk);
    }
    if (need.size) {
      const results = await Promise.all([...need].map((id) => loadTrunkData(id)));
      if (results.some(Boolean)) rebuildModel();
    }
    bus.emit('route', { route });
    // показать первый узел маршрута на карте, не заменяя карточку маршрута карточкой узла
    const first = route.nodeIds[0];
    if (first) {
      const trunk = String(first).split('-')[0].toUpperCase();
      if (state.meta.trunks.some((t) => t.id === trunk)) await ensureTrunkLoaded(trunk);
      if (state.model.graph.hasNode(first)) renderer?.focusOnNode(first, 1.0);
    }
  },

  walkRoute(routeId) {
    routeRunner.start(routeId);
  },

  async focusMode(mode, nodeId) {
    if (!model?.graph.getNode(nodeId)) return;
    // полный граф: обходы не должны зависеть от того, какие магистрали уже были догружены
    await ensureAllTrunksLoaded();
    const node = model?.graph.getNode(nodeId);
    if (!node) return;
    const index = model.graph.relationIndex();
    let ids = [], edges = [];
    if (mode === 'origin') {
      const levels = originWalk(index, nodeId, { maxDepth: 5 });
      ids = levels.map((l) => l.id); edges = levels.map((l) => l.via.id);
    } else if (mode === 'consequences') {
      const levels = consequenceWalk(index, nodeId, { maxDepth: 5 });
      ids = levels.map((l) => l.id); edges = levels.map((l) => l.via.id);
    } else if (mode === 'chain') {
      const res = chainWalk(index, nodeId, { maxDepth: 6 });
      ids = res.nodes.filter((x) => x !== nodeId); edges = res.edges.map((e) => e.id);
      state.chainGaps = res.gaps || [];
    } else if (mode === 'parallel') {
      // Параллельные процессы: ДРУГИЕ ветви, чьи интервалы дат пересекаются с интервалом выбранного
      // объекта (с небольшим допуском). Совпадение по времени не утверждает связь.
      const span = axisYearSpan(node.date);
      if (span) {
        const dur = span[1] - span[0];
        const pad = Math.max(15, Math.min(400, dur * 0.12));
        const lo = span[0] - pad, hi = span[1] + pad;
        const found = [];
        for (const other of model.nodes) {
          if (other.id === node.id || other.branch === node.branch) continue;
          if (!other.date || other.date.calendar !== node.date.calendar) continue;
          const o = axisYearSpan(other.date);
          if (!o || o[1] < lo || o[0] > hi) continue;
          found.push(other);
        }
        found.sort((a, b) => a.trunk.localeCompare(b.trunk) || a.id.localeCompare(b.id));
        ids = found.slice(0, 28).map((x) => x.id); edges = [];
      }
    }
    state.setFocus(mode, [nodeId, ...ids], edges);
    syncFocusBanner(mode, nodeId);
    bus.emit('focus');
    if (ids.length === 0 && mode !== 'parallel') {
      toast(mode === 'chain' ? 'Причинные предпосылки в базе не документированы: показывать нечего.' : 'Связей этого типа у объекта нет — это пробел базы, а не вывод.');
    }
  },

  clearFocus() { state.clearFocus(); state.chainGaps = []; syncFocusBanner(); bus.emit('focus'); },

  /* Показать раскрытую магистраль без выбранного узла (переход из «хлебных крошек»). */
  async openTrunkOnly(trunkId) {
    const ok = await ensureTrunkLoaded(trunkId);
    if (!ok) return;
    state.snapshot.selectedId = null;
    state.snapshot.selectedBranch = null;
    state.snapshot.selectedTrunk = trunkId;
    state.snapshot.view = 'branch';
    state.clearFocus(); state.clearEmphasis(); state.neighborIds = new Set();
    syncFocusBanner();
    bus.emit('select', { id: null });
    bus.emit('navigate', { view: 'branch', trunkId });
    renderer?.focusOnTrunk?.(trunkId);
  },

  resetView() {
    state.clearSelection(); state.clearFocus();
    for (const t of [...state.snapshot.expandedTrunks]) state.collapseTrunk(t);
    state.snapshot.expandedBranches.clear();
    state.setFilter('trunks', null);
    syncFocusBanner();
    bus.emit('filter'); bus.emit('select', { id: null }); bus.emit('navigate', { view: 'overview' });
    renderer?.clearOffsets?.();
    renderer?.resetView();
  },

  setEraFilter(eras) {
    state.setFilter('eras', eras);
    bus.emit('filter');
  },
  setTimeWindow(from, to) {
    state.windowFrom = from; state.windowTo = to;
    renderer?.invalidate();
  },

  back() { historyBack(); },

  clearSelection() {
    state.clearSelection();
    state.clearEmphasis();
    state.neighborIds = new Set();
    state.clearFocus();
    syncFocusBanner();
    bus.emit('select', { id: null });
    bus.emit('navigate', { view: state.snapshot.view });
  },
};

/* ---------- полноэкранный режим и история навигации ---------- */
function toggleFullscreen() {
  const doc = document;
  try {
    if (!doc.fullscreenElement) doc.documentElement.requestFullscreen?.().catch(() => toast('Полноэкранный режим недоступен в этой среде.'));
    else doc.exitFullscreen?.();
  } catch { toast('Полноэкранный режим недоступен в этой среде.'); }
}
function historyBack() {
  // Назад по истории исследования: снять фокус → снять выбор → свернуть ветвь → свернуть магистраль → обзор
  if (state.snapshot.focusMode) { actions.clearFocus(); return true; }
  if (state.snapshot.selectedId) { actions.clearSelection(); return true; }
  const s = state.snapshot;
  const branches = [...s.expandedBranches];
  if (branches.length) {
    const last = branches[branches.length - 1];
    state.collapseBranch(last);
    bus.emit('navigate', { view: 'branch', collapsedBranch: last });
    return true;
  }
  const trunks = [...s.expandedTrunks];
  if (trunks.length) {
    const last = trunks[trunks.length - 1];
    state.collapseTrunk(last);
    state.snapshot.selectedTrunk = trunks.length > 1 ? trunks[trunks.length - 2] : null;
    state.snapshot.selectedBranch = null;
    if (!s.expandedTrunks.size) state.snapshot.view = 'overview';
    bus.emit('navigate', { view: state.snapshot.view });
    return true;
  }
  renderer?.resetView();
  return false;
}

/* ---------- баннер фокуса ---------- */
let focusBanner = null;
function syncFocusBanner(mode = null, nodeId = null) {
  const s = state.snapshot;
  if (focusBanner) { focusBanner.remove(); focusBanner = null; }
  if (!s.focusMode) return;
  const node = nodeId ? model?.graph.getNode(nodeId) : model?.graph.getNode(s.selectedId);
  const titles = { origin: 'Происхождение', consequences: 'Последствия', parallel: 'Параллельные процессы', chain: 'Вся цепочка' };
  const banner = el('div', { class: 'focus-banner', role: 'status' }, [
    el('span', {}, [
      el('strong', { text: `${titles[s.focusMode] || s.focusMode}: ` }),
      el('span', { text: `${node?.title || ''} · подсвечено объектов: ${Math.max(0, s.focusIds.size - 1)}` }),
      s.chainGaps?.length ? el('span', { class: 'muted', text: ` · разрывов цепочки: ${s.chainGaps.length}` }) : null,
    ]),
    el('button', { type: 'button', text: 'сбросить', onClick: () => actions.clearFocus() }),
  ]);
  stage.append(banner);
  focusBanner = banner;
}

/* ---------- контекстное меню ---------- */
let ctxMenu = null;
function showContextMenu(hit, clientX, clientY) {
  closeContextMenu();
  const items = [];
  if (hit.type === 'node') {
    const node = model.graph.getNode(hit.id);
    items.push({ label: `Открыть карточку: ${node?.title || hit.id}`, run: () => actions.selectNode(hit.id) });
    items.push({ label: 'Показать происхождение', run: () => actions.focusMode('origin', hit.id) });
    items.push({ label: 'Показать последствия', run: () => actions.focusMode('consequences', hit.id) });
    items.push({ label: 'Параллельные процессы', run: () => actions.focusMode('parallel', hit.id) });
    items.push({ label: 'Вся цепочка', run: () => actions.focusMode('chain', hit.id) });
    items.push({ sep: true });
    items.push({ label: `Раскрыть магистраль ${node?.trunk || ''}`, run: () => actions.toggleTrunk(node.trunk) });
  } else if (hit.type === 'trunk') {
    items.push({ label: 'Раскрыть / свернуть пучок', run: () => actions.toggleTrunk(hit.id) });
  } else if (hit.type === 'branch') {
    items.push({ label: 'Открыть ветвь', run: () => actions.openBranch(hit.trunkId, hit.id) });
    items.push({ label: 'Раскрыть / свернуть ветвь', run: () => actions.toggleBranch(hit.key, hit.trunkId) });
  } else if (hit.type === 'cluster') {
    items.push({ label: 'Приблизить', run: () => actions.handleMapClick(hit) });
  }
  if (hit.type === 'node') {
    items.push({ sep: true });
    items.push({ label: 'Сбросить смещение узла', run: () => { renderer?.setNodeOffset(hit.id, 0, 0); } });
  }
  if (!items.length) return;
  const menu = el('div', { class: 'context-menu', role: 'menu' });
  for (const it of items) {
    if (it.sep) { menu.append(el('hr')); continue; }
    const b = el('button', { type: 'button', role: 'menuitem', text: it.label });
    b.addEventListener('click', () => { closeContextMenu(); it.run(); });
    menu.append(b);
  }
  document.body.append(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left = Math.min(clientX, window.innerWidth - rect.width - 8) + 'px';
  menu.style.top = Math.min(clientY, window.innerHeight - rect.height - 8) + 'px';
  ctxMenu = menu;
}
function closeContextMenu() { if (ctxMenu) { ctxMenu.remove(); ctxMenu = null; } }
document.addEventListener('pointerdown', (ev) => { if (ctxMenu && !ctxMenu.contains(ev.target)) closeContextMenu(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { closeContextMenu(); } });

/* ---------- подсказка при наведении ---------- */
const tooltip = el('div', { id: 'tooltip', hidden: true, role: 'tooltip' });
document.body.append(tooltip);
bus.on('hover', (hit) => {
  if (!hit) { tooltip.hidden = true; return; }
  clear(tooltip);
  if (hit.type === 'node') {
    const node = model?.graph.getNode(hit.id);
    if (!node) { tooltip.hidden = true; return; }
    tooltip.append(el('strong', { text: node.title }), el('span', { class: 'tip-sub', text: `${node.date?.display || ''} · ${CONFIG.typeLabels[node.type] || node.type} · нажмите для карточки` }));
  } else if (hit.type === 'trunk') {
    const t = state.meta.trunks.find((x) => x.id === hit.id);
    tooltip.append(el('strong', { text: `${hit.id} · ${t?.title || ''}` }), el('span', { class: 'tip-sub', text: 'Нажмите, чтобы раскрыть «нервный пучок» этой магистрали' }));
  } else if (hit.type === 'branch') {
    const [tid, bid] = hit.key.split(':');
    tooltip.append(el('strong', { text: `${model.branchTitle(tid, bid)}` }), el('span', { class: 'tip-sub', text: 'Нажмите, чтобы показать узлы ветви' }));
  } else if (hit.type === 'cluster') {
    tooltip.append(el('strong', { text: `Скопление из ${hit.ids?.length || hit.count} узлов` }), el('span', { class: 'tip-sub', text: 'Нажмите, чтобы приблизить' }));
  } else if (hit.type === 'edge') {
    const rel = model?.graph.getRelation(hit.id);
    if (rel) tooltip.append(el('strong', { text: relationInfo(rel.type).label }), el('span', { class: 'tip-sub', text: rel.rationale || '' }));
  }
  tooltip.hidden = false;
  const x = Math.min((hit.clientX ?? 0) + 14, window.innerWidth - 310);
  const y = Math.min((hit.clientY ?? 0) + 14, window.innerHeight - 90);
  tooltip.style.left = Math.max(6, x) + 'px';
  tooltip.style.top = Math.max(6, y) + 'px';
});

/* ---------- верхняя панель ---------- */
function buildTopbar() {
  clear(topbarEl);
  topbarEl.className = 'topbar';
  const brand = el('div', { class: 'brand' }, [
    el('a', { href: './index.html' }, ['YUGATNeoTIME ', el('span', { text: '· Нейронная история' })]),
    el('small', { text: 'атлас связей' }),
  ]);
  const toggle = el('button', { class: 'btn icon panel-toggle', type: 'button', 'aria-label': 'Панель направлений', title: 'Направления', text: '☰' });
  const spacer = el('div', { class: 'spacer' });
  const actionsEl = el('div', { class: 'actions' });

  // Эпоха
  const eraSelect = el('select', { 'aria-label': 'Эпоха', title: 'Фильтр по эпохе' });
  eraSelect.append(el('option', { value: '', text: 'Все эпохи' }));
  for (const era of state.meta.eras || []) eraSelect.append(el('option', { value: era.id, text: era.title }));
  eraSelect.addEventListener('change', () => actions.setEraFilter(eraSelect.value ? [eraSelect.value] : null));

  // Режим отображения связей
  const edgeSelect = el('select', { 'aria-label': 'Отображение связей', title: 'Какие связи показывать' });
  edgeSelect.append(el('option', { value: 'relevant', text: 'Связи: по контексту' }));
  edgeSelect.append(el('option', { value: 'all', text: 'Связи: все загруженные' }));
  edgeSelect.addEventListener('change', () => renderer?.setOptions({ showEdgesAlways: edgeSelect.value === 'all' }));

  // Подписи
  const labelSelect = el('select', { 'aria-label': 'Подписи узлов', title: 'Подписи на карте' });
  labelSelect.append(el('option', { value: 'auto', text: 'Подписи: авто' }));
  labelSelect.append(el('option', { value: 'all', text: 'Подписи: все' }));
  labelSelect.append(el('option', { value: 'none', text: 'Подписи: нет' }));
  labelSelect.addEventListener('change', () => renderer?.setOptions({ labelDensity: labelSelect.value }));

  const btnCompare = el('button', { class: 'btn hide-sm', type: 'button', title: 'Сравнить эпохи между собой', text: 'Эпохи ⇄' });
  btnCompare.addEventListener('click', () => comparison.toggle());
  const btnGeo = el('button', { class: 'btn hide-sm', type: 'button', title: 'География объектов', text: 'География' });
  btnGeo.addEventListener('click', () => geography.toggle());
  const btnFilters = el('button', { class: 'btn icon', type: 'button', id: 'btn-filters', title: 'Фильтры', 'aria-label': 'Фильтры', text: '⚲' });
  btnFilters.addEventListener('click', () => filters.toggle());
  const btnReset = el('button', { class: 'btn icon', type: 'button', title: 'Сбросить вид (обзор)', 'aria-label': 'Сбросить вид', text: '⌂' });
  btnReset.addEventListener('click', () => actions.resetView());

  const btnHelp = el('button', { class: 'btn icon', type: 'button', title: 'Как пользоваться', 'aria-label': 'Справка', text: '?' });
  btnHelp.addEventListener('click', () => showHelp());

  const btnBack = el('button', { class: 'btn icon', type: 'button', title: 'Назад (история навигации)', 'aria-label': 'Назад', text: '←' });
  btnBack.addEventListener('click', () => actions.back());

  const btnFull = el('button', { class: 'btn icon', type: 'button', title: 'Полноэкранный режим', 'aria-label': 'Полноэкранный режим', text: '⛶' });
  btnFull.addEventListener('click', () => toggleFullscreen());

  actionsEl.append(eraSelect, edgeSelect, labelSelect, btnCompare, btnGeo, btnFilters, btnReset, btnBack, btnFull, btnHelp);
  topbarEl.append(toggle, brand, spacer, actionsEl);

  toggle.addEventListener('click', () => sidebar.toggle());
}
const personalRoutes = createPersonalRoutes({ state, bus, storage });
const sidebar = createSidebar({ stage, state, bus, actions, personal: personalRoutes });
const comparison = createComparison({ stage, state, bus, actions });
const geography = createGeography({ stage, state, bus, actions });
const filters = createFilters({ stage, state, bus });
const infoPanel = createInfoPanel({ stage, state, bus, actions, personal: personalRoutes });
const timeline = createTimeline({ stage, state, bus, actions });
const routeRunner = createRouteRunner({ state, bus, actions });

/* ---------- справка ---------- */
let helpPop = null;
function showHelp() {
  if (helpPop) { helpPop.remove(); helpPop = null; return; }
  const pop = el('div', { class: 'settings-pop', role: 'dialog', 'aria-label': 'Справка', style: { width: '340px' } }, [
    el('h3', { text: 'Управление картой' }),
    el('div', { class: 'small', style: { lineHeight: '1.55' } }, [
      el('div', { text: '• Колесо мыши / щипок — масштаб; перетаскивание — сдвиг.' }),
      el('div', { text: '• Щелчок по ганглию (кружок с числом) — раскрыть магистраль («нервный пучок»).' }),
      el('div', { text: '• Щелчок по дуге ветви — показать её узлы на карте.' }),
      el('div', { text: '• Щелчок по узлу — карточка, связи, источники.' }),
      el('div', { text: '• Двойной щелчок по узлу — открыть и приблизить.' }),
      el('div', { text: '• Правый клик — контекстное меню.' }),
      el('div', { text: '• «/» — поиск; Esc — закрыть.' }),
      el('div', { text: '• Внизу — шкала эпох и окно времени.' }),
    ]),
    el('h3', { text: 'Честность базы' }),
    el('div', { class: 'small muted', style: { lineHeight: '1.5' } }, [
      el('div', { text: 'База — курируемая выборка (research-draft): датировки приблизительны, ранние эпохи представлены скупо, связи показываются только при наличии обоснования и источника.' }),
      el('div', { text: 'Отсутствие связи — это пробел, а не вывод об отсутствии влияния.' }),
    ]),
    el('div', { class: 'row' }, [el('button', { class: 'btn', type: 'button', text: 'Закрыть', onClick: () => showHelp() })]),
  ]);
  document.body.append(pop);
  helpPop = pop;
}

/* ---------- клавиатурная навигация по карте ---------- */
function setupKeyboard() {
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (ctxMenu) return;
      if (filters.isOpen()) { filters.toggle(false); return; }
      if (comparison.isOpen()) { comparison.toggle(false); return; }
      if (geography.isOpen()) { geography.toggle(false); return; }
      if (helpPop) { showHelp(); return; }
      if (state.snapshot.focusMode) { actions.clearFocus(); return; }
      if (infoPanel.isOpen()) { infoPanel.close(); return; }
      return;
    }
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const cam = renderer?.getCamera();
    if (!cam) return;
    const pan = 60 / cam.zoom;
    if (ev.key === 'Backspace') { ev.preventDefault(); actions.back(); }
    else if (ev.key === '+' || ev.key === '=') { renderer.zoomAt(1.25, renderer.getViewport().W / 2, renderer.getViewport().H / 2); }
    else if (ev.key === '-') { renderer.zoomAt(0.8, renderer.getViewport().W / 2, renderer.getViewport().H / 2); }
    else if (ev.key === 'ArrowLeft') { keyboardPan(-pan, 0); }
    else if (ev.key === 'ArrowRight') { keyboardPan(pan, 0); }
    else if (ev.key === 'ArrowUp') { keyboardPan(0, -pan); }
    else if (ev.key === 'ArrowDown') { keyboardPan(0, pan); }
    else if (ev.key === 'Home' || ev.key === '0') { renderer.resetView(); }
    else if (ev.key === 'Tab' && state.snapshot.selectedId) {
      // Tab при выбранном узле — перейти к соседнему связанному узлу
      const rels = model?.graph.relationsOf(state.snapshot.selectedId) || [];
      if (rels.length) {
        ev.preventDefault();
        const cur = rels.findIndex((r) => (r.from === state.snapshot.selectedId ? r.to : r.from) === state.lastNeighbor);
        const next = rels[(cur + 1) % rels.length];
        const other = next.from === state.snapshot.selectedId ? next.to : next.from;
        state.lastNeighbor = other;
        actions.selectNode(other);
      }
    }
  });
}
function keyboardPan(dx, dy) {
  const cam = renderer.getCamera();
  renderer.setCamera({ x: cam.x + dx, y: cam.y + dy });
}

/* ---------- баннер маршрута ---------- */
bus.on('route-walk', (p) => {
  let elBanner = document.getElementById('route-banner');
  if (elBanner) elBanner.remove();
  if (!p || !p.route) return;
  const b = el('div', { class: 'focus-banner', id: 'route-banner', role: 'status', style: { top: '94px' } }, [
    el('span', {}, [
      el('strong', { text: `Маршрут: ` }),
      el('span', { text: `${p.route.title} — шаг ${p.index + 1} из ${p.total}` }),
    ]),
    el('button', { type: 'button', text: '← назад', onClick: () => routeRunner.prev() }),
    el('button', { type: 'button', text: 'далее →', onClick: () => routeRunner.next() }),
    el('button', { type: 'button', text: 'завершить', onClick: () => routeRunner.stop() }),
  ]);
  stage.append(b);
});

/* ---------- загрузка индекса поиска ---------- */
async function loadSearchIndex() {
  try {
    if (CONFIG.paths.searchIndex) {
      const res = await fetch(CONFIG.paths.searchIndex);
      if (res.ok) return deserializeIndex(await res.json());
    }
  } catch (error) { console.warn('search-index недоступен, будет собран локальный индекс', error); }
  return null; // fallback: модель соберёт индекс сама после загрузки всех магистралей
}

/* ---------- сохранение/восстановление состояния исследования ---------- */
const STATE_KEY = 'research-state';
function saveResearchState() {
  try {
    const snap = state.toJSON();
    storage.set(STATE_KEY, {
      selectedId: snap.selectedId, selectedTrunk: snap.selectedTrunk, selectedBranch: snap.selectedBranch,
      expandedTrunks: snap.expandedTrunks, expandedBranches: snap.expandedBranches, savedAt: new Date().toISOString(),
    });
  } catch { /* хранилище недоступно — не критично */ }
}
const saveResearchStateDebounced = debounce(saveResearchState, 400);
for (const ev of ['select', 'navigate', 'state']) bus.on(ev, saveResearchStateDebounced);

async function restoreResearchState() {
  const saved = storage.get(STATE_KEY, null);
  if (!saved || typeof saved !== 'object') return false;
  const trunkIds = new Set(state.meta.trunks.map((t) => t.id));
  const trunks = (saved.expandedTrunks || []).filter((id) => trunkIds.has(id));
  if (!trunks.length) return false;
  const results = await Promise.all(trunks.map((id) => loadTrunkData(id)));
  if (!results.some(Boolean)) return false;
  rebuildModel();
  for (const id of trunks) state.expandTrunk(id);
  for (const key of (saved.expandedBranches || [])) if (key && trunks.includes(key.split(':')[0])) state.expandBranch(key);
  state.snapshot.selectedTrunk = saved.selectedTrunk && trunkIds.has(saved.selectedTrunk) ? saved.selectedTrunk : trunks[0];
  state.snapshot.selectedBranch = saved.selectedBranch || null;
  state.snapshot.view = 'branch';
  if (saved.selectedId && model.graph.hasNode(saved.selectedId)) {
    await ensureNeighborsLoaded(saved.selectedId);
    navigatorCtl.openNode(model.graph.getNode(saved.selectedId));
    refreshNeighbors();
    state.snapshot.view = 'detail';
    renderer?.focusOnNode(saved.selectedId);
  } else {
    bus.emit('navigate', { view: 'branch', restored: true });
  }
  return true;
}

/* ---------- старт ---------- */
async function bootApp() {
  try {
    if (!window.matchMedia || !stage || !canvas) throw new Error('Не найдены элементы каркаса страницы.');
    const [meta, sources, routes, stats, bundles, searchData] = await Promise.all([
      loader.loadMeta(),
      loader.loadSources(),
      loader.loadRoutes(),
      loader.json(CONFIG.paths.stats, { optional: true }),
      loader.json(CONFIG.paths.bundles, { optional: true }),
      loadSearchIndex(),
    ]);
    if (!meta?.trunks?.length) throw new Error('data/meta.json пуст или не загружен.');
    state.meta = meta;
    state.sources = sources || { sources: [] };
    state.routes = routes || { routes: [] };
    state.stats = stats || null;
    state.bundles = bundles?.bundles || [];
    state.searchData = searchData;

    // Первичная модель без магистралей — раскладка уже знает углы пучков по meta
    rebuildModel();
    // Загружаем одну стартовую магистраль, чтобы обзор не был «пустым» (и проверить тракт данных)
    await loadTrunkData('A');
    rebuildModel();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer = createNetworkRenderer({ canvas, state, bus, reducedMotion });
    renderer.setData(model, layout);
    renderer.resize();

    navigatorCtl = createNavigator(state, bus);
    buildTopbar();
    // поиск (вставляется в собранную верхнюю панель)
    const searchIndexData = searchData || model.searchIndex;
    // архивный слой: только поиск/список с пометкой, не граф (см. core/archive-adapter.js)
    const archive = createArchiveLoader({
      base: new URL(CONFIG.paths.archiveBase, document.baseURI).href,
      centuries: CONFIG.paths.archiveCenturies,
      curatedUrl: new URL(CONFIG.paths.archiveCurated, document.baseURI).href,
    });
    searchCtl = createSearchComponent({
      topbar: topbarEl, index: searchIndexData, state, bus, workerUrl: CONFIG.paths.searchWorker,
      indexUrl: new URL(CONFIG.paths.searchIndex, document.baseURI).href,
      onPick: (id) => actions.selectNode(id), archive,
    });
    bus.on('archive', ({ record }) => infoPanel.renderArchive(record));
    setupKeyboard();

    createMapOverlay({ stage, state, bus, renderer, actions });
    attachNetworkInteraction({ canvas, renderer, getState: () => state, actions, bus, onContextMenu: showContextMenu });

    // восстановить прошлое состояние исследования (если есть) — не критично при ошибке
    restoreResearchState().catch((error) => console.warn('[history] состояние не восстановлено:', error));

    window.addEventListener('resize', debounce(() => renderer.resize(), 80));
    if (window.ResizeObserver) new ResizeObserver(() => renderer.resize()).observe(stage);
    if (window.matchMedia('(prefers-color-scheme: light)').matches) document.body.classList.add('light-os');

    // офлайн/PWA: регистрируем service worker модуля (не критично, если недоступно)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('[history] service worker не зарегистрирован:', error?.message || error));
    }

    boot.hidden = true;
    bus.emit('ready', { model });
    console.info('[history] карта готова:', { nodes: model.nodes.length, trunks: state.loadedTrunks.size });
  } catch (error) {
    console.error('[history] ошибка запуска:', error);
    boot.classList.add('error');
    const msg = boot.querySelector('.boot-error') || boot.appendChild(el('div', { class: 'boot-error' }));
    msg.textContent = `Не удалось запустить атлас: ${error.message}. Проверьте, что файлы data/ доступны рядом с index.html.`;
  }
}

bootApp();
