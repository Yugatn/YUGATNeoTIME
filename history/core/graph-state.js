/* Состояние исследования: что раскрыто, что выбрано, история навигации.
 * Не зависит от рендерера; сериализуется для восстановления после перезагрузки. */

export function createGraphState(initial = {}) {
  const state = {
    view: 'overview',            // overview | branch | detail
    expandedTrunks: new Set(initial.expandedTrunks || []),
    expandedBranches: new Set(initial.expandedBranches || []),
    selectedId: initial.selectedId || null,
    selectedTrunk: initial.selectedTrunk || null,
    selectedBranch: initial.selectedBranch || null,
    focusMode: null,             // null | origin | consequences | parallel | chain
    focusIds: new Set(),
    focusEdges: new Set(),
    emphasisIds: new Set(),      // соседи выбранного узла (подсветка его окружения)
    emphasisEdges: new Set(),
    filter: Object.assign({ trunks: null, eras: null, regions: null, types: null, statuses: null, families: null, query: '' }, initial.filter || {}),
    history: [],                 // стек навигации: {type:'select'|'expand'|'view', ...}
    compareEras: [],
  };

  const api = {
    get snapshot() { return state; },
    /* --- раскрытие --- */
    expandTrunk(trunk) { state.expandedTrunks.add(trunk); },
    collapseTrunk(trunk) { state.expandedTrunks.delete(trunk); },
    isTrunkExpanded(trunk) { return state.expandedTrunks.has(trunk); },
    expandBranch(key) { state.expandedBranches.add(key); },
    collapseBranch(key) { state.expandedBranches.delete(key); },
    isBranchExpanded(key) { return state.expandedBranches.has(key); },
    /* --- выбор --- */
    select(id, { trunk = null, branch = null } = {}) {
      state.selectedId = id;
      if (trunk) state.selectedTrunk = trunk;
      if (branch) state.selectedBranch = branch;
      state.view = 'detail';
    },
    clearSelection() {
      state.selectedId = null;
      state.view = state.expandedTrunks.size ? 'branch' : 'overview';
    },
    /* --- режимы исследования --- */
    setFocus(mode, ids = [], edges = []) {
      state.focusMode = mode;
      state.focusIds = new Set(ids);
      state.focusEdges = new Set(edges);
    },
    clearFocus() {
      state.focusMode = null;
      state.focusIds = new Set();
      state.focusEdges = new Set();
    },
    /* Подсветка окружения выбранного узла (соседи и инцидентные связи). */
    setEmphasis(ids = [], edges = []) {
      state.emphasisIds = new Set(ids);
      state.emphasisEdges = new Set(edges);
    },
    clearEmphasis() {
      state.emphasisIds = new Set();
      state.emphasisEdges = new Set();
    },
    /* --- фильтры --- */
    setFilter(key, value) { state.filter[key] = value; },
    resetFilters() {
      Object.assign(state.filter, { trunks: null, eras: null, regions: null, types: null, statuses: null, families: null, query: '' });
    },
    setCompareEras(list) { state.compareEras = [...list]; },
    /* --- история навигации --- */
    pushHistory(entry) { state.history.push(entry); if (state.history.length > 60) state.history.shift(); },
    popHistory() { return state.history.pop() || null; },
    /* --- сериализация --- */
    toJSON() {
      return {
        view: state.view,
        expandedTrunks: [...state.expandedTrunks],
        expandedBranches: [...state.expandedBranches],
        selectedId: state.selectedId,
        selectedTrunk: state.selectedTrunk,
        selectedBranch: state.selectedBranch,
        filter: { ...state.filter },
        compareEras: [...state.compareEras],
      };
    },
  };
  return api;
}
