/* Web Worker поиска: загружает сериализованный индекс один раз и отвечает на запросы.
 * Сообщения: {type:'init', index} | {type:'search', seq, query, filters, limit}
 * Ответ: {type:'ready'} | {type:'results', seq, results:[{id, score, doc}]} */

import { deserializeIndex, searchIndex } from '../../core/search-engine.js';

let index = null;

self.onmessage = async (ev) => {
  const msg = ev.data || {};
  if (msg.type === 'init') {
    try {
      let data = msg.index;
      if (!data) {
        const res = await fetch(msg.url);
        data = await res.json();
      }
      index = deserializeIndex(data);
      self.postMessage({ type: 'ready', size: index.size });
    } catch (error) {
      self.postMessage({ type: 'error', message: String(error?.message || error) });
    }
    return;
  }
  if (msg.type === 'search') {
    if (!index) { self.postMessage({ type: 'results', seq: msg.seq, results: [] }); return; }
    const results = searchIndex(index, msg.query, { limit: msg.limit || 40, filters: msg.filters || null });
    self.postMessage({ type: 'results', seq: msg.seq, results });
  }
};
