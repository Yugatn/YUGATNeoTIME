/* Сравнение эпох: сводка по двум и более эпохам из данных (не из «интересных фактов»). */

import { el, clear } from '../../assets/js/dom.js';

export function createComparison({ stage, state, bus, actions }) {
  const panel = el('div', { class: 'compare-panel', id: 'compare-panel', hidden: true, role: 'dialog', 'aria-label': 'Сравнение эпох' });
  stage.append(panel);
  let open = false;

  function nodesOfEra(era) {
    return state.model.nodes.filter((n) => state.model.erasOf(n).includes(era.id));
  }

  function summarize(era, nodes) {
    const byTrunk = new Map();
    for (const n of nodes) {
      if (!byTrunk.has(n.trunk)) byTrunk.set(n.trunk, []);
      byTrunk.get(n.trunk).push(n);
    }
    const statuses = new Map();
    for (const n of nodes) statuses.set(n.epistemicStatus, (statuses.get(n.epistemicStatus) || 0) + 1);
    return { nodes, byTrunk, statuses };
  }

  function render() {
    clear(panel);
    const eras = state.snapshot.compareEras.length ? state.snapshot.compareEras : (state.model?.eras || []).map((e) => e.id);
    const chosen = eras.map((id) => state.model.eraById(id)).filter(Boolean);
    const head = el('div', { class: 'cp-head' }, [
      el('h2', { text: 'Сравнение эпох' }),
      el('span', { class: 'muted small', text: `${chosen.length} эпох` }),
      el('button', { class: 'btn ghost', type: 'button', text: '✕', 'aria-label': 'Закрыть сравнение', onClick: () => toggle(false) }),
    ]);
    panel.append(head);
    const body = el('div', { class: 'cp-body scroll' });
    const grid = el('div', { class: 'compare-grid' });
    for (const era of chosen) {
      const nodes = nodesOfEra(era);
      const sum = summarize(era, nodes);
      const col = el('div', { class: 'compare-col' });
      col.append(el('h3', { text: era.title }));
      col.append(el('div', { class: 'muted small', text: `${nodes.length} объектов в базе` }));
      col.append(el('h4', { text: 'Магистрали' }));
      const ul = el('ul');
      for (const [trunk, list] of [...sum.byTrunk.entries()].sort((a, b) => b[1].length - a[1].length)) {
        ul.append(el('li', {}, [`${state.model.trunkOf(trunk)?.title || trunk} (${list.length})`]));
      }
      col.append(ul);
      col.append(el('h4', { text: 'Эпистемические статусы' }));
      col.append(el('div', { class: 'small muted', text: [...sum.statuses.entries()].map(([s, c]) => `${s} ${c}`).join(' · ') || '—' }));
      col.append(el('h4', { text: 'Примеры объектов' }));
      const list = el('div');
      for (const n of nodes.slice(0, 6)) {
        const b = el('button', { class: 'c-node', type: 'button', text: n.title });
        b.addEventListener('click', () => actions.selectNode(n.id));
        list.append(b);
      }
      col.append(list);
      grid.append(col);
    }
    body.append(grid);
    body.append(el('div', { class: 'muted tiny', style: { marginTop: '8px' }, text: 'Сравнение показывает состав базы по эпохам, а не «уровень развития»: выборка намеренно неполна, а ранние эпохи представлены меньшим числом объектов.' }));
    panel.append(body);
  }

  function toggle(force) {
    open = force !== undefined ? force : !open;
    panel.hidden = !open;
    if (open) render();
    return open;
  }

  bus.on('filter', () => { if (open) render(); });

  return { toggle, render, panel, isOpen: () => open };
}
