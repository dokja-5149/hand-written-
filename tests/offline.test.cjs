const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('offline launch can find the page and every local script, style and icon', async () => {
  const root = 'https://example.test/penroom/';
  const read = name => fs.readFileSync(path.join(__dirname, '..', name));
  const handlers = {};
  const cache = new Map();
  let online = true;
  async function fetch(url) {
    if (!online) throw Error('Offline');
    const name = new URL(url).pathname.split('/').pop() || 'index.html';
    return new Response(read(name));
  }
  const storage = {
    async addAll(requests) {
      for (const request of requests) cache.set(request.url, await fetch(request.url));
    },
    put(url, response) { cache.set(url.href, response); },
    match(url) { return cache.get(url); }
  };
  const context = vm.createContext({
    URL, Request, Response, fetch,
    caches: {open: async () => storage},
    self: {
      registration: {scope:root},
      addEventListener(name, callback) { handlers[name] = callback; }
    }
  });
  vm.runInContext(read('service-worker.js').toString(), context);
  let pending;
  handlers.install({waitUntil(task) { pending = task; }});
  await pending;
  online = false;
  async function offline(name) {
    handlers.fetch({request:new Request(root + name), respondWith(task) { pending = task; }});
    return pending;
  }
  const html = await (await offline('')).text();
  assert.match(html, /id="preview"/);
  const assets = Array.from(html.matchAll(/(?:src|href)="([\w.-]+)"/g), match => match[1]);
  const manifest = await (await offline('app.webmanifest')).json();
  for (const asset of [...assets, ...manifest.icons.map(icon => icon.src)]) {
    assert.ok((await offline(asset)).ok, asset);
  }
  assert.equal((await offline('unknown.pdf')).ok, false);
});
