/* Youssef Saeed programs PWA — page, icons and fonts only. Never touches the APK. */
const VERSION = 'youssef-saeed-v44';
const CORE = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-192.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/misbaha-192.png',
  '/fonts/kufi-400.woff2',
  '/fonts/kufi-700.woff2',
  '/fonts/sans-400.woff2',
  '/fonts/sans-600.woff2'
];

const CORE_UNIQUE = CORE.filter(function (u, i) { return CORE.indexOf(u) === i; });

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(CORE_UNIQUE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === VERSION ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  /* the 16 MB APK download goes straight to the network, never cached */
  if (/\.apk$/i.test(url.pathname)) return;
  if (request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          /* only the site root is stored under '/', never another page */
          if (url.pathname === '/' || url.pathname === '/index.html') {
            const copy = response.clone();
            caches.open(VERSION).then(function (cache) { cache.put('/', copy); });
          }
          return response;
        })
        .catch(function () {
          return caches.match('/').then(function (hit) {
            return hit || caches.match('/index.html');
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(VERSION).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});
