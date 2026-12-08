// Service Worker de Nuestros Gastos
// SEGURIDAD: Solo cachea recursos estáticos de la propia aplicación (App Shell).
// NUNCA almacena documentos de Firestore, tokens ni peticiones autenticadas.

const CACHE_NAME = 'nuestros-gastos-static-v7';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest?v=5',
  './icons/icon-192.png?v=5',
  './icons/icon-512.png?v=5',
  './icons/icon-maskable-512.png?v=5',
  './icons/apple-touch-icon.png?v=5',
  './icons/icon.svg?v=5',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        APP_SHELL.map((url) =>
          cache.add(new Request(url, { cache: 'reload' }))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('authorization')) return;

  // Navegación SPA, manifiesto e iconos: red primero con respaldo en caché
  const isNetworkFirst =
    request.mode === 'navigate' ||
    url.pathname.includes('/icons/') ||
    url.pathname.endsWith('.webmanifest');

  if (isNetworkFirst) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            const cacheKey =
              request.mode === 'navigate' ? './index.html' : request;
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request.mode === 'navigate' ? './index.html' : request)
        )
    );
    return;
  }

  // Bundles con hash (/assets/*.js, /assets/*.css): cache-first
  if (!url.pathname.includes('/assets/')) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
