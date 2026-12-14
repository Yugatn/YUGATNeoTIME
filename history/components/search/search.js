/* Поиск по базе: строка запроса + выпадающая панель результатов.
 * Работает с готовым индексом (deserializeIndex); поддерживает Worker (если доступен)
 * и синхронный fallback. Поиск независим от рендерера. */

import { CONFIG } from '../../assets/js/config.js';
import { el, clear, debounce } from '../../assets/js/dom.js';
import { searchIndex } from '../../core/search-engine.js';

export function createSearchComponent({ topbar, index, state, bus, workerUrl, indexUrl, onPick, archive = null }) {
  const wrap = el('div', { class: 'search-wrap', role: 'search' });
  const input = el('input', {
    type: 'search', placeholder: 'Найти: событие, идею, цивилизацию…', autocomplete: 'off',
    'aria-label': 'Поиск по исторической базе', 'aria-controls': 'search-results', 'aria-expanded': 'false', id: 'search-input',
  });
  const icon = el('span', { class: 'search-icon', 'aria-hidden': 'true', text: '⌕' });
  const kbd = el('kbd', { text: '/' });
  const results = el('div', { class: 'search-results', id: 'search-results', role: 'listbox', hidden: true });
  wrap.append(icon, input, kbd, results);
  // вставляем перед распоркой (если она есть), чтобы поиск был в середине панели
  const spacer = topbar.querySelector?.('.spacer');
  if (spacer) topbar.insertBefore(wrap, spacer); else topbar.append(wrap);

  let worker = null;
  let workerReady = false;
  let seq = 0;
  let current = [];
  let activeIdx = -1;

  if (workerUrl && typeof Worker !== 'undefined') {
    try {
      worker = new Worker(workerUrl, { type: 'module' });
      worker.onmessage = (ev) => {
        const msg = ev.data || {};
        if (msg.type === 'ready') { workerReady = true; return; }
        if (msg.type === 'results' && msg.seq === seq) renderResults(msg.results);
      };
      worker.onerror = () => { worker = null; workerReady = false; };
      if (indexUrl) worker.postMessage({ type: 'init', url: indexUrl });
    } catch { worker = null; }
  }

  function runLocal(query) {
    const filters = state.snapshot.filter;
    return searchIndex(index, query, { limit: CONFIG.search.limit, filters: hasActiveFilter(filters) ? filters : null });
  }
  function hasActiveFilter(f) {
    return !!(f.trunks?.length || f.eras?.length || f.regions?.length || f.types?.length || f.statuses?.length);
  }

  const doSearch = debounce((query) => {
    seq++;
    if (query.trim().length < CONFIG.search.minQuery) { hide(); bus.emit('search', { query, results: [] }); return; }
    if (worker) {
      worker.postMessage({ type: 'search', seq, query, filters: hasActiveFilter(state.snapshot.filter) ? state.snapshot.filter : null, limit: CONFIG.search.limit });
      // если воркер не готов за разумное время — локальный поиск всё равно сработает
      if (!workerReady) renderResults(runLocal(query));
    } else {
      renderResults(runLocal(query));
    }
  }, CONFIG.search.debounceMs);

  function renderResults(list) {
    current = list || [];
    activeIdx = -1;
    clear(results);
    const q = input.value.trim();
    if (!current.length) {
      results.append(el('div', { class: 'sr-empty', text: `В графе ничего не найдено по «${q}».` }));
      show();
      bus.emit('search', { query: q, results: [] });
      if (archive) runArchiveSearch(q);
      return;
    }
    const groups = new Map();
    for (const r of current) {
      const doc = r.doc || {};
      const key = (doc.trunk || '?');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    for (const [trunk, items] of groups) {
      const meta = state.model?.trunkOf(trunk);
      results.append(el('div', { class: 'sr-group', text: `${trunk} · ${meta?.title || 'Магистраль'} (${items.length})` }));
      for (const r of items) {
        const doc = r.doc || {};
        const btn = el('button', { class: 'sr-item', role: 'option', 'data-id': doc.id, type: 'button' }, [
          el('span', { class: 'sr-title', text: doc.title || doc.id }),
          el('span', { class: 'sr-meta', text: `${doc.date?.display || ''} · ${CONFIG.typeLabels[doc.type] || doc.type || ''}` }),
        ]);
        btn.addEventListener('click', () => pick(doc.id));
        results.append(btn);
      }
    }
    show();
    bus.emit('search', { query: q, results: current.map((r) => ({ id: r.id, score: r.score })) });
    if (archive) runArchiveSearch(q);
  }

  /* Архивный слой: поиск по calendar/history/*.v1.json — с явной пометкой «машинный перевод,
     требует проверки»; записи не входят в граф и не имеют типизированных связей. */
  let archiveSeq = 0;
  async function runArchiveSearch(query) {
    const my = ++archiveSeq;
    if (String(query || '').trim().length < 3) return;
    let records = [];
    try { records = await archive.search(query, { limit: 12 }); } catch { records = []; }
    if (my !== archiveSeq) return; // устарел (новый запрос)
    if (!records.length) {
      if (!current.length) results.append(el('div', { class: 'sr-empty', text: `Ничего не найдено по «${query}» (ни в графе, ни в архиве).` }));
      return;
    }
    const emptyNote = results.querySelector?.('.sr-empty');
    if (emptyNote) emptyNote.remove();
    const group = el('div', { class: 'sr-group', text: `Архив · машинный перевод, требует проверки (${records.length})` });
    results.append(group);
    for (const r of records) {
      const btn = el('button', { class: 'sr-item sr-archive', role: 'option', type: 'button' }, [
        el('span', { class: 'sr-title', text: r.title || '—' }),
        el('span', { class: 'sr-meta', text: `${r.dateRaw || ''} · ${r.region} · ${r.category} · не в графе` }),
      ]);
      btn.addEventListener('click', () => { hide(); input.blur(); bus.emit('archive', { record: r }); });
      results.append(btn);
    }
    show();
  }

  function pick(id) {
    hide();
    input.blur();
    if (onPick) onPick(id);
    else bus.emit('navigate-node', { id });
  }

  function show() { results.hidden = false; input.setAttribute('aria-expanded', 'true'); }
  function hide() { results.hidden = true; input.setAttribute('aria-expanded', 'false'); }

  input.addEventListener('input', () => doSearch(input.value));
  input.addEventListener('focus', () => { if (input.value.trim().length >= CONFIG.search.minQuery) doSearch(input.value); });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { hide(); input.blur(); return; }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      const items = [...results.querySelectorAll('.sr-item')];
      if (!items.length) return;
      ev.preventDefault();
      activeIdx = (activeIdx + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((it, i) => it.classList.toggle('active', i === activeIdx));
      items[activeIdx].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (ev.key === 'Enter') {
      const items = [...results.querySelectorAll('.sr-item')];
      const target = items[activeIdx >= 0 ? activeIdx : 0];
      if (target) { ev.preventDefault(); pick(target.dataset.id); }
    }
  });
  // клик вне — скрыть
  document.addEventListener('pointerdown', (ev) => {
    if (!wrap.contains(ev.target)) hide();
  });
  // горячая клавиша "/" — фокус в поиск
  document.addEventListener('keydown', (ev) => {
    if (ev.key === '/' && !isTypingTarget(ev.target)) { ev.preventDefault(); input.focus(); input.select(); }
  });

  function isTypingTarget(t) {
    const tag = t?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable;
  }

  return {
    input, results, wrap,
    setQuery(q) { input.value = q; doSearch(q); },
    clear() { input.value = ''; hide(); clear(results); },
    destroy() { if (worker) worker.terminate(); },
  };
}
