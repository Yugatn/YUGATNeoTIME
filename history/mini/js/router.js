/* Hash-роутер мини-аппа: навигация без перезагрузки страницы.
 * Маршруты:
 *   #/                  главная (Обзор)
 *   #/eras              список эпох
 *   #/era/<id>          страница эпохи
 *   #/sections          разделы (меню)
 *   #/section/<id>      раздел (список объектов)
 *   #/object/<id>       страница объекта
 *   #/connections       исторические связи
 *   #/connections/<id>  связи выбранного объекта
 *   #/map               география
 *   #/me                раздел «Моё»
 *   #/search?q=...      поиск
 *   #/route/<id>        исследовательский маршрут
 *
 * Работает поверх History API: каждому экрану соответствует запись истории браузера
 * с индексом в history.state. Системная кнопка «назад», свайп и Telegram BackButton
 * приводят к popstate; направление перехода определяется сравнением индексов.
 * Внешние ссылки <a href="#/..."> тоже работают: их ловит hashchange. */

export function createRouter({ onRoute } = {}) {
  const listeners = [];
  let current = null;   // текущий распарсенный маршрут
  let currentHash = null;
  let idx = 0;          // индекс текущей записи истории

  const ROUTES = new Set(['eras', 'era', 'sections', 'section', 'object', 'connections', 'map', 'me', 'search', 'route']);

  function parse(hash) {
    const raw = String(hash || '').replace(/^#/, '') || '/';
    const [pathPart, queryPart] = raw.split('?');
    const parts = pathPart.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
    const query = {};
    if (queryPart) {
      for (const pair of queryPart.split('&')) {
        const [k, v] = pair.split('=');
        if (k) query[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' '));
      }
    }
    if (!parts.length) return { name: 'home', params: {}, query, path: '/' };
    const [head, ...rest] = parts;
    const name = ROUTES.has(head) ? head : 'notfound';
    return { name, params: rest.length ? { id: rest[0] } : {}, query, path: '/' + parts.join('/') };
  }

  function format(route) {
    const base = route.path && route.path !== '/' ? `#${route.path}` : '#/';
    const pairs = Object.entries(route.query || {}).filter(([, v]) => v !== '' && v !== null && v !== undefined);
    if (!pairs.length) return base;
    return base + '?' + pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  }

  function normHash(h) { return h && h !== '#' ? h : '#/'; }

  function emit(route, meta) {
    current = route;
    currentHash = normHash(location.hash);
    for (const fn of listeners) { try { fn(route, meta); } catch (e) { console.error(e); } }
    if (typeof onRoute === 'function') onRoute(route, meta);
  }

  /* Переход: строка вида '/era/ancient' или объект маршрута. */
  function navigate(to, { replace = false } = {}) {
    const route = typeof to === 'string' ? parse('#' + (to.startsWith('#') ? to.slice(1) : to)) : to;
    const hash = format(route);
    const here = normHash(location.hash);
    if (replace) {
      history.replaceState({ idx }, '', hash);
      emit(parse(hash), { back: false, replace: true });
      return;
    }
    if (here === normHash(hash)) { emit(route, { back: false }); return; }
    idx += 1;
    history.pushState({ idx }, '', hash);
    emit(parse(hash), { back: false });
  }

  /* Общий обработчик изменения адреса (popstate и hashchange от ссылок). */
  function syncFromLocation(source) {
    const hash = normHash(location.hash);
    if (hash === currentHash) return; // дубль событий или повтор того же адреса
    const st = history.state;
    let back = false;
    if (source === 'popstate' && st && typeof st.idx === 'number') {
      back = st.idx < idx;
      idx = st.idx;
    } else if (st && typeof st.idx === 'number' && source === 'popstate') {
      // запись без индекса (например, создана до запуска роутера): считаем переходом назад при уменьшении
      back = idx > 0;
      idx = Math.max(0, idx - 1);
    } else {
      // клик по <a href="#/...">: новая запись без state
      idx += 1;
      try { history.replaceState({ idx }, '', hash); } catch { /* не критично */ }
    }
    emit(parse(hash), { back });
  }

  /* Тихая замена адреса без перерисовки и без новой записи истории:
   * используется поиском при вводе (чтобы не терять фокус и не плодить записи). */
  function replaceSilently(to) {
    const route = typeof to === 'string' ? parse('#' + (to.startsWith('#') ? to.slice(1) : to)) : to;
    const hash = format(route);
    try { history.replaceState(history.state, '', hash); } catch { return; }
    currentHash = normHash(hash);
    current = parse(hash);
  }

  function onPopState() { syncFromLocation('popstate'); }
  function onHashChange() { syncFromLocation('hashchange'); }

  /* Назад: по истории браузера; на главной возвращает false (в Telegram приложение можно закрыть). */
  function back() {
    const here = normHash(location.hash);
    if (idx > 0) { history.back(); return true; }
    if (here !== '#/') {
      // прямой вход по ссылке: корневой записи нет — заменяем текущую на главную
      history.replaceState({ idx: 0 }, '', '#/');
      emit(parse('#/'), { back: true });
      return true;
    }
    return false;
  }

  function start() {
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    // начальная запись получает индекс 0, чтобы popstate всегда мог определить направление
    try { history.replaceState({ idx: 0 }, '', normHash(location.hash)); } catch { /* не критично */ }
    idx = 0;
    currentHash = null;
    emit(parse(normHash(location.hash)), { back: false, initial: true });
    return current;
  }

  function onChange(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; }
  function currentRoute() { return current; }
  function canGoBack() { return idx > 0 || normHash(location.hash) !== '#/'; }

  return { start, navigate, back, replaceSilently, onChange, currentRoute, canGoBack, parse, format };
}
