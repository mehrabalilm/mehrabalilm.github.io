/* Mehrab Al-Ilm v3 redesign layer (loaded after the main app script) */


/* ===== prayer strip on home + gentle alert enabling + tap-to-adhan banner ===== */
(function(){var st=document.createElement('style');st.textContent=`
.npstrip{display:flex;align-items:center;gap:12px;margin:14px 0 4px;padding:14px 16px;border-radius:20px;border:1px solid var(--border);background:linear-gradient(145deg,rgba(26,92,69,.55),rgba(8,30,24,.85));box-shadow:0 6px 18px rgba(0,0,0,.25)}
.npstrip .npi{width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(240,210,122,.55);display:flex;align-items:center;justify-content:center;color:var(--gold2);flex:none;background:rgba(0,0,0,.2)}
.npstrip .npt{flex:1;min-width:0}.npstrip .npl{font-size:12px;color:var(--ink-faint,#9db8ac)}
.npstrip .npn{font-size:19px;color:var(--gold2);line-height:1.5}
.npstrip .npc{direction:ltr;font-variant-numeric:tabular-nums;color:var(--ink);font-size:15px;opacity:.9;text-align:right}
.npstrip .npb{margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--ink-faint,#9db8ac)}
.npstrip .npbtn{border:1px solid var(--gold);color:#1b1305;background:linear-gradient(135deg,#f0d27a,#c9a227);border-radius:16px;padding:4px 12px;font:inherit;font-size:12.5px;cursor:pointer}
.npstrip .nplnk{background:none;border:0;color:var(--gold2);font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer;padding:0}
.adhanban{position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:60;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;border:1px solid var(--gold);background:rgba(8,30,24,.96);box-shadow:0 8px 24px rgba(0,0,0,.5);color:var(--ink)}
.adhanban b{flex:1;font-weight:400}.adhanban button{border:1px solid var(--gold);color:#1b1305;background:linear-gradient(135deg,#f0d27a,#c9a227);border-radius:16px;padding:6px 14px;font:inherit;cursor:pointer}
.adhanban .x{background:none;color:var(--ink);border:0;font-size:20px;padding:0 6px}
`;document.head.appendChild(st)})();
function npCfg(){try{return LS.get('mal_notif',{on:false,before:0})}catch(e){return {on:false}}}
function npState(){
  var c=npCfg(), perm=('Notification' in window)?Notification.permission:'unsupported';
  if(perm==='unsupported') return 'unsupported';
  if(perm==='denied') return 'denied';
  if(c.on&&perm==='granted') return 'on';
  return 'off';
}
function prayerStrip(){
  try{
    var city=getCity(), n=nextPrayerInfo(city).nx, s=npState();
    var tm=fmtT(n.d,city[3]);
    var act = s==='on' ? '<button class="nplnk" onclick="npTest()">🔔 جرّب التنبيه</button>'
      : s==='denied' ? '<span>الإشعارات محظورة لهذا الموقع، فعّلها من إعدادات المتصفح</span>'
      : s==='unsupported' ? '<span>لتصلك التنبيهات والتطبيق مقفول: ثبّت الموقع على الشاشة الرئيسية</span>'
      : '<button class="npbtn" onclick="npEnable()">🔔 فعّل تنبيه الأذان</button>';
    return `<div class="npstrip" id="npstrip"><div class="npi"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC.prayer}</svg></div><div class="npt"><div class="npl">الصلاة القادمة · ${city[0]}</div><div class="npn ruqaa">${n.n} · ${tm}</div><div class="npb">${act}</div></div><div class="npc" id="npcd">--:--:--</div></div>`;
  }catch(e){return ''}
}
setInterval(function(){
  var el=document.getElementById('npcd'); if(!el) return;
  try{var city=getCity(), n=nextPrayerInfo(city).nx; el.textContent=fmtCountdown(n.d-new Date());}catch(e){}
},1000);
async function npEnable(){
  var c=npCfg();
  try{
    if(!pushSupported()){ showToast('ثبّت الموقع على الشاشة الرئيسية (على الآيفون: مشاركة ← إضافة إلى الشاشة الرئيسية) لتصلك التنبيهات'); return; }
    if(Notification.permission==='default'){ try{ await Notification.requestPermission(); }catch(e){} }
    if(Notification.permission==='denied'){ showToast('الإشعارات محظورة لهذا الموقع، فعّلها من إعدادات المتصفح'); }
    else if(Notification.permission==='granted'){
      c.on=true; LS.set('mal_notif',c); try{scheduleNotifs();}catch(e){}
      var ok=await syncPush({welcome:true});
      if(!ok) showToast('تعذّر تفعيل الإشعارات في الخلفية الآن، جرّب لاحقاً');
    }
  }catch(e){}
  var h=location.hash; if(!h||h==='#'||h==='#/'){ try{ vHome(); document.body.classList.add('is-home'); }catch(e){} }
}
async function npTest(){
  var ok=false; try{ ok=await syncPush({welcome:true}); }catch(e){}
  showToast(ok?'تم إرسال تنبيه تجريبي، لو ظهر الإشعار فالتنبيه شغّال':'تعذّر الإرسال الآن، جرّب لاحقاً');
}
/* keep the push subscription alive: re-sync when the app is opened/returned to (at most hourly) */
(function(){
  var K='mal_np_sync';
  function resync(){ try{ if(npState()!=='on') return; var t=+localStorage.getItem(K)||0; if(Date.now()-t<3600000) return; localStorage.setItem(K,String(Date.now())); syncPush(); }catch(e){} }
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') resync(); });
  setTimeout(resync,4000);
})();
/* opened from a prayer notification: offer the takbeer clip (browsers block autoplay, so one tap) */
function adhanBanner(){
  if(document.getElementById('adhanban')) return;
  var d=document.createElement('div'); d.className='adhanban'; d.id='adhanban';
  d.innerHTML='<b>🕌 حان وقت الصلاة</b><button id="adhanplay">▶ استمع للتكبيرتين</button><button class="x" aria-label="إغلاق">×</button>';
  document.body.appendChild(d);
  var a; function play(){ try{ if(a){a.pause();} a=new Audio('takbeer.mp3'); a.volume=1; var p=a.play(); if(p&&p.catch)p.catch(function(){}); }catch(e){} }
  d.querySelector('#adhanplay').onclick=play; d.querySelector('.x').onclick=function(){ try{a&&a.pause()}catch(e){} d.remove(); };
  try{ play(); }catch(e){}
  setTimeout(function(){ var e=document.getElementById('adhanban'); if(e) e.remove(); },60000);
}
(function(){
  try{ if(/[?&]adhan=1/.test(location.search)){ history.replaceState(null,'',location.pathname+location.hash); setTimeout(adhanBanner,800); } }catch(e){}
  if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message',function(e){ if(e.data&&e.data.type==='notif-open') adhanBanner(); });
})();

/* Tuhfa: abwab regrouped to match the edition of Sheikh Muhammad Tamim Al-Zoabi (10 abwab) */
(function(){try{
  var T=CONTENT.tuhfa_lessons; if(!T||T.length!==11) return;
  var o={}; T.forEach(function(l){o[l.id]=l});
  var gh=function(q){return /غنة|المشددتين/.test(q.q)};
  var q5=o[5].quiz||[];
  var ex5=o[5].explanation||'', cut=ex5.indexOf('وللميم الساكنة');
  var exA=cut>0?ex5.slice(0,cut).trim():ex5, exB=cut>0?ex5.slice(cut).trim():ex5;
  var N=[
   {id:1,title:'المقدمة',range:[1,5],explanation:o[1].explanation,quiz:o[1].quiz},
   {id:2,title:'أحكام النون الساكنة والتنوين',range:[6,16],explanation:[o[2],o[3],o[4]].map(function(l){return l.explanation}).join('<br><br>'),quiz:[].concat(o[2].quiz,o[3].quiz,o[4].quiz)},
   {id:3,title:'أحكام النون والميم المشددتين',range:[17,17],explanation:exA,quiz:q5.filter(gh)},
   {id:4,title:'أحكام الميم الساكنة',range:[18,23],explanation:exB,quiz:q5.filter(function(q){return !gh(q)})},
   {id:5,title:'حكم لام «أل» ولام الفعل',range:[24,29],explanation:o[6].explanation,quiz:o[6].quiz},
   {id:6,title:'المثلان والمتقاربان والمتجانسان',range:[30,34],explanation:o[7].explanation,quiz:o[7].quiz},
   {id:7,title:'أقسام المد',range:[35,41],explanation:o[8].explanation,quiz:o[8].quiz},
   {id:8,title:'أحكام المد',range:[42,47],explanation:o[9].explanation,quiz:o[9].quiz},
   {id:9,title:'أقسام المد اللازم',range:[48,57],explanation:o[10].explanation,quiz:o[10].quiz},
   {id:10,title:'الخاتمة',range:[58,61],explanation:o[11].explanation,quiz:o[11].quiz}
  ];
  T.length=0; N.forEach(function(l){T.push(l)});
}catch(e){console.error('tuhfa regroup',e)}})();
(function(){
var st=document.createElement('style');st.id='v3css';st.textContent=`
/* ================= v3 redesign layer ================= */
:root{
  --bg:#050f0c; --bg2:#0a1c16; --card:#0f261f; --card2:#143229;
  --gold:#d4af37; --gold2:#f0d27a; --gold-dim:rgba(212,175,55,.34);
  --border:rgba(212,175,55,.2); --ink:#f3ecd8; --ink-dim:#bdb7a0;
  --emerald:#1c6b50; --emerald2:#2a8d6a;
  --pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='%23d4af37' stroke-opacity='.10' stroke-width='1'%3E%3Cpath d='M32 4l6.4 15.6L54 14l-5.6 15.6L64 32l-15.6 2.4L54 50l-15.6-5.6L32 60l-6.4-15.6L10 50l5.6-15.6L0 32l15.6-2.4L10 14l15.6 5.6z'/%3E%3C/g%3E%3C/svg%3E");
}
body{
  background:
    radial-gradient(ellipse 90% 50% at 50% -5%,rgba(42,141,106,.22),transparent 65%),
    var(--pat),var(--bg);
  background-attachment:fixed;
  padding-bottom:104px;
}
.container{padding:0 14px}

/* header / hero */
header.top{
  padding:22px 18px 26px;border-bottom:none;position:relative;overflow:hidden;
  background:
    radial-gradient(ellipse 70% 90% at 50% 0%,rgba(240,210,122,.16),transparent 70%),
    linear-gradient(180deg,#0e3a2d 0%,#0a2a21 60%,rgba(5,15,12,0) 100%);
  border-radius:0 0 34px 34px;
}
header.top::before{content:"";position:absolute;inset:0;background:var(--pat);opacity:.9;pointer-events:none}
header.top::after{content:"";position:absolute;left:12%;right:12%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,var(--gold),transparent);opacity:.5}
header.top>*{position:relative}
.credit{font-size:12.5px;letter-spacing:.16em;color:var(--gold2);opacity:.85;margin-bottom:6px}
.brand{font-size:50px;line-height:1.35;background:linear-gradient(180deg,#fff0b8,#e2b93b 55%,#b58a1a);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 14px rgba(212,175,55,.35))}
.tagline{color:#d8e6dc;font-size:16px}
.bismillah{color:var(--gold2);font-size:22px;margin-top:12px;opacity:.9}
.ornament{display:flex;align-items:center;justify-content:center;gap:10px;color:var(--gold);letter-spacing:0;margin-top:8px;font-size:11px;opacity:.8}
.ornament::before,.ornament::after{content:"";width:64px;height:1px;background:linear-gradient(90deg,transparent,var(--gold))}
.ornament::after{transform:scaleX(-1)}
.wa-follow{background:rgba(255,255,255,.07);border-color:rgba(240,210,122,.35);backdrop-filter:blur(6px);margin-top:14px}
body:not(.is-home) header.top{padding:12px 16px 14px;border-radius:0 0 24px 24px}
body:not(.is-home) .tagline,body:not(.is-home) .bismillah,body:not(.is-home) .ornament,body:not(.is-home) .wa-follow{display:none}
body:not(.is-home) .brand{font-size:30px;line-height:1.3}
body:not(.is-home) .credit{margin-bottom:0;font-size:11px}

/* section heads */
.section-head{margin:22px 0 14px}
.section-head h2{font-size:30px;background:linear-gradient(180deg,#fff0b8,#d9ae32);-webkit-background-clip:text;background-clip:text;color:transparent}
.section-head p{color:var(--ink-dim)}
.grp-h{display:flex;align-items:center;gap:12px;margin:26px 4px 12px;color:var(--gold2);font-family:'Aref Ruqaa',serif;font-size:23px}
.grp-h::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,var(--gold-dim),transparent)}
.grp-h small{font-family:'Amiri Quran',serif;font-size:13px;color:var(--ink-dim);order:3}

/* tiles */
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tile{position:relative;display:flex;flex-direction:column;gap:6px;padding:16px 14px 14px;border-radius:22px;cursor:pointer;color:var(--ink);
  background:linear-gradient(155deg,rgba(28,107,80,.30),rgba(15,38,31,.92) 55%);
  border:1px solid var(--border);box-shadow:0 10px 26px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06);
  transition:transform .15s,border-color .15s;overflow:hidden}
.tile::after{content:"";position:absolute;left:-30px;top:-30px;width:110px;height:110px;background:radial-gradient(circle,rgba(240,210,122,.14),transparent 70%);pointer-events:none}
.tile:active{transform:scale(.97)}
.tile:hover{border-color:var(--gold-dim)}
.ibadge{width:50px;height:50px;border-radius:16px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(145deg,#1d7a5a,#0d3a2c);border:1px solid rgba(240,210,122,.55);box-shadow:0 4px 14px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.18)}
.ibadge svg{width:27px;height:27px;stroke:var(--gold2);fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.tile h3{font-family:'Aref Ruqaa',serif;font-weight:700;color:var(--gold2);font-size:22px;line-height:1.4;margin-top:4px}
.tile p{color:var(--ink-dim);font-size:14px;line-height:1.7}
.tile .stat{align-self:flex-start;margin-top:4px;font-size:12px;color:var(--gold2);background:rgba(212,175,55,.1);border:1px solid var(--border);border-radius:20px;padding:0 10px}
.tile.wide{grid-column:1/-1;flex-direction:row;align-items:center;gap:14px}
.tile.wide .tx{flex:1;min-width:0}
.tile.wide h3{margin-top:0}
.tile .chev{color:var(--gold);font-size:22px;opacity:.7}

/* extension slots */
.slot{grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:18px;border:1.5px dashed rgba(212,175,55,.4);
  background:rgba(212,175,55,.04);color:var(--ink-dim);font-size:15px}
.slot .plus{width:34px;height:34px;border-radius:50%;border:1.5px dashed var(--gold);color:var(--gold2);display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1;flex:none;padding-bottom:3px}
.slot b{color:var(--gold2);font-weight:400}
.slot em{margin-right:auto;font-style:normal;font-size:12px;color:var(--gold);border:1px solid var(--border);border-radius:20px;padding:0 10px;white-space:nowrap}

/* resume + banners */
.resume{border-radius:20px;background:linear-gradient(135deg,rgba(212,175,55,.2),rgba(28,107,80,.25));border-color:var(--gold-dim);box-shadow:0 8px 24px rgba(0,0,0,.3)}
.dua-banner{border-radius:20px;margin:24px 0 8px;background:linear-gradient(135deg,rgba(28,107,80,.28),rgba(212,175,55,.1))}
.explain{border-radius:20px}

/* inner cards: softer, rounder */
.matn,.ayah-flow,.dhikr,.next-prayer,.qbox,.quiz,.audio-box,.lesson-item,.surah-item,.prow,.search-result{border-radius:20px;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.lesson-item .num{background:linear-gradient(145deg,#1d7a5a,#0d3a2c);border-color:rgba(240,210,122,.55)}
.surah-item .n{border-radius:12px;background:rgba(28,107,80,.35)}
.back-link,.nav-arrows span{border-radius:14px;background:rgba(15,38,31,.8)}
.chip{padding:6px 16px}
.chip.on{background:linear-gradient(135deg,rgba(212,175,55,.28),rgba(212,175,55,.12))}
.jump-bar button,.play-bar button{background:linear-gradient(145deg,#f0d27a,#c9a227)}
.search-box input,.jump-bar input,.pg-top select,.pg-top input,.sel-row select{border-radius:16px;background:rgba(15,38,31,.9)}
.mp{border-radius:16px;border-color:var(--gold-dim)}
.play-bar{bottom:94px;border-radius:20px}
footer{border-top:none;position:relative;margin-top:30px}
footer::before{content:"";display:block;height:1px;margin:0 20% 18px;background:linear-gradient(90deg,transparent,var(--gold-dim),transparent)}

/* floating bottom nav */
nav.bottom{left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));border-radius:26px;border:1px solid var(--gold-dim);
  background:rgba(8,26,20,.88);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 12px 34px rgba(0,0,0,.55);padding:6px 4px;padding-bottom:6px;gap:2px}
nav.bottom a{border-top:none;border-radius:20px;padding:7px 2px 6px;font-size:12px;position:relative;transition:background .2s,color .2s}
nav.bottom a.active{background:linear-gradient(160deg,rgba(212,175,55,.24),rgba(212,175,55,.08));color:var(--gold2);border-top-color:transparent}
nav.bottom a.active .ico svg{stroke:var(--gold2);filter:drop-shadow(0 0 6px rgba(240,210,122,.55))}
nav.bottom a.mid .ico{width:44px;height:44px;margin:-22px auto 2px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(145deg,#f0d27a,#b88a14);box-shadow:0 6px 18px rgba(0,0,0,.5),0 0 0 4px #08140f}
nav.bottom a.mid .ico svg{stroke:#0a2a21;margin:0}
nav.bottom a.mid.active{background:none}
nav.bottom a.mid.active .ico svg{filter:none;stroke:#0a2a21}
nav.bottom a.mid{color:var(--gold2);padding-top:0}
.support-fab{bottom:calc(98px + env(safe-area-inset-bottom,0px))}
#installBtn{bottom:104px!important;border-radius:999px!important;background:linear-gradient(145deg,#f0d27a,#c9a227)!important}
header.top{padding:16px 18px 18px}
.brand{font-size:44px;line-height:1.25}
.bismillah{margin-top:8px;font-size:21px}
.wa-follow{margin-top:10px;padding:5px 14px;font-size:13.5px}
.ornament{display:none}
header.top{padding-top:26px}
body:not(.is-home) header.top{padding-top:24px}
`;st.textContent+=`
.upd{position:fixed;inset:0;z-index:1100;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(3,10,8,.72);backdrop-filter:blur(4px)}
.upd-c{max-width:360px;width:100%;text-align:center;padding:24px 20px 20px;border-radius:26px;border:1px solid var(--gold-dim);background:linear-gradient(160deg,#143229,#0a1c16);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.upd-s{margin:6px 0 10px;font-size:15px;color:var(--ink-dim)}
.upd-l{list-style:none;text-align:right;margin:0 0 16px;padding:0}
.upd-l li{position:relative;padding:5px 26px 5px 0;font-size:16.5px;line-height:1.8;border-bottom:1px dashed rgba(212,175,55,.15)}
.upd-l li:last-child{border-bottom:none}
.upd-l li::before{content:"✦";position:absolute;right:2px;top:5px;color:var(--gold2);font-size:14px}
.upd-c{max-height:88vh;overflow:auto}
.upd-t{font-family:'Aref Ruqaa',serif;font-size:26px;color:var(--gold2)}
.upd-p{margin:10px 0 16px;font-size:17px;line-height:2;color:var(--ink)}
.upd-c button{background:linear-gradient(145deg,#f0d27a,#c9a227);color:#0a2a21;border:none;border-radius:999px;padding:8px 36px;font-family:inherit;font-size:18px;cursor:pointer}
`;document.head.appendChild(st);
var nv=document.querySelector('nav.bottom');if(nv)nv.outerHTML=`<nav class="bottom">
  <a href="#/" data-r="home"><span class="ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v11h5v-6h4v6h5V10"/></svg></span>الرئيسية</a>
  <a href="#/learn" data-r="learn"><span class="ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V10a8 8 0 0116 0v11"/><path d="M9 21v-8a3 3 0 016 0v8"/></svg></span>المتون</a>
  <a href="#/mushaf" data-r="mushaf" class="mid"><span class="ico"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/></svg></span>المصحف</a>
  <a href="#/adhkar" data-r="adhkar"><span class="ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8" stroke-width="3.2" stroke-dasharray="0.1 4.1"/></svg></span>الأذكار</a>
  <a href="#/more" data-r="more"><span class="ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13v7M13 16.5h7"/></svg></span>المزيد</a>
</nav>`;
})();
/* ---------- v3: section registry (add a new section = add one object) ---------- */
const IC={
 tuhfa:'<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/><path d="M10 8h5"/>',
 jaz:'<path d="M4 21V10a8 8 0 0116 0v11"/><path d="M9 21v-8a3 3 0 016 0v8"/>',
 mushaf:'<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
 adhkar:'<circle cx="12" cy="12" r="8" stroke-width="3.4" stroke-dasharray="0.1 4.1"/>',
 prayer:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 qibla:'<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z"/>',
 wa:'<path d="M21 12a9 9 0 01-13.4 7.8L3 21l1.3-4.4A9 9 0 1121 12z"/>'
};
const ico=k=>`<div class="ibadge"><svg viewBox="0 0 24 24">${IC[k]}</svg></div>`;
const SECTIONS={
 tuhfa:{h:'#/tuhfa',t:'تحفة الأطفال',d:'٦١ بيتاً بالشرح والصوت والاختبار',full:'متن الجمزوري في أحكام النون الساكنة والتنوين والمدود، مقسّم إلى دروس بالشرح المبسط والاختبار والصوت',s:'١٠ أبواب'},
 jaz:{h:'#/jaz',t:'المقدمة الجزرية',d:'متن ابن الجزري بالنص المحقق والصوت',full:'متن الإمام ابن الجزري فيما يجب على قارئ القرآن أن يعلمه، بالنص المحقق والشرح والصوت لكل باب',s:'١٩ باباً'},
 mushaf:{h:'#/mushaf',t:'المصحف الشريف',d:'٦٠٤ صفحة، بحث، وتلاوة بستة قرّاء',full:'القرآن الكريم كاملاً بالنص العثماني، مع بحث فوري في الآيات وتلاوة بستة قرّاء',s:'١١٤ سورة'},
 adhkar:{h:'#/adhkar',t:'الأذكار',d:'الصباح والمساء والنوم مع عدّاد',full:'أذكار الصباح والمساء وبعد الصلاة والنوم مكتوبة، مع عدّاد لكل ذكر',s:'٩ أقسام'},
 prayer:{h:'#/prayer',t:'مواقيت الصلاة',d:'مدينتك، والصلاة القادمة، وتنبيه',full:'اختر مدينتك لترى المواقيت والصلاة القادمة، وفعّل التذكير بالأذان',s:'حسب مدينتك'},
 qibla:{h:'#/qibla',t:'اتجاه القبلة',d:'بوصلة تحدد القبلة من موقعك',full:'بوصلة تحدد اتجاه القبلة من موقعك الحالي',s:'بوصلة'}
};
const GROUPS=[
 {t:'تعلّم التجويد',sub:'متون ودروس',items:['tuhfa','jaz'],slot:'مساحة لمتن أو درس جديد'},
 {t:'القرآن والذكر',sub:'قراءة وتلاوة',items:['mushaf','adhkar'],slot:'مساحة لقسم قرآني جديد'},
 {t:'أدوات المسلم',sub:'يوميات',items:['prayer','qibla'],slot:'مساحة لأداة جديدة'}
];
const tileH=(k,wide)=>{const x=SECTIONS[k];return wide?
 `<div class="tile wide" onclick="location.hash='${x.h}'">${ico(k)}<div class="tx"><h3>${x.t}</h3><p>${x.full}</p><span class="stat">${x.s}</span></div><span class="chev">‹</span></div>`:
 `<div class="tile" onclick="location.hash='${x.h}'">${ico(k)}<h3>${x.t}</h3><p>${x.d}</p><span class="stat">${x.s}</span></div>`;};
const slotH=t=>`<div class="slot"><span class="plus">+</span><b>${t}</b><em>قريباً</em></div>`;

function vHome(){
  setNav('home');
  app.innerHTML = `
  ${prayerStrip()}
  ${resumeCard()}
  ${GROUPS.map(g=>`<div class="grp-h">${g.t}<small>${g.sub}</small></div>
  <div class="tiles">${g.items.map(k=>tileH(k)).join('')}${slotH(g.slot)}</div>`).join('')}
  <div class="dua-banner">جزى الله القائم على هذا الموقع خير الجزاء</div>
  <div class="explain">
    <h4>كيف تستفيد من الموقع؟</h4>
    <p>ابدأ بدروس تحفة الأطفال درساً درساً: اسمع المتن بصوت الشيخ سعد الغامدي، واقرأ الشرح المبسط، ثم اختبر نفسك. وانتقل بعدها إلى الجزرية. وفي المصحف تستطيع قراءة أي سورة والاستماع إليها والبحث في نص القرآن كله.</p>
  </div>`;
}
function vLearn(){
  setNav('learn');
  app.innerHTML = `<div class="section-head"><h2 class="ruqaa">المتون</h2><p>اختر متناً لتبدأ: شرح مبسط وصوت واختبار لكل درس</p></div>
  <div class="tiles">${tileH('tuhfa',1)}${tileH('jaz',1)}${slotH('مساحة لمتن جديد (الشاطبية، ألفية ابن مالك...)')}</div>`;
}
function vMore(){
  setNav('more');
  app.innerHTML = `<div class="section-head"><h2 class="ruqaa">المزيد</h2><p>أدوات يومية وروابط المحراب</p></div>
  <div class="tiles">${tileH('prayer',1)}${tileH('qibla',1)}
   <a class="tile wide" href="https://whatsapp.com/channel/0029VbEBmOYFsn0i3zqH580V" target="_blank" rel="noopener noreferrer">${ico('wa')}<div class="tx"><h3>قناة المحراب على واتساب</h3><p>تابع جديد الموقع وفوائد يومية</p></div><span class="chev">‹</span></a>
   ${slotH('مساحة لأداة أو قسم جديد')}</div>`;
}

function setNav(r){
  r=({tuhfa:'learn',jaz:'learn',prayer:'more',qibla:'more'})[r]||r;
  document.querySelectorAll('nav.bottom a').forEach(a=>a.classList.toggle('active', a.dataset.r===r));
}
(function(){
  var oldRoute=window.route;
  window.removeEventListener('hashchange',oldRoute);
  window.route=function(){
    var h=location.hash||'#/';
    document.body.classList.toggle('is-home', h==='#/'||h==='#');
    var p=h.replace(/^#\//,'').split('/');
    if(p[0]==='learn'||p[0]==='more'){
      document.body.classList.remove('reading'); stopPlayer(); unwatchReading(); clearInterval(pTimer); try{stopQibla();}catch(e){}
      if(p[0]==='learn') vLearn(); else vMore();
    } else { oldRoute(); document.body.classList.toggle('is-home', !!document.querySelector('nav.bottom a.active[data-r="home"]')); }
  };
  window.addEventListener('hashchange',window.route);
  window.route();
})();
/* one-time update notice per device, keyed to the update version */
(function(){
  var V='5dec-zumurrud';
  try{
    if(localStorage.getItem('mal_upd')===V) return;

    var d=document.createElement('div');d.className='upd';
    d.innerHTML='<div class="upd-c"><div class="upd-t">✨ تحديث جديد في محراب العلم</div><div class="upd-s">تم تحديث التطبيق تلقائياً، وإليك الجديد:</div><ul class="upd-l"><li>تصميم جديد للتطبيق كله، أخضر داكن وذهبي وعناوين بخط الرقعة</li><li>الرئيسية فيها الصلاة الجاية بعدّاد تنازلي وشريط الصلوات الخمس</li><li>المصحف بقى ٦٠٤ صفحة مطبوعة بخط مجمع الملك فهد، بعلامات الوقف وأرقام الآيات زي المطبوع</li><li>صفحة المصحف بتتحفظ على جهازك وتفتح بدون إنترنت بعد أول مرة</li><li>مواقيت الصلاة والقبلة بيقولوا اسم مكانك بدل الأرقام</li><li>التحية بتتغير حسب وقت اليوم، وكل الأرقام بقت عربية</li></ul><button type="button">ابدأ الاستخدام</button></div>';
    d.querySelector('button').onclick=function(){localStorage.setItem('mal_upd',V);d.remove();};
    document.body.appendChild(d);
  }catch(e){}
})();
/* look for a new version on open and whenever the app comes back to the foreground */
(function(){
  if(!('serviceWorker' in navigator)) return;
  function chk(){ navigator.serviceWorker.getRegistration().then(function(r){ if(r) r.update().catch(function(){}); }).catch(function(){}); }
  chk();
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') chk(); });
})();
/* floating buttons: never cover content */
(function(){
  var st=document.createElement('style');
  st.textContent='body{padding-bottom:150px!important}'
   +'.support-fab{transition:padding .2s,gap .2s,transform .15s;bottom:calc(92px + env(safe-area-inset-bottom,0px))!important;padding:7px 14px 7px 10px!important}'
   +'.support-fab svg{width:22px!important;height:22px!important}.support-fab b{font-size:13px!important}'
   +'.support-fab.mini{padding:9px!important;gap:0!important}.support-fab.mini span{display:none}'
   +'#installBtn{padding:6px 16px!important;font-size:14px!important;bottom:98px!important;transition:opacity .2s}'
   +'body.scrolled #installBtn{opacity:0;pointer-events:none}';
  document.head.appendChild(st);
  var fab=document.getElementById('supportFab');
  function f(){ var s=(window.scrollY||document.documentElement.scrollTop)>50; document.body.classList.toggle('scrolled',s); if(fab) fab.classList.toggle('mini',s||idle); }
  var idle=false; setTimeout(function(){idle=true;f();document.body.classList.add('idle')},5000);
  window.addEventListener('scroll',f,{passive:true}); window.addEventListener('hashchange',function(){setTimeout(f,50)}); f();
})();

/* ===== v34: honest push status on the prayer page + accurate note ===== */
(function(){
  var KOK='mal_push_ok';
  function sleepP(ms){return new Promise(function(r){setTimeout(r,ms)})}
  /* full replacement of syncPush: same behaviour, but records the real result and the reason */
  window.syncPush=async function(opts){
    opts=opts||{}; var ok=false; window._pushErr='';
    try{
      var cfg=LS.get('mal_notif',{on:false,before:0});
      if(!pushSupported()){ window._pushErr='unsupported'; }
      else if(Notification.permission!=='granted'){ window._pushErr='perm'; }
      else if(!cfg.on){ window._pushErr='off'; }
      else{
        var reg=await Promise.race([navigator.serviceWorker.ready, sleepP(10000).then(function(){return null})]);
        if(!reg){ window._pushErr='sw'; }
        else{
          var sub=await reg.pushManager.getSubscription();
          if(!sub){
            var k=await (await fetch(PUSH_API+'/vapid')).json();
            sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64(k.key)});
          }
          var r=await fetch(PUSH_API+'/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sub:sub.toJSON(),city:pushCityPayload(),before:cfg.before||0,welcome:!!opts.welcome})});
          ok=r.ok; if(!ok) window._pushErr='server';
        }
      }
    }catch(e){ ok=false; window._pushErr='net'; }
    window._pushOn=ok;
    try{ if(ok) localStorage.setItem(KOK,String(Date.now())); else if(window._pushErr!=='off') localStorage.removeItem(KOK); }catch(e){}
    try{ document.dispatchEvent(new Event('pushstate')); }catch(e){}
    return ok;
  };
  function statusHtml(){
    var c=npCfg(); if(!c.on) return '';
    var s=npState();
    if(s==='unsupported') return '<span class="pst bad">⚠ هذا المتصفح لا يدعم التنبيهات والتطبيق مقفول. ثبّت الموقع على الشاشة الرئيسية.</span>';
    if(s==='denied') return '<span class="pst bad">⚠ الإشعارات محظورة لهذا الموقع. فعّلها من إعدادات المتصفح ثم ارجع.</span>';
    if(window._pushBusy) return '<span class="pst">… جاري تفعيل التنبيه في الخلفية</span>';
    var ok=0; try{ ok=+localStorage.getItem(KOK)||0; }catch(e){}
    if(ok) return '<span class="pst good">✓ مشترك في التنبيهات: تصلك والتطبيق مقفول</span>';
    return '<span class="pst bad">⚠ لم يكتمل الاشتراك في الخلفية. </span><button class="nplnk" onclick="pushRetry()">إعادة المحاولة</button>';
  }
  function paint(){ var el=document.getElementById('pushst'); if(el) el.innerHTML=statusHtml(); }
  window.pushRetry=async function(){ window._pushBusy=true; paint(); await window.syncPush({welcome:true}); window._pushBusy=false; paint(); if(!window._pushOn) showToast('تعذّر الاشتراك الآن، تأكد من الاتصال بالإنترنت وجرّب مرة أخرى'); };
  document.addEventListener('pushstate',function(){ window._pushBusy=false; paint(); });
  var st=document.createElement('style'); st.textContent='.pst{font-size:13px;color:var(--ink-dim,#bdb7a0)}.pst.good{color:#7fd6a4}.pst.bad{color:#f0b27a}#pushst{margin:6px 4px 2px;min-height:18px}'; document.head.appendChild(st);
  function patch(){
    var app=document.getElementById('app'); if(!app) return;
    var notes=app.querySelectorAll('.note');
    for(var i=0;i<notes.length;i++){
      var t=notes[i].innerHTML, j=t.indexOf('التذكير يعمل والموقع');
      if(j>=0){
        notes[i].innerHTML=t.slice(0,j)+'عند تفعيل التذكير تصلك إشعارات الأذان على الجوال حتى والتطبيق مقفول، ويظهر تحت الزر أنك مشترك. صوت التكبير يعمل داخل التطبيق فقط، وخارجه يكون صوت الإشعار الافتراضي في جوالك.';
        if(!document.getElementById('pushst')){ var d=document.createElement('div'); d.id='pushst'; notes[i].parentNode.insertBefore(d,notes[i]); }
        paint();
        if(npCfg().on&&npState()==='on'){ var ok=0; try{ok=+localStorage.getItem(KOK)||0}catch(e){} if(!ok&&!window._pushBusy){ window._pushBusy=true; paint(); window.syncPush().then(function(){ window._pushBusy=false; paint(); }); } }
        break;
      }
    }
  }
  var _vP=window.vPrayer;
  window.vPrayer=function(){ var r=_vP.apply(this,arguments); try{patch()}catch(e){} return r; };
  var _tn=window.toggleNotif;
  window.toggleNotif=async function(){
    var was=npCfg().on; var p=_tn.apply(this,arguments);
    try{ await p; }catch(e){}
    if(!was && npCfg().on && npState()==='on'){ window._pushBusy=true; setTimeout(function(){ if(window._pushBusy){ window._pushBusy=false; paint(); } },15000); }
    paint();
  };
})();

/* ===== v35: install suggestion on every visit (only when the browser offers install) ===== */
(function(){
  var st=document.createElement('style');
  st.textContent='.instban{pointer-events:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(78vw,290px);aspect-ratio:1/1;z-index:70;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;box-sizing:border-box;text-align:center;border-radius:24px;border:1px solid var(--gold);background:rgba(8,30,24,.98);box-shadow:0 14px 40px rgba(0,0,0,.6);color:var(--ink);animation:instin .35s ease}.instban img{width:64px;height:64px;border-radius:16px}.instban b{font-weight:400;font-size:18px;line-height:1.6}.instban button{pointer-events:auto;border:1px solid var(--gold);color:#1b1305;background:linear-gradient(135deg,#f0d27a,#c9a227);border-radius:18px;padding:8px 28px;font:inherit;font-size:16px;cursor:pointer}@keyframes instin{from{opacity:0;transform:translate(-50%,-46%) scale(.96)}to{opacity:1;transform:translate(-50%,-50%)}}';
  document.head.appendChild(st);
  var shown=false, timer=null;
  function close(){ var e=document.getElementById('instban'); if(e) e.remove(); document.removeEventListener('pointerdown',outside,true); clearTimeout(timer); }
  function outside(ev){ var e=document.getElementById('instban'); if(e&&!e.contains(ev.target)) close(); }
  function show(){
    if(shown) return; var btn=document.getElementById('installBtn'); if(!btn||btn.hidden) return;
    try{ if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone) return; }catch(e){}
    shown=true;
    var d=document.createElement('div'); d.className='instban'; d.id='instban';
    d.innerHTML='<img src="icons/icon-192-v3.png" alt=""><b>ثبّت محراب العلم على شاشتك</b><button id="instgo">تثبيت</button>';
    document.body.appendChild(d);
    d.querySelector('#instgo').onclick=function(){ close(); try{ btn.click(); }catch(e){} };
    document.addEventListener('pointerdown',outside,true);
    timer=setTimeout(close,12000);
  }
  /* wait ~3s after the page loads, then show if Chrome has offered install */
  setTimeout(function(){ show(); window.addEventListener('beforeinstallprompt',function(){ setTimeout(show,300); }); },3000);
})();

/* ===== اسألِ المحراب: AI assistant (tajweed + religion only) ===== */
(function(){
  var API='https://mehrab-ask.hamodedarwish86.workers.dev/ask';
  var st=document.createElement('style'); st.textContent=`
.askcard{display:flex;align-items:center;gap:12px;margin:12px 0 4px;padding:14px 16px;border-radius:20px;border:1px solid var(--gold);background:linear-gradient(145deg,rgba(212,175,55,.14),rgba(8,30,24,.85));box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;color:var(--ink);width:100%;font:inherit;text-align:right}
.askcard .ai{width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(240,210,122,.55);display:flex;align-items:center;justify-content:center;color:var(--gold2);flex:none;background:rgba(0,0,0,.2);font-size:20px}
.askcard .at{flex:1;min-width:0}.askcard .an{font-size:18px;color:var(--gold2);line-height:1.5}.askcard .as{font-size:12.5px;color:var(--ink-faint,#9db8ac)}
.askov{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:var(--bg,#050f0c);color:var(--ink);animation:askin .25s ease}
@keyframes askin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.askh{display:flex;align-items:center;gap:10px;padding:calc(12px + env(safe-area-inset-top)) 14px 12px;border-bottom:1px solid var(--border)}
.askh b{flex:1;font-size:19px;color:var(--gold2);font-weight:400}
.askh button{background:none;border:0;color:var(--ink);font-size:26px;line-height:1;padding:4px 8px;cursor:pointer}
.askmsgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:12px;-webkit-overflow-scrolling:touch}
.askm{max-width:88%;padding:11px 14px;border-radius:18px;line-height:1.9;font-size:16px;word-wrap:break-word}
.askm.u{align-self:flex-start;background:linear-gradient(135deg,#f0d27a,#c9a227);color:#1b1305;border-bottom-right-radius:6px}
.askm.a{align-self:flex-end;background:var(--card2,#143229);border:1px solid var(--border);border-bottom-left-radius:6px}
.askm.a b{color:var(--gold2);font-weight:600}
.askm.e{align-self:center;background:rgba(240,178,122,.12);border:1px solid rgba(240,178,122,.4);color:#f0b27a;font-size:14.5px}
.askm.t{align-self:flex-end;color:var(--ink-dim,#bdb7a0)}
.askchips{display:flex;flex-direction:column;gap:8px;margin:auto 0}
.askchips .hint{text-align:center;color:var(--ink-dim,#bdb7a0);font-size:15px;margin-bottom:4px}
.askchip{border:1px solid var(--border);background:var(--card,#0f261f);color:var(--ink);border-radius:16px;padding:11px 14px;font:inherit;font-size:15px;text-align:right;cursor:pointer}
.askf{display:flex;gap:8px;align-items:flex-end;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--border);background:var(--bg2,#0a1c16)}
.askf textarea{flex:1;resize:none;max-height:110px;min-height:44px;border-radius:16px;border:1px solid var(--border);background:var(--card,#0f261f);color:var(--ink);padding:10px 14px;font:inherit;font-size:16px;line-height:1.6}
.askf button{border:0;border-radius:50%;width:46px;height:46px;flex:none;background:linear-gradient(135deg,#f0d27a,#c9a227);color:#1b1305;font-size:20px;cursor:pointer}
.askf button:disabled{opacity:.45}
`; document.head.appendChild(st);
  var busy=false;
  function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function fmt(s){ return esc(s).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/^\s*[\*\-]\s+/gm,'• ').replace(/\n/g,'<br>'); }
  function add(cls,html){ var m=document.createElement('div'); m.className='askm '+cls; m.innerHTML=html; var box=document.getElementById('askmsgs'); box.appendChild(m); box.scrollTop=box.scrollHeight; return m; }
  function clearChips(){ var c=document.getElementById('askchips'); if(c) c.remove(); }
  async function send(q){
    q=(q||'').trim(); if(!q||busy) return; busy=true; clearChips();
    var btn=document.getElementById('asksend'); if(btn) btn.disabled=true;
    add('u',esc(q)); var t=add('t','…جاري الكتابة');
    var msg='';
    try{
      var r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q:q})});
      var j={}; try{ j=await r.json(); }catch(e){}
      if(r.ok&&j.a){ t.remove(); add('a',fmt(j.a)); }
      else{
        t.remove();
        msg = j.error==='limit_ip' ? 'وصلت للحد اليومي من الأسئلة، جرّب غداً بإذن الله' : j.error==='limit_all' ? 'المساعد وصل لحدّه اليومي، جرّب غداً بإذن الله' : 'تعذّرت الإجابة الآن، جرّب مرة أخرى';
        add('e',msg);
      }
    }catch(e){ t.remove(); add('e','تعذّر الاتصال بالإنترنت، جرّب مرة أخرى'); }
    busy=false; if(btn) btn.disabled=false;
    var ta=document.getElementById('askin'); if(ta) ta.focus();
  }
  function close(fromPop){
    var o=document.getElementById('askov'); if(o) o.remove();
    document.body.style.overflow='';
    if(!fromPop&&history.state&&history.state.ask) history.back();
  }
  window.openAsk=function(){
    if(document.getElementById('askov')) return;
    var o=document.createElement('div'); o.className='askov'; o.id='askov';
    o.innerHTML='<div class="askh"><b>اسألِ المحراب</b><button aria-label="إغلاق" id="askx">×</button></div>'
      +'<div class="askmsgs" id="askmsgs"><div class="askchips" id="askchips"><div class="hint">اسأل عن التجويد أو الدين</div>'
      +'<button class="askchip">ما حكم النون الساكنة إذا جاء بعدها باء؟</button>'
      +'<button class="askchip">ما الفرق بين المد المتصل والمنفصل؟</button>'
      +'<button class="askchip">كم عدد أركان الإسلام؟</button></div></div>'
      +'<div class="askf"><textarea id="askin" rows="1" maxlength="400" placeholder="اكتب سؤالك"></textarea><button id="asksend" aria-label="إرسال">➤</button></div>';
    document.body.appendChild(o); document.body.style.overflow='hidden';
    try{ history.pushState({ask:1},''); }catch(e){}
    o.querySelector('#askx').onclick=function(){ close(false); };
    o.querySelectorAll('.askchip').forEach(function(c){ c.onclick=function(){ send(c.textContent); }; });
    var ta=o.querySelector('#askin'), b=o.querySelector('#asksend');
    b.onclick=function(){ var v=ta.value; ta.value=''; ta.style.height=''; send(v); };
    ta.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); b.click(); } });
    ta.addEventListener('input',function(){ ta.style.height='auto'; ta.style.height=Math.min(110,ta.scrollHeight)+'px'; });
  };
  window.addEventListener('popstate',function(){ if(document.getElementById('askov')) close(true); });
  function card(){
    var s=document.getElementById('npstrip'); if(!s||document.getElementById('askcard')) return;
    var b=document.createElement('button'); b.className='askcard'; b.id='askcard'; b.onclick=window.openAsk;
    b.innerHTML='<div class="ai">✦</div><div class="at"><div class="an">اسألِ المحراب</div><div class="as">مساعد للتجويد والدين</div></div>';
    s.parentNode.insertBefore(b,s.nextSibling);
  }
  var _vH=window.vHome;
  if(typeof _vH==='function') window.vHome=function(){ var r=_vH.apply(this,arguments); try{card()}catch(e){} return r; };
  try{ card(); }catch(e){}
})();

/* one-time notice for the new assistant, then a refresh hint if an update is waiting */
(function(){
  var V='29nov-ask';
  try{
    if(localStorage.getItem('mal_ask')===V) return;
    if(!localStorage.getItem('mal_upd')){ localStorage.setItem('mal_ask',V); return; }
    function show(){
      if(localStorage.getItem('mal_ask')===V||document.querySelector('.upd')) return;
      var d=document.createElement('div');d.className='upd';
      d.innerHTML='<div class="upd-c"><div class="upd-t">✨ جديد: اسألِ المحراب</div><div class="upd-s">مساعد يجيبك عن أسئلة التجويد والدين، من كتب التجويد المعتمدة.</div><button type="button">جرّبه الآن</button><button type="button" class="upd-x" style="margin-top:8px;background:none;border:1px solid var(--border);color:var(--ink)">لاحقاً</button></div>';
      var bs=d.querySelectorAll('button');
      bs[0].onclick=function(){localStorage.setItem('mal_ask',V);d.remove();try{window.openAsk()}catch(e){}};
      bs[1].onclick=function(){localStorage.setItem('mal_ask',V);d.remove();};
      document.body.appendChild(d);
    }
    setTimeout(show,1200);
  }catch(e){}
})();
(function(){
  if(!('serviceWorker' in navigator)) return;
  var KEY='mal_updbar';
  var shown=false, ver='1';
  function hide(){ var b=document.getElementById('updhint'); if(b) b.remove(); }
  function remember(){ try{ localStorage.setItem(KEY,ver); }catch(e){} }
  function seen(){ try{ return localStorage.getItem(KEY)===ver; }catch(e){ return false; } }
  function readVer(w){
    if(!w||!w.scriptURL) return Promise.resolve('1');
    return fetch(w.scriptURL,{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){
      var m=t.match(/CACHE\s*=\s*'([^']+)'/); return m?m[1]:'1';
    }).catch(function(){ return '1'; });
  }
  function banner(){
    if(shown||document.getElementById('updhint')||seen()) return; shown=true;
    var b=document.createElement('div'); b.id='updhint';
    b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:95;background:#143229;border:1px solid #c9a227;color:#f4ecd0;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:10px;font-size:15px;box-shadow:0 8px 24px rgba(0,0,0,.4)';
    b.innerHTML='<span style="flex:1">يوجد تحديث جديد، حدّث الصفحة لرؤيته</span>'
      +'<button type="button" style="border:0;border-radius:12px;padding:8px 16px;background:linear-gradient(135deg,#f0d27a,#c9a227);color:#1b1305;font:inherit;cursor:pointer">تحديث</button>'
      +'<button type="button" id="updX" aria-label="إغلاق" style="border:0;background:none;color:#b3ad97;font:inherit;font-size:20px;line-height:1;padding:4px 2px;cursor:pointer">✕</button>';
    var go=b.querySelector('button');
    go.onclick=function(){ remember(); hide(); try{ location.reload(); }catch(e){} };
    b.querySelector('#updX').onclick=function(){ remember(); hide(); };
    document.body.appendChild(b);
  }
  /* التحديث اشتغل: الشريط يختفي لوحده من غير أي ضغط */
  function applied(){ hide(); if(ver&&ver!=='1') remember(); }
  try{ navigator.serviceWorker.addEventListener('controllerchange', applied); }catch(e){}
  function watch(w){ if(!w) return; w.addEventListener('statechange',function(){
    if(w.state==='installed'&&navigator.serviceWorker.controller) readVer(w).then(function(v){ ver=v; setTimeout(banner,1200); });
  }); }
  navigator.serviceWorker.getRegistration().then(function(r){
    if(!r) return;
    if(r.waiting){ readVer(r.waiting).then(function(v){ ver=v; setTimeout(banner,1500); }); }
    else if(r.installing){ watch(r.installing); }
    r.addEventListener('updatefound',function(){ watch(r.installing); });
    /* لو العامل الجديد قام بالدور بينما الشريط ظاهر */
    var poll=setInterval(function(){
      if(!document.getElementById('updhint')){ clearInterval(poll); return; }
      if(!r.waiting && navigator.serviceWorker.controller){ clearInterval(poll); applied(); }
    },4000);
  }).catch(function(){});
})();
/* keep floating buttons out of the assistant screen */
(function(){var s=document.createElement('style');s.textContent='body:has(#askov) #installBtn,body:has(#askov) .support-fab{display:none!important}';document.head.appendChild(s);})();
/* adhkar: remove repeated entries (same text twice in one tab) */
(function(){
  try{
    if(typeof ADHKAR==='undefined') return;
    var mo=ADHKAR.morning||[];
    var a=mo.findIndex(function(x){return x.n===10&&/^عشر مرات، أو مرة/.test(x.src||'')&&x.t&&x.t.indexOf('لاَ إِلَهَ إِلاَّ اللَّهُ')===0});
    var b=mo.findIndex(function(x){return x.n===100&&/مائة مرة إذا أصبح/.test(x.src||'')});
    if(a>-1&&b>-1){ mo[a].src='عشر مرات، ومن قالها مائة مرة في اليوم كانت له عدل عشر رقاب (البخاري ومسلم)'; mo.splice(b,1); }
    var pr=ADHKAR.prayer||[];
    var c=pr.findIndex(function(x){return x.n===1&&x.src==='رواه مسلم'&&x.t&&x.t.indexOf('لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ')>-1&&x.t.indexOf('لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ')===0});
    if(c>-1) pr.splice(c,1);
  }catch(e){}
})();
/* reciter fix: old audio could keep running and move on by itself after switching reciter or stopping */
(function(){
  var gen=0;
  window.stopPlayer=function(){
    gen++;
    if(player){
      var au=player.audio; au.onended=null; au.onerror=null;
      try{ au.pause(); }catch(e){}
      try{ au.removeAttribute('src'); au.load(); }catch(e){}
      player=null;
    }
    document.querySelectorAll('.aya.playing').forEach(function(e){e.classList.remove('playing')});
    var pb=$('#playbar'); if(pb) pb.style.display='none';
    var pbt=$('#pgbar #pbtn'); if(pbt) pbt.textContent='▶';
    var pin=$('#pgbar #pinfo'); if(pin) pin.textContent='تشغيل الصفحة من أولها';
  };
  window.playSurah=function(s,a){
    window.stopPlayer();
    var my=gen, total=QURAN[s-1].a.length;
    var audio=new Audio(); audio.preload='auto';
    player={audio:audio,s:s,a:a}; saveLastRead(s,a);
    var pb=$('#playbar'); if(pb){pb.style.display='flex';}
    var pinfo=$('#pinfo'), errs=0, pre=null;
    function alive(){ return my===gen && player && player.audio===audio; }
    function playAya(s2,a2){
      if(!alive()) return;
      player.s=s2; player.a=a2; saveLastRead(s2,a2);
      audio.src=ayahURL(s2,a2);
      var pr=audio.play(); if(pr&&pr.catch) pr.catch(function(){});
      document.querySelectorAll('.aya.playing').forEach(function(e){e.classList.remove('playing')});
      var el=document.querySelector('.aya[data-s="'+s2+'"][data-a="'+a2+'"]')||document.querySelector('.aya[data-a="'+a2+'"]');
      if(!el&&document.querySelector('.mp')){ vPage(pageOf(s2,a2),null,true); el=document.querySelector('.aya[data-s="'+s2+'"][data-a="'+a2+'"]'); var b=$('#pbtn'); if(b) b.textContent='⏸'; }
      if(el){ el.classList.add('playing'); if(!document.querySelector('.mp')) el.scrollIntoView({block:'center',behavior:'smooth'}); }
      if(pinfo) pinfo.textContent=QURAN[s2-1].n+' · الآية '+AR_NUM(a2)+' من '+AR_NUM(total);
      if(a2<total){ try{ pre=new Audio(); pre.preload='auto'; pre.src=ayahURL(s2,a2+1); }catch(e){} }
    }
    audio.onended=function(){
      if(!alive()) return; errs=0;
      if(player.a<total) playAya(s,player.a+1); else window.stopPlayer();
    };
    audio.onerror=function(){
      if(!alive()) return;
      errs++;
      if(errs>3){ window.stopPlayer(); return; }
      var cur=player.a;
      setTimeout(function(){ if(!alive()) return; if(errs===1) playAya(s,cur); else if(cur<total) playAya(s,cur+1); else window.stopPlayer(); },800);
    };
    playAya(s,a);
  };
})();

/* ===== PROTOTYPE: offline audio downloads + auto-advance + in-app support form ===== */
(function(){
  var CN='mal-audio', WORKER='https://mehrab-ask.hamodedarwish86.workers.dev';
  var EVERY={'ar.minshawi':'Minshawy_Murattal_128kbps','ar.husary':'Husary_128kbps','ar.alafasy':'Alafasy_128kbps','ar.mahermuaiqly':'MaherAlMuaiqly128kbps'};
  var FULLMB={'ar.minshawi':1600,'ar.husary':2400,'ar.alafasy':1700,'ar.mahermuaiqly':600};
  function p3(n){return ('00'+n).slice(-3)}
  function keyOf(rec,s,a){return 'https://cdn.islamic.network/quran/audio/128/'+rec+'/'+globalAyah(s,a)+'.mp3'}
  function srcOf(rec,s,a){return 'https://everyayah.com/data/'+EVERY[rec]+'/'+p3(s)+p3(a)+'.mp3'}
  var hasCache='caches' in window;
  function cmatch(u){ return hasCache? caches.open(CN).then(function(c){return c.match(u)}).catch(function(){return null}) : Promise.resolve(null); }
  var blobs=[];
  function blobURL(u){ return cmatch(u).then(function(r){ if(!r) return null; return r.blob().then(function(b){ var x=URL.createObjectURL(b); blobs.push(x); if(blobs.length>6) URL.revokeObjectURL(blobs.shift()); return x; }); }); }

  /* ---------- player with offline lookup + continues to the next surah/page ---------- */
  window.playSurah=function(s,a){
    window.stopPlayer();
    var my=(window.__gen=(window.__gen||0)+1);
    var audio=new Audio(); audio.preload='auto';
    player={audio:audio,s:s,a:a}; saveLastRead(s,a);
    var pb=$('#playbar'); if(pb) pb.style.display='flex';
    var errs=0;
    function alive(){ return player&&player.audio===audio&&window.__gen===my; }
    function total(x){return QURAN[x-1].a.length}
    function playAya(s2,a2){
      if(!alive()) return;
      player.s=s2; player.a=a2; saveLastRead(s2,a2);
      var u=ayahURL(s2,a2);
      blobURL(u).then(function(b){
        if(!alive()||player.s!==s2||player.a!==a2) return;
        audio.src=b||u; var pr=audio.play(); if(pr&&pr.catch) pr.catch(function(){});
      });
      document.querySelectorAll('.aya.playing').forEach(function(e){e.classList.remove('playing')});
      var el=document.querySelector('.aya[data-s="'+s2+'"][data-a="'+a2+'"]');
      if(!el&&document.querySelector('.mp')){ vPage(pageOf(s2,a2),null,true); el=document.querySelector('.aya[data-s="'+s2+'"][data-a="'+a2+'"]'); var bt=$('#pbtn'); if(bt) bt.textContent='⏸'; }
      if(el){ el.classList.add('playing'); if(!document.querySelector('.mp')) el.scrollIntoView({block:'center',behavior:'smooth'}); }
      var pinfo=$('#pinfo'); if(pinfo) pinfo.textContent=QURAN[s2-1].n+' · الآية '+AR_NUM(a2)+' من '+AR_NUM(total(s2));
    }
    audio.onended=function(){
      if(!alive()) return; errs=0;
      var cs=player.s, ca=player.a;
      if(ca<total(cs)) playAya(cs,ca+1);
      else if(document.querySelector('.mp')&&cs<114) playAya(cs+1,1);   /* page mode: go on to the next surah/page */
      else window.stopPlayer();
    };
    audio.onerror=function(){
      if(!alive()) return; errs++;
      if(errs>3){ window.stopPlayer(); return; }
      var cs=player.s, ca=player.a;
      setTimeout(function(){ if(!alive()) return; if(errs===1) playAya(cs,ca); else if(ca<total(cs)) playAya(cs,ca+1); else window.stopPlayer(); },800);
    };
    playAya(s,a);
  };

  /* matn <audio> elements: use the stored copy when there is one */
  function fixAudios(){
    if(!hasCache) return;
    document.querySelectorAll('audio[src]').forEach(function(a){
      var u=a.getAttribute('src'); if(!/^https:\/\/archive\.org\//.test(u)||a.dataset.off) return;
      a.dataset.off='1';
      blobURL(u).then(function(b){ if(b&&a.isConnected){ a.dataset.off='2'; a.src=b; } });
    });
  }

  /* ---------- downloader ---------- */
  var job=null;
  function mb(n){ return n>=1024? (n/1024).toFixed(1)+' جيجا':(n<1?'أقل من ١ ميجا':Math.round(n)+' ميجا'); }
  function listAyahs(kind,v){
    var out=[];
    if(kind==='surah'){ for(var a=1;a<=QURAN[v-1].a.length;a++) out.push([v,a]); }
    else { var st=JUZ_START[v-1], en=JUZ_START[v]||[115,1];
      for(var s=st[0];s<=114&&s<=en[0];s++){ var from=(s===st[0])?st[1]:1, to=QURAN[s-1].a.length;
        for(var a2=from;a2<=to;a2++){ if(s===en[0]&&a2>=en[1]) break; out.push([s,a2]); } } }
    return out;
  }
  var CH=null;
  function charsOf(list){ var n=0; list.forEach(function(x){ n+=String(QURAN[x[0]-1].a[x[1]-1]).length; }); return n; }
  function totalChars(){ if(CH===null){ CH=0; for(var s=1;s<=114;s++) CH+=charsOf(listAyahs('surah',s)); } return CH; }
  function estMB(rec,list){ return FULLMB[rec]*charsOf(list)/totalChars(); }
  function matnList(book){
    var out=[];
    if(book==='tuhfa'){ out.push(TUHFA_FULL); (CONTENT.tuhfa_lessons||[]).forEach(function(L){ if(L.audio) out.push(/^http/.test(L.audio)?L.audio:arcURL('20230827_20230827_1808',L.audio)); }); }
    else { out.push(arcURL(JAZ_ITEM,'000  1  متن الجزرية بصوت الشيخ سعد الغامدي.mp3')); (CONTENT.jaz_chapters||[]).forEach(function(C){ if(C.audio) out.push(arcURL(JAZ_ITEM,C.audio)); if(C.audio2) out.push(arcURL(JAZ_ITEM,C.audio2)); }); }
    return out.filter(function(x,i){return out.indexOf(x)===i});
  }
  function countCached(keys){
    if(!hasCache) return Promise.resolve(0);
    return caches.open(CN).then(function(c){ return c.keys(); }).then(function(rs){ var set={}; rs.forEach(function(r){set[r.url]=1}); return keys.filter(function(k){return set[k]}).length; }).catch(function(){return 0});
  }
  function runJob(items,ui){ /* items: [{key,src}] */
    if(job) return;
    job={stop:false,done:0,fail:0,total:items.length};
    try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
    var i=0, cache;
    caches.open(CN).then(function(c){ cache=c; return c.keys(); }).then(function(rs){
      var have={}; rs.forEach(function(r){have[r.url]=1});
      var todo=items.filter(function(x){ if(have[x.key]){ job.done++; return false; } return true; });
      var running=0;
      return new Promise(function(res){
        function next(){
          if(job.stop||job.fail>5){ if(!running) res(); return; }
          if(i>=todo.length){ if(!running) res(); return; }
          var it=todo[i++]; running++;
          fetch(it.src).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){
            if(b.size<1500) throw 0;
            return cache.put(it.key,new Response(b,{headers:{'content-type':'audio/mpeg'}}));
          }).then(function(){ job.done++; },function(e){ job.fail++; job.err=(e&&e.name==='QuotaExceededError')?'quota':''; })
          .then(function(){ running--; ui(); next(); });
          if(running<3) next();
        }
        ui(); next();
      });
    }).then(function(){ var j=job; job=null; ui(j); },function(){ var j=job; if(j) j.fail=j.total; job=null; ui(j); });
  }
  function delKeys(keys,ui){ if(!hasCache) return; caches.open(CN).then(function(c){ return Promise.all(keys.map(function(k){return c.delete(k)})); }).then(function(){ ui(); }); }

  /* ---------- panel ---------- */
  var st=document.createElement('style');
  st.textContent='.dlov{position:fixed;inset:0;z-index:9000;background:var(--bg,#0d2b22);color:#f3ead2;overflow:auto;direction:rtl;font-family:inherit;padding:0 0 40px}'
   +'.dlh{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid rgba(212,175,55,.3);position:sticky;top:0;background:var(--bg,#0d2b22);z-index:2}.dlh b{font-size:18px;color:var(--gold2,#e8c766)}.dlh button{background:none;border:0;color:#f3ead2;font-size:28px;line-height:1}'
   +'.dlc{margin:14px 14px 0;padding:14px;border:1px solid rgba(212,175,55,.35);border-radius:14px;background:rgba(255,255,255,.04)}.dlc h4{margin:0 0 8px;color:var(--gold2,#e8c766);font-size:15px}'
   +'.dlc select{width:100%;padding:9px;border-radius:10px;background:#0a2019;color:#f3ead2;border:1px solid rgba(212,175,55,.4);margin:4px 0;font-family:inherit;font-size:15px}'
   +'.dlrow{display:flex;gap:8px;margin-top:8px}.dlrow button{flex:1;padding:10px;border-radius:10px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.15);color:#f3ead2;font-family:inherit;font-size:14px}.dlrow button.pri{background:linear-gradient(#e8c766,#c9a227);color:#10261d;font-weight:700}.dlrow button:disabled{opacity:.4}'
   +'.dlbar{height:8px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:8px}.dlbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2f9e6b,#e8c766);transition:width .2s}'
   +'.dlst{font-size:13px;color:#cfe3d9;margin-top:6px;line-height:1.6}.dlnote{margin:14px;font-size:12px;color:#cfe3d9;line-height:1.7}'
   +'.dlchips{display:flex;flex-wrap:wrap;gap:6px}.dlchips button{padding:7px 12px;border-radius:18px;border:1px solid rgba(212,175,55,.4);background:none;color:#f3ead2;font-family:inherit;font-size:14px}.dlchips button.on{background:rgba(212,175,55,.3);border-color:#e8c766}'
   +'.dlbtn{display:inline-flex;align-items:center;gap:6px;margin:8px 0;padding:8px 14px;border-radius:20px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.12);color:var(--gold2,#e8c766);font-family:inherit;font-size:13px}'
   +'.supov{position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;direction:rtl}.supb{width:100%;max-width:520px;background:#0d2b22;border-top:2px solid #c9a227;border-radius:18px 18px 0 0;padding:16px;color:#f3ead2}'
   +'.supb textarea{width:100%;min-height:110px;box-sizing:border-box;background:#0a2019;color:#f3ead2;border:1px solid rgba(212,175,55,.4);border-radius:10px;padding:10px;font-family:inherit;font-size:15px}.supb h3{margin:0 0 8px;color:#e8c766}.supok{padding:18px 6px;text-align:center;line-height:2;font-size:16px}';
  document.head.appendChild(st);

  var S={rec:null,kind:'surah',v:1,book:null};
  function closeDl(){ var o=document.getElementById('dlov'); if(o) o.remove(); document.body.style.overflow=''; }
  window.openDownloads=function(focusMatn){
    if(document.getElementById('dlov')) return;
    if(!hasCache){ showToast('المتصفح لا يدعم التحميل للاستخدام بدون نت'); return; }
    S.rec=S.rec||reciter;
    var f=(typeof curPage!=='undefined'&&document.querySelector('.mp'))?pageAyahs(curPage)[0]:[1,1];
    S.v=S.kind==='surah'?f[0]:juzOf(f[0],f[1]);
    var o=document.createElement('div'); o.className='dlov'; o.id='dlov';
    o.innerHTML='<div class="dlh"><b>التحميل للاستخدام بدون نت</b><button aria-label="إغلاق" id="dlx">×</button></div>'
     +'<div class="dlc"><h4>القرآن بصوت القارئ</h4><div class="dlchips" id="dlrec"></div>'
     +'<div class="dlchips" style="margin-top:10px" id="dlkind"><button data-k="surah">سورة</button><button data-k="juz">جزء</button></div>'
     +'<select id="dlsel"></select><div class="dlst" id="dlinfo"></div><div class="dlbar"><i id="dlfill"></i></div>'
     +'<div class="dlrow"><button class="pri" id="dlgo">تحميل</button><button id="dlstop" style="display:none">إيقاف</button><button id="dldel">حذف</button></div></div>'
     +'<div class="dlc" id="dlmatn"><h4>المتون بصوت الشيخ سعد الغامدي</h4></div>'
     +'<div class="dlnote" id="dlnote"></div>';
    document.body.appendChild(o); document.body.style.overflow='hidden';
    o.querySelector('#dlx').onclick=closeDl;
    var recBox=o.querySelector('#dlrec');
    RECITERS.forEach(function(r){ var b=document.createElement('button'); b.textContent=r.name; b.dataset.r=r.id; b.onclick=function(){S.rec=r.id; refresh();}; recBox.appendChild(b); });
    o.querySelectorAll('#dlkind button').forEach(function(b){ b.onclick=function(){ S.kind=b.dataset.k; S.v=1; fillSel(); refresh(); }; });
    var sel=o.querySelector('#dlsel'); sel.onchange=function(){S.v=+sel.value; refresh();};
    function fillSel(){ sel.innerHTML=''; var n=S.kind==='surah'?114:30; for(var i=1;i<=n;i++){ var op=document.createElement('option'); op.value=i; op.textContent=S.kind==='surah'?(i+' - '+QURAN[i-1].n):('الجزء '+AR_NUM(i)); sel.appendChild(op);} sel.value=S.v; }
    fillSel();
    function curItems(){ return listAyahs(S.kind,S.v).map(function(x){return {key:keyOf(S.rec,x[0],x[1]),src:srcOf(S.rec,x[0],x[1])}}); }
    function refresh(){
      o.querySelectorAll('#dlrec button').forEach(function(b){b.classList.toggle('on',b.dataset.r===S.rec)});
      o.querySelectorAll('#dlkind button').forEach(function(b){b.classList.toggle('on',b.dataset.k===S.kind)});
      sel.value=S.v;
      var items=curItems(), list=listAyahs(S.kind,S.v), keys=items.map(function(x){return x.key});
      var jb=job, busy=!!jb;
      countCached(keys).then(function(n){
        if(!o.isConnected) return; var fill=o.querySelector('#dlfill'); if(!fill) return;
        var info=o.querySelector('#dlinfo');
        var pct=busy? (jb.done/jb.total*100) : (n/keys.length*100); fill.style.width=pct+'%';
        info.textContent=busy? ('جارٍ التحميل: '+AR_NUM(jb.done)+' من '+AR_NUM(jb.total)+' آية') :
          (n===keys.length? '✓ محمّل بالكامل على جهازك' : (n? ('محمّل '+AR_NUM(n)+' من '+AR_NUM(keys.length)+' آية، ') : '')+'الحجم المتوقع حوالي '+mb(estMB(S.rec,list))+' ('+AR_NUM(keys.length)+' آية)');
        o.querySelector('#dlgo').disabled=busy||n===keys.length; o.querySelector('#dlgo').textContent=n&&n<keys.length?'أكمل التحميل':'تحميل';
        o.querySelector('#dlstop').style.display=busy?'':'none'; o.querySelector('#dldel').disabled=busy||!n;
      });
    }
    o.querySelector('#dlgo').onclick=function(){ runJob(curItems(),function(j){ refresh(); matnRender(); if(j&&j.fail>5) o.querySelector('#dlinfo').textContent=j.err==='quota'?'المساحة على جهازك لا تكفي':'تعذّر التحميل، تأكد من النت وحاول مرة أخرى'; }); };
    o.querySelector('#dlstop').onclick=function(){ if(job) job.stop=true; };
    o.querySelector('#dldel').onclick=function(){ delKeys(curItems().map(function(x){return x.key}),refresh); };
    function matnRender(){
      var box=o.querySelector('#dlmatn'); if(!box||!o.isConnected) return;
      var books=[['tuhfa','تحفة الأطفال','حوالي ٨ ميجا'],['jaz','المقدمة الجزرية','حوالي ١١٠ ميجا']];
      box.innerHTML='<h4>المتون بصوت الشيخ سعد الغامدي</h4>';
      books.forEach(function(bk){
        var keys=matnList(bk[0]), row=document.createElement('div'); row.style.marginTop='10px';
        row.innerHTML='<div class="dlst" style="font-size:15px;color:#f3ead2">'+bk[1]+' ('+bk[2]+')</div><div class="dlbar"><i></i></div><div class="dlst"></div><div class="dlrow"><button class="pri">تحميل</button><button>حذف</button></div>';
        box.appendChild(row);
        var fill=row.querySelector('i'), txt=row.querySelectorAll('.dlst')[1], bs=row.querySelectorAll('button');
        var jb=job, busy=!!jb;
        countCached(keys).then(function(n){
          fill.style.width=(busy&&S.book===bk[0]?jb.done/jb.total*100:n/keys.length*100)+'%';
          txt.textContent=busy&&S.book===bk[0]?('جارٍ التحميل '+AR_NUM(jb.done)+' من '+AR_NUM(jb.total)):(n===keys.length?'✓ محمّل على جهازك':(n?AR_NUM(n)+' من '+AR_NUM(keys.length)+' ملف':''));
          bs[0].disabled=busy||n===keys.length; bs[1].disabled=busy||!n;
        });
        bs[0].onclick=function(){ S.book=bk[0]; runJob(keys.map(function(k){return {key:k,src:k}}),function(){ matnRender(); refresh(); }); };
        bs[1].onclick=function(){ delKeys(keys,matnRender); };
      });
    }
    matnRender(); refresh();
    var note=o.querySelector('#dlnote');
    var fillNote=function(){ if(navigator.storage&&navigator.storage.estimate) navigator.storage.estimate().then(function(e){ if(note) note.innerHTML='المساحة المستخدمة في التطبيق: '+mb((e.usage||0)/1048576)+'<br>'+base; }); else note.innerHTML=base; };
    var base='الملفات تُحفظ على جهازك فقط وتعمل بدون نت، ويمكنك حذفها في أي وقت. صوت القرّاء من everyayah.com ومشروع Islamic Network، وصوت المتون من archive.org.';
    fillNote(); if(focusMatn) setTimeout(function(){ var m=o.querySelector('#dlmatn'); if(m) m.scrollIntoView(); },50);
  };

  /* entry buttons */
  function addButtons(){
    var rb=document.querySelector('.reciter-bar');
    if(rb&&!rb.querySelector('.dlbtn')){ var b=document.createElement('button'); b.className='dlbtn'; b.textContent='⬇ تحميل بدون نت'; b.onclick=function(){window.openDownloads()}; rb.appendChild(b); }
    document.querySelectorAll('.audio-box').forEach(function(ab){ if(ab.querySelector('.dlbtn')) return; var b=document.createElement('button'); b.className='dlbtn'; b.textContent='⬇ تحميل المتن بدون نت'; b.onclick=function(){window.openDownloads(true)}; ab.appendChild(b); });
  }
  var obs=new MutationObserver(function(){ addButtons(); fixAudios(); });
  obs.observe(document.getElementById('app'),{childList:true,subtree:true}); addButtons(); fixAudios();

  /* ---------- support form ---------- */
  function openSupport(){
    if(document.getElementById('supov')) return;
    var o=document.createElement('div'); o.className='supov'; o.id='supov';
    o.innerHTML='<div class="supb"><h3>الدعم الفني</h3><div class="dlchips" id="supt" style="margin-bottom:8px"><button data-t="problem" class="on">مشكلة</button><button data-t="idea">اقتراح</button><button data-t="other">أخرى</button></div>'
     +'<textarea id="supm" maxlength="1000" placeholder="اكتب مشكلتك أو طلبك هنا"></textarea>'
     +'<div class="dlst" id="supe"></div><div class="dlrow"><button class="pri" id="sups">إرسال</button><button id="supc">إلغاء</button></div></div>';
    document.body.appendChild(o);
    var t='problem';
    o.querySelectorAll('#supt button').forEach(function(b){ b.onclick=function(){ t=b.dataset.t; o.querySelectorAll('#supt button').forEach(function(x){x.classList.toggle('on',x===b)}); }; });
    o.onclick=function(e){ if(e.target===o) o.remove(); };
    o.querySelector('#supc').onclick=function(){ o.remove(); };
    o.querySelector('#sups').onclick=function(){
      var m=o.querySelector('#supm').value.trim(), er=o.querySelector('#supe');
      if(m.length<3){ er.textContent='اكتب رسالتك أولاً'; return; }
      var btn=o.querySelector('#sups'); btn.disabled=true; er.textContent='جارٍ الإرسال...';
      fetch(WORKER+'/support',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({m:m,t:t,p:location.hash.slice(0,50)})})
       .then(function(r){ if(r.status===429) throw 'limit'; if(!r.ok) throw 0; return r.json(); })
       .then(function(){ o.querySelector('.supb').innerHTML='<div class="supok">جزاكم الله خيراً، سيتم عرض طلبكم 🤍</div><div class="dlrow"><button id="supx">إغلاق</button></div>'; o.querySelector('#supx').onclick=function(){o.remove()}; },
        function(e){ btn.disabled=false; er.textContent=e==='limit'?'وصلت للحد اليومي من الرسائل، حاول غداً بإذن الله':'تعذّر الإرسال، تأكد من النت وحاول مرة أخرى'; });
    };
  }
  var fab=document.getElementById('supportFab');
  if(fab){ fab.removeAttribute('target'); fab.addEventListener('click',function(e){ e.preventDefault(); openSupport(); }); }
})();

/* ===== v42 fixes: support button never covers text, centre tab only gold when active, audio time hidden until loaded, no empty "soon" cards ===== */
(function(){
  var st=document.createElement('style');
  st.textContent='.slot{display:none!important}'
   +'nav.bottom a.mid:not(.active) .ico{background:linear-gradient(145deg,#1d4a3a,#12332a)!important;box-shadow:0 6px 18px rgba(0,0,0,.5),0 0 0 4px #08140f,inset 0 0 0 1.5px rgba(212,175,55,.55)!important}'
   +'nav.bottom a.mid:not(.active) .ico svg{stroke:var(--gold2)!important}'
   +'nav.bottom a.mid:not(.active){color:var(--ink-dim,#a9c4b8)!important}'
   +'nav.bottom a.mid.active{color:var(--gold2)!important}'
   +'body.nofab .support-fab,body.nofab #installBtn{display:none!important}'
   +'audio.nometa::-webkit-media-controls-current-time-display,audio.nometa::-webkit-media-controls-time-remaining-display{display:none!important}';
  document.head.appendChild(st);
  /* support button only on the browse pages (home, lists, mushaf index) */
  function fabRoute(){
    var h=(location.hash||'').replace(/^#\/?/,'').split('?')[0];
    var show=(h===''||h==='tuhfa'||h==='jaz'||h==='mushaf');
    document.body.classList.toggle('nofab',!show);
  }
  window.addEventListener('hashchange',fabRoute); fabRoute();
  /* audio: load the length early and hide 0:00 until it is known */
  function prep(a){
    if(a.dataset.mp) return; a.dataset.mp='1';
    if(a.getAttribute('preload')==='none') a.setAttribute('preload','metadata');
    if(!(a.readyState>=1)) a.classList.add('nometa');
    a.addEventListener('loadedmetadata',function(){a.classList.remove('nometa')});
    a.addEventListener('emptied',function(){ if(!(a.readyState>=1)) a.classList.add('nometa'); });
  }
  function scan(){ document.querySelectorAll('audio').forEach(prep); }
  new MutationObserver(scan).observe(document.getElementById('app'),{childList:true,subtree:true}); scan();
})();

/* ---- 30 Nov QA fixes: audio indicator, bottom clearance, footer contrast ---- */
(function(){
  var st=document.createElement('style');
  st.textContent=
   'body{padding-bottom:calc(210px + env(safe-area-inset-bottom,0px))!important}'+
   'body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:calc(96px + env(safe-area-inset-bottom,0px));background:linear-gradient(to top,var(--bg) 18%,rgba(7,17,15,0));pointer-events:none;z-index:40}'+
   'footer{color:#c4bfa8!important;font-size:14.5px}footer .src{color:#cfc9b0!important}footer .credit{color:#e0d9bd!important;opacity:1!important}'+
   '.play-bar .pcol{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}'+
   '.play-bar .pmeta{display:flex;align-items:center;gap:8px;direction:ltr}'+
   '.play-bar .pprog{flex:1;height:6px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}'+
   '.play-bar .pprog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c9a227,#e9cf7a);transition:width .25s linear}'+
   '.play-bar .ptime{font-size:12px;color:var(--ink-dim);min-width:84px;text-align:center;direction:rtl;font-family:system-ui,sans-serif}'+
   '.play-bar{z-index:45!important}.play-bar.is-playing{border-color:var(--gold)}';
  document.head.appendChild(st);
  function fmt(t){ if(!isFinite(t)||t<0) t=0; t=Math.floor(t); return AR_NUM(String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')); }
  function sync(){
    var bars=document.querySelectorAll('.play-bar'); if(!bars.length) return;
    var pl=null; try{ pl=player; }catch(e){}
    bars.forEach(function(bar){
      var info=bar.querySelector('.pinfo'), btn=bar.querySelector('button#pbtn');
      if(info && !bar.querySelector('.pcol')){
        var col=document.createElement('div'); col.className='pcol';
        info.parentNode.insertBefore(col,info); col.appendChild(info);
        var m=document.createElement('div'); m.className='pmeta';
        m.innerHTML='<div class="pprog"><i></i></div><span class="ptime">'+fmt(0)+' / '+fmt(0)+'</span>';
        col.appendChild(m);
      }
      var bar_i=bar.querySelector('.pprog i'), tm=bar.querySelector('.ptime');
      if(pl && pl.audio && pl.audio.src){
        var a=pl.audio, d=a.duration, c=a.currentTime||0;
        bar.classList.add('is-playing');
        if(btn){ btn.textContent='⏹'; btn.setAttribute('aria-label','إيقاف'); }
        if(info){ try{ info.textContent=QURAN[pl.s-1].n+' · الآية '+AR_NUM(pl.a)+' من '+AR_NUM(QURAN[pl.s-1].a.length)+(a.paused&&!a.ended?' (جارٍ التحميل…)':''); }catch(e){} }
        if(bar_i) bar_i.style.width=(isFinite(d)&&d>0?Math.min(100,c/d*100):0)+'%';
        if(tm) tm.textContent=fmt(c)+' / '+fmt(isFinite(d)?d:0);
      } else {
        bar.classList.remove('is-playing');
        if(btn){ btn.textContent='▶'; btn.setAttribute('aria-label','تشغيل'); }
        if(info) info.textContent=(bar.id==='pgbar')?'تشغيل الصفحة من أولها':'تشغيل السورة من البداية';
        if(bar_i) bar_i.style.width='0%';
        if(tm) tm.textContent=fmt(0)+' / '+fmt(0);
      }
    });
  }
  setInterval(sync,250); sync();
})();

/* ===== مسابقة الذكر: بطاقة الرئيسية + إعلان الفائز ===== */
(function(){
  var EV_API='https://mehrab-event.hamodedarwish86.workers.dev';
  var board=null, fetchedAt=0;
  var st=document.createElement('style');
  st.textContent='.evcard{display:flex;align-items:center;gap:12px;margin:12px 0 4px;padding:14px 16px;border-radius:20px;border:1px solid var(--gold);background:linear-gradient(145deg,rgba(212,175,55,.16),rgba(8,30,24,.9));box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;color:var(--ink);text-decoration:none}'
  +'.evcard .evcup{width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(240,210,122,.55);display:flex;align-items:center;justify-content:center;flex:none;background:rgba(0,0,0,.2);font-size:22px}'
  +'.evcard .evt{flex:1;min-width:0}'
  +'.evcard .evn{font-size:17px;color:var(--gold2);line-height:1.6}'
  +'.evcard .evs{font-size:12.5px;color:var(--ink-faint,#9db8ac)}'
  +'.evcard .evw{font-family:"Aref Ruqaa",serif;font-size:22px;color:var(--gold2);line-height:1.7}'
  +'.evcard .evd{font-size:13px;color:var(--ink);margin-top:4px;line-height:1.8}'
  +'.evcard .chev{color:var(--gold2);font-size:20px}';
  document.head.appendChild(st);
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function left(ms){
    if(ms<=0)return'لحظات';
    var d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),m=Math.floor(ms%3600000/60000);
    var p=[];if(d)p.push(d===1?'يوم واحد':d===2?'يومين':d.toLocaleString('ar-EG')+' أيام');if(h)p.push(h.toLocaleString('ar-EG')+' ساعة');if(!d&&!h&&m)p.push(m.toLocaleString('ar-EG')+' دقيقة');
    return p.join(' و')||'لحظات';
  }
  function fetchBoard(force){
    var now=Date.now();
    if(!force&&now-fetchedAt<30000)return;
    fetchedAt=now;
    fetch(EV_API+'/board').then(function(r){return r.json();}).then(function(b){board=b;render();}).catch(function(){});
  }
  function render(){
    var old=document.getElementById('evcard');if(old)old.remove();
    if(!board)return;
    var s=document.getElementById('npstrip');if(!s)return;
    if(board.phase==='ended'&&(!board.winner||Date.now()>board.end+86400000))return;
    var d=document.createElement('a');d.className='evcard';d.id='evcard';d.href='./event/';
    if(board.phase==='ended'){
      d.innerHTML='<div class="evcup">🏆</div><div class="evt"><div class="evn">الفائز في مسابقة الذكر</div><div class="evw">'+esc(board.winner.name)+'</div><div class="evd">اللهم اجعله من أهل الذكر والقرآن، وبارك له في عمره ووقته ووالديه</div></div><span class="chev">‹</span>';
    }else if(board.phase==='live'){
      d.innerHTML='<div class="evcup">🏆</div><div class="evt"><div class="evn">مسابقة الذكر — وفي ذلك فليتنافس المتنافسون</div><div class="evs">سجّل اسمك ونافس على الأكثر ذكراً — تبقّى '+left(board.end-Date.now())+'</div></div><span class="chev">‹</span>';
    }else{
      d.innerHTML='<div class="evcup">🏆</div><div class="evt"><div class="evn">مسابقة الذكر — وفي ذلك فليتنافس المتنافسون</div><div class="evs">تبدأ خلال '+left(board.start-Date.now())+' — سجّل اسمك من الآن</div></div><span class="chev">‹</span>';
    }
    s.parentNode.insertBefore(d,s.nextSibling);
  }
  var _vH2=window.vHome;
  if(typeof _vH2==='function')window.vHome=function(){var r=_vH2.apply(this,arguments);try{render();fetchBoard();}catch(e){}return r;};
  try{fetchBoard();}catch(e){}
  setInterval(function(){if(document.getElementById('npstrip')){render();fetchBoard();}},60000);
  function goEvent(){ if(location.hash==='#/event') location.replace('./event/'); }
  window.addEventListener('hashchange',goEvent);
  goEvent();
})();
/* one-time notice for the dhikr competition */
(function(){
  var V='02dec-event';
  try{
    if(localStorage.getItem('mal_ev_note')===V)return;
    if(!localStorage.getItem('mal_upd')){localStorage.setItem('mal_ev_note',V);return;}
    function show(){
      if(localStorage.getItem('mal_ev_note')===V||document.querySelector('.upd'))return;
      var d=document.createElement('div');d.className='upd';
      d.innerHTML='<div class="upd-c"><div class="upd-t">🏆 مسابقة الذكر — وفي ذلك فليتنافس المتنافسون</div><div class="upd-s">ثلاثة أيام من الذكر والصلاة على النبي ﷺ: سجّل اسمك، وعدّ بزرّي العدّاد، وتابع ترتيبك مباشرة. والفائز يُعلَن هنا في الرئيسية.</div><button type="button">شارك الآن</button><button type="button" class="upd-x" style="margin-top:8px;background:none;border:1px solid var(--border);color:var(--ink)">لاحقاً</button></div>';
      var bs=d.querySelectorAll('button');
      bs[0].onclick=function(){localStorage.setItem('mal_ev_note',V);d.remove();location.href='./event/';};
      bs[1].onclick=function(){localStorage.setItem('mal_ev_note',V);d.remove();};
      document.body.appendChild(d);
    }
    setTimeout(show,1200);
  }catch(e){}
})();

// winner reward: custom app background (local only)
(function(){try{
  var d=localStorage.getItem('mal_bg'); if(!d) return;
  var st=document.createElement('style'); st.id='malBgStyle';
  st.textContent='html{background:#07110f!important}body{background:transparent!important}#malBg{position:fixed;inset:0;z-index:-1;background:linear-gradient(rgba(7,17,15,.74),rgba(7,17,15,.82)),url("'+d+'") center/cover no-repeat}';
  document.head.appendChild(st);
  var div=document.createElement('div'); div.id='malBg'; document.body.insertBefore(div,document.body.firstChild);
  var b=document.createElement('button');b.textContent='↩️ الخلفية الافتراضية';b.style.cssText='position:fixed;left:10px;bottom:92px;z-index:60;background:rgba(7,17,15,.85);color:#e8c766;border:1px solid rgba(201,162,39,.4);border-radius:14px;padding:5px 10px;font-size:12px;font-family:inherit';b.onclick=function(){localStorage.removeItem('mal_bg');location.reload();};document.body.appendChild(b);
}catch(e){}})();

/* one-time notice: winner prize */
(function(){
  var V='02dec-prize';
  try{
    if(localStorage.getItem('mal_ev_note2')===V)return;
    if(!localStorage.getItem('mal_upd')){localStorage.setItem('mal_ev_note2',V);return;}
    var tries=0;
    function show(){
      if(localStorage.getItem('mal_ev_note2')===V)return;
      if(document.querySelector('.upd')){if(++tries<40)setTimeout(show,3000);return;}
      var d=document.createElement('div');d.className='upd';
      d.innerHTML='<div class="upd-c"><div class="upd-t">🏆 جائزة مسابقة الذكر</div><div class="upd-s">بعد انتهاء المسابقة (السبت ٥ ديسمبر ٨:٠٦ ص بتوقيت القاهرة) يتسلّم الفائز شهادة تقدير باسمه من محراب العلم، ويُعلَن اسمه في الرئيسية يومًا واحدًا، ويفتح له اختيار صورة من معرضه كخلفية للتطبيق تُحفظ على جهازه فقط.</div><button type="button">شارك في المسابقة</button><button type="button" class="upd-x" style="margin-top:8px;background:none;border:1px solid var(--border);color:var(--ink)">حسنًا</button></div>';
      var bs=d.querySelectorAll('button');
      bs[0].onclick=function(){localStorage.setItem('mal_ev_note2',V);d.remove();location.href='./event/';};
      bs[1].onclick=function(){localStorage.setItem('mal_ev_note2',V);d.remove();};
      document.body.appendChild(d);
    }
    setTimeout(show,2500);
  }catch(e){}
})();

/* one-time notice: 3-second gap between presses in the competition */
(function(){
  var V='04dec-gap2';
  try{
    if(localStorage.getItem('mal_ev_note3')===V)return;
    if(!localStorage.getItem('mal_upd')){localStorage.setItem('mal_ev_note3',V);return;}
    var tries=0;
    function show(){
      if(localStorage.getItem('mal_ev_note3')===V)return;
      if(document.querySelector('.upd')){if(++tries<40)setTimeout(show,3000);return;}
      var d=document.createElement('div');d.className='upd';
      d.innerHTML='<div class="upd-c"><div class="upd-t">⏱️ تحديث المسابقة</div><div class="upd-s">لمنع الغش: بقى فيه ثانية ونص بين كل ضغطة وضغطة في المسابقة، والضغطة اللي بتيجي بسرعة أكتر بتتجاهل. النقاط الحالية زي ما هي.</div><button type="button">افتح المسابقة</button><button type="button" class="upd-x" style="margin-top:8px;background:none;border:1px solid var(--border);color:var(--ink)">حسنًا</button></div>';
      var bs=d.querySelectorAll('button');
      bs[0].onclick=function(){localStorage.setItem('mal_ev_note3',V);d.remove();location.href='./event/';};
      bs[1].onclick=function(){localStorage.setItem('mal_ev_note3',V);d.remove();};
      document.body.appendChild(d);
    }
    setTimeout(show,2500);
  }catch(e){}
})();
