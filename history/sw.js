/* Service worker модуля history/: офлайн-режим и кэширование.
 * Стратегия:
 *   - app shell (HTML/CSS/шрифты/иконки) — cache-first с фоновым обновлением;
 *   - JSON-данные — network-first, при отсутствии сети — из кэша;
 *   - прочие GET — из сети, с кэшированием успешных ответов. */

const CACHE = 'yugat-history-v1';
const SHELL = [
  './index.html',
  './manifest.webmanifest',
  './assets/css/base.css',
  './assets/css/neural-network.css',
  './assets/css/panels.css',
  './assets/css/timeline.css',
  './assets/css/responsive.css',
  './assets/js/app.js',
  './assets/js/config.js',
  './assets/js/event-bus.js',
  './assets/js/dom.js',
  './assets/icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL).catch(() => undefined)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // чужие ресурсы не кэшируем

  const isData = url.pathname.includes('/data/');

  if (isData) {
    // network-first для данных: свежесть важнее скорости
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // stale-while-revalidate для статики
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
