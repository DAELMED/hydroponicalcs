/* Hydroponicalcs DAELMED — offline service worker (cache-first for static assets) */
'use strict';
const VERSION = '1.3.2';
const CACHE = `hydroponicalcs-${VERSION}-v10`;
const ASSETS = [
  './',
  './index.html',
  './assets/styles.css',
  './assets/calculators.js',
  './assets/qr.js',
  './assets/vendor/chart.umd.js',
  './assets/charts.js',
  './assets/app.js',
  './assets/logo-wt.png',
  './assets/logo-bk.png',
  './assets/favicon.png',
  './assets/og-image.png',
  './assets/fonts/plus-jakarta-sans-latin.woff2',
  './assets/fonts/dm-mono-latin.woff2',
  './assets/fonts/dm-mono-latin-500.woff2',
  './assets/fonts/noto-kufi-arabic-latin.woff2',
  './assets/fonts/noto-kufi-arabic-arabic.woff2',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy));
      }
      return res;
    }))
  );
});
