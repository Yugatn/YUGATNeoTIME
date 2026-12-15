/* Навигация по уровням: общая сеть → ветвь → карточка, с возвратом без потери контекста.
 * Чистая логика поверх state; рендерер лишь подписывается на изменения. */

export function createNavigator(state, bus) {
  function emit(type, payload) { if (bus) bus.emit(type, payload); }

  return {
    openOverview() {
      state.snapshot.view = 'overview';
      state.pushHistory({ type: 'view', view: 'overview' });
      emit('navigate', { view: 'overview' });
    },
    openTrunk(trunkId) {
      state.expandTrunk(trunkId);
      state.snapshot.view = 'branch';
      state.snapshot.selectedTrunk = trunkId;
      state.pushHistory({ type: 'trunk', trunkId, view: 'branch' });
      emit('navigate', { view: 'branch', trunkId });
    },
    toggleTrunk(trunkId) {
      if (state.isTrunkExpanded(trunkId)) {
        state.collapseTrunk(trunkId);
        emit('navigate', { view: state.snapshot.view, trunkId, collapsed: true });
      } else {
        this.openTrunk(trunkId);
      }
    },
    openBranch(trunkId, branchId) {
      const key = `${trunkId}:${branchId}`;
      state.expandTrunk(trunkId);
      state.expandBranch(key);
      state.snapshot.selectedTrunk = trunkId;
      state.snapshot.selectedBranch = branchId;
      state.snapshot.view = 'branch';
      state.pushHistory({ type: 'branch', trunkId, branchId, view: 'branch' });
      emit('navigate', { view: 'branch', trunkId, branchId });
    },
    toggleBranch(trunkId, branchId) {
      const key = `${trunkId}:${branchId}`;
      if (state.isBranchExpanded(key)) {
        state.collapseBranch(key);
        emit('navigate', { view: state.snapshot.view, trunkId, branchId, collapsed: true });
      } else {
        this.openBranch(trunkId, branchId);
      }
    },
    openNode(node, { remember = true } = {}) {
      state.select(node.id, { trunk: node.trunk, branch: node.branch });
      if (remember) state.pushHistory({ type: 'node', id: node.id, view: 'detail' });
      emit('select', { id: node.id });
      emit('navigate', { view: 'detail', id: node.id });
    },
    back() {
      const entry = state.popHistory();
      if (!entry) return false;
      if (entry.type === 'node' && entry.prev) {
        state.snapshot.selectedId = entry.prev.id || null;
        state.snapshot.view = entry.prev.view;
      } else {
        state.clearSelection();
      }
      emit('navigate', { view: state.snapshot.view, id: state.snapshot.selectedId, back: true });
      return true;
    },
  };
}
