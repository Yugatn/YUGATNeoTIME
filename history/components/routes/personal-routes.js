/* Личные маршруты: пользователь собирает ссылки на реальные узлы базы (localStorage).
 * Маршрут — набор ссылок (id узлов), не копия данных. */

import { safeStorage } from '../../assets/js/dom.js';
import { CONFIG } from '../../assets/js/config.js';

export function createPersonalRoutes({ state, bus, storage = safeStorage(CONFIG.storagePrefix) }) {
  const KEY = 'personal-route';
  let items = normalize(storage.get(KEY, []));

  function normalize(list) {
    if (!Array.isArray(list)) return [];
    return list.filter((x) => x && typeof x.nodeId === 'string').map((x) => ({ nodeId: x.nodeId, addedAt: x.addedAt || null }));
  }
  function persist() { storage.set(KEY, items); bus.emit('personal-routes', { count: items.length }); }

  return {
    list() { return items.slice(); },
    count() { return items.length; },
    has(nodeId) { return items.some((x) => x.nodeId === nodeId); },
    add(nodeId) {
      if (!nodeId || this.has(nodeId)) return false;
      if (state.model && !state.model.graph.hasNode(nodeId)) return false; // только реальные узлы
      items.push({ nodeId, addedAt: new Date().toISOString().slice(0, 10) });
      persist();
      return true;
    },
    remove(nodeId) {
      const before = items.length;
      items = items.filter((x) => x.nodeId !== nodeId);
      if (items.length !== before) { persist(); return true; }
      return false;
    },
    toggle(nodeId) { return this.has(nodeId) ? (this.remove(nodeId), false) : this.add(nodeId); },
    clear() { items = []; persist(); },
    /* Маршрут из личных узлов — в том же формате, что и data/routes/routes.json. */
    toRoute() {
      if (!items.length) return null;
      return {
        id: 'personal-route', title: 'Мой маршрут', summary: 'Личная подборка объектов (хранится локально в браузере).',
        nodeIds: items.map((x) => x.nodeId), personal: true,
        notice: 'Личный маршрут — подборка ссылок на реальные узлы. Соседние шаги не обязательно связаны причинной связью.',
      };
    },
  };
}
