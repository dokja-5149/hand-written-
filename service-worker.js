const cacheName = 'penroom-shell-v1';
const root = self.registration.scope;
const assets = ['index.html', 'app.webmanifest', 'penroom-192.png', 'penroom-512.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const page = await fetch(new URL('index.html', root), {cache:'reload'});
    if (!page.ok || page.redirected) throw Error('Studio unavailable');
    const html = await page.clone().text();
    if (!html.includes('id="preview"')) throw Error('Studio unavailable');
    const files = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))"/g)].map(match => match[1]);
    await cache.addAll([...assets.slice(1), ...new Set(files)].map(name =>
      new Request(new URL(name, root), {cache:'reload', redirect:'error'})));
    await cache.put(new URL('index.html', root), page);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('penroom-shell-') && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(root)) return;
  const path = request.url.slice(root.length);
  const key = path === '' ? new URL('index.html', root).href : request.url;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || Response.error();
  }));
});
