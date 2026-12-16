/* Reciters library + full-screen surah player + qibla restyle. Data: mp3quran.net public API (trimmed copy in reciters.json). */
(function(){
  'use strict';
  var $=function(s,r){return (r||document).querySelector(s);};
  var DATA=null, LOADING=null;
  var st={q:'',f:'all',cur:null,mini:false,open:false,rep:false,shuf:false,speedI:0,sleep:0,sleepT:null,fav:[]};
  var SPEEDS=[1,1.25,1.5,2,0.75];
  try{ st.fav=JSON.parse(localStorage.getItem('mal_rfav')||'[]')||[]; }catch(e){ st.fav=[]; }
  /* one-voice guard: starting any recitation pauses every other playing media element (reader, library, mini player). Short UI sounds (takbeer) are exempt. */
  (function(){ var P=HTMLMediaElement.prototype, op=P.play, live=[];
    P.play=function(){ var me=this, src=String(me.currentSrc||me.src||'');
      if(src.indexOf('takbeer')<0){
        live=live.filter(function(e){ return e!==me && !e.ended; });
        live.forEach(function(e){ try{ if(!e.paused) e.pause(); }catch(_){} });
        live.push(me);
      }
      return op.apply(me,arguments); };
  })();
  var PH={};
  var au=new Audio(); au.preload='auto';
  function saveFav(){ try{localStorage.setItem('mal_rfav',JSON.stringify(st.fav));}catch(e){} }
  function esc2(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function load(){
    if(DATA) return Promise.resolve(DATA);
    if(!LOADING) LOADING=Promise.all([fetch('reciters.json?v=2').then(function(r){return r.json();}),fetch('photos.json?v=2').then(function(r){return r.json();}).catch(function(){return {};})]).then(function(a){PH=a[1]||{};DATA=a[0];return DATA;});
    return LOADING;
  }
  function byId(id){ for(var i=0;i<DATA.length;i++) if(DATA[i].i===id) return DATA[i]; return null; }
  function isFull(r){ return r.m.some(function(m){return !m.k;}); }
  function isHafs(r){ return r.m.some(function(m){return !m.k && m.t.indexOf('حفص')>-1;}); }
  function isFav(id){ return st.fav.indexOf(id)>-1; }
  function letter(n){ n=n.replace(/^(الشيخ|الدكتور|د\.)\s*/,'').trim(); return n.charAt(0)||'ق'; }
  function hue(id){ return id%3; }
  function av(r,cls){ if(PH[r.i]) return '<div class="rav ph '+(cls||'')+'" style="background-image:url(photos/'+r.i+'.webp?v=1)" role="img" aria-label="'+esc2(r.n)+'"></div>'; return '<div class="rav h'+hue(r.i)+' '+(cls||'')+'"><span class="rl">'+esc2(letter(r.n))+'</span></div>'; }
  function surahOK(m,s){ return !m.k || m.k.indexOf(s)>-1; }
  function sName(s){ try{return QURAN[s-1].n;}catch(e){return 'سورة '+s;} }
  function pad(n){ return String(n).padStart(3,'0'); }
  /* Some mp3quran files carry a wrong header length (e.g. Minshawi 1387 Fatiha says 29:37, real audio is 50 s). Detect an impossible bitrate and recompute from file size. */
  var DFIX={};
  function realDur(){
    var d=au.duration; if(!isFinite(d)||d<=0) return d;
    var u=au.src; if(!u) return d;
    var f=DFIX[u];
    if(f===undefined){
      DFIX[u]=null; 
      try{ fetch(u,{method:'HEAD'}).then(function(r){ var L=+r.headers.get('content-length'); if(L>0){ var kbps=L*8/au.duration/1000; if(kbps<24){ DFIX[u]=Math.max(1,(L-30000)*8/192000); try{ syncUI(); }catch(e){} } } }).catch(function(){}); }catch(e){}
      return d;
    }
    return f||d;
  }
  function urlOf(){ var c=st.cur, r=byId(c.rid), m=r.m[c.mi]; return m.s+pad(c.s)+'.mp3'; }
  function fmt(t){ if(!isFinite(t)||t<0) t=0; t=Math.floor(t); var h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60; return AR_NUM((h?h+':'+String(m).padStart(2,'0'):String(m).padStart(2,'0'))+':'+String(s).padStart(2,'0')); }

  /* ---------- styles ---------- */
  var css=document.createElement('style');
  css.textContent=[
  '.rsearch{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:0 14px;margin:6px 0 12px}',
  '.rsearch input{flex:1;background:none;border:none;color:var(--ink);font:inherit;font-size:17px;padding:13px 0;outline:none;min-width:0}',
  '.rsearch svg{width:20px;height:20px;stroke:var(--ink-dim);fill:none;stroke-width:2;flex:none}',
  '.rchips{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.rchips::-webkit-scrollbar{display:none}',
  '.rchip{flex:none;border:1px solid var(--border);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 18px;font:inherit;font-size:16px;cursor:pointer;white-space:nowrap}',
  '.rchip.on{background:linear-gradient(160deg,#e8c766,#c9a227);color:#10231e;border-color:transparent;font-weight:700}',
  '.rcount{font-size:13.5px;color:var(--ink-dim);margin:2px 2px 10px;line-height:1.7}',
  '.rrow{display:flex;align-items:center;gap:12px;background:linear-gradient(160deg,var(--card2),var(--card));border:1px solid var(--border);border-radius:20px;padding:10px 12px;margin-bottom:10px;cursor:pointer}',
  '.rrow:active{transform:scale(.99)}',
  '.rrow .rt{flex:1;min-width:0}.rrow .rt b{display:block;font-size:19px;color:var(--ink);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.rrow .rt small{display:block;font-size:13.5px;color:var(--ink-dim)}',
  '.rheart{flex:none;width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.05);border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;color:var(--ink-dim)}',
  '.rheart svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
  '.rheart.on{color:#e8c766}.rheart.on svg{fill:#e8c766}',
  '.rempty{text-align:center;color:var(--ink-dim);padding:30px 10px}',
  /* avatar */
  '.rav{position:relative;flex:none;width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid var(--gold);box-shadow:0 0 0 4px rgba(201,162,39,.12)}',
  '.rav.h0{background:radial-gradient(circle at 35% 30%,#2a6a52,#10352a)}.rav.h1{background:radial-gradient(circle at 35% 30%,#2f6a62,#0f3430)}.rav.h2{background:radial-gradient(circle at 35% 30%,#4a6a3a,#1a3320)}',
  '.rav.ph{background-size:cover;background-position:center top;background-color:#10352a}',
  '.rav::before,.rav::after{content:"";position:absolute;inset:-7px;border:1.5px solid rgba(201,162,39,.45);border-radius:6px;pointer-events:none}',
  '.rav::after{transform:rotate(45deg)}',
  '.rav .rl{font-family:"Aref Ruqaa","Amiri Quran",serif;color:var(--gold2);font-size:30px;line-height:1;margin-top:-4px}',
  '.rav.big{width:200px;height:200px;border-width:4px}.rav.big .rl{font-size:110px}.rav.big::before,.rav.big::after{inset:-26px;border-radius:14px;border-width:2px}',
  '.rav.sm{width:42px;height:42px;border-width:1.5px;box-shadow:none}.rav.sm::before,.rav.sm::after{display:none}.rav.sm .rl{font-size:22px}',
  /* player */
  '#rplay{position:fixed;inset:0;z-index:300;display:none;flex-direction:column;background:radial-gradient(120% 70% at 50% 0%,#18614a,#0b2a21 55%,#07110f);color:var(--ink);padding:max(14px,env(safe-area-inset-top)) 18px max(18px,env(safe-area-inset-bottom));overflow-y:auto}',
  '#rplay.open{display:flex}',
  '#rplay .rtop{display:flex;align-items:center;justify-content:space-between;gap:10px}',
  '#rplay .rtop .tt{text-align:center;flex:1;min-width:0}#rplay .rtop small{display:block;font-size:13px;color:var(--ink-dim)}#rplay .rtop b{display:block;font-size:19px;color:var(--gold2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.rbtn{width:52px;height:52px;border-radius:16px;border:1px solid var(--border);background:rgba(255,255,255,.06);color:var(--ink);display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none;font:inherit}',
  '.rbtn svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  '.rbtn.on{color:#e8c766;border-color:var(--gold);background:rgba(201,162,39,.15)}',
  '#rplay .rart{display:flex;justify-content:center;margin:clamp(34px,7vh,64px) 0 clamp(30px,6vh,56px)}',
  '#rplay .rmid{display:flex;align-items:center;gap:10px}#rplay .rmid .rti{flex:1;text-align:center;cursor:pointer;min-width:0}',
  '#rplay .rti h2{font-family:"Aref Ruqaa",serif;font-size:32px;color:var(--gold2);line-height:1.4}#rplay .rti p{font-size:15px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.rwave{display:flex;direction:rtl;align-items:center;gap:3px;height:64px;margin:22px 0 6px;touch-action:none;cursor:pointer}',
  '.rwave i{flex:1;border-radius:3px;background:rgba(255,255,255,.28);min-width:2px;transition:background .15s}.rwave i.p{background:linear-gradient(#f0d88a,#c9a227)}',
  '.rtimes{display:flex;justify-content:space-between;direction:rtl;font-size:14px;color:var(--ink-dim);font-family:system-ui,sans-serif}',
  '.rctl{display:flex;direction:rtl;align-items:center;justify-content:space-between;margin:20px 0 14px}',
  '.rctl .rbtn.sm{width:48px;height:48px}.rctl .rbtn.md{width:68px;height:60px}',
  '.rbig{width:92px;height:92px;border-radius:50%;border:none;background:linear-gradient(160deg,#f0d88a,#c9a227);color:#10231e;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 26px rgba(201,162,39,.35)}',
  '.rbig svg{width:38px;height:38px;fill:currentColor;stroke:none}',
  '.rsub{display:flex;direction:rtl;justify-content:center;gap:12px;margin-top:6px}',
  '.rpill{border:1px solid var(--border);background:transparent;color:var(--ink);border-radius:999px;padding:10px 20px;font:inherit;font-size:16px;cursor:pointer;min-width:84px;display:flex;align-items:center;justify-content:center;gap:6px;font-family:system-ui,sans-serif}',
  '.rpill svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  '#rmsg{min-height:22px;text-align:center;font-size:14px;color:var(--gold2);margin-top:10px}',
  '#rcredit{text-align:center;font-size:12px;color:var(--ink-dim);margin-top:auto;padding-top:14px;opacity:.8}',
  /* mini */
  '#rmini{position:fixed;left:10px;right:10px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:58;display:none;align-items:center;gap:10px;padding:8px 12px;border-radius:22px;background:rgba(16,35,30,.97);border:1px solid var(--gold-dim);box-shadow:0 8px 24px rgba(0,0,0,.5);cursor:pointer}',
  '#rmini.show{display:flex}#rmini .mt{flex:1;min-width:0}#rmini .mt b{display:block;font-size:17px;color:var(--gold2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rmini .mt small{display:block;font-size:13px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#rmini button{width:40px;height:40px;border-radius:50%;border:none;background:rgba(255,255,255,.07);color:var(--ink);display:flex;align-items:center;justify-content:center;flex:none}',
  '#rmini button.pp{background:linear-gradient(160deg,#f0d88a,#c9a227);color:#10231e}#rmini svg{width:18px;height:18px;fill:currentColor}',
  '#rmini .mprog{position:absolute;left:18px;right:18px;bottom:0;height:2px;background:rgba(255,255,255,.1);border-radius:2px;overflow:hidden}#rmini .mprog i{display:block;height:100%;width:0;background:#e8c766;float:right}',
  'body.has-mini{padding-bottom:calc(240px + env(safe-area-inset-bottom))!important}',
  /* sheet */
  '#rsheet{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.55);display:none;align-items:flex-end}#rsheet.open{display:flex}',
  '#rsheet .sh{width:100%;max-height:72vh;overflow-y:auto;background:var(--card2);border-radius:24px 24px 0 0;border:1px solid var(--gold-dim);padding:14px 14px max(18px,env(safe-area-inset-bottom))}',
  '#rsheet h3{font-family:"Aref Ruqaa",serif;color:var(--gold2);text-align:center;font-size:22px;margin:4px 0 10px}',
  '#rsheet .it{display:flex;align-items:center;gap:12px;padding:12px 10px;border-radius:14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.05)}',
  '#rsheet .it.on{background:rgba(201,162,39,.14)}#rsheet .it .no{width:34px;text-align:center;color:var(--gold2);font-family:system-ui,sans-serif;font-size:14px}#rsheet .it b{font-weight:600;font-size:18px}#rsheet .it small{display:block;color:var(--ink-dim);font-size:13px}',
  '.rentry{display:flex;align-items:center;gap:12px;background:linear-gradient(160deg,#1d4a3a,#12332a);border:1px solid var(--gold);border-radius:18px;padding:12px 14px;margin:6px 0 14px;cursor:pointer}',
  'body.rloading #rp-pp,body.rloading #rm-pp{animation:rpulse 1s ease-in-out infinite}@keyframes rpulse{50%{opacity:.45}}',
  '.tiles .rentry{grid-column:1/-1;margin:0}.rentry .tx{flex:1}.rentry b{display:block;font-size:19px;color:var(--gold2)}.rentry small{color:var(--ink-dim);font-size:13.5px}.rentry .chev{color:var(--gold2);font-size:26px}'
  ].join('\n');
  document.head.appendChild(css);

  var IC={
    play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause:'<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    next:'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/></svg>',
    prev:'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><path d="M18 5l-9 7 9 7z"/><path d="M6 5v14"/></svg>',
    heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9.2C1.8 7.6 3.6 5 6.5 5c1.9 0 3.3 1 5.5 3 2.2-2 3.6-3 5.5-3 2.9 0 4.700 2.600 3.500 5.800C19 15.600 12 20 12 20z"/></svg>',
    search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.500-3.500"/></svg>',
    x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    down:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    moon:'<svg viewBox="0 0 24 24"><path d="M20 14.500A8 8 0 019.500 4 8 8 0 1020 14.500z"/></svg>',
    rep:'<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/></svg>',
    shuf:'<svg viewBox="0 0 24 24"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>',
    back:'<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 109-9 9 9 0 00-6.400 2.600L3 8"/><path d="M3 3v5h5"/></svg>',
    fwd:'<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 11-9-9 9 9 0 016.400 2.600L21 8"/><path d="M21 3v5h-5"/></svg>'
  };

  /* ---------- list screen ---------- */
  function counts(){
    var full=DATA.filter(isFull).length, hafs=DATA.filter(isHafs).length;
    return {full:full,hafs:hafs};
  }
  var TASH=/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
  function nz(t){ return String(t||'').replace(TASH,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[\s\u200c\u200d\u200f\u200e]+/g,'').toLowerCase(); }
  function filtered(){
    var q=nz(st.q);
    return DATA.filter(function(r){
      if(st.f==='fav' && !isFav(r.i)) return false;
      if(st.f==='full' && !isFull(r)) return false;
      if(st.f==='hafs' && !isHafs(r)) return false;
      if(q && nz(r.n).indexOf(q)<0) return false;
      return true;
    });
  }
  function rowHTML(r){
    var m=r.m[0], full=!m.k;
    var sub=full?'١١٤ سورة كاملة':(AR_NUM(m.k.length)+' سورة');
    if(r.m.length>1) sub+=' · '+AR_NUM(r.m.length)+' تسجيلات';
    return '<div class="rrow" data-id="'+r.i+'">'+av(r)+'<div class="rt"><b>'+esc2(r.n)+'</b><small>'+sub+'</small></div>'+
      '<button class="rheart '+(isFav(r.i)?'on':'')+'" data-fav="'+r.i+'" aria-label="المفضلة">'+IC.heart+'</button></div>';
  }
  function paintList(){
    var box=$('#rlist'); if(!box) return;
    var L=filtered(), c=counts();
    var cnt=$('#rcount'); if(cnt) cnt.textContent=AR_NUM(L.length)+' قارئ من '+AR_NUM(DATA.length)+' ('+AR_NUM(c.full)+' بمصحف كامل، '+AR_NUM(DATA.length-c.full)+' ببعض السور). المشهورون أولاً.';
    box.innerHTML=L.length?L.map(rowHTML).join(''):'<div class="rempty">'+(st.f==='fav'?'لم تضف أي قارئ إلى المفضلة بعد. اضغط القلب بجانب أي قارئ.':'لا توجد نتائج')+'</div>';
    var fb=$('#rfavn'); if(fb) fb.textContent=AR_NUM(st.fav.length);
  }
  window.vReciters=function(){
    if(typeof setNav==='function') setNav('mushaf');
    var app=document.getElementById('app');
    app.innerHTML='<div class="section-head"><h2 class="ruqaa">القرّاء</h2><p>استمع لسور القرآن كاملة بأصوات مشاهير القرّاء</p></div><div class="rempty">جارٍ التحميل…</div>';
    load().then(function(){
      if(location.hash.indexOf('#/reciters')!==0) return;
      app.innerHTML='<div class="section-head"><h2 class="ruqaa">القرّاء</h2><p>استمع لسور القرآن كاملة بأصوات مشاهير القرّاء</p></div>'+
      '<div class="rsearch">'+IC.search+'<input id="rq" type="search" placeholder="ابحث عن قارئ (ياسر الدوسري، الحصري...)" value="'+esc2(st.q)+'" autocomplete="off"></div>'+
      '<div class="rchips"><button class="rchip" data-f="all">الكل</button><button class="rchip" data-f="fav">المفضلة (<span id="rfavn"></span>)</button><button class="rchip" data-f="full">مصحف كامل</button><button class="rchip" data-f="hafs">حفص كامل</button></div>'+
      '<div class="rcount" id="rcount"></div><div id="rlist"></div><p class="rcount" style="text-align:center;opacity:.8">الصوت من mp3quran.net. صور بعض القرّاء من ويكيميديا كومنز برخص حرة (مع نسب الفضل لأصحابها داخل المشغّل)، والباقي بحرف الخط.</p>';
      document.querySelectorAll('.rchip').forEach(function(b){ b.classList.toggle('on',b.dataset.f===st.f); });
      paintList(); window.scrollTo(0,0);
    }).catch(function(){ app.innerHTML='<div class="section-head"><h2 class="ruqaa">القرّاء</h2></div><div class="rempty">تعذّر تحميل قائمة القرّاء. تأكد من الاتصال وحاول مرة أخرى.</div>'; });
  };
  document.addEventListener('input',function(e){ if(e.target&&e.target.id==='rq'){ st.q=e.target.value; paintList(); } });
  document.addEventListener('click',function(e){
    var t=e.target;
    var chip=t.closest&&t.closest('.rchip');
    if(chip){ st.f=chip.dataset.f; document.querySelectorAll('.rchip').forEach(function(b){ b.classList.toggle('on',b===chip); }); paintList(); return; }
    var fv=t.closest&&t.closest('.rheart[data-fav]');
    if(fv){ e.stopPropagation(); var id=+fv.dataset.fav, k=st.fav.indexOf(id); if(k>-1) st.fav.splice(k,1); else st.fav.push(id); saveFav(); if(st.f==='fav') paintList(); else { fv.classList.toggle('on',isFav(id)); var n=$('#rfavn'); if(n) n.textContent=AR_NUM(st.fav.length); } syncUI(); return; }
    var row=t.closest&&t.closest('.rrow[data-id]');
    if(row){ openReciter(+row.dataset.id); }
  });

  /* ---------- player ---------- */
  function ensureDOM(){
    if($('#rplay')) return;
    var d=document.createElement('div'); d.id='rplay';
    d.innerHTML='<div class="rtop"><button class="rbtn" id="rp-x" aria-label="إغلاق وإيقاف">'+IC.x+'</button><div class="tt"><small>تلاوة</small><b id="rp-rn"></b></div><button class="rbtn" id="rp-min" aria-label="تصغير">'+IC.down+'</button></div>'+
    '<div class="rart" id="rp-art"></div>'+
    '<div class="rmid"><button class="rbtn" id="rp-sleep" aria-label="مؤقت النوم">'+IC.moon+'</button><div class="rti" id="rp-ti"><h2 id="rp-sn"></h2><p id="rp-sp"></p></div><button class="rbtn" id="rp-fav" aria-label="المفضلة">'+IC.heart+'</button></div>'+
    '<div class="rwave" id="rp-wave"></div><div class="rtimes"><span id="rp-t1">٠٠:٠٠</span><span id="rp-t2">٠٠:٠٠</span></div>'+
    '<div class="rctl"><button class="rbtn sm" id="rp-shuf" aria-label="عشوائي">'+IC.shuf+'</button><button class="rbtn md" id="rp-prev" aria-label="السابقة">'+IC.prev+'</button><button class="rbig" id="rp-pp" aria-label="تشغيل"></button><button class="rbtn md" id="rp-next" aria-label="التالية">'+IC.next+'</button><button class="rbtn sm" id="rp-rep" aria-label="تكرار">'+IC.rep+'</button></div>'+
    '<div class="rsub"><button class="rpill" id="rp-b5">'+IC.back+'<span>٥ث</span></button><button class="rpill" id="rp-sp1">×1</button><button class="rpill" id="rp-f5">'+IC.fwd+'<span>٥ث</span></button></div>'+
    '<div id="rmsg"></div><div id="rcredit">الصوت من mp3quran.net</div>';
    document.body.appendChild(d);
    var m=document.createElement('div'); m.id='rmini';
    m.innerHTML='<div id="rm-av"></div><div class="mt"><b id="rm-sn"></b><small id="rm-rn"></small></div><button id="rm-prev" aria-label="السابقة">'+IC.prev+'</button><button class="pp" id="rm-pp" aria-label="تشغيل"></button><button id="rm-next" aria-label="التالية">'+IC.next+'</button><div class="mprog"><i id="rm-pr"></i></div>';
    document.body.appendChild(m);
    var sh=document.createElement('div'); sh.id='rsheet'; sh.innerHTML='<div class="sh" id="rsh"></div>'; document.body.appendChild(sh);
    sh.addEventListener('click',function(e){ if(e.target===sh) closeSheet(); });
    // wave
    var w=$('#rp-wave'), h='';
    for(var i=0;i<56;i++) h+='<i></i>';
    w.innerHTML=h;
    var seek=function(ev){ var DUR=realDur(); var r=w.getBoundingClientRect(), x=(ev.touches?ev.touches[0].clientX:ev.clientX); var f=(r.right-x)/r.width; f=Math.max(0,Math.min(1,f)); if(isFinite(DUR)&&DUR>0) au.currentTime=f*DUR; };
    var down=false;
    w.addEventListener('pointerdown',function(e){ down=true; try{w.setPointerCapture(e.pointerId);}catch(_){} seek(e); });
    w.addEventListener('pointermove',function(e){ if(down) seek(e); });
    w.addEventListener('pointerup',function(){ down=false; }); w.addEventListener('pointercancel',function(){ down=false; });
    $('#rp-x').onclick=function(){ stopAll(); };
    $('#rp-min').onclick=function(){ minimize(); };
    $('#rmini').addEventListener('click',function(e){ if(e.target.closest('button')) return; openFull(); });
    $('#rp-pp').onclick=toggle; $('#rm-pp').onclick=toggle;
    $('#rp-next').onclick=function(){ step(1); }; $('#rp-prev').onclick=function(){ step(-1); };
    $('#rm-next').onclick=function(){ step(1); }; $('#rm-prev').onclick=function(){ step(-1); };
    $('#rp-rep').onclick=function(){ st.rep=!st.rep; msg(st.rep?'تكرار السورة مفعّل':'التكرار متوقف'); syncUI(); };
    $('#rp-shuf').onclick=function(){ st.shuf=!st.shuf; msg(st.shuf?'التشغيل العشوائي مفعّل':'التشغيل العشوائي متوقف'); syncUI(); };
    $('#rp-b5').onclick=function(){ au.currentTime=Math.max(0,au.currentTime-5); };
    $('#rp-f5').onclick=function(){ if(isFinite(au.duration)) au.currentTime=Math.min(realDur(),au.currentTime+5); else au.currentTime+=5; };
    $('#rp-sp1').onclick=function(){ st.speedI=(st.speedI+1)%SPEEDS.length; au.playbackRate=SPEEDS[st.speedI]; syncUI(); };
    $('#rp-fav').onclick=function(){ var id=st.cur.rid,k=st.fav.indexOf(id); if(k>-1) st.fav.splice(k,1); else st.fav.push(id); saveFav(); syncUI(); };
    $('#rp-sleep').onclick=function(){ var o=[0,15,30,60]; st.sleep=o[(o.indexOf(st.sleep)+1)%o.length]; clearTimeout(st.sleepT); if(st.sleep){ st.sleepT=setTimeout(function(){ au.pause(); st.sleep=0; msg('توقفت التلاوة بحسب مؤقت النوم'); syncUI(); },st.sleep*60000); msg('سيتوقف التشغيل بعد '+AR_NUM(st.sleep)+' دقيقة'); } else msg('تم إلغاء مؤقت النوم'); syncUI(); };
    $('#rp-ti').onclick=function(){ pickSurah(); };
    $('#rp-sp').onclick=function(e){ var r=byId(st.cur.rid); if(r.m.length>1){ e.stopPropagation(); pickMoshaf(); } };
  }
  function msg(t){ var m=$('#rmsg'); if(m){ m.textContent=t; clearTimeout(msg._t); msg._t=setTimeout(function(){ m.textContent=''; },2600); } }
  function closeSheet(){ var s=$('#rsheet'); if(s) s.classList.remove('open'); }
  function sheet(title,items){
    var h='<h3>'+esc2(title)+'</h3>'+items.map(function(it,i){ return '<div class="it '+(it.on?'on':'')+'" data-i="'+i+'"><span class="no">'+esc2(it.no||'')+'</span><div><b>'+esc2(it.t)+'</b>'+(it.s?'<small>'+esc2(it.s)+'</small>':'')+'</div></div>'; }).join('');
    var sh=$('#rsh'); sh.innerHTML=h;
    sh.onclick=function(e){ var it=e.target.closest('.it'); if(!it) return; var f=items[+it.dataset.i]; closeSheet(); f.go(); };
    $('#rsheet').classList.add('open');
    var on=sh.querySelector('.it.on'); if(on) on.scrollIntoView({block:'center'});
  }
  function pickSurah(){
    var r=byId(st.cur.rid), m=r.m[st.cur.mi], items=[];
    for(var s=1;s<=114;s++){ if(surahOK(m,s)) (function(s){ items.push({no:AR_NUM(s),t:sName(s),s:AR_NUM(QURAN[s-1].a.length)+' آية',on:s===st.cur.s,go:function(){ st.cur.s=s; start(true); }}); })(s); }
    sheet('اختر السورة',items);
  }
  function pickMoshaf(){
    var r=byId(st.cur.rid), items=r.m.map(function(m,i){ return {no:AR_NUM(i+1),t:m.t,s:m.k?(AR_NUM(m.k.length)+' سورة'):'١١٤ سورة كاملة',on:i===st.cur.mi,go:function(){ st.cur.mi=i; if(!surahOK(m,st.cur.s)) st.cur.s=m.k[0]; start(true); }}; });
    sheet('اختر التسجيل',items);
  }
  function openReciter(id){
    load().then(function(){
      ensureDOM();
      var r=byId(id); if(!r) return;
      var last=null; try{ last=JSON.parse(localStorage.getItem('mal_rlast')||'null'); }catch(e){}
      var mi=0, s=1;
      if(last&&last.rid===id&&r.m[last.mi]&&surahOK(r.m[last.mi],last.s)){ mi=last.mi; s=last.s; }
      else { var m0=r.m[0]; if(!surahOK(m0,1)) s=m0.k[0]; }
      st.cur={rid:id,mi:mi,s:s}; start(true); openFull();
    });
  }
  window.mrOpenReciter=openReciter;
  function stopOthers(){ try{ if(typeof stopPlayer==='function') stopPlayer(); }catch(e){} document.querySelectorAll('audio').forEach(function(a){ try{a.pause();}catch(e){} }); }
  function start(play){
    ensureDOM();
    stopOthers();
    var r=byId(st.cur.rid), m=r.m[st.cur.mi];
    au.src=urlOf(); au.playbackRate=SPEEDS[st.speedI];
    try{ localStorage.setItem('mal_rlast',JSON.stringify(st.cur)); }catch(e){}
    if(play){ var p=au.play(); if(p&&p.catch) p.catch(function(){ msg('اضغط تشغيل للبدء'); syncUI(); }); }
    st.mini=true; document.body.classList.add('has-mini'); $('#rmini').classList.add('show');
    mediaSession(); syncUI(true);
  }
  function toggle(){ if(!st.cur) return; if(au.paused){ stopOthers(); var p=au.play(); if(p&&p.catch) p.catch(function(){}); } else au.pause(); syncUI(); }
  function avail(){ var m=byId(st.cur.rid).m[st.cur.mi], a=[]; for(var s=1;s<=114;s++) if(surahOK(m,s)) a.push(s); return a; }
  function step(d){
    var a=avail(), i=a.indexOf(st.cur.s);
    if(st.shuf && a.length>1){ var n; do{ n=a[Math.floor(Math.random()*a.length)]; }while(n===st.cur.s); st.cur.s=n; }
    else { i=(i+d+a.length)%a.length; st.cur.s=a[i]; }
    start(true);
  }
  au.addEventListener('ended',function(){ if(st.rep){ au.currentTime=0; au.play().catch(function(){}); } else step(1); });
  au.addEventListener('error',function(){ if(st.cur){ msg('تعذّر تشغيل هذه السورة الآن، جرّب سورة أخرى'); syncUI(); } });
  ['loadstart','waiting'].forEach(function(ev){ au.addEventListener(ev,function(){ if(au.src&&!au.paused||ev==='loadstart'){ st.loading=true; document.body.classList.add('rloading'); try{ syncUI(); }catch(e){} } }); });
  ['playing','canplay','error','pause','emptied'].forEach(function(ev){ au.addEventListener(ev,function(){ if(ev==='pause'&&au.readyState<3) return; st.loading=false; document.body.classList.remove('rloading'); }); });
  ['play','pause','timeupdate','loadedmetadata','durationchange','waiting','playing'].forEach(function(ev){ au.addEventListener(ev,function(){ syncUI(ev==='loadedmetadata'); }); });
  function openFull(){ ensureDOM(); $('#rplay').classList.add('open'); st.open=true; document.body.style.overflow='hidden'; syncUI(true); }
  function minimize(){ $('#rplay').classList.remove('open'); st.open=false; document.body.style.overflow=''; }
  function stopAll(){ au.pause(); try{au.removeAttribute('src'); au.load();}catch(e){} st.cur=null; minimize(); $('#rmini').classList.remove('show'); document.body.classList.remove('has-mini'); clearTimeout(st.sleepT); st.sleep=0; if('mediaSession' in navigator){ try{navigator.mediaSession.playbackState='none';}catch(e){} } }
  function seedBars(){
    var s=st.cur.s, bars=document.querySelectorAll('#rp-wave i'), x=s*9301+49297;
    bars.forEach(function(b,i){ x=(x*9301+49297)%233280; var v=x/233280; var env=0.35+0.65*Math.abs(Math.sin((i+s)*0.37)); b.style.height=Math.round(14+ 50*v*env)+'%'; });
  }
  function syncUI(reseed){
    if(!st.cur||!$('#rplay')) return;
    var r=byId(st.cur.rid), m=r.m[st.cur.mi];
    if($('#rp-rn').textContent!==r.n){ $('#rp-rn').textContent=r.n; $('#rp-art').innerHTML=av(r,'big'); $('#rm-av').innerHTML=av(r,'sm'); $('#rm-rn').textContent=r.n; var p=PH[r.i]; $('#rcredit').innerHTML=p?('الصوت من mp3quran.net · الصورة: '+esc2(p.by)+' · <a href="'+p.src+'" target="_blank" rel="noopener" style="color:inherit">'+esc2(p.lic)+'</a> · ويكيميديا كومنز'):'الصوت من mp3quran.net'; }
    var sn=sName(st.cur.s);
    if($('#rp-sn').textContent!==sn){ $('#rp-sn').textContent=sn; $('#rm-sn').textContent=sn; reseed=true; }
    $('#rp-sp').textContent=r.n+' · '+(r.m.length>1?m.t+' ▾':m.t);
    if(reseed) seedBars();
    var d=realDur(), c=au.currentTime||0, f=(isFinite(d)&&d>0)?Math.min(1,c/d):0;
    var bars=document.querySelectorAll('#rp-wave i'), k=Math.round(f*bars.length);
    for(var i=0;i<bars.length;i++){ var on=i<k; if(bars[i].classList.contains('p')!==on) bars[i].classList.toggle('p',on); }
    $('#rp-t1').textContent=fmt(c); $('#rp-t2').textContent=st.loading?'جارٍ التحميل…':(isFinite(d)?fmt(d):'٠٠:٠٠');
    $('#rm-pr').style.width=(f*100)+'%';
    var pl=!au.paused;
    $('#rp-pp').innerHTML=pl?IC.pause:IC.play; $('#rm-pp').innerHTML=pl?IC.pause:IC.play;
    $('#rp-pp').setAttribute('aria-label',pl?'إيقاف مؤقت':'تشغيل');
    $('#rp-rep').classList.toggle('on',st.rep); $('#rp-shuf').classList.toggle('on',st.shuf); $('#rp-sleep').classList.toggle('on',!!st.sleep);
    $('#rp-sp1').textContent='×'+SPEEDS[st.speedI];
    $('#rp-fav').classList.toggle('on',isFav(st.cur.rid));
    $('#rp-fav').innerHTML=IC.heart;
  }
  function mediaSession(){
    if(!('mediaSession' in navigator)||!st.cur) return;
    try{
      var r=byId(st.cur.rid);
      navigator.mediaSession.metadata=new MediaMetadata({title:'سورة '+sName(st.cur.s),artist:r.n,album:'محراب العلم'});
      navigator.mediaSession.setActionHandler('play',function(){ au.play(); });
      navigator.mediaSession.setActionHandler('pause',function(){ au.pause(); });
      navigator.mediaSession.setActionHandler('nexttrack',function(){ step(1); });
      navigator.mediaSession.setActionHandler('previoustrack',function(){ step(-1); });
      navigator.mediaSession.setActionHandler('seekbackward',function(){ au.currentTime=Math.max(0,au.currentTime-5); });
      navigator.mediaSession.setActionHandler('seekforward',function(){ au.currentTime+=5; });
    }catch(e){}
  }
  /* ayah-by-ayah reader and this player must not talk over each other */
  var _ps=window.playSurah;
  if(typeof _ps==='function') window.playSurah=function(){ if(st.cur&&!au.paused) au.pause(); syncUI(); return _ps.apply(this,arguments); };

  /* ---------- routing + entry points ---------- */
  var _route=window.route;
  window.removeEventListener('hashchange',_route);
  window.route=function(){
    if((location.hash||'').indexOf('#/reciters')===0){
      document.body.classList.remove('reading'); try{stopPlayer();}catch(e){} try{unwatchReading();}catch(e){} try{clearInterval(pTimer);}catch(e){} try{stopQibla();}catch(e){}
      document.body.classList.remove('is-home');
      window.vReciters(); return;
    }
    return _route.apply(this,arguments);
  };
  window.addEventListener('hashchange',window.route);
  if((location.hash||'').indexOf('#/reciters')===0) window.route();
  function entry(){ return '<div class="rentry" onclick="location.hash=\'#/reciters\'"><div class="rav sm h0"><span class="rl">ق</span></div><div class="tx"><b>مكتبة القرّاء · ٢٤٤ قارئاً</b><small>سور كاملة بأصوات مشاهير القرّاء، مع المفضلة والبحث</small></div><span class="chev">‹</span></div>'; }
  var _vM=window.vMushaf; if(typeof _vM==='function') window.vMushaf=function(){ var r=_vM.apply(this,arguments); try{ var sh=document.querySelector('#app .section-head'); if(sh) sh.insertAdjacentHTML('afterend',entry()); }catch(e){} return r; };
  var _vMore=window.vMore; if(typeof _vMore==='function') window.vMore=function(){ var r=_vMore.apply(this,arguments); try{ var t=document.querySelector('#app .tiles'); if(t) t.insertAdjacentHTML('afterbegin',entry()); }catch(e){} return r; };

  /* ---------- qibla restyle ---------- */
  var qs=document.createElement('style');
  qs.textContent=[
  '.qcard{background:linear-gradient(165deg,#123a2e,#0c241d);border:1px solid var(--gold-dim);border-radius:28px;padding:18px 16px 20px;margin:12px 0;text-align:center;overflow:hidden}',
  '.qcard .qhd{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}',
  '.qcard .qhd b{font-size:20px;color:var(--ink);display:flex;align-items:center;gap:8px}',
  '.qcard .qhd b svg{width:22px;height:22px;stroke:var(--gold2);fill:none;stroke-width:1.8}',
  '.qcard .qpill{background:rgba(255,255,255,.08);color:var(--ink-dim);border-radius:999px;padding:5px 14px;font-size:14px}',
  '.qbox{background:none!important;border:none!important;box-shadow:none!important;padding:6px 0!important;margin:0!important}',
  '.qwrap{width:min(300px,78vw)!important;height:min(300px,78vw)!important}',
  '.qdial{border:2px solid rgba(232,199,102,.55)!important;background:radial-gradient(circle,#1b5a46 0%,#0f3a2d 62%,#0b2a21 100%)!important;box-shadow:0 0 0 6px rgba(201,162,39,.08),inset 0 0 30px rgba(0,0,0,.35)}',
  '.qdial::before{content:"";position:absolute;inset:5px;border-radius:50%;background:repeating-conic-gradient(from -.6deg,rgba(232,199,102,.85) 0 1.2deg,transparent 1.2deg 6deg);-webkit-mask:radial-gradient(circle,transparent calc(50% - 13px),#000 calc(50% - 12px));mask:radial-gradient(circle,transparent calc(50% - 13px),#000 calc(50% - 12px))}',
  '.qdial::after{content:"";position:absolute;inset:26%;border-radius:50%;border:1px solid rgba(232,199,102,.25)}',
  '.qlbl b{top:22px!important;font-size:19px!important}',
  '.qarrow::before{top:12%!important;width:3px!important;margin-left:-1.5px!important;background:linear-gradient(rgba(232,199,102,0),var(--gold2))!important}',
  '.qwrap::after{content:"";position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f0d88a,#c9a227);box-shadow:0 0 10px rgba(232,199,102,.6)}',
  '.qtip{top:6%!important;width:46px;height:46px;border-radius:50%;border:2px solid var(--gold2);background:#0a1f18;display:flex;align-items:center;justify-content:center;font-size:0!important;box-shadow:0 0 12px rgba(232,199,102,.5)}',
  '.qdeg{font-size:40px!important;color:var(--gold2);margin-top:14px!important;font-weight:700}',
  '.qsub{color:var(--ink);font-size:17px;margin-top:2px}',
  '#qstart{width:100%;margin-top:14px;padding:15px;border-radius:18px;font-size:19px;background:linear-gradient(160deg,#f0d88a,#c9a227)!important;color:#10231e!important;border:none!important;font-weight:700}'
  ].join('\n');
  document.head.appendChild(qs);
  var KAABA_SVG='<svg viewBox="0 0 32 32" width="30" height="30"><path d="M5 11l11-4 11 4v14l-11 4-11-4z" fill="#14120d" stroke="#e8c766" stroke-width="1.2" stroke-linejoin="round"/><path d="M5 11l11 4 11-4M16 15v14" stroke="#e8c766" stroke-width="1.2" fill="none"/><path d="M5 16.500l11 4 11-4" stroke="#e8c766" stroke-width="2.200" fill="none"/></svg>';
  var _vq=window.vQibla;
  if(typeof _vq==='function') window.vQibla=function(){
    var r=_vq.apply(this,arguments);
    try{
      var app=document.getElementById('app'), box=$('#qbox'); if(!box||box.parentNode.classList.contains('qcard')) return r;
      var city=getCity(), q=window._qBearing, deg=AR_NUM(Math.round(q));
      var card=document.createElement('div'); card.className='qcard';
      card.innerHTML='<div class="qhd"><b><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/></svg>القبلة من '+esc2(city[0])+'</b><span class="qpill">'+deg+' درجة</span></div>';
      box.parentNode.insertBefore(card,box); card.appendChild(box);
      var tip=$('.qtip',box); if(tip) tip.innerHTML=KAABA_SVG;
      var dg=$('.qdeg',box); if(dg){ dg.textContent=deg+' درجة'; dg.insertAdjacentHTML('afterend','<div class="qsub">اتجاه القبلة من '+esc2(city[0])+'</div>'); }
      var qs2=$('#qstart'); if(qs2){ card.appendChild(qs2); var wr=qs2.parentNode; }
    }catch(e){}
    return r;
  };
})();
