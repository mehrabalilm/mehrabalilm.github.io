/* محراب العلم — service worker
   الغرض: الموقع كله يشتغل بدون نت بعد أول زيارة.
   - قشرة التطبيق (HTML/JS/CSS/خطوط/أيقونات) تتخزن كاملة وقت التثبيت.
   - صفحات المصحف (٦٠٤) تتخزن أول ما تُقرأ، أو كلها بطلب من المستخدم.
   - أي ملف تاني من نفس الموقع يتخزن أول ما يتحمّل.
   - الصوت والـAPIs (اسأل المحراب، المسابقة، لوحة المالك) بتيجي من النت مباشرة ومش بتتخزن.
*/
const VERSION = 'v88';
const CACHE = 'mehrab-' + VERSION;      // قشرة التطبيق
const MUSHAF = 'mehrab-mushaf';          // صفحات المصحف
const AUDIO = 'mal-audio';               // صوت التلاوات (تحميل يدوي موجود أصلاً)
const KEEP = [CACHE, MUSHAF, AUDIO];

const CORE = [
  './', './index.html', './manifest.webmanifest',
  './v3.js', './variants.js', './style2.js?v=2', './numeral.js',
  './features.js', './goals.js', './reciters.js?v=4', './owner-bg.js?v=1', './offline.js',
  './themes/common.css', './themes/v1.css', './themes/v2.css', './themes/v3.css',
  './fonts/UthmanicHafs1Ver18.woff2',
  './icons/icon-192-v3.png', './icons/icon-512-v3.png', './icons/badge-96.png',
  './takbeer.mp3', './adhan.mp3',
  './event/', './event/index.html',
  './mushaf/', './mushaf/index.html', './mushaf/safemap.json',
  './mushaf/pages/p001.webp', './mushaf/pages/p002.webp', './mushaf/pages/p003.webp',
  './mushaf/pages/p004.webp', './mushaf/pages/p005.webp'
];

const MUSHAF_TOTAL = 604;
const pageUrl = n => './mushaf/pages/p' + ('00' + n).slice(-3) + '.webp';

/* ملفات لازم تفضل طازة (كود التطبيق) */
const CODE = /\/(v3\.js|goals\.js|features\.js|variants\.js|style2\.js|owner-bg\.js|numeral\.js|offline\.js|sw\.js|index\.html|themes\/[a-z0-9]+\.css)?$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // كل ملف لوحده: ملف واحد ناقص مايوقفش التثبيت كله
    await Promise.all(CORE.map(u =>
      fetch(new Request(u, { cache: 'reload' }))
        .then(r => { if (r && r.ok) return c.put(u, r); })
        .catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const hadOld = keys.some(k => KEEP.indexOf(k) === -1);
    await Promise.all(keys.filter(k => KEEP.indexOf(k) === -1).map(k => caches.delete(k)));
    await self.clients.claim();
    // نسخة قديمة كانت شغالة: أعد تحميل الصفحات المفتوحة مرة واحدة عشان تاخد الكود الجديد
    if (hadOld) {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      list.forEach(cl => { try { cl.navigate(cl.url).catch(() => {}); } catch (_) {} });
    }
  })());
});

function isMushafPage(url) {
  return url.pathname.indexOf('/mushaf/pages/') !== -1;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                 // الـAPIs (POST) تروح النت مباشرة
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // الصوت: نت مباشر، والتحميل الأوفلاين بيتعمل من التطبيق نفسه
  if (!sameOrigin) return;

  // صفحات المصحف: كاش دائم (الملف ما بيتغيرش)
  if (isMushafPage(url)) {
    e.respondWith((async () => {
      const c = await caches.open(MUSHAF);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.ok) c.put(req, res.clone());
        return res;
      } catch (err) {
        return hit || Response.error();
      }
    })());
    return;
  }

  // التنقل بين الصفحات + كود التطبيق: كاش أولاً (فتح فوري) وتحديث في الخلفية
  if (req.mode === 'navigate' || CODE.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      const netP = fetch(req.url, { cache: 'no-store', credentials: 'same-origin' })
        .then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => null);
      if (hit) { e.waitUntil(netP); return hit; }
      const res = await netP;
      if (res) return res;
      return (await cache.match('./index.html')) || (await cache.match('./')) ||
             new Response('غير متصل', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    })());
    return;
  }

  // الباقي من نفس الموقع: كاش أولاً، ولو مش موجود هاته وخزّنه
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response('', { status: 504 });
    }
  })());
});

/* ---------- رسائل من التطبيق ---------- */

async function mushafCount() {
  const c = await caches.open(MUSHAF);
  const keys = await c.keys();
  return keys.filter(k => /\/mushaf\/pages\/p\d{3}\.webp$/.test(k.url)).length;
}

async function broadcast(msg) {
  const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  list.forEach(cl => { try { cl.postMessage(msg); } catch (_) {} });
}

let downloading = false;
/* آخر حاجة الصفحة قالتها عن الاتصال: true/false، و null يعني مش عارفين */
let netWifi = null;

/* هل إحنا على واي فاي؟ null = مش عارف */
function wifiNow() {
  if (netWifi !== null) return netWifi;
  try {
    const c = self.navigator && self.navigator.connection;
    if (!c) return null;
    if (c.saveData) return false;
    return c.type ? c.type === 'wifi' : null;
  } catch (e) { return null; }
}

async function downloadMushaf(limit) {
  if (downloading) return;
  /* ما فيش تنزيل كامل غير على واي فاي مؤكد: أي شك (null) = مفيش تنزيل */
  if (wifiNow() !== true) {
    broadcast({ type: 'mushaf-done', pages: await mushafCount(), done: 0, total: MUSHAF_TOTAL,
                failed: 0, full: false, stopped: true, net: wifiNow() });
    return;
  }
  downloading = true;
  const c = await caches.open(MUSHAF);
  let done = 0, failed = 0, added = 0, full = false, stopped = false;
  const max = limit > 0 ? limit : 0;   // 0 = الكل
  try {
    for (let n = 1; n <= MUSHAF_TOTAL; n++) {
      const u = pageUrl(n);
      const abs = new URL(u, self.registration.scope).href;
      /* وقف قبل الصفحة دي لو الاتصال بقى مش واي فاي */
      if (wifiNow() !== true) { stopped = true; break; }
      try {
        const have = await c.match(abs);
        if (!have) {
          const res = await fetch(abs, { cache: 'reload' });
          if (res && res.ok) {
            try { await c.put(abs, res); added++; }
            catch (err) { full = true; break; }   // المساحة خلصت
          } else failed++;
        }
      } catch (err) { failed++; }
      done++;
      if (max && added >= max) break;
      if (done % 3 === 0 || done === MUSHAF_TOTAL) {
        broadcast({ type: 'mushaf-progress', done, total: MUSHAF_TOTAL, failed });
      }
    }
  } finally {
    downloading = false;
    broadcast({ type: 'mushaf-done', pages: await mushafCount(), done, total: MUSHAF_TOTAL, failed, full, stopped, net: wifiNow() });
  }
}

async function clearMushaf() {
  const c = await caches.open(MUSHAF);
  const keys = await c.keys();
  await Promise.all(keys.filter(k => isMushafPage(new URL(k.url))).map(k => c.delete(k)));
  broadcast({ type: 'mushaf-cleared' });
}

self.addEventListener('message', e => {
  const d = e.data || {};
  const reply = (msg) => { try { e.source && e.source.postMessage(msg); } catch (_) {} };
  if (d.type === 'OFFLINE_STATUS') {
    e.waitUntil((async () => {
      reply({ type: 'offline-status', pages: await mushafCount(), total: MUSHAF_TOTAL, downloading });
    })());
    return;
  }
  if (d.type === 'MUSHAF_NET') {
    netWifi = !!d.wifi;
    return;
  }
  if (d.type === 'MUSHAF_DOWNLOAD') {
    if (typeof d.wifi === 'boolean') netWifi = d.wifi;
    e.waitUntil(downloadMushaf(d.limit || 0));
    return;
  }
  if (d.type === 'MUSHAF_CLEAR') {
    e.waitUntil(clearMushaf());
    return;
  }
  if (d.type === 'SKIP_WAITING') { self.skipWaiting(); }
});

/* ---------- الإشعارات ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  if (!/^wird/.test(d.tag || '')) e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => { if (c.visibilityState === 'visible') c.postMessage({ type: 'prayer-push', tag: d.tag || 'prayer' }); })));
  e.waitUntil(self.registration.showNotification(d.title || 'محرابُ العلم', {
    body: d.body || 'حان موعد الصلاة',
    data: { tag: d.tag || 'prayer' },
    icon: new URL('./icons/icon-192-v3.png', self.registration.scope).href,
    badge: new URL('./icons/badge-96.png', self.registration.scope).href,
    tag: (d.tag || 'prayer') + '-' + Date.now(),
    renotify: true,
    silent: false,
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 500],
    timestamp: Date.now(),
    dir: 'rtl',
    lang: 'ar'
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const tg = (e.notification.data && e.notification.data.tag) || '';
  if (/^wird/.test(tg)) {
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) { if ('focus' in c) { try { c.postMessage({ type: 'wird-open' }); } catch (_) {} return c.focus(); } }
      return self.clients.openWindow('./#/goals');
    }));
    return;
  }
  const adhan = tg !== 'welcome' && !/-before/.test(tg);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { if (adhan) { try { c.postMessage({ type: 'notif-open' }); } catch (_) {} } return c.focus(); } }
    return self.clients.openWindow(adhan ? './?adhan=1' : './');
  }));
});
