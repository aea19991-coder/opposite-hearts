/* OPPOSITE HEARTS: работа без интернета. Файл собирает build.ps1 -Pwa.
   Страница и значки лежат в хранилище oh-shell с номером сборки, рисунки в oh-art. Адрес рисунка включает отпечаток содержимого, поэтому старый рисунок никогда не подменит новый */
const ID = '/*ID*/', SHELL = [/*SHELL*/], ART = /*FILES*/{}, PAGE = 'oh-shell-' + ID, BOX = 'oh-art', ROOT = new URL('./', self.location.href).href;

self.addEventListener('install', e => e.waitUntil(caches.open(PAGE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))));

/* Старая сборка убирается, только когда закрыты все её окна. Рисунки, которых в новой сборке нет, уходят вместе с ней */
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('oh-shell-') && k !== PAGE) await caches.delete(k);
  const c = await caches.open(BOX); for (const r of await c.keys()) if (!(r.url.replace(ROOT, '') in ART)) await c.delete(r);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const r = e.request, u = r.url; if (r.method !== 'GET' || !u.startsWith(ROOT)) return; const path = u.slice(ROOT.length).split('#')[0];
  if (r.mode === 'navigate' && !path.split('?')[0].includes('.') || path.split('?')[0] === 'index.html') return e.respondWith(shell('index.html', r));
  if (path in ART) { if (!r.headers.has('x-oh')) e.respondWith(art(path, r)); return; } /* с пометкой x-oh рисунок просит загрузчик страницы, он складывает его сам */
  if (SHELL.includes(path)) e.respondWith(shell(path, r));
});

async function shell(name, r) { const c = await caches.open(PAGE), a = await c.match(name); return a || fetch(r); }

/* Рисунок из хранилища, а если его там ещё нет, то из сети, и сразу в хранилище */
async function art(path, r) {
  const c = await caches.open(BOX), a = await c.match(path); if (a) return a;
  const n = await fetch(r.url, { cache: 'no-store' }); if (n.ok && n.status === 200) { const copy = n.clone(); c.put(path, copy).catch(() => { }); } return n;
}
