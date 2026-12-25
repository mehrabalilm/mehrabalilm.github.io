/* محراب العلم — العمل بدون نت
   صفحة واحدة: الموقع شغال بدون نت، والتنزيل بيحصل لوحده في الخلفية.
   بتشتغل مع sw.js: بتبعتله رسائل وبتستقبل منه التقدّم. */
(function () {
  'use strict';

  var TOTAL = 604;

  function $(s, r) { return (r || document).querySelector(s); }
  function sw() { return navigator.serviceWorker && navigator.serviceWorker.controller; }
  function mb(bytes) { return (bytes / 1048576).toFixed(bytes > 10485760 ? 0 : 1); }

  function card(inner) {
    return '<div style="background:var(--card);border:1px solid var(--border);border-radius:16px;padding:14px 16px;margin:10px 0;line-height:1.9">' + inner + '</div>';
  }
  function btn(id, label, primary) {
    return '<button id="' + id + '" style="display:block;width:100%;margin:8px 0;padding:13px 16px;border-radius:14px;border:1px solid ' +
      (primary ? 'var(--gold)' : 'var(--border)') + ';background:' + (primary ? 'var(--gold)' : 'var(--card2)') +
      ';color:' + (primary ? '#1a1206' : 'var(--ink)') + ';font-family:inherit;font-size:15px;font-weight:700;cursor:pointer">' + label + '</button>';
  }

  var state = { pages: 0, downloading: false, usage: 0, persist: null };

  function connApi() {
    try { return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null; } catch (e) { return null; }
  }

  /* نوع الشبكة: 'wifi' مؤكد، 'metered' بيانات، 'unknown' المتصفح مش بيقول.
     كروم أندرويد وفايرفوكس بيعرضوا connection.type، وكروم على الكمبيوتر لأ.
     أي شك = unknown، وunknown معناه مفيش تنزيل تلقائي خالص. */
  function netKind() {
    try {
      var c = connApi();
      if (!c) return 'unknown';
      if (c.saveData) return 'metered';                       /* وضع توفير البيانات */
      var t = c.type;
      if (t === 'wifi' || t === 'ethernet' || t === 'wimax') return 'wifi';
      if (t === 'cellular' || t === 'bluetooth' || t === 'none') return 'metered';
      return 'unknown';                                        /* مفيش type أو 'unknown' */
    } catch (e) { return 'unknown'; }
  }
  function netLabel() {
    var c = connApi();
    if (c && c.saveData) return 'بيانات (توفير البيانات مفعّل)';
    var k = netKind();
    if (k === 'wifi') return 'واي فاي';
    if (k === 'metered') return 'بيانات الموبايل';
    return 'المتصفح مش بيقول نوعها';
  }
  function onOfflineRoute() { return (location.hash || '').indexOf('#/offline') === 0; }

  function render() {
    var app = document.getElementById('app');
    if (!app) return;
    var kind = netKind();
    var auto = kind === 'wifi'
      ? 'المصحف بينزل في الخلفية على الواي فاي من غير ما تعمل حاجة. على بيانات الموبايل ما بينزلش لوحده.'
      : kind === 'metered'
        ? 'انت على بيانات الموبايل (أو وضع توفير البيانات شغال)، فالمصحف مش بينزل لوحده. صفحات المصحف بتتخزن لوحدها أول ما تفتحها.'
        : 'المتصفح مش بيقول نوع الاتصال، فمش بننزّل المصحف كامل لوحده. صفحات المصحف بتتخزن لوحدها أول ما تفتحها والنت شغال.';
    var space = state.persist === false
      ? '<br>المتصفح مش ضامن يحفظ المساحة على الجهاز ده، فممكن يمسح الصفحات لو المساحة قلت.'
      : '';
    var inner =
      '<div class="p-head"><h2>العمل بدون نت</h2></div>' +
      card('<b style="color:var(--gold2)">الموقع بيفتح بدون نت</b><br>' +
        'الأذكار والمواقيت والقبلة والتحفة والجزرية والورد والمصحف — كلها بتشتغل من غير اتصال بعد أول زيارة.') +
      card('<b>بيتنزّل لوحده</b><br>' + auto + space +
        '<br><span style="opacity:.7;font-size:13px">حالة الشبكة دلوقتي: ' + netLabel() + '</span>') +
      card('<b>اللي محتاج نت</b><br>التلاوات الصوتية وسؤال «المحراب» — دول محتاجين اتصال.') +
      '<div class="p-note">محراب العلم · يعمل بدون اتصال</div>';
    app.innerHTML = inner;
    document.body.classList.remove('is-home');
    try { setNav('more'); } catch (e) {}
    window.scrollTo(0, 0);
    askStatus();
  }

  function askStatus() {
    var c = sw(); if (!c) return;
    c.postMessage({ type: 'OFFLINE_STATUS' });
  }

  function estimate() {
    try {
      if (!navigator.storage || !navigator.storage.estimate) return;
      navigator.storage.estimate().then(function (e) {
        var el = $('#of-size');
        if (el) el.textContent = 'المحفوظ على الجهاز: ' + mb(e.usage || 0) + ' ميجا';
      }).catch(function () {});
    } catch (err) {}
  }

  function paint(msg) {
    var n = $('#of-n'), bar = $('#of-bar'), m = $('#of-msg');
    if (msg.type === 'offline-status') {
      state.pages = msg.pages || 0;
      state.downloading = !!msg.downloading;
    }
    if (msg.type === 'mushaf-progress') {
      state.pages = msg.done;
      state.downloading = true;
      if (m) m.textContent = 'بيتحمّل… ' + msg.done + ' من ' + msg.total;
    }
    if (msg.type === 'mushaf-done') {
      state.downloading = false;
      if (typeof msg.pages === 'number') state.pages = msg.pages;
      /* وقفنا عشان النت اتغيّر أو المساحة خلصت: مانكملش لوحدنا */
      if (msg.full || msg.net === false || state.pages >= TOTAL) driving = false;
      /* مانغيّرش الشاشة اللي المستخدم واقف عليها، إلا لو هو في صفحة الأوفلاين */
      if (onOfflineRoute()) render();
      if (!msg.full && msg.net !== false && state.pages < TOTAL) nextBatch();
      if (msg.full) {
        var el = $('#of-msg');
        if (el) el.textContent = 'المساحة على جهازك خلصت — اتمسح ' + state.pages + ' صفحة بس. فضّي شوية مساحة وجرّب تاني.';
      } else if (msg.failed) {
        var e2 = $('#of-msg');
        if (e2) e2.textContent = 'خلص مع ' + msg.failed + ' صفحة ما نزلتش — جرّب تاني وانت على نت أحسن.';
      }
      return;
    }
    if (msg.type === 'mushaf-cleared') {
      state.pages = 0;
      if (onOfflineRoute()) render();
      return;
    }
    var pct = Math.round(state.pages / TOTAL * 100);
    if (n) n.textContent = state.pages >= TOTAL ? 'كاملة محفوظة' : state.pages + ' من ' + TOTAL + ' صفحة محفوظة';
    if (bar) bar.style.width = pct + '%';
    if (m && !state.downloading) m.textContent = '';
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (/^(offline-status|mushaf-)/.test(d.type || '')) paint(d);
    });
  }

  /* صفحة '#/offline' */
  var _route = window.route;
  window.route = function () {
    var h = location.hash || '#/';
    if (h === '#/offline' || h === '#/offline/') { render(); return; }
    return _route.apply(this, arguments);
  };
  window.malOfflinePage = render;

  /* ---------- تنزيل تدريجي تلقائي على الواي فاي ---------- */
  function isWifi() { return netKind() === 'wifi'; }
  var driving = false, retryTimer = null, statusAsked = false;

  function startDownload() {
    var c = sw();
    if (!c || !isWifi()) return false;
    try {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().then(function (ok) { state.persist = !!ok; }).catch(function () {});
      }
    } catch (e) {}
    driving = true;
    c.postMessage({ type: 'MUSHAF_DOWNLOAD', limit: 20, wifi: true });
    return true;
  }

  /* أول زيارة على نت بطيء: الـSW بيتفعّل بعد الخمس ثواني، فبنعيد المحاولة بدل ما نسيبها */
  function tryStart(tries) {
    tries = tries || 0;
    var c = sw();
    if (c && !statusAsked) { statusAsked = true; c.postMessage({ type: 'OFFLINE_STATUS' }); }
    if (driving || state.pages >= TOTAL) return;
    if (startDownload()) return;
    if (retryTimer) return;
    /* الكنترولر لسه مجاش (أول زيارة) أو نوع الشبكة لسه بيتحدد: نعيد شوية، وبعدين نستنى
       تغيير الاتصال بدل ما نلفّ على الفاضي كل ٥ ثواني للأبد */
    if (tries >= 6) return;
    retryTimer = setTimeout(function () { retryTimer = null; tryStart(tries + 1); }, 5000);
  }

  /* يكمّل لوحده لحد ما الـ604 تخلص، طول ما الصفحة مفتوحة وعلى الواي فاي */
  function nextBatch() {
    if (!driving) return;
    if (!isWifi()) { driving = false; return; }
    if (document.hidden) { setTimeout(nextBatch, 5000); return; }
    if (state.pages >= TOTAL) { driving = false; return; }
    setTimeout(function () {
      var c = sw();
      if (c) c.postMessage({ type: 'MUSHAF_DOWNLOAD', limit: 20, wifi: isWifi() });
    }, 1200);
  }

  /* الاتصال اتغيّر: بلّغ الـSW عشان يوقف جوه الدفعة، وابدأ تاني لو رجع واي فاي */
  function reportNet() {
    var c = sw();
    if (c) c.postMessage({ type: 'MUSHAF_NET', wifi: isWifi() });
    if (isWifi() && !driving) tryStart();
  }
  try {
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && conn.addEventListener) conn.addEventListener('change', reportNet);
  } catch (e) {}
  window.addEventListener('online', reportNet);
  window.addEventListener('offline', reportNet);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (driving) { if (state.pages < TOTAL) nextBatch(); }
    else tryStart();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(tryStart, 5000); });
  else setTimeout(tryStart, 5000);

  /* فتح الصفحة مباشرة على #/offline (مش عن طريق التنقل) */
  function boot() {
    var h = location.hash || '';
    if (h === '#/offline' || h === '#/offline/') render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
