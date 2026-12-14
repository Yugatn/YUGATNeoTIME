/* Раздел «Моё»: избранные объекты, сохранённые эпохи, история просмотра,
 * личные заметки, исследовательские маршруты. Всё хранится локально. */

import { el, sectionTitle, plural, toast } from '../../js/ui.js';
import { typeLabel } from '../../js/data.js';
import { shortDate } from '../../js/format.js';

const TABS = [
  ['favorites', '★ Избранное'],
  ['eras', '🕰 Эпохи'],
  ['history', '🕘 История'],
  ['notes', '✎ Заметки'],
  ['routes', '🧭 Маршруты'],
];

export async function renderMe(container, ctx, query = {}) {
  const { data, storage } = ctx;
  const wrap = el('div', { class: 'page' });
  wrap.append(el('div', { class: 'page-head' }, [el('h1', { text: 'Моё' })]));

  let activeTab = query.tab || 'favorites';
  const tabs = el('div', { class: 'me-tabs' });
  const body = el('div');

  function paintTabs() {
    tabs.replaceChildren();
    for (const [id, label] of TABS) {
      const count = tabCount(id);
      const btn = el('button', { class: `me-tab ${activeTab === id ? 'active' : ''}`, type: 'button', text: `${label}${count ? ` · ${count}` : ''}` });
      btn.addEventListener('click', () => { activeTab = id; paintTabs(); paintBody(); });
      tabs.append(btn);
    }
  }

  function tabCount(id) {
    if (id === 'favorites') return storage.favorites().length;
    if (id === 'eras') return storage.savedEras().length;
    if (id === 'history') return storage.history().length;
    if (id === 'notes') return storage.notes().length;
    if (id === 'routes') return 0;
    return 0;
  }

  function paintBody() {
    body.replaceChildren();
    if (activeTab === 'favorites') paintFavorites();
    else if (activeTab === 'eras') paintSavedEras();
    else if (activeTab === 'history') paintHistory();
    else if (activeTab === 'notes') paintNotes();
    else if (activeTab === 'routes') paintRoutes();
  }

  function paintFavorites() {
    const ids = storage.favorites();
    if (!ids.length) {
      body.append(el('div', { class: 'empty', text: 'Пока пусто. Откройте любой объект и нажмите «☆ В избранное».' }));
      return;
    }
    for (const id of ids) {
      const n = data.node(id);
      if (!n) continue;
      const row = el('div', { class: 'mini-list-item' }, [
        el('a', { class: 'mli-body', href: `#/object/${id}` }, [
          el('span', { class: 'mli-title', style: { display: 'block' }, text: n.title }),
          el('span', { class: 'mli-sub', text: `${typeLabel(n.type)} · ${shortDate(n.date)}` }),
        ]),
      ]);
      const x = el('button', { class: 'mli-x', type: 'button', 'aria-label': 'Убрать из избранного', text: '✕' });
      x.addEventListener('click', () => { storage.toggleFavorite(id); row.remove(); toast('Убрано из избранного'); paintTabs(); ctx.refreshNav?.(); });
      row.append(x);
      body.append(row);
    }
  }

  function paintSavedEras() {
    const ids = storage.savedEras();
    if (!ids.length) {
      body.append(el('div', { class: 'empty', text: 'Сохранённых эпох нет. На странице эпохи нажмите «☆ Сохранить эпоху».' }));
      return;
    }
    for (const id of ids) {
      const e = data.era(id);
      if (!e) continue;
      const row = el('div', { class: 'mini-list-item' }, [
        el('a', { class: 'mli-body', href: `#/era/${id}` }, [
          el('span', { class: 'mli-title', style: { display: 'block' }, text: `${e.icon} ${e.title}` }),
          el('span', { class: 'mli-sub', text: e.display }),
        ]),
      ]);
      const x = el('button', { class: 'mli-x', type: 'button', 'aria-label': 'Убрать эпоху', text: '✕' });
      x.addEventListener('click', () => { storage.toggleSavedEra(id); row.remove(); paintTabs(); });
      row.append(x);
      body.append(row);
    }
  }

  function paintHistory() {
    const list = storage.history();
    if (!list.length) {
      body.append(el('div', { class: 'empty', text: 'История просмотра пуста. Она заполняется, когда вы открываете эпохи, разделы и объекты.' }));
      return;
    }
    const clearBtn = el('button', { class: 'btn small ghost', type: 'button', style: { marginBottom: '8px' }, text: 'Очистить историю' });
    clearBtn.addEventListener('click', () => { storage.clearHistory(); body.replaceChildren(); paintTabs(); toast('История очищена'); });
    body.append(clearBtn);
    for (const item of list) {
      const href = item.kind === 'object' ? `#/object/${item.id}` : item.kind === 'era' ? `#/era/${item.id}` : item.kind === 'section' ? `#/section/${item.id}` : item.kind === 'route' ? `#/route/${item.id}` : '#/';
      const n = item.kind === 'object' ? data.node(item.id) : null;
      body.append(el('a', { class: 'mini-list-item', href }, [
        el('span', { class: 'mli-body' }, [
          el('span', { class: 'mli-title', style: { display: 'block' }, text: item.title }),
          el('span', { class: 'mli-sub', text: `${({ object: 'объект', era: 'эпоха', section: 'раздел', route: 'маршрут' })[item.kind] || item.kind}${n?.date?.display ? ' · ' + shortDate(n.date) : ''} · ${formatAgo(item.ts)}` }),
        ]),
      ]));
    }
  }

  function paintNotes() {
    const notes = storage.notes();
    if (!notes.length) {
      body.append(el('div', { class: 'empty', text: 'Заметок нет. На странице объекта есть поле «Моя заметка» — текст сохраняется только на этом устройстве.' }));
      return;
    }
    for (const { id, text } of notes) {
      const n = data.node(id);
      const card = el('div', { class: 'note-card' }, [
        n ? el('a', { class: 'nc-link', href: `#/object/${id}`, text: n.title }) : el('div', { class: 'nc-link', text: id }),
        el('div', { class: 'nc-text', text }),
      ]);
      body.append(card);
    }
  }

  async function paintRoutes() {
    body.append(el('div', { class: 'result-group-title', text: 'Исследовательские маршруты' }));
    const routes = await data.routes();
    if (!routes.length) { body.append(el('div', { class: 'empty', text: 'Маршруты не загружены.' })); return; }
    for (const r of routes) {
      body.append(el('a', { class: 'mini-list-item', href: `#/route/${r.id}` }, [
        el('span', { class: 'mli-body' }, [
          el('span', { class: 'mli-title', style: { display: 'block' }, text: r.title }),
          el('span', { class: 'mli-sub', text: `${plural(r.nodeIds.length, 'шаг', 'шага', 'шагов')} · ${r.summary.slice(0, 80)}` }),
        ]),
        el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
      ]));
    }
  }

  wrap.append(tabs, body);

  /* Служебные действия */
  const clearAll = el('button', { class: 'btn small ghost', type: 'button', style: { marginTop: '20px' }, text: 'Очистить все локальные данные' });
  clearAll.addEventListener('click', () => {
    storage.clearAll(); paintTabs(); paintBody(); ctx.refreshNav?.(); toast('Локальные данные очищены');
  });
  wrap.append(sectionTitle('Данные на устройстве'));
  wrap.append(el('p', { class: 'muted small', text: 'Избранное, заметки, история и сохранённые эпохи хранятся только в браузере на этом устройстве. Регистрация не нужна, данные никуда не отправляются.' }));
  wrap.append(clearAll);

  container.append(wrap);
  paintTabs();
  paintBody();
}

function formatAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'только что';
  if (min < 60) return `${min} мин назад`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ч назад`;
  const d = Math.floor(h / 24);
  return `${d} дн назад`;
}

/* Страница исследовательского маршрута (доступна из «Моё» и с главной). */
export async function renderRoute(container, ctx, id) {
  const { data, storage } = ctx;
  const route = await data.route(id);
  const wrap = el('div', { class: 'page' });
  if (!route) {
    wrap.append(el('div', { class: 'empty', text: 'Маршрут не найден.' }));
    container.append(wrap);
    return;
  }
  storage.pushHistory('route', route.id, route.title);
  storage.setLast('route', route.id, route.title);

  wrap.append(el('div', { class: 'era-cover' }, [
    el('div', { class: 'ec-ico', 'aria-hidden': 'true', text: '🧭' }),
    el('h1', { text: route.title }),
    el('div', { class: 'ec-date', text: plural(route.nodeIds.length, 'шаг', 'шага', 'шагов') }),
    el('p', { class: 'ec-summary', text: route.summary || '' }),
  ]));

  const card = el('div', { class: 'card' });
  route.nodeIds.forEach((nid, i) => {
    const n = data.node(nid);
    if (!n) return;
    card.append(el('a', { class: 'route-step', href: `#/object/${nid}` }, [
      el('span', { class: 'rs-num', text: String(i + 1) }),
      el('span', { class: 'rs-body' }, [
        el('span', { class: 'rs-title', style: { display: 'block' }, text: n.title }),
        el('span', { class: 'rs-date', text: `${typeLabel(n.type)} · ${shortDate(n.date)}` }),
      ]),
    ]));
  });
  wrap.append(card);
  if (route.notice) wrap.append(el('p', { class: 'notice', text: route.notice }));
  else wrap.append(el('p', { class: 'notice', text: 'Маршрут — подборка ссылок на объекты базы. Соседние пункты не обязательно связаны прямой причинной связью.' }));
  container.append(wrap);
}
