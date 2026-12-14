/* Главная страница «Обзор»: заголовок, описание, «Продолжить исследование»,
 * лента эпох, тематические категории, «События этой эпохи», «Важнейшие открытия»,
 * «Исторические связи». Все элементы интерактивны. */

import { el, sectionTitle, plural } from '../../js/ui.js';
import { sortByTime } from '../../js/data.js';
import { REL_LABELS, confidenceLabel, shortDate } from '../../js/format.js';

export async function renderHome(container, ctx) {
  const { data, storage, go } = ctx;
  const state = data.state;
  const last = storage.getLast();

  const wrap = el('div', { class: 'page' });

  /* --- Заголовок и описание --- */
  const stats = state.home?.stats || { nodes: 204, relations: 264, eras: state.eras.length, sections: state.sections.length };
  wrap.append(el('section', { class: 'hero' }, [
    el('h1', { text: 'История мира' }),
    el('p', { text: 'Живой атлас: от ранней Вселенной и первых форм жизни до цивилизаций, науки и цифровой эпохи. Выбирайте эпоху, открывайте объекты и прослеживайте связи между ними.' }),
    el('div', { class: 'counts' }, [
      el('div', { class: 'count' }, [el('b', { text: String(stats.nodes) }), el('span', { text: 'объектов' })]),
      el('div', { class: 'count' }, [el('b', { text: String(stats.eras) }), el('span', { text: 'эпох' })]),
      el('div', { class: 'count' }, [el('b', { text: String(stats.relations) }), el('span', { text: 'связей' })]),
    ]),
  ]));

  /* --- Продолжить исследование --- */
  if (last && last.kind && last.id) {
    const titles = { era: 'эпоха', object: 'объект', section: 'раздел', route: 'маршрут' };
    const lastNode = last.kind === 'object' ? data.node(last.id) : null;
    const lastEra = last.kind === 'era' ? data.era(last.id) : null;
    const lastSec = last.kind === 'section' ? data.section(last.id) : null;
    const lastRoute = last.kind === 'route' ? await data.route(last.id) : null;
    const title = (lastNode && lastNode.title) || (lastEra && lastEra.title) || (lastSec && lastSec.title) || (lastRoute && lastRoute.title) || last.title;
    if (title) {
      const href = `#/${last.kind}/${encodeURIComponent(last.id)}`;
      wrap.append(el('a', { class: 'continue-card', href }, [
        el('span', { class: 'c-ico', 'aria-hidden': 'true', text: last.kind === 'era' ? '🕰' : last.kind === 'section' ? '📚' : '🧭' }),
        el('span', { class: 'c-body' }, [
          el('span', { class: 'c-kicker', text: `Продолжить исследование · ${titles[last.kind] || 'раздел'}` }),
          el('span', { class: 'c-title', text: title }),
        ]),
        el('span', { class: 'c-go', 'aria-hidden': 'true', text: '→' }),
      ]));
    }
  }

  /* --- Горизонтальная лента эпох --- */
  const eraStrip = el('div', { class: 'era-strip', role: 'list' });
  for (const era of state.eras) {
    eraStrip.append(el('a', {
      class: 'era-card', role: 'listitem', href: `#/era/${era.id}`,
      'aria-label': `${era.title}, ${era.display}`,
    }, [
      el('span', { class: 'e-ico', 'aria-hidden': 'true', text: era.icon }),
      el('span', { class: 'e-title', text: era.title }),
      el('span', { class: 'e-date', text: era.display }),
    ]));
  }
  wrap.append(sectionTitle('Эпохи', { action: el('a', { class: 'sec-more', href: '#/eras', text: 'Все 23 →' }) }));
  wrap.append(eraStrip);

  /* --- Тематические категории (список — в data/home.json) --- */
  const featured = state.home?.featuredSections || [];
  const tiles = el('div', { class: 'tile-grid' });
  for (const id of featured) {
    const sec = data.section(id);
    if (!sec) continue;
    tiles.append(el('a', { class: 'tile', href: `#/section/${sec.id}` }, [
      el('span', { class: 't-ico', 'aria-hidden': 'true', text: sec.icon }),
      el('span', { class: 't-body' }, [
        el('span', { class: 't-title', text: sec.title }),
        el('span', { class: 't-count', text: plural(sec.nodeCount, 'объект', 'объекта', 'объектов') }),
      ]),
    ]));
  }
  wrap.append(sectionTitle('Разделы', { action: el('a', { class: 'sec-more', href: '#/sections', text: 'Все 22 →' }) }));
  wrap.append(tiles);

  /* --- События этой эпохи (стартовая эпоха из home.json) --- */
  const startEraId = state.home?.startEra || 'ancient-civilizations';
  const startEra = data.era(startEraId) || state.eras.find((e) => e.nodeCount > 0);
  if (startEra) {
    const evNodes = (startEra.nodeIds || []).map((id) => data.node(id)).filter(Boolean);
    const events = sortByTime(evNodes.filter((n) => n.type === 'historical_event' || n.type === 'scientific_process' || n.type === 'civilization')).slice(0, 5);
    const list = el('div', { class: 'evt-list' });
    for (const n of events) {
      list.append(el('a', { class: 'evt', href: `#/object/${n.id}` }, [
        el('span', { class: 'ev-date', text: shortDate(n.date) }),
        el('span', { class: 'ev-title', text: n.title }),
        el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
      ]));
    }
    wrap.append(sectionTitle(`События эпохи: ${startEra.title}`, {
      action: el('a', { class: 'sec-more', href: `#/era/${startEra.id}`, text: 'Открыть эпоху →' }),
    }));
    wrap.append(list);
  }

  /* --- Важнейшие открытия (список — в data/home.json) --- */
  let chosen = (state.home?.featuredDiscoveries || []).map((id) => data.node(id)).filter(Boolean);
  if (!chosen.length) {
    chosen = data.allCompact().filter((n) => n.type === 'discovery').slice(0, 6);
  }
  const discList = el('div', { class: 'evt-list' });
  for (const n of chosen.slice(0, 6)) {
    discList.append(el('a', { class: 'evt', href: `#/object/${n.id}` }, [
      el('span', { class: 'ev-date', text: shortDate(n.date) }),
      el('span', { class: 'ev-title', text: n.title }),
      el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
    ]));
  }
  wrap.append(sectionTitle('Важнейшие открытия'));
  wrap.append(discList);

  /* --- Исторические связи (featured из home.json + все связи) --- */
  const featuredRelIds = state.home?.featuredRelations || [];
  const allRels = await data.allRelations();
  const byId = new Map(allRels.map((r) => [r.id, r]));
  const relCards = el('div');
  for (const rid of featuredRelIds) {
    const r = byId.get(rid);
    if (!r) continue;
    relCards.append(renderRelCard(r, data));
  }
  wrap.append(sectionTitle('Исторические связи', {
    action: el('a', { class: 'sec-more', href: '#/connections', text: 'Вся сеть →' }),
  }));
  wrap.append(relCards);

  /* --- Предложенные маршруты --- */
  const routes = await data.routes();
  if (routes.length) {
    const rl = el('div', { class: 'evt-list' });
    for (const r of routes.slice(0, 3)) {
      rl.append(el('a', { class: 'evt', href: `#/route/${r.id}` }, [
        el('span', { class: 'ev-date', text: `${r.nodeIds.length} шаг.` }),
        el('span', { class: 'ev-title', text: r.title }),
        el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
      ]));
    }
    wrap.append(sectionTitle('Исследовательские маршруты', { action: el('a', { class: 'sec-more', href: '#/me?tab=routes', text: 'Все →' }) }));
    wrap.append(rl);
  }

  wrap.append(el('p', { class: 'notice', text: state.meta?.notice || 'Курируемая стартовая база: датировки приблизительны и требуют критического чтения; связи отражают уровень документированности.' }));

  container.append(wrap);
}

export function renderRelCard(r, data) {
  const from = data.node(r.from);
  const to = data.node(r.to);
  const label = REL_LABELS[r.type] || r.type;
  const card = el('div', { class: 'rel-card' }, [
    el('div', { class: 'r-nodes' }, [
      el('a', { class: 'r-node', href: `#/object/${r.from}`, text: from ? from.title : r.from }),
      el('span', { class: 'r-arrow', 'aria-hidden': 'true', text: '→' }),
      el('a', { class: 'r-node', href: `#/object/${r.to}`, text: to ? to.title : r.to }),
    ]),
    el('div', { class: 'r-type', text: `${label}${r.confidence ? ` · уверенность: ${confidenceLabel(r.confidence)}` : ''}` }),
    el('div', { class: 'r-rat', text: r.rationale || '' }),
  ]);
  return card;
}
