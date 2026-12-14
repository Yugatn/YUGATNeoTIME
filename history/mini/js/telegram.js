/* Обёртка Telegram Web Apps SDK.
 *
 * Принципы:
 *   - приложение полностью работает без Telegram (обычный браузер / GitHub Pages);
 *   - SDK загружается АСИНХРОННО и не блокирует первый рендер (базовая историческая
 *     информация доступна и без Telegram-авторизации);
 *   - все вызовы версионированно защищены: старые клиенты Telegram не получают ошибок;
 *   - данные пользователя Telegram не считаются доверенными (initData требует серверной
 *     проверки подписи — в этой версии она не выполняется, поэтому персональные данные
 *     не сохраняются и никуда не отправляются). */

const SDK_URL = 'https://telegram.org/js/telegram-web-app.js';

export function loadTelegramSdk({ timeout = 2600 } = {}) {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Telegram?.WebApp) return Promise.resolve(true);
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => { if (!done) { done = true; resolve(ok); } };
    try {
      const script = document.createElement('script');
      script.src = SDK_URL;
      script.async = true;
      script.onload = () => finish(!!window.Telegram?.WebApp);
      script.onerror = () => finish(false);
      document.head.append(script);
      setTimeout(() => finish(!!window.Telegram?.WebApp), timeout);
    } catch { finish(false); }
  });
}

export function createTelegram() {
  const api = typeof window !== 'undefined' ? window.Telegram?.WebApp || null : null;
  const available = !!api;
  const inTelegram = available && ((typeof api.initData === 'string' && api.initData.length > 0) || (!!api.platform && api.platform !== 'unknown'));

  let backHandler = null;
  let backShown = false;

  function atLeast(version) {
    try { return !!(api && typeof api.isVersionAtLeast === 'function' && api.isVersionAtLeast(version)); } catch { return false; }
  }

  function init() {
    if (!available) return { telegram: false, inTelegram: false };
    try {
      api.ready?.();
      if (inTelegram) {
        api.expand?.();
        if (atLeast('7.7')) api.disableVerticalSwipes?.();
        applyTheme();
        api.onEvent?.('themeChanged', applyTheme);
        api.onEvent?.('viewportChanged', () => { try { api.expand?.(); } catch { /* не критично */ } });
      }
      return { telegram: true, inTelegram, platform: api.platform || 'unknown', version: api.version || '' };
    } catch (error) {
      console.warn('[mini] Telegram SDK: ошибка инициализации', error?.message || error);
      return { telegram: false, inTelegram: false, error: true };
    }
  }

  function applyTheme() {
    if (!available || !inTelegram) return;
    try {
      const root = document.documentElement;
      root.dataset.tgTheme = api.colorScheme || 'dark';
      // Базовую палитру приложения сохраняем (атлас всегда тёмный); берём из Telegram
      // только безопасные зоны и фон, если они заданы.
      if (api.backgroundColor) api.setBackgroundColor?.('#05080b');
      if (api.headerColor) api.setHeaderColor?.('#05080b');
    } catch { /* игнорируем */ }
  }

  function setBackHandler(handler) { backHandler = handler; }

  /* Telegram BackButton доступен с Bot API 6.1; на старых клиентах — тихий no-op. */
  function setBackVisible(visible) {
    if (!available || !inTelegram || !atLeast('6.1')) return;
    try {
      if (visible) {
        if (!backShown) {
          api.BackButton.show();
          api.onEvent?.('backButtonClicked', () => { if (backHandler) backHandler(); });
          backShown = true;
        }
      } else if (backShown) {
        api.BackButton.hide();
        backShown = false;
      }
    } catch { /* не критично */ }
  }

  /* MainButton: зарезервировано для будущих сценариев (например, «пройти маршрут»). */
  function mainButton() { return available && inTelegram ? api.MainButton || null : null; }

  function haptic(style = 'light') {
    if (!available || !inTelegram || !atLeast('6.1')) return;
    try {
      if (style === 'success') api.HapticFeedback?.notificationOccurred?.('success');
      else api.HapticFeedback?.impactOccurred?.(style);
    } catch { /* не критично */ }
  }

  function close() {
    if (available && inTelegram) { try { api.close?.(); return; } catch { /* */ } }
    if (typeof history !== 'undefined' && history.length > 1) history.back();
  }

  /* Необязательный показ имени из Telegram. initData не проверяется сервером,
   * поэтому данные пользователя не сохраняются и не считаются доверенными. */
  function user() {
    try { return inTelegram ? api.initDataUnsafe?.user || null : null; } catch { return null; }
  }

  return {
    available, inTelegram, init, applyTheme, setBackHandler, setBackVisible,
    mainButton, haptic, close, user,
    get platform() { return available ? api.platform : 'web'; },
    get colorScheme() { try { return available ? api.colorScheme : 'dark'; } catch { return 'dark'; } },
  };
}
