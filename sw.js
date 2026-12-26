// Keeps the whole app on the device so it opens without internet. Written by tools/pages.py; V changes whenever a file changes.
const V = 'rainbow-helper-24acc2ef0c';
const FILES = ["./", "fonts/en.ttf", "fonts/ko.ttf", "fonts/names.woff", "fonts/say-ko.woff", "fonts/say-zh.woff", "fonts/ui.woff", "fonts/zh.ttf", "icon-192.png", "icon-512.png", "index.html", "js/ask.js", "js/beads.js", "js/bedtime.js", "js/blocks.js", "js/bow.js", "js/cast.js", "js/data.js", "js/drop.js", "js/find.js", "js/fireworks.js", "js/fly.js", "js/guide.js", "js/hide.js", "js/home.js", "js/hub.js", "js/icons.js", "js/lang.js", "js/main.js", "js/mix.js", "js/offline.js", "js/own.js", "js/parent.js", "js/players.js", "js/pop.js", "js/press.js", "js/prism.js", "js/puzzle.js", "js/rainbow.js", "js/raise.js", "js/sfx.js", "js/shapes.js", "js/sky.js", "js/song.js", "js/stack.js", "js/stages.js", "js/store.js", "js/things.js", "js/train.js", "js/vendor/three.js", "js/visit.js", "js/voice.js", "js/words.js", "js/world.js", "manifest.json", "sound/fx.json", "sound/fx.mp3", "style.css", "voice/all.mp3", "voice/index.json"];
// A Korean or Chinese guide is a big file: it is kept from the first time somebody uses it, and fetched again with a new version only where it was kept.
const TALK = /\/voice\/(ko|zh)(-more)?\.(json|mp3)$/;
self.addEventListener('install', e => e.waitUntil((async () => {
  const had = new Set(); for (const n of await caches.keys()) if (n.startsWith('rainbow-helper-') && n !== V) for (const r of await (await caches.open(n)).keys()) if (TALK.test(new URL(r.url).pathname)) had.add(new URL(r.url).pathname);
  const c = await caches.open(V); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await Promise.all([...had].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { }))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rainbow-helper-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V), talk = TALK.test(new URL(e.request.url).pathname), again = talk && e.request.cache === 'reload', r = !again && (await c.match(e.request, { ignoreSearch: true }) ?? (talk ? null : await caches.match(e.request))); if (r) return r;
    if (!talk) return fetch(e.request); const n = await fetch(new Request(e.request.url, { cache: 'no-cache' })); if (n.ok) e.waitUntil(c.put(e.request.url, n.clone()).catch(() => { })); return n;
  })());
});
