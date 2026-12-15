/* Боковая панель направлений: магистрали → ветви, маршруты, счётчики.
 * Компонент не хранит данные: всё берёт из модели (meta + загруженные магистрали). */

import { el, clear } from '../../assets/js/dom.js';
import { CONFIG } from '../../assets/js/config.js';

export function createSidebar({ stage, state, bus, actions, personal = null }) {
  const aside = el('aside', { class: 'sidebar', id: 'sidebar', 'aria-label': 'Направления и маршруты' });
  const inner = el('div', { class: 'sidebar-inner scroll' });
  aside.append(inner);
  stage.append(aside);

  const edgeToggle = el('button', {
    class: 'sidebar-edge-toggle', type: 'button', 'aria-label': 'Свернуть или развернуть панель направлений', title: 'Панель направлений',
    text: '‹',
  });
  stage.append(edgeToggle);
  edgeToggle.addEventListener('click', () => {
    const collapsed = aside.classList.toggle('collapsed');
    aside.classList.remove('open');
    edgeToggle.textContent = collapsed ? '›' : '‹';
    if (collapsed) aside.classList.add('collapsed');
  });

  const openTrunks = new Set();

  function trunkColor(id) { return CONFIG.colors.trunk[id] || '#34d399'; }

  function render() {
    clear(inner);
    const model = state.model;
    if (!model) return;

    inner.append(el('h2', { text: 'Магистрали' }));
    const list = el('div', { class: 'trunk-list' });
    for (const trunk of model.trunks) {
      const stats = state.stats?.trunks?.[trunk.id];
      const loaded = state.loadedTrunks.has(trunk.id);
      const expanded = state.isTrunkExpanded(trunk.id);
      const isOpen = openTrunks.has(trunk.id) || expanded;

      const head = el('button', { class: 'trunk-head', type: 'button', 'aria-expanded': isOpen ? 'true' : 'false' }, [
        el('span', { class: 'dot', style: { background: trunkColor(trunk.id) } }),
        el('span', { class: 't-title' }, [
          el('span', { text: trunk.title }),
          el('span', { class: 't-sub', text: `${trunk.id} · ${trunk.subtitle || ''}` }),
        ]),
        el('span', { class: 't-count', text: loaded || stats ? String(stats?.nodes ?? '…') : '·' }),
      ]);
      const item = el('div', { class: `trunk-item${isOpen ? ' open' : ''}` });
      item.append(head);

      head.addEventListener('click', () => {
        if (openTrunks.has(trunk.id)) openTrunks.delete(trunk.id); else openTrunks.add(trunk.id);
        render();
      });

      if (isOpen) {
        const branches = el('div', { class: 'branches' });
        const branchList = model.branchesOf(trunk.id);
        const loadedBranches = loaded ? branchList : (trunk.branches || []).map((b) => ({ ...b, nodeCount: null }));
        for (const b of loadedBranches) {
          const active = state.snapshot.selectedBranch === b.id && state.snapshot.selectedTrunk === trunk.id;
          const btn = el('button', { class: `branch-item${active ? ' active' : ''}`, type: 'button' }, [
            el('span', { text: b.title }),
            el('span', { class: 'b-count', text: b.nodeCount === null ? '' : String(b.nodeCount) }),
          ]);
          btn.addEventListener('click', () => actions.openBranch(trunk.id, b.id));
          branches.append(btn);
        }
        // кнопка «раскрыть магистраль целиком» / «свернуть»
        const openBtn = el('button', { class: 'branch-item', type: 'button' }, [
          el('span', { text: expanded ? '◉ магистраль раскрыта на карте' : '▸ раскрыть магистраль на карте' }),
        ]);
        openBtn.addEventListener('click', () => actions.toggleTrunk(trunk.id));
        branches.append(openBtn);
        item.append(branches);
      }
      list.append(item);
    }
    inner.append(list);

    // Маршруты
    inner.append(el('h2', { text: 'Исследовательские маршруты' }));
    const routes = el('div', { class: 'routes-list' });
    for (const route of (model.routes || [])) {
      const btn = el('button', { class: 'route-item', type: 'button' }, [
        el('span', { text: route.title }),
        el('span', { class: 'r-sum', text: route.summary || `${route.nodeIds.length} шагов` }),
      ]);
      btn.addEventListener('click', () => actions.openRoute(route.id));
      routes.append(btn);
    }
    if (!(model.routes || []).length) routes.append(el('div', { class: 'muted small', text: 'Маршруты не загружены.' }));
    if (personal) {
      const pCount = personal.count();
      const pBtn = el('button', { class: 'route-item', type: 'button' }, [
        el('span', { text: `★ Мой маршрут (${pCount})` }),
        el('span', { class: 'r-sum', text: pCount ? 'личная подборка объектов — нажмите, чтобы открыть' : 'пусто: откройте карточку объекта и нажмите «☆ В мой маршрут»' }),
      ]);
      pBtn.addEventListener('click', () => actions.openRoute('personal-route'));
      routes.append(pBtn);
    }
    inner.append(routes);

    // Режимы-подсказки
    inner.append(el('h2', { text: 'Режимы карты' }));
    inner.append(el('div', { class: 'muted small', style: { padding: '0 6px', lineHeight: '1.45' } }, [
      'Щелчок по ганглию (кружку с числом) раскрывает «нервный пучок» — его ветви. Щелчок по дуге ветви показывает узлы. Щелчок по узлу открывает карточку и связи. Двойной щелчок — быстрее.',
    ]));

    // Подвал: статус базы
    const notice = model.meta?.notice || '';
    const footer = el('div', { class: 'muted tiny', style: { padding: '14px 6px 0', lineHeight: '1.45' } }, [
      el('div', { text: `База: ${state.stats?.totals?.nodes ?? '…'} узлов, ${state.stats?.totals?.relations ?? '…'} связей, ${model.sources?.size ?? '…'} источников.` }),
      el('div', { text: `Статус: ${model.meta?.datasetStatus || 'draft'} · обновлено ${model.meta?.lastReviewed || '—'}` }),
      el('div', { style: { marginTop: '6px' }, text: notice }),
    ]);
    inner.append(footer);
  }

  bus.on('state', render);
  bus.on('navigate', render);
  bus.on('data', render);
  bus.on('personal-routes', render);

  return {
    render,
    toggle() {
      if (window.matchMedia('(max-width: 900px)').matches) {
        aside.classList.toggle('open');
      } else {
        aside.classList.toggle('collapsed');
      }
    },
    aside,
  };
}
