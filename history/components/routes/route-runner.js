/* Проведение по исследовательскому маршруту: пошаговое открытие узлов.
 * Маршрут хранит только id реальных узлов; шаги не утверждают прямую связь между соседями. */

export function createRouteRunner({ state, bus, actions }) {
  let active = null; // {route, index}

  function start(routeId) {
    const route = (state.model?.routes || []).find((r) => r.id === routeId);
    if (!route || !route.nodeIds?.length) { bus.emit('toast', { text: 'Маршрут не найден или пуст.' }); return null; }
    active = { route, index: 0 };
    emitStep();
    return active;
  }

  function emitStep() {
    if (!active) return;
    const id = active.route.nodeIds[active.index];
    bus.emit('route-walk', {
      route: active.route, index: active.index, total: active.route.nodeIds.length, id,
    });
    if (id) actions.selectNode(id, { fromRoute: true });
  }

  function next() {
    if (!active) return false;
    if (active.index >= active.route.nodeIds.length - 1) { stop(); return false; }
    active.index++;
    emitStep();
    return true;
  }

  function prev() {
    if (!active || active.index <= 0) return false;
    active.index--;
    emitStep();
    return true;
  }

  function stop() {
    if (!active) return;
    const done = { ...active };
    active = null;
    bus.emit('route-walk', { route: null, done });
  }

  function status() { return active ? { route: active.route, index: active.index, total: active.route.nodeIds.length } : null; }

  return { start, next, prev, stop, status };
}
