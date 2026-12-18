const CACHE = 'paisa-v2';
const FILES = ['./', 'index.html', 'login.html', 'add.html', 'history.html', 'settings.html',
  'style.css', 'app.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => {
    let r = await fetch(f, { cache: 'reload' });
    if (!r.ok) throw new Error(f);
    // Some hosts redirect .html addresses; store a clean copy
    if (r.redirected) r = new Response(await r.blob(), { headers: r.headers });
    await cache.put(f, r);
  }));
}
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(precache());
});
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('paisa-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => e.respondWith((async () => {
  const hit = await caches.match(e.request, { ignoreSearch: true })
    || await caches.match(e.request.url.split('?')[0] + '.html');
  return hit || fetch(e.request);
})()));
