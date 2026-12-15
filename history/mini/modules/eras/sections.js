/* Экраны «Разделы»: список 22 разделов и страница раздела со списком объектов. */

import { el, sectionTitle, plural } from '../../js/ui.js';
import { sortByTime } from '../../js/data.js';
import { shortDate } from '../../js/format.js';

export function renderSections(container, ctx) {
  const { data } = ctx;
  const state = data.state;
  const wrap = el('div', { class: 'page' });
  wrap.append(el('div', { class: 'page-head' }, [
    el('h1', { text: 'Разделы' }),
    el('span', { class: 'chip accent', text: String(state.sections.length) }),
  ]));
  wrap.append(el('p', { class: 'muted small', style: { marginBottom: '12px' }, text: 'Тематические направления, которые пересекают несколько эпох: наука, философия, технологии, искусство и другие.' }));
  const list = el('div', { class: 'evt-list' });
  for (const sec of state.sections) {
    list.append(el('a', { class: 'evt', href: `#/section/${sec.id}` }, [
      el('span', { class: 'ev-date', style: { width: '26px', fontSize: '16px' }, text: sec.icon }),
      el('span', { class: 'ev-title', text: sec.title }),
      el('span', { class: 'er-count', text: `${sec.nodeCount}` }),
    ]));
  }
  wrap.append(list);
  wrap.append(el('p', { class: 'notice', text: state.sectionsNotice || '' }));
  container.append(wrap);
}

export async function renderSection(container, ctx, id) {
  const { data, storage } = ctx;
  const sec = data.section(id);
  const wrap = el('div', { class: 'page' });
  if (!sec) {
    wrap.append(el('div', { class: 'empty', text: 'Раздел не найден.' }));
    container.append(wrap);
    return;
  }
  storage.pushHistory('section', sec.id, sec.title);
  storage.setLast('section', sec.id, sec.title);

  wrap.append(el('div', { class: 'era-cover' }, [
    el('div', { class: 'ec-ico', 'aria-hidden': 'true', text: sec.icon }),
    el('h1', { text: sec.title }),
    el('div', { class: 'ec-date', text: plural(sec.nodeCount, 'объект', 'объекта', 'объектов') }),
    el('p', { class: 'ec-summary', text: sec.summary }),
  ]));

  const nodes = sortByTime((sec.nodeIds || []).map((nid) => data.node(nid)).filter(Boolean));
  const list = el('div', { class: 'evt-list' });
  for (const n of nodes) {
    list.append(el('a', { class: 'evt', href: `#/object/${n.id}` }, [
      el('span', { class: 'ev-date', text: shortDate(n.date) }),
      el('span', { class: 'ev-title', text: n.title }),
      el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
    ]));
  }
  wrap.append(sectionTitle('Объекты раздела', { action: el('span', { class: 'sec-more muted', text: String(nodes.length) }) }));
  wrap.append(nodes.length ? list : el('div', { class: 'empty', text: 'В курируемой базе пока нет объектов этого раздела.' }));
  container.append(wrap);
}
