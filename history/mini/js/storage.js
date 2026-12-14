/* Локальное хранилище мини-аппа: избранное, сохранённые эпохи, история просмотра,
 * личные заметки и «продолжить исследование». Всё хранится только на устройстве,
 * регистрация не нужна. Если localStorage недоступен, работает память вкладки. */

export const STORAGE_PREFIX = 'yugatneo.history.mini.v1.';

export function memoryBackend() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

function defaultBackend() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probe = 'yugatneo.history.mini.probe';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    }
  } catch { /* доступ запрещён — работаем в памяти */ }
  return memoryBackend();
}

export function createStorage({ prefix = STORAGE_PREFIX, backend = defaultBackend() } = {}) {
  function read(key, fallback) {
    try {
      const raw = backend.getItem(prefix + key);
      if (raw === null || raw === undefined) return fallback;
      const value = JSON.parse(raw);
      return value === null || value === undefined ? fallback : value;
    } catch { return fallback; }
  }
  function write(key, value) {
    try { backend.setItem(prefix + key, JSON.stringify(value)); } catch { /* квота или запрет */ }
  }
  function remove(key) {
    try { backend.removeItem(prefix + key); } catch { /* нет доступа */ }
  }

  function toggleIdList(key, id) {
    const list = Array.isArray(read(key, [])) ? read(key, []) : [];
    const index = list.indexOf(id);
    if (index >= 0) list.splice(index, 1); else list.unshift(id);
    write(key, list);
    return index < 0;
  }

  return {
    /* Избранные объекты */
    favorites() { return read('favorites', []); },
    isFavorite(id) { return read('favorites', []).includes(id); },
    toggleFavorite(id) { return toggleIdList('favorites', id); },

    /* Сохранённые эпохи */
    savedEras() { return read('saved-eras', []); },
    isSavedEra(id) { return read('saved-eras', []).includes(id); },
    toggleSavedEra(id) { return toggleIdList('saved-eras', id); },

    /* История просмотра: свежие сверху, без повторов, не более 40 записей */
    history() { return read('history', []); },
    pushHistory(kind, id, title) {
      if (!id) return;
      const list = read('history', []).filter((item) => item && !(item.kind === kind && item.id === id));
      list.unshift({ kind, id, title: title || id, ts: Date.now() });
      write('history', list.slice(0, 40));
    },
    clearHistory() { remove('history'); },

    /* Личные заметки: { [objectId]: text } */
    getNote(id) { return read('notes', {})[id] || ''; },
    setNote(id, text) {
      const notes = read('notes', {});
      const value = String(text || '').trim();
      if (value) notes[id] = value; else delete notes[id];
      write('notes', notes);
    },
    notes() {
      const notes = read('notes', {});
      return Object.entries(notes).map(([id, text]) => ({ id, text }));
    },

    /* «Продолжить исследование» */
    getLast() { return read('last', null); },
    setLast(kind, id, title) {
      if (kind && id) write('last', { kind, id, title: title || id, ts: Date.now() });
    },

    clearAll() {
      for (const key of ['favorites', 'saved-eras', 'history', 'notes', 'last']) remove(key);
    },
  };
}
