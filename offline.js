/* محراب العلم — العمل بدون نت
   صفحة واحدة: حالة الحفظ على الجهاز، وتحميل صفحات المصحف كاملة.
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

  var state = { pages: 0, downloading: false, usage: 0 };

  function render() {
    var app = document.getElementById('app');
    if (!app) return;
    var pct = Math.round(state.pages / TOTAL * 100);
    var full = state.pages >= TOTAL;
    var inner =
      '<div class="p-head"><h2>العمل بدون نت</h2></div>' +
      card('<b style="color:var(--gold2)">الموقع محفوظ على جهازك</b><br>' +
        'الأذكار والمواقيت والقبلة والتحفة والجزرية والورد — كلها بتفتح من غير نت بعد أول زيارة.') +
      card('<b>صفحات المصحف</b><br>' +
        '<span id="of-n">' + (full ? 'كاملة محفوظة' : state.pages + ' من ' + TOTAL + ' صفحة محفوظة') + '</span>' +
        '<div style="height:8px;background:var(--bg2);border-radius:99px;overflow:hidden;margin:10px 0 6px">' +
        '<i id="of-bar" style="display:block;height:100%;width:' + pct + '%;background:var(--gold);border-radius:99px;transition:width .3s"></i></div>' +
        '<small style="color:var(--ink-faint)">بيتنزّل لوحده في الخلفية على الواي فاي، ٤٠ صفحة كل مرة تفتح فيها التطبيق. على بيانات الموبايل ما بيتنزّلش لوحده — بس اللي تقراه والزرار.</small>' +
        '<div id="of-msg" style="margin-top:8px;color:var(--gold2);font-size:13.5px"></div>') +
      (full ? btn('of-clear', 'مسح صفحات المصحف من الجهاز') : btn('of-dl', state.downloading ? 'جارٍ التحميل…' : 'تحميل المصحف كامل', true)) +
      '<div id="of-size" style="text-align:center;color:var(--ink-faint);font-size:12.5px;margin-top:4px"></div>' +
      card('<b>المتون</b><br>ليها تنزيلها جوه تطبيق المتون نفسه: افتح «المتون» ← «التحميلات» ← حمّل الكتب. المكتبة كلها ٣٣٢ ميجا.') +
      card('<b>اللي محتاج نت</b><br>التلاوات الصوتية (بتتحمّل من صفحة كل سورة) وسؤال «المحراب» — دول محتاجين اتصال.') +
      '<div class="p-note">محراب العلم · يعمل بدون اتصال</div>';
    app.innerHTML = inner;
    document.body.classList.remove('is-home');
    try { setNav('more'); } catch (e) {}
    window.scrollTo(0, 0);
    wire();
    askStatus();
    estimate();
  }

  function wire() {
    var dl = $('#of-dl');
    if (dl) dl.onclick = function () {
      var c = sw();
      if (!c) { $('#of-msg').textContent = 'سجّل الخدمة لسه بيجهز — اقفل الصفحة وافتحها تاني.'; return; }
      if (!confirm('هيتم تحميل ' + TOTAL + ' صفحة مصحف على جهازك، حجمها حوالي ١٨٠ ميجا. تحب تكمل؟')) return;
      state.downloading = true;
      this.textContent = 'جارٍ التحميل…';
      this.disabled = true;
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
      c.postMessage({ type: 'MUSHAF_DOWNLOAD' });
    };
    var cl = $('#of-clear');
    if (cl) cl.onclick = function () {
      var c = sw(); if (!c) return;
      if (!confirm('مسح صفحات المصحف المحفوظة؟ هتحتاج نت تاني عشان تقراها.')) return;
      c.postMessage({ type: 'MUSHAF_CLEAR' });
    };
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
      if (msg.full) driving = false;
      render();
      if (!msg.full && state.pages < TOTAL) nextBatch();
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
      render();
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
  function isWifi() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return false;
      if (c.saveData) return false;
      return c.type === 'wifi';
    } catch (e) { return false; }
  }
  var driving = false;
  function autoPrefetch() {
    if (!isWifi()) return;
    var c = sw(); if (!c) return;
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    driving = true;
    c.postMessage({ type: 'MUSHAF_DOWNLOAD', limit: 20 });
  }
  /* يكمّل لوحده لحد ما الـ604 تخلص، طول ما الصفحة مفتوحة وعلى الواي فاي */
  function nextBatch() {
    if (!driving) return;
    if (!isWifi()) { driving = false; return; }
    if (document.hidden) { setTimeout(nextBatch, 5000); return; }
    if (state.pages >= TOTAL) { driving = false; return; }
    setTimeout(function () {
      var c = sw();
      if (c) c.postMessage({ type: 'MUSHAF_DOWNLOAD', limit: 20 });
    }, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(autoPrefetch, 5000); });
  else setTimeout(autoPrefetch, 5000);

  /* فتح الصفحة مباشرة على #/offline (مش عن طريق التنقل) */
  function boot() {
    var h = location.hash || '';
    if (h === '#/offline' || h === '#/offline/') render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
