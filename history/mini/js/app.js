/* Точка входа мобильного мини-аппа YUGATNeoTIME History.
 * Разделено: данные (js/data.js), поиск (js/search.js), хранилище (js/storage.js),
 * роутер (js/router.js), Telegram (js/telegram.js), модули экранов (modules/…). */

import { createData } from './data.js';
import { createStorage } from './storage.js';
import { createSearch } from './search.js';
import { createRouter } from './router.js';
import { createTelegram, loadTelegramSdk } from './telegram.js';
import { el, clear, toast } from './ui.js';

import { renderHome } from '../modules/home/home.js';
import { createSidebar } from '../modules/sidebar/sidebar.js';
import { renderEras, renderEra } from '../modules/eras/eras.js';
import { renderSections, renderSection } from '../modules/eras/sections.js';
import { renderObject } from '../modules/objects/object-page.js';
import { renderSearch } from '../modules/search/search.js';
import { renderConnections } from '../modules/connections/connections.js';
import { renderMap } from '../modules/map/map.js';
import { renderMe, renderRoute } from '../modules/me/me.js';

const data = createData();
const storage = createStorage();
const search = createSearch(data);
const screen = document.getElementById('screen');

let sidebar = null;
let telegram = null;
let router = null;
let renderToken = 0;

function setActiveNav(name) {
  for (const item of document.querySelectorAll('.nav-item')) {
    const active = item.dataset.nav === name;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  }
}

function navNameFor(route) {
  switch (route.name) {
    case 'home': return 'home';
    case 'eras': case 'era': return 'eras';
    case 'connections': return 'connections';
    case 'map': return 'map';
    case 'me': case 'route': return 'me';
    case 'search': return null;
    case 'sections': case 'section': return null;
    case 'object': return null;
    default: return null;
  }
}

const ctx = {
  data, storage, search, toast,
  go: (path) => router.navigate(path),
  refreshNav: () => { /* навигация обновляется при рендере */ },
};

async function show(route, meta = {}) {
  const token = ++renderToken;
  const name = route.name;
  setActiveNav(navNameFor(route));

  const page = document.createElement('div');
  try {
    let content;
    // Рендеры пишут в переданный контейнер; чтобы не мигать, готовим в отдельный div и подменяем.
    const holder = document.createElement('div');
    if (name === 'home') await renderHome(holder, ctx);
    else if (name === 'eras') renderEras(holder, ctx);
    else if (name === 'era') await renderEra(holder, ctx, route.params.id);
    else if (name === 'sections') renderSections(holder, ctx);
    else if (name === 'section') await renderSection(holder, ctx, route.params.id);
    else if (name === 'object') await renderObject(holder, ctx, route.params.id);
    else if (name === 'search') renderSearch(holder, ctx, route.query.q || '');
    else if (name === 'connections') await renderConnections(holder, ctx, route.params.id || null);
    else if (name === 'map') await renderMap(holder, ctx, route.query);
    else if (name === 'me') await renderMe(holder, ctx, route.query);
    else if (name === 'route') await renderRoute(holder, ctx, route.params.id);
    else {
      holder.append(el('div', { class: 'page' }, [
        el('div', { class: 'page-head' }, [el('h1', { text: 'Страница не найдена' })]),
        el('a', { class: 'btn accent', href: '#/', text: 'На главную' }),
      ]));
    }
    if (token !== renderToken) return; // устаревший рендер
    content = holder;
    clear(screen);
    screen.append(content);
    screen.scrollTop = 0;
    window.scrollTo(0, 0);
  } catch (error) {
    console.error('[mini] ошибка рендера', error);
    clear(screen);
    screen.append(el('div', { class: 'page' }, [
      el('div', { class: 'page-head' }, [el('h1', { text: 'Не удалось открыть страницу' })]),
      el('p', { class: 'muted small', text: 'Проверьте соединение и попробуйте ещё раз.' }),
      el('a', { class: 'btn accent', style: { marginTop: '10px' }, href: '#/', text: 'На главную' }),
    ]));
  }

  syncTelegramBack(route);
}

/* Telegram BackButton: показываем на всех экранах, кроме главной. */
function syncTelegramBack(route) {
  if (!telegram) return;
  telegram.setBackVisible(route.name !== 'home');
  telegram.setBackHandler(() => { if (!router.back()) router.navigate('/'); });
}

async function boot() {
  try {
    await data.loadCore();
  } catch (error) {
    console.error('[mini] данные не загружены', error);
    clear(screen);
    screen.append(el('div', { class: 'page' }, [
      el('h1', { text: 'История мира' }),
      el('p', { class: 'muted', style: { marginTop: '8px' }, text: 'Не удалось загрузить данные атласа. Откройте приложение через веб-сервер (GitHub Pages) и обновите страницу.' }),
      el('button', { class: 'btn accent', style: { marginTop: '12px' }, type: 'button', text: 'Повторить', onclick: () => location.reload() }),
    ]));
    return;
  }

  telegram = createTelegram();
  const tg = telegram.init();
  if (tg.telegram) document.documentElement.dataset.telegram = '1';
  if (tg.inTelegram) document.documentElement.dataset.telegram = 'in-app';

  sidebar = createSidebar({ data, onNavigate: () => {} });
  sidebar.render();

  router = createRouter({ onRoute: (route, meta) => { show(route, meta); } });
  ctx.router = router;

  router.start();

  // Прокрутка вверх при смене экрана (мобильные браузеры не всегда сбрасывают)
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); });

  // Telegram SDK грузим асинхронно: без сети или вне Telegram приложение уже работает.
  // После подключения SDK переинициализируем обёртку и повторно применим состояние
  // (BackButton для текущего экрана, тема, haptic).
  loadTelegramSdk().then((loaded) => {
    if (!loaded || telegram?.available) return; // SDK уже был доступен при старте — не инициализируем повторно
    telegram = createTelegram();
    const tg2 = telegram.init();
    if (tg2.telegram) document.documentElement.dataset.telegram = tg2.inTelegram ? 'in-app' : 'sdk';
    if (tg2.inTelegram) document.documentElement.dataset.platform = tg2.platform || 'telegram';
    const current = router.currentRoute();
    if (current) syncTelegramBack(current); // без перерисовки: только BackButton
  });
}

boot();
