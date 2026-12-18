/* محراب العلم — تطبيق المتون (على نفس الموقع)
   النطاق: /mutoon/
   - قشرة التطبيق و PDF.js من نفس الأصل.
   - نصوص الكتب وملفات PDF من الوركر (كلاودفلير) بـCORS.
*/
const CACHE = 'mutoon-shell-v1';
const BOOKS = 'mutoon-books-v1';
const BOOKS_ORIGIN = 'https://mehrab-matn-preview.hamodedarwish86.workers.dev';
const SHELL = ['/mutoon/', '/mutoon/vendor/pdf/pdf.min.mjs', '/mutoon/vendor/pdf/pdf.worker.min.mjs'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u =>
      fetch(new Request(u, { cache: 'reload' }))
        .then(r => { if (r && r.ok) return c.put(u, r); })
        .catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => /^mutoon-/.test(k) && k !== CACHE && k !== BOOKS)
                        .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isBooks = u => u.origin === BOOKS_ORIGIN && u.pathname.indexOf('/books/') === 0;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;

  // قشرة التطبيق و PDF.js
  if (same && url.pathname.indexOf('/mutoon/') === 0) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, { ignoreSearch: true });
      const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      const r = await net;
      return r || (await c.match('/mutoon/')) || new Response('', { status: 504 });
    })());
    return;
  }

  // نصوص الكتب: stale-while-revalidate
  if (isBooks(url) && url.pathname.indexOf('/books/t/') === 0) {
    e.respondWith((async () => {
      const c = await caches.open(BOOKS);
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      const r = await net;
      return r || new Response('', { status: 504 });
    })());
    return;
  }

  // ملفات الكتب (PDF): كاش أولاً — الكتاب بيتخزن أول ما يفتح
  if (isBooks(url)) {
    e.respondWith((async () => {
      const c = await caches.open(BOOKS);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && r.ok) c.put(req, r.clone());
        return r;
      } catch (err) { return new Response('', { status: 504 }); }
    })());
  }
});

async function say(msg) {
  const list = await self.clients.matchAll({ type: 'window' });
  list.forEach(cl => { try { cl.postMessage(msg); } catch (_) {} });
}

let busy = false;

async function downloadBooks(limit, mode) {
  if (busy) return;
  busy = true;
  const textsOnly = mode === 'texts';
  const c = await caches.open(BOOKS);
  let idx = null;
  try { idx = await (await fetch(BOOKS_ORIGIN + '/books/t/index.json', { cache: 'reload' })).json(); }
  catch (err) { busy = false; return; }
  const books = (idx && idx.books) || [];
  let added = 0, failed = 0, done = 0, full = false;
  try {
    for (const b of books) {
      const targets = [];
      if (b.json && b.json.path) targets.push(b.json.path);
      if (!textsOnly && b.scan_pdf && b.scan_pdf.path) targets.push(b.scan_pdf.path);
      for (const u of targets) {
        if (limit && added >= limit) { await say({ type: 'books-progress', added, done, total: books.length, partial: true }); return; }
        const abs = BOOKS_ORIGIN + u;
        try {
          if (!(await c.match(abs))) {
            const r = await fetch(abs);
            if (r && r.ok) {
              try { await c.put(abs, r); added++; }
              catch (err) { full = true; break; }
            } else failed++;
          }
        } catch (err) { failed++; }
      }
      if (full) break;
      done++;
      if (done % 2 === 0) await say({ type: 'books-progress', added, done, total: books.length, failed });
    }
  } finally {
    busy = false;
    await say({ type: 'books-done', added, done, total: books.length, failed, full });
  }
}

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'BOOKS_DOWNLOAD') e.waitUntil(downloadBooks(d.limit || 0, d.mode || ''));
});
