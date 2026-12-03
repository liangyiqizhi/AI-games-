const CACHE_NAME = 'starlight-arcade-v7';
const APP_ASSETS = [
  './',
  './index.html',
  './collector.html',
  './survivor.html',
  './mini-game.html',
  './arcade.css',
  './style.css',
  './survivor.css',
  './mini-game.css',
  './leaderboard.css',
  './arcade-common.css',
  './arcade-common.js',
  './pwa-register.js',
  './arcade-leaderboard.js',
  './mini-game-shell.js',
  './game.js',
  './survivor.js',
  './orbital-defense.js',
  './quantum-blocks.js',
  './starport-manager.js',
  './wormhole-tactics.js',
  './deep-space-delivery.js',
  './manifest.webmanifest',
  './arcade-icon.png',
  './arcade-icon.svg',
  './social-card.svg',
  './social-card.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('starlight-arcade-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => cached || fetch(request).then(response => {
      if (!response || !response.ok) return response;
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      return response;
    }))
  );
});
