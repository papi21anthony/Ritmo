const CACHE = 'ritmo-v7';
const ASSETS = ['./', 'index.html', 'css/styles.css', 'js/app.js', 'js/utils.js', 'js/store.js', 'js/insights.js', 'js/calendar.js', 'js/palette.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
// Red primero (siempre la versión más nueva); caché como respaldo sin conexión.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener('message', e => { if (e.data === 'SKIP') self.skipWaiting(); });
