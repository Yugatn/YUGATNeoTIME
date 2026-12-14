/* Информационная панель: карточка узла, связи, источники, действия исследования,
 * карточка маршрута. Содержимое строится только из данных модели. */

import { el, clear, badge, link } from '../../assets/js/dom.js';
import { CONFIG } from '../../assets/js/config.js';
import {
  describeRelation, groupedRelations, relationInfo, isWeakRelation,
} from '../../core/relationship-engine.js';
import { precisionLabel } from '../../core/chronology-engine.js';
import { sourceTypeLabel } from '../../core/source-engine.js';

const FAMILY_TITLES = {
  causal: 'Причинные связи', order: 'Хронологический порядок', parallel: 'Параллельные процессы',
  contact: 'Контакты и передача', conflict: 'Конфликты', dispute: 'Спорные / оспариваемые',
  hypothesis: 'Гипотезы', unknown: 'Прочее',
};

const STATUS_TONE = {
  OBSERVED: 'accent', DERIVED: 'accent', CLAIMED: '', NOT_TESTED: 'warn', CONFLICTED: 'danger', RESIDUAL: 'warn',
};

export function createInfoPanel({ stage, state, bus, actions, personal = null }) {
  const panel = el('aside', { class: 'infopanel hidden', id: 'infopanel', 'aria-label': 'Карточка объекта', 'aria-live': 'polite' });
  stage.append(panel);
  let currentId = null;
  let currentRoute = null;

  function close() {
    panel.classList.add('hidden');
    currentId = null; currentRoute = null;
    actions.clearSelection();
  }

  function renderEmpty() {
    clear(panel);
    panel.classList.add('hidden');
  }

  function renderNode(node) {
    currentRoute = null; currentId = node.id;
    panel.classList.remove('hidden');
    clear(panel);

    const graph = state.model.graph;
    const index = graph.relationIndex();

    /* --- шапка --- */
    const head = el('div', { class: 'ip-head' });
    const titles = el('div', { class: 'ip-titles' });
    const typeLabel = CONFIG.typeLabels[node.type] || node.type;
    const trunk = state.model.trunkOf(node.trunk);
    const branchTitle = state.model.branchTitle(node.trunk, node.branch);
    titles.append(el('div', { class: 'ip-type' }, [
      el('span', { text: typeLabel }),
      el('span', { text: '·' }),
      el('span', { text: `${node.trunk} · ${trunk?.title || ''} / ${branchTitle}` }),
    ]));
    titles.append(el('h2', { text: node.title }));
    const closeBtn = el('button', { class: 'ip-close', type: 'button', 'aria-label': 'Закрыть карточку', text: '✕' });
    closeBtn.addEventListener('click', close);
    head.append(titles, closeBtn);

    /* --- тело --- */
    const body = el('div', { class: 'ip-body scroll' });

    // Дата + альтернативные датировки
    const dateBox = el('div', { class: 'ip-date' });
    dateBox.append(el('span', { text: node.date?.display || 'датировка неизвестна' }));
    const altDates = node.date?.alternatives || [];
    if (altDates.length) {
      for (const alt of altDates) dateBox.append(el('span', { class: 'alt', text: `Альтернативная датировка: ${alt}` }));
    }
    dateBox.append(el('span', { class: 'alt', text: `Точность: ${precisionLabel(node.date?.precision)} · основание: ${CONFIG.dateBasisLabels?.[node.dateBasis] || node.dateBasis || '—'}` }));
    body.append(dateBox);

    // Статусы
    const statusRow = el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } });
    statusRow.append(el('span', { class: `badge ${STATUS_TONE[node.epistemicStatus] || ''}`, text: CONFIG.epistemicLabels[node.epistemicStatus] || node.epistemicStatus || '—', title: 'Эпистемический статус: что именно мы знаем об объекте' }));
    statusRow.append(el('span', { class: 'badge', text: `уверенность: ${CONFIG.confidenceLabels[node.confidence] || node.confidence || '—'}` }));
    if (node.dateBasis === 'traditional-date') statusRow.append(el('span', { class: 'badge warn', text: 'традиционная датировка' }));
    if (node.date?.precision === 'disputed') statusRow.append(el('span', { class: 'badge danger', text: 'датировка спорна' }));
    body.append(statusRow);

    // Сводка и контекст
    body.append(el('p', { class: 'ip-summary', text: node.summary || '' }));
    if (node.context) body.append(el('p', { class: 'ip-context', text: node.context }));

    // Секция «Причины» и «Последствия» из данных узла (если заполнены)
    if ((node.causes || []).length) {
      body.append(el('div', { class: 'ip-section' }, [
        el('h3', { text: 'Предпосылки (по описанию объекта)' }),
        el('ul', {}, node.causes.map((c) => el('li', { text: c }))),
      ]));
    }
    if ((node.consequences || []).length) {
      body.append(el('div', { class: 'ip-section' }, [
        el('h3', { text: 'Последствия (по описанию объекта)' }),
        el('ul', {}, node.consequences.map((c) => el('li', { text: c }))),
      ]));
    }

    // Метаданные: география, участники, теги
    const metaGrid = el('dl', { class: 'ip-meta-grid' });
    const addMeta = (k, v) => { if (v) { metaGrid.append(el('dt', { text: k }), el('dd', { text: v })); } };
    const locs = (node.locations || []).map((l) => [l.name, l.modern ? `(${l.modern})` : '', l.historicalNames?.length ? `· истор.: ${l.historicalNames.join(', ')}` : ''].filter(Boolean).join(' ')).join('; ');
    addMeta('География', locs);
    addMeta('Участники', (node.actors || []).join(', '));
    addMeta('Теги', (node.tags || []).join(', '));
    if (metaGrid.childElementCount) body.append(el('div', { class: 'ip-section' }, [el('h3', { text: 'Контекст объекта' }), metaGrid]));

    // Альтернативные трактовки
    if ((node.alternatives || []).length) {
      body.append(el('div', { class: 'ip-section' }, [
        el('h3', { text: 'Альтернативные трактовки' }),
        el('ul', {}, node.alternatives.map((a) => el('li', { text: a }))),
      ]));
    }

    // Действия исследования
    const actionsBox = el('div', { class: 'ip-actions' });
    const mk = (label, title, mode) => {
      const b = el('button', { class: 'btn', type: 'button', title, text: label });
      b.disabled = !hasTypedNeighbors(index, node.id, mode);
      b.addEventListener('click', () => actions.focusMode(mode, node.id));
      return b;
    };
    if (personal) {
      const inRoute = personal.has(node.id);
      const prBtn = el('button', { class: `btn${inRoute ? ' active' : ''}`, type: 'button', title: 'Сохранить объект в личный маршрут (localStorage)',
        text: inRoute ? '★ В моём маршруте' : '☆ В мой маршрут' });
      prBtn.addEventListener('click', () => { personal.toggle(node.id); renderNode(node); });
      actionsBox.append(prBtn);
    }
    actionsBox.append(mk('Показать происхождение', 'Обратный обход по причинным и контактным связям', 'origin'));
    actionsBox.append(mk('Показать последствия', 'Прямой обход по причинным и контактным связям', 'consequences'));
    actionsBox.append(mk('Параллельные процессы', 'Объекты того же времени в других ветвях — без утверждения о связи', 'parallel'));
    actionsBox.append(mk('Вся цепочка', 'Все предпосылки; разрывы показываются явно', 'chain'));
    body.append(el('div', { class: 'ip-section' }, [el('h3', { text: 'Исследовать' }), actionsBox]));

    // Связи (типизированные)
    const groups = groupedRelations(index, node.id);
    if (groups.size) {
      for (const [family, items] of groups) {
        const sorted = items.slice().sort((a, b) => a.label.localeCompare(b.label, 'ru'));
        const listEl = el('div', { class: 'ip-relations' });
        for (const item of sorted) {
          const { rel, otherId, label, info } = item;
          const other = graph.getNode(otherId);
          if (!other) continue;
          const weak = isWeakRelation(rel);
          const style = CONFIG.colors.edgeFamily[info.family] || CONFIG.colors.edgeFamily.unknown;
          const btn = el('button', { class: `ip-rel${weak ? ' weak' : ''}`, type: 'button', title: rel.rationale || '' }, [
            el('span', { class: 'rel-line' }, [
              el('span', { class: 'rel-type', style: { color: style.color }, text: label }),
              el('span', { class: 'rel-title', text: other.title }),
            ]),
            el('span', { class: 'rel-why', text: rel.rationale || '' }),
            el('span', { class: 'rel-conf', text: `уверенность: ${CONFIG.confidenceLabels[rel.confidence] || rel.confidence}${rel.epistemicStatus ? ' · ' + rel.epistemicStatus : ''}${(rel.alternatives || []).length ? ' · есть альтернативные трактовки' : ''}` }),
          ]);
          btn.addEventListener('click', () => actions.selectNode(otherId));
          listEl.append(btn);
        }
        body.append(el('div', { class: 'ip-section' }, [
          el('h3', { text: `${FAMILY_TITLES[family] || family} · ${items.length}` }),
          listEl,
        ]));
      }
    } else {
      body.append(el('div', { class: 'ip-section' }, [
        el('h3', { text: 'Связи' }),
        el('p', { class: 'muted small', text: 'Типизированных связей у этого объекта в базе пока нет. Это честный пробел, а не отсутствие исторического контекста.' }),
      ]));
    }

    // Источники
    const sourcesBox = el('div', { class: 'ip-sources' });
    for (const sid of node.sources || []) {
      const s = state.model.sources.describe(sid);
      if (!s) { sourcesBox.append(el('div', { class: 'ip-source', text: `Источник ${sid} отсутствует в реестре` })); continue; }
      sourcesBox.append(el('div', { class: 'ip-source' }, [
        el('div', { class: 's-title', text: s.title }),
        el('div', { class: 's-meta', text: `${sourceTypeLabel(s.sourceType)} · ${s.organization || s.author || ''}${s.accessed ? ' · обращение ' + s.accessed : ''}` }),
        s.supports ? el('div', { class: 's-meta', text: `Что подтверждает: ${s.supports}` }) : null,
        s.limits ? el('div', { class: 's-limits', text: `Ограничения: ${s.limits}` }) : null,
        el('div', {}, [link(s.url, s.url)]),
      ]));
    }
    body.append(el('div', { class: 'ip-section' }, [
      el('h3', { text: `Источники · ${(node.sources || []).length}` }),
      sourcesBox,
    ]));

    body.append(el('div', { class: 'ip-footnote', text: `Последняя проверка: ${node.lastReviewed || '—'}. Связи и датировки отражают уровень документированности, а не полноту.` }));

    panel.append(head, body);
    body.scrollTop = 0;
  }

  function hasTypedNeighbors(index, nodeId, mode) {
    if (mode === 'parallel') return true; // параллельные процессы считаются по времени, а не по связям
    const rels = mode === 'origin' || mode === 'chain'
      ? (index.incoming.get(nodeId) || [])
      : (index.outgoing.get(nodeId) || []);
    return rels.some((r) => {
      const f = relationInfo(r.type).family;
      return f === 'causal' || f === 'contact';
    });
  }

  /* Карточка маршрута */
  function renderRoute(route) {
    currentRoute = route.id; currentId = null;
    panel.classList.remove('hidden');
    clear(panel);
    const head = el('div', { class: 'ip-head' });
    const titles = el('div', { class: 'ip-titles' });
    titles.append(el('div', { class: 'ip-type', text: 'Исследовательский маршрут' }));
    titles.append(el('h2', { text: route.title }));
    const closeBtn = el('button', { class: 'ip-close', type: 'button', 'aria-label': 'Закрыть маршрут', text: '✕' });
    closeBtn.addEventListener('click', close);
    head.append(titles, closeBtn);
    const body = el('div', { class: 'ip-body scroll route-view' });
    if (route.summary) body.append(el('p', { class: 'ip-summary', text: route.summary }));
    if (route.notice) body.append(el('p', { class: 'ip-context', text: route.notice }));
    const list = el('div', { class: 'ip-relations' });
    route.nodeIds.forEach((id, i) => {
      const node = state.model.graph.getNode(id);
      if (!node) { list.append(el('div', { class: 'muted small', text: `Шаг ${i + 1}: узел ${id} не загружен` })); return; }
      const step = el('button', { class: 'route-step', type: 'button' }, [
        el('span', { class: 'num', text: String(i + 1).padStart(2, '0') }),
        el('span', {}, [
          el('span', { class: 'rt-title', text: node.title }),
          el('span', { class: 'rt-meta', text: `${node.date?.display || ''} · ${state.model.trunkOf(node.trunk)?.title || node.trunk}` }),
        ]),
      ]);
      step.addEventListener('click', () => actions.selectNode(id));
      list.append(step);
    });
    body.append(el('div', { class: 'ip-section' }, [el('h3', { text: `Шаги маршрута · ${route.nodeIds.length}` }), list]));
    const walkBtn = el('button', { class: 'btn primary', type: 'button', text: '▸ Провести по маршруту на карте' });
    walkBtn.addEventListener('click', () => actions.walkRoute(route.id));
    body.append(el('div', { class: 'ip-actions' }, [walkBtn]));
    body.append(el('div', { class: 'ip-footnote', text: 'Маршрут — подборка ссылок на реальные узлы базы. Соседние шаги не обязательно связаны прямой причинной связью.' }));
    panel.append(head, body);
  }

  /* Карточка архивной записи (слой архива: машинный перевод, не в графе). */
  function renderArchive(record) {
    if (!record) return;
    currentRoute = null; currentId = null;
    panel.classList.remove('hidden');
    clear(panel);
    const head = el('div', { class: 'ip-head' });
    const titles = el('div', { class: 'ip-titles' });
    titles.append(el('div', { class: 'ip-type' }, [
      el('span', { text: 'Архивная запись' }),
      el('span', { text: '·' }),
      el('span', { text: `${record.region} · ${record.category}` }),
    ]));
    titles.append(el('h2', { text: record.title || '—' }));
    const closeBtn = el('button', { class: 'ip-close', type: 'button', 'aria-label': 'Закрыть', text: '✕' });
    closeBtn.addEventListener('click', close);
    head.append(titles, closeBtn);
    const body = el('div', { class: 'ip-body scroll' });
    body.append(el('div', { class: 'ip-date', text: record.dateRaw || 'дата отсутствует' }));
    body.append(el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, [
      el('span', { class: 'badge warn', text: 'архив · машинный перевод' }),
      el('span', { class: 'badge warn', text: 'не классифицировано' }),
      el('span', { class: 'badge', text: 'не входит в граф' }),
    ]));
    body.append(el('p', { class: 'ip-summary', text: record.summary || '' }));
    if (record.origEn) body.append(el('p', { class: 'ip-context', text: `Оригинал (en): ${record.origEn}` }));
    body.append(el('div', { class: 'ip-section' }, [
      el('h3', { text: 'Источник записи' }),
      el('div', { class: 'ip-source' }, [
        el('div', { class: 's-meta', text: 'Wikipedia contributors · CC BY-SA 4.0 · машинный перевод' }),
        el('div', { class: 's-limits', text: 'Датировка и календарный стиль требуют проверки; формулировки — машинный перевод; категория не классифицирована.' }),
        record.url ? el('div', {}, [link(record.url, record.url)]) : null,
      ]),
    ]));
    body.append(el('div', { class: 'ip-footnote', text: 'Архивный слой подключается только для поиска и обзора. Записи архива не имеют типизированных связей и не участвуют в обходах «происхождение/последствия».' }));
    panel.append(head, body);
  }

  /* Подписки */
  bus.on('select', (payload) => {
    const node = state.model?.graph.getNode(payload?.id);
    if (node) renderNode(node); else renderEmpty();
  });
  bus.on('route', (payload) => {
    if (payload?.route) renderRoute(payload.route);
  });
  bus.on('navigate', (payload) => {
    if (payload?.view === 'overview' && !state.snapshot.selectedId && !currentRoute) renderEmpty();
  });

  return {
    panel, renderNode, renderRoute, renderArchive, close, renderEmpty,
    isOpen: () => !panel.classList.contains('hidden'),
  };
}
