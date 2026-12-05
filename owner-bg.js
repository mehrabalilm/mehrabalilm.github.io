/* ============================================================
   خلفية شخصية للمالك فقط — مخفية تمامًا عن أي مستخدم عادي
   ضغطة طويلة على شعار «محراب العلم» في الرئيسية تفتح خانة كلمة السر
   التخزين: localStorage على جهازه هو فقط (mal_bg)
   صفحة المصحف تفضل بيضا دايمًا
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'mal_owner_bg', OWNER = 'mal_owner';
  var API = 'https://mehrab-owner.hamodedarwish86.workers.dev';
  var DEFAULT = { type: 'none' };

  function ls(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }

  /* ---------- طبقة الخلفية ---------- */
  var layer = null;
  function ensureLayer() {
    if (layer && document.body.contains(layer)) return layer;
    layer = document.createElement('div');
    layer.id = 'bgLayer';
    layer.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;background-repeat:no-repeat;background-size:cover;background-position:center';
    document.body.insertBefore(layer, document.body.firstChild);
    /* المحتوى فوق الطبقة */
    ['#app', 'nav.bottom', 'header', '.v3', '.topbar'].forEach(function (s) {
      document.querySelectorAll(s).forEach(function (e) { if (getComputedStyle(e).position === 'static') e.style.position = 'relative'; e.style.zIndex = '1'; });
    });
    return layer;
  }

  function isMushafPage() {
    var h = location.hash || '';
    if (/^#\/page\//.test(h) || /^#\/mushaf/.test(h) || /^#\/surah/.test(h)) return true;
    if (document.body.classList.contains('reading')) return true;
    if (document.querySelector('.mp.qcf, .mpin')) return true;
    return false;
  }

  function hideLegacy(on) {
    try {
      var lb = document.getElementById('malBg');
      if (lb) lb.style.display = on ? 'none' : '';
      var btns = document.querySelectorAll('body > button');
      btns.forEach(function (x) { if (/الخلفية الافتراضية/.test(x.textContent || '')) x.style.display = on ? 'none' : ''; });
    } catch (e) { }
  }

  function paint() {
    var b = ls(KEY, DEFAULT);
    var L = ensureLayer();
    hideLegacy(!!b && b.type !== 'none');
    var on = !!b && b.type !== 'none' && !isMushafPage();
    try { document.body.classList.toggle('has-bg', on); } catch (e) { }
    if (!on) { L.style.display = 'none'; return; }
    L.style.display = 'block';
    var ov = Math.min(0.92, Math.max(0.45, +b.ov || 0.6));
    var scrim = 'linear-gradient(rgba(6,14,11,' + ov + '),rgba(6,14,11,' + ov + '))';
    if (b.type === 'img' && b.v) {
      L.style.backgroundColor = '#07110f';
      L.style.backgroundImage = scrim + ',url("' + b.v + '")';
      L.style.backgroundSize = 'cover';
      L.style.backgroundPosition = b.pos || 'center';
    } else if (b.type === 'grad' && b.v) {
      L.style.backgroundColor = '#07110f';
      L.style.backgroundImage = scrim + ',' + b.v;
    } else {
      L.style.backgroundColor = '#07110f';
      L.style.backgroundImage = scrim + ',linear-gradient(' + (b.v || '#0e2b23') + ',' + (b.v || '#0e2b23') + ')';
    }
  }

  /* ---------- الواجهة ---------- */
  var COLORS = ['#0e2b23', '#12261f', '#0d2436', '#231a2e', '#2a2118', '#101418'];
  var GRADS = [
    'linear-gradient(160deg,#0b2a22,#123f33 55%,#8a6a25)',
    'linear-gradient(160deg,#0a1f2c,#134b52 60%,#0e2b23)',
    'linear-gradient(160deg,#1b1630,#2c2044 60%,#0e1b2a)',
    'linear-gradient(160deg,#241a12,#3a2a16 60%,#0d1f18)'
  ];

  function sheet() {
    var old = document.getElementById('bgSheet'); if (old) old.remove();
    var b = ls(KEY, DEFAULT);
    var d = document.createElement('div');
    d.id = 'bgSheet';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(3,10,8,.85);display:flex;align-items:flex-end';
    if (!document.getElementById('bgStyle')) {
      var st = document.createElement('style'); st.id = 'bgStyle';
      st.textContent = '#bgSheet button{font-family:inherit!important;letter-spacing:0!important}#bgSheet button:not(.bgSw){background:transparent;border:1px solid rgba(232,199,102,.45);color:#efe8d4;padding:12px;border-radius:14px;font-size:14px}#bgSheet #bgDone{background:linear-gradient(180deg,#f0d79a,#c9a227)!important;border:0!important;color:#1b2a20!important;font-weight:700;font-size:15px}#bgSheet #bgX{border:0!important;padding:0!important;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.08)!important;color:#efe8d4!important;font-size:16px}#bgSheet input[type=file]{background:#0a1a15;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px;color:#b3ad97}#bgSheet input[type=range]{accent-color:#c9a227}';
      document.head.appendChild(st);
    }
    d.innerHTML =
      '<div style="width:100%;max-height:88vh;overflow:auto;background:#0d1f1a;border-top:1px solid rgba(232,199,102,.35);border-radius:22px 22px 0 0;padding:16px 16px 26px;font-family:inherit;color:#efe8d4">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">' +
      '<b style="font-family:\'Aref Ruqaa\',serif;font-size:19px;color:#e8c766">خلفية جهازي</b>' +
      '<button id="bgX" style="background:none;border:0;color:#b3ad97;font-size:22px;line-height:1">✕</button></div>' +

      '<div style="font-size:12px;color:#b3ad97;margin-bottom:6px">لون</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
      COLORS.map(function (c) { return '<button class="bgSw" data-t="solid" data-v="' + c + '" style="width:38px;height:38px;border-radius:12px;border:2px solid ' + (b.v === c ? '#e8c766' : 'rgba(255,255,255,.14)') + ' !important;background:' + c + ' !important;box-shadow:none !important"></button>'; }).join('') +
      '</div>' +

      '<div style="font-size:12px;color:#b3ad97;margin-bottom:6px">تدرّج</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
      GRADS.map(function (g, i) { return '<button class="bgSw" data-t="grad" data-v="' + g + '" style="width:64px;height:38px;border-radius:12px;border:2px solid ' + (b.v === g ? '#e8c766' : 'rgba(255,255,255,.14)') + ' !important;background:' + g + ' !important;box-shadow:none !important"></button>'; }).join('') +
      '</div>' +

      '<div style="font-size:12px;color:#b3ad97;margin-bottom:6px">صورة من جهازي</div>' +
      '<input id="bgFile" type="file" accept="image/*" style="width:100%;font-size:12px;color:#b3ad97;margin-bottom:12px">' +

      '<div style="font-size:12px;color:#b3ad97;margin-bottom:4px">قوة التعتيم (لتبقى الكتابة واضحة): <b id="bgOvV" style="color:#e8c766">' + Math.round((+b.ov || 0.6) * 100) + '%</b></div>' +
      '<input id="bgOv" type="range" min="45" max="92" value="' + Math.round((+b.ov || 0.6) * 100) + '" style="width:100%;margin-bottom:16px">' +

      '<div style="display:flex;gap:8px">' +
      '<button id="bgReset" style="flex:1;padding:12px;border-radius:14px;border:1px solid rgba(232,199,102,.45);background:transparent;color:#e8c766;font-family:inherit;font-size:14px">الافتراضي</button>' +
      '<button id="bgDone" style="flex:2;padding:12px;border-radius:14px;border:0;background:linear-gradient(180deg,#f0d79a,#c9a227);color:#1b2a20;font-family:inherit;font-size:15px;font-weight:700">تم</button>' +
      '</div>' +
      '<div style="font-size:11px;color:#7d7a69;margin-top:10px;line-height:1.7">الخلفية على جهازك أنت فقط. صفحة المصحف تفضل بيضا دايمًا.</div>' +
      '</div>';
    document.body.appendChild(d);

    function setBg(o) { save(o); paint(); d.remove(); sheet(); }
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t.id === 'bgX' || t === d) { clearOpenFlag(); return d.remove(); }
      if (t.id === 'bgDone') { clearOpenFlag(); return d.remove(); }
      if (t.id === 'bgReset') { save(DEFAULT); paint(); d.remove(); return; }
      if (t.classList.contains('bgSw')) { setBg({ type: t.dataset.t, v: t.dataset.v, ov: (+document.getElementById('bgOv').value || 60) / 100 }); return; }
    });
    d.querySelector('#bgOv').addEventListener('input', function () {
      var b2 = ls(KEY, DEFAULT); b2.ov = (+this.value) / 100; save(b2); paint();
      d.querySelector('#bgOvV').textContent = this.value + '%';
    });
    d.querySelector('#bgFile').addEventListener('change', function () {
      var f = this.files && this.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var mx = 1400, w = img.width, h = img.height;
          if (w > mx || h > mx) { var k = Math.min(mx / w, mx / h); w = Math.round(w * k); h = Math.round(h * k); }
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          var url = c.toDataURL('image/jpeg', 0.82);
          save({ type: 'img', v: url, ov: (+document.getElementById('bgOv').value || 60) / 100, pos: 'center' });
          paint(); d.remove(); sheet();
        };
        img.src = r.result;
      };
      r.readAsDataURL(f);
    });
  }

  /* ---------- بوابة كلمة سر المالك ---------- */
  function gate() {
    var d = document.createElement('div');
    d.id = 'bgGate';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(3,10,8,.92);display:flex;align-items:center;justify-content:center;padding:24px';
    document.body.appendChild(d);
    var openedAt = Date.now();
    function close() { try { clearOpenFlag(); } catch (e) { } d.setAttribute('data-bgclosed', '1'); d.remove(); }
    d.addEventListener('click', function (e) { if (e.target === d && Date.now() - openedAt > 500) close(); });

    var inpStyle = 'width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:#0a1a15;color:#efe8d4;font-family:inherit;font-size:15px';
    var okStyle = 'flex:1;padding:11px;border-radius:12px;border:0;background:linear-gradient(180deg,#f0d79a,#c9a227);color:#1b2a20;font-family:inherit;font-weight:700';
    var noStyle = 'flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#b3ad97;font-family:inherit';
    var card = 'width:100%;max-width:330px;background:#0d1f1a;border:1px solid rgba(232,199,102,.35);border-radius:18px;padding:18px;color:#efe8d4';
    var ttl = 'font-family:inherit;color:#e8c766;font-size:17px;font-weight:700;margin-bottom:10px';
    function box(inner) { d.innerHTML = '<div style="' + card + '">' + inner + '</div>'; }
    function done() { try { localStorage.setItem(OWNER, '1'); } catch (e) { } clearOpenFlag(); close(); sheet(); }

    function loginUI() {
      box('<div style="' + ttl + '">كلمة سر المالك</div>'
        + '<input id="bgPw" type="password" inputmode="text" autocomplete="off" style="' + inpStyle + '">'
        + '<div id="bgErr" style="color:#e08b7a;font-size:12px;min-height:16px;margin-top:6px"></div>'
        + '<div style="display:flex;gap:8px;margin-top:8px"><button id="bgCancel" style="' + noStyle + '">إلغاء</button><button id="bgOk" style="' + okStyle + '">دخول</button></div>');
      var inp = d.querySelector('#bgPw');
      setTimeout(function () { try { inp.focus(); } catch (e) { } }, 100);
      d.querySelector('#bgCancel').onclick = function () { try { inp.blur(); } catch (e) { } close(); };
      d.querySelector('#bgOk').onclick = function () {
        var pw = (inp.value || '').trim(); if (!pw) return;
        var btn = d.querySelector('#bgOk'); btn.textContent = '…';
        fetch(API + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (j && j.ok) return done();
            if (j && j.error === 'no_setup') return setupUI();
            d.querySelector('#bgErr').textContent = 'كلمة السر غلط'; btn.textContent = 'دخول';
          })
          .catch(function () { d.querySelector('#bgErr').textContent = 'مش قادر أتأكد، جرب تاني'; btn.textContent = 'دخول'; });
      };
    }

    function setupUI() {
      box('<div style="' + ttl + '">إعداد كلمة سر جديدة</div>'
        + '<div style="font-size:12.5px;color:#b3ad97;line-height:1.9;margin-bottom:10px">اكتب كود الإعداد اللي وصلك، وبعده كلمة السر الجديدة (٦ حروف على الأقل). الكود يشتغل مرة واحدة.</div>'
        + '<input id="bgCode" inputmode="text" autocomplete="off" placeholder="كود الإعداد" style="' + inpStyle + ';margin-bottom:8px">'
        + '<input id="bgPw2" type="password" autocomplete="new-password" placeholder="كلمة السر الجديدة" style="' + inpStyle + '">'
        + '<div id="bgErr" style="color:#e08b7a;font-size:12px;min-height:16px;margin-top:6px"></div>'
        + '<div style="display:flex;gap:8px;margin-top:8px"><button id="bgCancel" style="' + noStyle + '">إلغاء</button><button id="bgOk" style="' + okStyle + '">حفظ ودخول</button></div>');
      var ci = d.querySelector('#bgCode'), pi = d.querySelector('#bgPw2');
      setTimeout(function () { try { ci.focus(); } catch (e) { } }, 100);
      d.querySelector('#bgCancel').onclick = function () { close(); };
      d.querySelector('#bgOk').onclick = function () {
        var code = (ci.value || '').trim(), pw = (pi.value || '').trim();
        var err = d.querySelector('#bgErr'), btn = d.querySelector('#bgOk');
        if (!code) { err.textContent = 'اكتب كود الإعداد'; return; }
        if (pw.length < 6) { err.textContent = 'كلمة السر ٦ حروف على الأقل'; return; }
        btn.textContent = '…';
        fetch(API + '/api/setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code, password: pw }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (j && j.ok) return done();
            err.textContent = (j && j.error === 'bad_code') ? 'الكود غلط أو انتهت صلاحيته' : 'مش قادر أحفظ، جرب تاني';
            btn.textContent = 'حفظ ودخول';
          })
          .catch(function () { err.textContent = 'مش قادر أتأكد، جرب تاني'; btn.textContent = 'حفظ ودخول'; });
      };
    }

    loginUI();
    fetch(API + '/api/state').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.setup === false && document.getElementById('bgGate') === d) setupUI();
    }).catch(function () { });
  }

  /* ---------- المدخل المخفي: ٣ ضغطات على كارت الترحيب (أو ضغطة مطولة) ---------- */
  function openEntry() { if (String(ls(OWNER, '')) === '1') sheet(); else gate(); }

  function hook() {
    if (document.documentElement.dataset.bgHooked) return;
    document.documentElement.dataset.bgHooked = '1';

    var press = null, taps = [], sx = 0, sy = 0, moved = false, lastRect = null, lastRectAt = 0, lastTapAt = 0, lastUpAt = 0;
    var WIN = 2000;

    function clearPress() { if (press) { clearTimeout(press); press = null; } }
    function heroEl() { return document.querySelector('.v3-hero'); }
    function heroRect() {
      var h = heroEl(); if (!h) return null;
      var r = h.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      lastRect = r; lastRectAt = Date.now();
      return r;
    }
    function inHero(x, y) {
      var r = heroRect();
      if (!r && lastRect && Date.now() - lastRectAt < 3000) r = lastRect;
      if (!r) return false;
      return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
    }
    function visible(el) {
      if (!el) return false;
      var r = el.getBoundingClientRect();
      return !!(r.width && r.height) && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
    }
    /* لو نافذة اتقفلت بطريقة غريبة وفضلت في الصفحة مخفية، نشيلها عشان ما تقفلش الجستشر */
    function cleanup() {
      ['bgGate', 'bgSheet'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !visible(el)) el.remove();
      });
    }
    function busy() { cleanup(); return !!(document.getElementById('bgSheet') || document.getElementById('bgGate')); }
    function pt(e) {
      if (e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      if (e.touches && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    }
    function countTap(x, y) {
      if (!inHero(x, y)) return;
      var now = Date.now();
      taps = taps.filter(function (t) { return now - t < WIN; });
      taps.push(now); lastTapAt = now;
      if (taps.length >= 3) { taps = []; openEntry(); }
    }

    /* منع التكبير بالدبل تيب ومنع تحديد النص على الكارت */
    function styleHero() {
      var h = heroEl(); if (!h || h.dataset.bgStyle) return;
      h.dataset.bgStyle = '1';
      h.style.userSelect = 'none';
      h.style.webkitUserSelect = 'none';
      h.style.webkitTouchCallout = 'none';
      h.style.touchAction = 'manipulation';
      h.style.webkitTapHighlightColor = 'transparent';
    }

    function down(e) {
      cleanup(); styleHero();
      var p = pt(e); if (!inHero(p.x, p.y)) { clearPress(); return; }
      sx = p.x; sy = p.y; moved = false; clearPress();
      press = setTimeout(function () { press = null; openEntry(); }, 800);
    }
    function move(e) {
      if (!press) return;
      var p = pt(e);
      if (Math.abs(p.x - sx) > 24 || Math.abs(p.y - sy) > 24) { moved = true; clearPress(); }
    }
    function up(e) {
      var wasPress = !!press; clearPress(); lastUpAt = Date.now();
      if (busy() || moved) return;
      var p = pt(e);
      if (wasPress) countTap(p.x, p.y);
    }

    var touchMode = ('ontouchstart' in window);
    if (touchMode) {
      document.addEventListener('touchstart', down, true);
      document.addEventListener('touchmove', move, true);
      document.addEventListener('touchend', up, true);
      document.addEventListener('touchcancel', function () { clearPress(); }, true);
    } else {
      document.addEventListener('pointerdown', down, true);
      document.addEventListener('pointermove', move, true);
      document.addEventListener('pointerup', up, true);
      document.addEventListener('pointercancel', function () { clearPress(); }, true);
    }
    /* شبكة أمان: لو المتصفح لغى اللمسة، الضغط العادي بيتعد كمان */
    document.addEventListener('click', function (e) {
      if (busy() || moved) return;
      var p = pt(e);
      if (Date.now() - lastUpAt < 500) return;
      countTap(p.x, p.y);
    }, true);

    document.addEventListener('contextmenu', function (e) {
      var p = pt(e); if (inHero(p.x, p.y)) e.preventDefault();
    }, true);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearPress(); taps = []; moved = false; }
    });
  }

  function badge() {
    if (document.getElementById('bgBadge')) return;
    var b = document.createElement('div');
    b.id = 'bgBadge'; b.textContent = 'bg2';
    b.style.cssText = 'position:fixed;right:6px;bottom:6px;z-index:9998;font:10px/1 system-ui;color:rgba(232,199,102,.55);pointer-events:none;letter-spacing:.08em';
    document.body.appendChild(b);
  }

  /* ---------- فتح مباشر بلينك ?bg=1 (من غير أي جستشر) ---------- */
  var OPENFLAG = 'mal_bg_open';

  function openFlagFresh() {
    try {
      var raw = localStorage.getItem(OPENFLAG);
      if (!raw) return false;
      var t = parseInt(raw, 10);
      if (!t || isNaN(t)) return false;
      return (Date.now() - t) < 24 * 3600 * 1000;
    } catch (e) { return false; }
  }
  function setOpenFlag() { try { localStorage.setItem(OPENFLAG, String(Date.now())); } catch (e) { } }
  function clearOpenFlag() { try { localStorage.removeItem(OPENFLAG); } catch (e) { } }

  function wantAutoOpen() {
    var q = '';
    try { q = String(location.search || '') + String(location.hash || ''); } catch (e) { }
    if (/[?&#]bg=1\b/.test(q)) { setOpenFlag(); return true; }
    return openFlagFresh();
  }

  function userClosed(el) { try { return el.getAttribute('data-bgclosed') === '1'; } catch (e) { return false; } }

  function autoOpen() {
    if (!wantAutoOpen()) return;
    var tries = 0;
    function attempt() {
      if (tries++ > 4) return;
      var cur = document.getElementById('bgGate') || document.getElementById('bgSheet');
      if (cur && !userClosed(cur)) return;
      if (cur && userClosed(cur)) return;
      if (document.readyState === 'loading') { setTimeout(attempt, 400); return; }
      openEntry();
      setTimeout(function () {
        var g = document.getElementById('bgGate') || document.getElementById('bgSheet');
        if (!g) attempt();
      }, 900);
    }
    setTimeout(attempt, 600);
  }

  function boot() { paint(); hook(); autoOpen(); setInterval(function () { paint(); hook(); }, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
