/* Market Pro service worker — offline-first cache for the app shell
   and all vendored libraries. Cache name bumped to marketpro-v4 so
   this version replaces any older service worker. API calls
   (Open Food Facts, Google) are never cached here. */
const CACHE_NAME = 'marketpro-v4';
const APP_FILES = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'libs/fontawesome.min.css',
  'libs/fonts.css',
  'libs/jsbarcode.min.js',
  'libs/qrcode.min.js',
  'libs/zxing.min.js',
  'libs/heic2any.min.js',
  'libs/heic-to.js',
  'libs/fonts/inter-latin.woff2',
  'libs/fonts/inter-latin-ext.woff2',
  'libs/fonts/inter-cyrillic.woff2',
  'libs/fonts/inter-cyrillic-ext.woff2',
  'libs/fonts/inter-greek.woff2',
  'libs/fonts/inter-greek-ext.woff2',
  'libs/fonts/inter-vietnamese.woff2',
  'libs/fonts/outfit-latin.woff2',
  'libs/fonts/outfit-latin-ext.woff2',
  'libs/webfonts/fa-solid-900.woff2',
  'libs/webfonts/fa-solid-900.ttf',
  'libs/webfonts/fa-regular-400.woff2',
  'libs/webfonts/fa-regular-400.ttf',
  'libs/webfonts/fa-brands-400.woff2',
  'libs/webfonts/fa-brands-400.ttf',
  'libs/webfonts/fa-v4compatibility.woff2',
  'libs/webfonts/fa-v4compatibility.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
      .catch(() => { /* one missing file must not break install; fetch handler falls back to network */ })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Same-origin app files only: serve cache first, refresh from network in background.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.ok && event.request.method === 'GET') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      }).catch(() => caches.match('index.html'))
    );
  }
  // Cross-origin (APIs, Google, Open Food Facts): network only, no caching.
});
