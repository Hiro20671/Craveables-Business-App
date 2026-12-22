// CRAVEABLES Service Worker - v5 (Always fetch latest app code)
const CACHE_NAME = 'craveables-cache-v5';
const STATIC_ASSETS = [
  '/logo.png',
  '/badge.png',
  '/favicon.png',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        // Purge ALL old caches immediately so phones always get the latest version
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Never cache API, admin, media, or HTML/JS/CSS bundles
  if (
    url.includes('/api/') ||
    url.includes('/admin/') ||
    url.includes('/media/') ||
    url.endsWith('.js') ||
    url.endsWith('.css') ||
    url.endsWith('.html') ||
    event.request.mode === 'navigate' ||
    event.request.destination === 'document' ||
    event.request.destination === 'script' ||
    event.request.destination === 'style'
  ) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request))
    );
    return;
  }

  // Static images/icons
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
