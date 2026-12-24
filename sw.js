// Работа без интернета. Сначала пробуем сеть (чтобы обновления приходили сразу),
// если за 2,5 секунды ответа нет, берём сохранённую копию.
const CACHE = 'grafik-v1';
const FILES = ['./', 'manifest.webmanifest', 'font-text.woff2', 'font-condensed.woff2', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('grafik-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // запросы в облако не трогаем
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? './' : e.request;
    const saved = await cache.match(key, { ignoreSearch: true });
    const net = fetch(url.href, { cache: 'no-cache' }).then(r => {
      if (r.ok) cache.put(key, r.clone());
      return r;
    });
    if (!saved) return net;
    net.catch(() => {});
    const wait = new Promise(res => setTimeout(() => res(saved), 2500));
    return Promise.race([net.then(r => (r.ok ? r : saved)).catch(() => saved), wait]);
  })());
});
