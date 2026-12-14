/* Простая шина событий: компоненты общаются через неё, не зная друг о друге. */

export function createEventBus() {
  const listeners = new Map();
  return {
    on(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
      return () => listeners.get(type)?.delete(handler);
    },
    off(type, handler) {
      listeners.get(type)?.delete(handler);
    },
    emit(type, payload) {
      const set = listeners.get(type);
      if (set) for (const handler of [...set]) {
        try { handler(payload); } catch (error) { console.error(`[event-bus] ${type}:`, error); }
      }
      const any = listeners.get('*');
      if (any) for (const handler of [...any]) {
        try { handler({ type, payload }); } catch (error) { console.error('[event-bus] *:', error); }
      }
    },
  };
}
