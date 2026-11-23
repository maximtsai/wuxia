/* global self, caches, fetch, location, URL */
// Offline copy of the game (registered in production builds only; see
// src/platform/device.ts). Pages come from the network when it answers and
// from the cache when it does not; everything else is served from the cache
// and refreshed in the background, so the next visit has the newest files.
const CACHE = 'wandering-path-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (
    request.method !== 'GET' ||
    new URL(request.url).origin !== location.origin
  )
    return;
  const store = (response) => {
    if (response.ok && response.status === 200) {
      const copy = response.clone();
      void caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
  };
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(store)
        .catch(() =>
          caches.match(request).then((hit) => hit ?? caches.match('./')),
        ),
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((hit) => {
      const fresh = fetch(request).then(store);
      if (hit) {
        fresh.catch(() => {});
        return hit;
      }
      return fresh;
    }),
  );
});
