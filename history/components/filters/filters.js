/* Фильтры: типы объектов, эпистемические статусы, регионы, семейства связей.
 * Панель — поповер из верхней панели и вкладка «Фильтры» в боковой панели. */

import { el, clear } from '../../assets/js/dom.js';
import { CONFIG } from '../../assets/js/config.js';

const STATUSES = ['OBSERVED', 'DERIVED', 'CLAIMED', 'NOT_TESTED', 'CONFLICTED', 'RESIDUAL'];
const FAMILY_KEYS = ['causal', 'order', 'parallel', 'contact', 'conflict', 'dispute', 'hypothesis'];

export function createFilters({ stage, state, bus }) {
  const pop = el('div', { class: 'settings-pop', id: 'filters-pop', hidden: true, role: 'dialog', 'aria-label': 'Фильтры' });
  stage.append(pop);
  let open = false;

  function toggleValue(list, value) {
    const arr = list ? [...list] : [];
    const i = arr.indexOf(value);
    if (i >= 0) arr.splice(i, 1); else arr.push(value);
    return arr.length ? arr : null;
  }

  function apply(key, value) {
    const f = state.snapshot.filter;
    const next = toggleValue(f[key], value);
    state.setFilter(key, next);
    bus.emit('filter', { key, value: next });
    render();
  }

  function render() {
    if (!open) return;
    clear(pop);
    const f = state.snapshot.filter;

    const clearRow = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, [
      el('strong', { text: 'Фильтры карты', style: { fontSize: '13px' } }),
      el('button', { class: 'btn ghost', type: 'button', text: 'Сбросить', onClick: () => { state.resetFilters(); bus.emit('filter', {}); render(); } }),
    ]);
    pop.append(clearRow);

    pop.append(el('h3', { text: 'Тип объекта' }));
    for (const [key, label] of Object.entries(CONFIG.typeLabels)) {
      pop.append(toggleRow(label, f.types?.includes(key), () => apply('types', key)));
    }

    pop.append(el('h3', { text: 'Эпистемический статус' }));
    for (const s of STATUSES) {
      const row = toggleRow(CONFIG.epistemicLabels[s] || s, f.statuses?.includes(s), () => apply('statuses', s));
      pop.append(row);
    }

    pop.append(el('h3', { text: 'Регион' }));
    for (const region of (state.model?.regions || [])) {
      pop.append(toggleRow(region.title, f.regions?.includes(region.id), () => apply('regions', region.id)));
    }

    pop.append(el('h3', { text: 'Семейство связей (видны связи этих семейств)' }));
    for (const key of FAMILY_KEYS) {
      const fam = state.model?.meta?.relationFamilies?.[key];
      const label = typeof fam === 'string' ? fam : (fam?.title || key);
      pop.append(toggleRow(label, f.families?.includes(key), () => apply('families', key)));
    }

    pop.append(el('div', { class: 'row' }, [
      el('button', { class: 'btn', type: 'button', text: 'Готово', onClick: () => toggle(false) }),
    ]));
  }

  function toggleRow(label, checked, onChange) {
    const input = el('input', { type: 'checkbox', checked: checked ? true : null });
    input.addEventListener('change', onChange);
    return el('label', {}, [input, el('span', { text: label })]);
  }

  function toggle(force) {
    open = force !== undefined ? force : !open;
    pop.hidden = !open;
    if (open) render();
    return open;
  }

  bus.on('filter', () => { if (open) render(); });
  document.addEventListener('pointerdown', (ev) => {
    if (open && !pop.contains(ev.target) && !ev.target.closest?.('#btn-filters')) toggle(false);
  });

  return { toggle, pop, isOpen: () => open };
}
