/* DataLab offline service worker. Preserve both Python cache stores across app updates. */
const VERSION = 'datalab-v8';
const PYTHON_CACHES = new Set(['datalab-py-v1', 'datalab-pyodide']);
const SHELL = ['./', './index.html', './py-worker.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];
const CDN = 'cdn.jsdelivr.net';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('datalab-') && key !== VERSION && !PYTHON_CACHES.has(key)).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === CDN && url.pathname.includes('/pyodide/')) {
    event.respondWith((async () => {
      const cache = await caches.open('datalab-pyodide');
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
      return response;
    })());
    return;
  }
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(request, {ignoreSearch:true});
      const refresh = fetch(request).then(response => { if (response && response.ok) cache.put(request, response.clone()); return response; }).catch(() => null);
      if (hit) { event.waitUntil(refresh); return hit; }
      const response = await refresh;
      if (response) return response;
      if (request.mode === 'navigate') return (await cache.match('./index.html')) || (await cache.match('./'));
      return Response.error();
    })());
  }
});
