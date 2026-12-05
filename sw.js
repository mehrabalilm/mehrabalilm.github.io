const CACHE = 'mehrab-v77';
const MUSHAF = 'mehrab-mushaf';
const ASSETS = ['./', './index.html', './v3.js', './manifest.webmanifest', './icons/icon-192-v3.png', './icons/icon-512-v3.png', './icons/badge-96.png', './takbeer.mp3', './fonts/UthmanicHafs1Ver18.woff2', './themes/common.css', './themes/v3.css', './variants.js', './numeral.js', './style2.js?v=2', './event/', './event/index.html',
  ];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(!r.ok)throw 0;return c.put(u,r);})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const hadOld = keys.some(k => k !== CACHE && k !== 'mal-audio' && k !== MUSHAF);
    await Promise.all(keys.filter(k => k !== CACHE && k !== 'mal-audio' && k !== MUSHAF).map(k => caches.delete(k)));
    await self.clients.claim();
    // An older version was running: reload open pages once so they switch to the new code right away.
    if (hadOld) {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      // do not await: the navigation's fetch is held until activation finishes, awaiting here would deadlock
      list.forEach(c => { try { c.navigate(c.url).catch(() => {}); } catch (_) {} });
    }
  })());
});
const FRESH = /\/(v3\.js|goals\.js|features\.js|variants\.js|owner-bg\.js|numeral\.js|sw\.js|index\.html|themes\/[a-z0-9]+\.css)?$/;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && url.hostname.endsWith('mp3quran.net')) return; // recitation audio streams straight from the network
  if (sameOrigin && url.pathname.indexOf('/mushaf/') !== -1) {
    // صفحات المصحف وخطوطها: كاش دائم لكل صفحة على حدة، يفضل بعد أول قراءة
    e.respondWith(
      caches.open(MUSHAF).then(c => c.match(e.request).then(hit => {
        if (hit) return hit;
        return fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; });
      }))
    );
    return;
  }
  if (sameOrigin && (e.request.mode === 'navigate' || FRESH.test(url.pathname))) {
    // cache first (instant open on slow networks), refresh in the background
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(e.request, { ignoreSearch: true });
      const netP = fetch(e.request.url, { cache: 'no-store', credentials: 'same-origin' })
        .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => null);
      if (hit) { e.waitUntil(netP); return hit; }
      const res = await netP;
      if (res) return res;
      return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
    })());
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res.ok && sameOrigin) {
          const cp = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, cp));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  if(!/^wird/.test(d.tag||'')) e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>{ if(c.visibilityState==='visible') c.postMessage({type:'prayer-push',tag:d.tag||'prayer'}); })));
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
