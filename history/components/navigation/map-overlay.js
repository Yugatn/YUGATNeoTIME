/* Оверлей карты: легенда семейств связей, кнопки масштаба, «хлебные крошки» уровня.
 * Только интерфейс: подписи берутся из CONFIG/relationship-engine. */

import { el, clear } from '../../assets/js/dom.js';
import { CONFIG } from '../../assets/js/config.js';
import { relationInfo } from '../../core/relationship-engine.js';

export function createMapOverlay({ stage, state, bus, renderer, actions }) {
  /* --- легенда (свёрнута по умолчанию, открывается кнопкой) --- */
  const legend = el('div', { class: 'legend collapsed', id: 'map-legend', 'aria-label': 'Легенда связей' });
  stage.append(legend);

  const families = [
    ['causal', 'причина / развитие'], ['contact', 'передача и контакты'],
    ['parallel', 'параллельное / независимое'], ['conflict', 'конфликт'],
    ['dispute', 'спорное'], ['order', 'хронология (не причинность)'],
  ];
  for (const [fam, label] of families) {
    const st = CONFIG.colors.edgeFamily[fam];
    const sw = el('span', { class: 'swatch' }, [
      el('i', { class: st.dash?.length ? 'dash' : '', style: { color: st.color } }),
      el('span', { text: label }),
    ]);
    legend.append(sw);
  }
  const shapeLegend = el('span', { class: 'swatch' }, [
    el('i', { class: 'dotted', style: { color: '#fbbf24' } }),
    el('span', { text: 'пунктир узла — спорная/приблизительная датировка' }),
  ]);
  legend.append(shapeLegend);

  /* --- крошки --- */
  const crumbs = el('nav', { class: 'crumbs', 'aria-label': 'Уровень исследования' });
  stage.append(crumbs);

  function renderCrumbs() {
    clear(crumbs);
    const s = state.snapshot;
    const btn = (label, fn, current = false) => {
      const b = el('button', { type: 'button', text: label, class: current ? 'current' : '' });
      if (!current) b.addEventListener('click', fn);
      crumbs.append(b);
      return b;
    };
    const sep = () => crumbs.append(el('span', { class: 'sep', text: '›' }));
    if (!s.expandedTrunks.size && !s.selectedId) {
      crumbs.append(el('span', { class: 'current', text: 'Обзор: 9 магистралей' }));
      return;
    }
    btn('Обзор', () => actions.resetView());
    const selectedNode = s.selectedId ? state.model?.graph.getNode(s.selectedId) : null;
    const trunkId = selectedNode?.trunk || s.selectedTrunk || [...s.expandedTrunks][0];
    const trunk = state.meta.trunks.find((x) => x.id === trunkId);
    sep();
    if (trunk) {
      const isCur = !selectedNode && !s.selectedBranch;
      if (isCur) crumbs.append(el('span', { class: 'current', text: `${trunkId} · ${trunk.title}` }));
      else btn(`${trunkId} · ${trunk.title}`, () => actions.openTrunkOnly(trunkId));
    }
    const branchId = selectedNode?.branch || s.selectedBranch;
    if (branchId && trunkId) {
      sep();
      const title = state.model?.branchTitle(trunkId, branchId) || branchId;
      const isCur = !selectedNode;
      if (isCur) crumbs.append(el('span', { class: 'current', text: title }));
      else btn(title, () => actions.openBranch(trunkId, branchId));
    }
    if (selectedNode) {
      sep();
      crumbs.append(el('span', { class: 'current', text: selectedNode.title }));
    }
  }

  /* --- кнопки масштаба --- */
  const controls = el('div', { class: 'map-controls' });
  const mkBtn = (label, title, fn) => {
    const b = el('button', { class: 'btn icon', type: 'button', title, 'aria-label': title, text: label });
    b.addEventListener('click', fn);
    return b;
  };
  controls.append(
    mkBtn('+', 'Приблизить (клавиша +)', () => { const v = renderer.getViewport(); renderer.zoomAt(1.35, v.W / 2, v.H / 2); }),
    mkBtn('−', 'Отдалить (клавиша −)', () => { const v = renderer.getViewport(); renderer.zoomAt(1 / 1.35, v.W / 2, v.H / 2); }),
    mkBtn('⌂', 'Сбросить вид (Home)', () => renderer.resetView()),
    mkBtn('≡', 'Легенда связей', () => {
      const collapsed = legend.classList.toggle('collapsed');
      legendBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    }),
  );
  const legendBtn = controls.lastChild;
  legendBtn.setAttribute('aria-expanded', 'false');
  legendBtn.setAttribute('aria-controls', 'map-legend');
  stage.append(controls);

  bus.on('state', renderCrumbs);
  bus.on('navigate', renderCrumbs);
  bus.on('select', renderCrumbs);
  bus.on('data', renderCrumbs);

  return { legend, crumbs, controls, renderCrumbs };
}
