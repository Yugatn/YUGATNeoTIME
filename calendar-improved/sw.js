/* YUGATNeoTIME Calendar Improved — offline shell */
const CACHE = 'yugatneotime-calendar-improved-v3';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './js/storage.js',
  './js/calendar-core.js',
  './js/notes.js',
  './js/balance.js',
  './js/history.js',
  './js/tools.js',
  './js/extras.js',
  './js/app.js',
  './data/history-sample.json',
  './data/history/1200.v1.json',
  './data/history/1700.v1.json',
  './data/history/1800.v1.json',
  './data/history/1900.v1.json',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetched = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});
