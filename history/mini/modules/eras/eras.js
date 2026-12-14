/* Экраны «Эпохи»: список 23 эпох и страница эпохи с независимыми категориями. */

import { el, clear, sectionTitle, plural } from '../../js/ui.js';
import { shortDate } from '../../js/format.js';

export function renderEras(container, ctx) {
  const { data } = ctx;
  const state = data.state;
  const wrap = el('div', { class: 'page' });

  wrap.append(el('div', { class: 'page-head' }, [
    el('h1', { text: 'Эпохи' }),
    el('span', { class: 'chip accent', text: `${state.eras.length}` }),
  ]));
  wrap.append(el('p', { class: 'muted small', style: { marginBottom: '12px' }, text: 'Хронологическая навигация от ранней Вселенной до XXI века. Границы периодов условны и в разных регионах наступали не одновременно.' }));

  const list = el('div');
  for (const era of state.eras) {
    list.append(el('a', { class: 'era-row', href: `#/era/${era.id}` }, [
      el('span', { class: 'er-ico', 'aria-hidden': 'true', text: era.icon }),
      el('span', { class: 'er-body' }, [
        el('span', { class: 'er-title', style: { display: 'block' }, text: era.title }),
        el('span', { class: 'er-date', text: era.display }),
      ]),
      el('span', { class: 'er-count', text: plural(era.nodeCount, 'об.', 'об.', 'об.') }),
    ]));
  }
  wrap.append(list);
  wrap.append(el('p', { class: 'notice', text: state.erasNotice || '' }));

  container.append(wrap);
}

/* Страница эпохи: обложка, краткое описание, категории (аккордеон), переходы, источники. */
export async function renderEra(container, ctx, id) {
  const { data, storage } = ctx;
  const era = data.era(id);
  const wrap = el('div', { class: 'page' });
  if (!era) {
    wrap.append(el('div', { class: 'empty', text: 'Эпоха не найдена.' }));
    container.append(wrap);
    return;
  }
  storage.pushHistory('era', era.id, era.title);
  storage.setLast('era', era.id, era.title);

  /* Обложка */
  const cover = el('div', { class: 'era-cover' }, [
    el('div', { class: 'ec-ico', 'aria-hidden': 'true', text: era.icon }),
    el('h1', { text: era.title }),
    el('div', { class: 'ec-date', text: era.display }),
    el('p', { class: 'ec-summary', text: era.summary }),
    el('p', { class: 'ec-note', text: 'Границы эпохи условны: в разных регионах периоды наступали не одновременно.' }),
  ]);
  wrap.append(cover);

  /* Действия */
  const saved = storage.isSavedEra(era.id);
  const saveBtn = el('button', { class: `btn small ${saved ? 'active' : ''}`, type: 'button', text: saved ? '★ Эпоха сохранена' : '☆ Сохранить эпоху' });
  saveBtn.addEventListener('click', () => {
    const nowSaved = storage.toggleSavedEra(era.id);
    saveBtn.textContent = nowSaved ? '★ Эпоха сохранена' : '☆ Сохранить эпоху';
    saveBtn.classList.toggle('active', nowSaved);
    ctx.toast?.(nowSaved ? 'Эпоха сохранена в «Моё»' : 'Эпоха убрана из сохранённых');
    ctx.refreshNav?.();
  });
  wrap.append(el('div', { class: 'era-actions' }, [saveBtn]));

  /* Категории */
  let firstOpen = true;
  const catsHost = el('div');
  for (const cat of era.categories || []) {
    if (cat.id === 'geography') {
      if (!cat.places?.length) continue;
      catsHost.append(renderGeographyCat(cat, ctx));
      continue;
    }
    if (!cat.nodeIds?.length) continue;
    const nodes = cat.nodeIds.map((nid) => data.node(nid)).filter(Boolean);
    const acc = el('div', { class: `acc ${firstOpen ? 'open' : ''}` });
    const head = el('button', { class: 'acc-head', type: 'button', 'aria-expanded': firstOpen ? 'true' : 'false' }, [
      el('span', { class: 'ah-title', text: cat.title }),
      el('span', { class: 'ah-count', text: String(nodes.length) }),
      el('span', { class: 'ah-chev', 'aria-hidden': 'true', text: '▸' }),
    ]);
    head.addEventListener('click', () => {
      const open = acc.classList.toggle('open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    const body = el('div', { class: 'acc-body' });
    for (const n of nodes) {
      body.append(el('a', { class: 'obj-row', href: `#/object/${n.id}` }, [
        el('span', { class: 'or-body' }, [
          el('span', { class: 'or-title', style: { display: 'block' }, text: n.title }),
          el('span', { class: 'or-date', text: shortDate(n.date) }),
        ]),
        el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
      ]));
    }
    acc.append(head, body);
    catsHost.append(acc);
    firstOpen = false;
  }
  wrap.append(sectionTitle('Категории эпохи'));
  wrap.append(catsHost);

  /* Переходы: предыдущая/следующая эпоха */
  const idx = data.state.eras.findIndex((e) => e.id === era.id);
  const prev = idx > 0 ? data.state.eras[idx - 1] : null;
  const next = idx >= 0 && idx < data.state.eras.length - 1 ? data.state.eras[idx + 1] : null;
  const nav = el('div', { class: 'tile-grid', style: { marginTop: '10px' } });
  if (prev) nav.append(el('a', { class: 'tile', href: `#/era/${prev.id}` }, [
    el('span', { class: 't-ico', 'aria-hidden': 'true', text: '←' }),
    el('span', { class: 't-body' }, [
      el('span', { class: 't-title', style: { display: 'block' }, text: prev.title }),
      el('span', { class: 't-count', text: 'предыдущая эпоха' }),
    ]),
  ]));
  if (next) nav.append(el('a', { class: 'tile', href: `#/era/${next.id}` }, [
    el('span', { class: 't-ico', 'aria-hidden': 'true', text: '→' }),
    el('span', { class: 't-body' }, [
      el('span', { class: 't-title', style: { display: 'block' }, text: next.title }),
      el('span', { class: 't-count', text: 'следующая эпоха' }),
    ]),
  ]));
  if (prev || next) {
    wrap.append(sectionTitle('Переходы к другим периодам'));
    wrap.append(nav);
  }

  /* Источники эпохи */
  if (era.sourceIds?.length) {
    const srcMap = await data.sources();
    const list = el('div', { class: 'card' });
    for (const sid of era.sourceIds) {
      const s = srcMap.get(sid);
      if (!s) continue;
      list.append(el('div', { class: 'src-item' }, [
        el('div', { class: 'src-title', text: s.title }),
        el('div', { class: 'src-org', text: s.organization || '' }),
        el('div', { class: 'src-meta' }, [
          el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.url }),
        ]),
      ]));
    }
    wrap.append(sectionTitle('Источники'));
    wrap.append(list);
    wrap.append(el('p', { class: 'notice', text: 'Источники относятся к объектам эпохи из курируемой базы; датировки и интерпретации требуют критического чтения.' }));
  }

  container.append(wrap);
}

function renderGeographyCat(cat, ctx) {
  const acc = el('div', { class: 'acc' });
  const head = el('button', { class: 'acc-head', type: 'button', 'aria-expanded': 'false' }, [
    el('span', { class: 'ah-title', text: 'География' }),
    el('span', { class: 'ah-count', text: String(cat.places.length) }),
    el('span', { class: 'ah-chev', 'aria-hidden': 'true', text: '▸' }),
  ]);
  head.addEventListener('click', () => {
    const open = acc.classList.toggle('open');
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  const body = el('div', { class: 'acc-body' });
  for (const p of cat.places) {
    body.append(el('a', { class: 'chip', style: { margin: '0 5px 5px 0' }, href: `#/map?place=${encodeURIComponent(p.name)}` }, [
      el('span', { text: p.name }),
      el('span', { class: 'dim', text: ` ${p.nodeIds.length}` }),
    ]));
  }
  acc.append(head, body);
  return acc;
}
