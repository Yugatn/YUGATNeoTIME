/* География: группировка узлов по местам (locations), координат нет — их нельзя выдумывать.
 * Показывает список мест по регионам; узлы кликабельны. */

import { el, clear } from '../../assets/js/dom.js';

export function createGeography({ stage, state, bus, actions }) {
  const panel = el('div', { class: 'geo-panel', id: 'geo-panel', hidden: true, role: 'dialog', 'aria-label': 'География' });
  stage.append(panel);
  let open = false;

  function placeKey(node) {
    const l = (node.locations || [])[0];
    return l ? l.name : (node.region?.[0] || 'без привязки');
  }

  function render() {
    clear(panel);
    const nodes = state.model.nodes;
    const byRegion = new Map();
    for (const node of nodes) {
      const reg = (node.region || [])[0] || 'global';
      if (!byRegion.has(reg)) byRegion.set(reg, new Map());
      const places = byRegion.get(reg);
      for (const loc of (node.locations?.length ? node.locations : [{ name: 'локация не указана' }])) {
        if (!places.has(loc.name)) places.set(loc.name, { modern: loc.modern || '', nodes: [] });
        places.get(loc.name).nodes.push(node);
      }
    }
    const head = el('div', { class: 'gp-head' }, [
      el('h2', { text: 'География объектов' }),
      el('button', { class: 'btn ghost', type: 'button', text: '✕', 'aria-label': 'Закрыть', onClick: () => toggle(false) }),
    ]);
    panel.append(head);
    const body = el('div', { class: 'gp-body scroll' });
    body.append(el('div', { class: 'muted small', text: 'Карта не использует вымышленные координаты: показаны исторические и современные названия мест из данных. Стрелки и линии — связи, а не геометрия.' }));
    for (const [regId, places] of [...byRegion.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const reg = state.model.regionById(regId);
      body.append(el('h3', { text: `${reg?.title || regId}`, style: { fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--text-dim)', margin: '6px 0 2px' } }));
      const list = el('div', { class: 'geo-list' });
      for (const [name, info] of [...places.entries()].sort((a, b) => b[1].nodes.length - a[1].nodes.length).slice(0, 18)) {
        const card = el('div', { class: 'geo-place' });
        card.append(el('h3', { text: name }));
        if (info.modern) card.append(el('div', { class: 'geo-coords', text: `сегодня: ${info.modern}` }));
        const ul = el('ul');
        for (const n of info.nodes.slice(0, 8)) {
          const li = el('li');
          const b = el('button', { class: 'c-node', type: 'button', text: `${n.title} (${n.date?.display || ''})` });
          b.addEventListener('click', () => { actions.selectNode(n.id); });
          li.append(b); ul.append(li);
        }
        if (info.nodes.length > 8) ul.append(el('li', { class: 'muted', text: `…и ещё ${info.nodes.length - 8}` }));
        card.append(ul);
        list.append(card);
      }
      body.append(list);
    }
    panel.append(body);
  }

  function toggle(force) {
    open = force !== undefined ? force : !open;
    panel.hidden = !open;
    if (open) render();
    return open;
  }

  return { toggle, render, panel, isOpen: () => open };
}
