/* ============================================================
   أرقام لاتينية في كل التطبيق (طلب محمد) — تمريرة واحدة على النصوص
   المصحف مستثنى: أرقام الآيات وصفحاته بتيجي من خط الصفحة نفسه
   ============================================================ */
(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var SKIP = '.qcf,.mpin,#mpIn,.mp,.qb,.ql,#bgSheet,#bgGate,canvas,input,textarea,script,style';
  function conv(s) {
    if (!s || !/[\u0660-\u0669]/.test(s)) return s;
    return s.replace(/[\u0660-\u0669]/g, function (d) { return String(AR.indexOf(d)); });
  }
  function skipNode(n) {
    var e = n.nodeType === 1 ? n : n.parentElement;
    if (!e) return true;
    try { if (e.closest(SKIP)) return true; } catch (_) { }
    return false;
  }
  function walk(root) {
    if (!root || skipNode(root)) return;
    var it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, list = [];
    while ((n = it.nextNode())) list.push(n);
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (skipNode(t)) continue;
      var v = conv(t.nodeValue);
      if (v !== t.nodeValue) t.nodeValue = v;
    }
  }
  var pending = false;
  function schedule() {
    if (pending) return; pending = true;
    requestAnimationFrame(function () { pending = false; walk(document.body); });
  }
  function boot() {
    walk(document.body);
    try {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) {
          if (ms[i].type === 'characterData') { if (!skipNode(ms[i].target)) { var v = conv(ms[i].target.nodeValue); if (v !== ms[i].target.nodeValue) ms[i].target.nodeValue = v; } }
          else { for (var k = 0; k < ms[i].addedNodes.length; k++) schedule(); }
        }
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) { }
    window.addEventListener('hashchange', function () { setTimeout(function () { walk(document.body); }, 120); });
    setInterval(function () { walk(document.body); }, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
