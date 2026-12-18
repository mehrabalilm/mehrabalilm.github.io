/* ============================================================
   محراب العلم — واجهة التطبيق (زمرد)
   ?v=1 «ليلي»   ?v=2 «نهاري»   ?v=3 «زمرد»
   واجهة فقط: لا تلمس منطق التطبيق الأصلي.
   ============================================================ */
(function(){
  'use strict';
  var V='3';
  var API='https://mehrab-event.hamodedarwish86.workers.dev';
  function $(s,r){ return (r||document).querySelector(s); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function AR(n){ try{ return AR_NUM(n); }catch(e){ return String(n); } }
  function key(d){ d=d||new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  var DN=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function todayLine(){ var d=new Date(); return DN[d.getDay()]+' '+AR(d.getDate())+' '+MON[d.getMonth()]; }
  function hhmm(d,tz){
    try{ return (typeof fmtT==='function')?fmtT(d,tz):new Intl.DateTimeFormat('ar-EG',{hour:'numeric',minute:'2-digit',timeZone:tz}).format(d); }catch(e){ return ''; }
  }

  /* ---------- بيانات ---------- */
  /* مصدر واحد للصلاة القادمة: نفس قائمة computePrayers اللي الجدول بيرسم منها */
  function nextItem(city, now){
    now=now||new Date();
    var all=[];
    [0,1].forEach(function(o){ computePrayers(city,new Date(now.getTime()+o*86400000)).forEach(function(x){ if(!x.noadhan) all.push(x); }); });
    all.sort(function(a,b){ return a.d-b.d; });
    for(var i=0;i<all.length;i++){ if(all[i].d>now) return {x:all[i], tomorrow:all[i].d.getDate()!==now.getDate()}; }
    return all.length?{x:all[all.length-1],tomorrow:false}:null;
  }
  window.malNextItem=nextItem;
  function prayerNow(){
    try{
      var city=getCity(), it=nextItem(city);
      if(!it) return null;
      var nx=it.x;
      return {name:nx.n+(it.tomorrow?' (غداً)':''), time:hhmm(nx.d,city[3]), city:city[0], d:nx.d, city3:city[3]};
    }catch(e){ return null; }
  }
  function prayerList(){
    try{
      var city=getCity(), l=computePrayers(city,new Date());
      return {city:city, list:l.filter(function(x){return !x.noadhan;})};
    }catch(e){ return {city:null,list:[]}; }
  }
  function cd(ms){
    if(ms<0) ms=0;
    var h=Math.floor(ms/3600000), m=Math.floor(ms%3600000/60000), s=Math.floor(ms%60000/1000);
    var p=function(n){ return (n<10?'0':'')+n; };
    return AR(p(h)+':'+p(m)+':'+p(s));
  }
  /* تحية حسب وقت اليوم الحقيقي */
  function greet(){
    var h=new Date().getHours();
    if(h>=5&&h<12) return 'صباح الخير';
    if(h>=12&&h<17) return 'نهارك سعيد';
    if(h>=17&&h<22) return 'مساء الخير';
    return 'ليلة طيبة';
  }
  var tick=null;
  function startTick(){
    if(tick) clearInterval(tick);
    tick=setInterval(function(){
      var el=$('#pcd'); if(!el){ clearInterval(tick); tick=null; return; }
      try{ var n=nextPrayerInfo(getCity()).nx; el.textContent=cd(n.d-new Date()); }catch(e){}
    },1000);
  }

  function goals(){ try{ var a=LS.get('mal_goals',[]); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
  function wirdInfo(){
    var t=key(), gs=goals();
    if(gs.length){
      var g=gs[0], done=0;
      try{ done=(g.done&&g.done[t]&&g.done[t].n)||0; }catch(e){}
      var plan = g.mode==='portion' ? Math.max(1,g.portion||1) : Math.max(1,(g.to-g.from+1));
      return { title:g.name||'وردك اليوم', done:done, plan:plan,
        sub:(done>=plan?'أتممت وردك اليوم، تقبّل الله':'وردك: '+AR(done)+' من '+AR(plan)+' صفحة'),
        cta:'افتح وردك', href:'#/hifz' };
    }
    var w=null; try{ w=LS.get('mal_wird',null); }catch(e){}
    if(w){
      var d2=!!(w.done&&w.done[t]);
      var lbl=(w.unit==='custom')?(w.label||'وردي'):(AR(w.amount||1)+' '+(w.unit==='juz'?'جزء':'صفحة'));
      return { title:'وردك اليوم', done:d2?1:0, plan:1,
        sub:d2?'أتممت وردك اليوم، تقبّل الله':'وردك: '+lbl+(w.time?' · '+w.time:'')+' — لسه ما سجّلتهوش',
        cta:d2?'افتح وردك':'تابع وردك', href:'#/hifz' };
    }
    return { title:'وردك اليوم', done:0, plan:1, sub:'حدّد وردك اليومي ووقته، وتابعه من هنا كل يوم',
      cta:'حدّد وردك', href:'#/hifz' };
  }

  var VERSES=[[2,152],[13,28],[94,6],[65,3],[39,53],[3,139],[2,186],[20,46],[29,69],[40,60],[57,4],[9,40],[2,153],[16,128],[2,45],[94,5],[18,10],[3,159],[25,63],[33,41]];
  function verse(){
    try{
      var d=Math.floor(Date.now()/86400000), v=VERSES[d%VERSES.length], s=v[0], a=v[1];
      var q=QURAN[s-1]; if(!q||!q.a[a-1]) return null;
      return {s:s,a:a,text:q.a[a-1],surah:q.n};
    }catch(e){ return null; }
  }
  function resume(){
    try{ var l=LS.get('mal_last',null); if(!l||!QURAN[l.s-1]) return null;
      return {s:l.s,a:l.a,surah:QURAN[l.s-1].n,page:(function(){try{return pageOf(l.s,l.a);}catch(e){return '';}})()};
    }catch(e){ return null; }
  }

  var board=null, fetchedAt=0;
  function left(ms){
    if(ms<=0) return 'لحظات';
    var d=Math.floor(ms/86400000), h=Math.floor(ms%86400000/3600000), m=Math.floor(ms%3600000/60000), p=[];
    if(d) p.push(AR(d)+' يوم'); if(h) p.push(AR(h)+' ساعة'); if(!d&&!h&&m) p.push(AR(m)+' دقيقة');
    return p.join(' و')||'لحظات';
  }
  function fetchBoard(){
    var now=Date.now(); if(now-fetchedAt<60000) return; fetchedAt=now;
    fetch(API+'/board').then(function(r){return r.json();}).then(function(b){ board=b; paintEvent(); }).catch(function(){});
  }
  function eventLine(){
    if(!board) return '';
    if(board.phase==='ended'&&(!board.winner||Date.now()>board.end+86400000)) return '';
    if(board.phase==='ended') return 'الفائز في مسابقة الذكر: '+esc(board.winner.name);
    if(board.phase==='live') return 'مسابقة الذكر — تبقّى '+left(board.end-Date.now());
    return 'مسابقة الذكر تبدأ خلال '+left(board.start-Date.now());
  }
  function paintEvent(){
    var el=$('#evline'); if(el){ var t=eventLine(); el.innerHTML=t||''; el.style.display=t?'':'none'; }
  }

  /* ---------- أيقونات ---------- */
  var I={
    home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    book:'<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
    beads:'<circle cx="12" cy="12" r="8" stroke-width="3.2" stroke-dasharray="0.1 4.1"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    matn:'<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M9 8h7M9 12h7"/>',
    more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    leaf:'<path d="M12 21v-9"/><path d="M12 12c0-4 2.5-6 7-6 0 4-2.5 6-7 6z"/><path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    qibla:'<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z"/>',
    cup:'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M16 5h3v2a3 3 0 01-3 3"/><path d="M8 5H5v2a3 3 0 003 3"/><path d="M10 17h4M12 13v4"/>',
    dl:'<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'
  };
  function svg(p){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'; }
  var MIRROR='https://mehrab-matn-preview.hamodedarwish86.workers.dev';
  function mushafHref(s,a){ try{ if(typeof window.__mpage==='function') return './mushaf/?p='+window.__mpage(s,a); }catch(e){} return './mushaf/'; }

  /* ---------- شريط التنقل لكل اتجاه ---------- */
  var NAVS={
    '1':[['home','#/','الرئيسية',I.home],['mushaf','./mushaf/','المصحف',I.book],['adhkar','#/adhkar','الأذكار',I.beads],['more','#/more','المزيد',I.more]],
    '2':[['home','#/','الرئيسية',I.home],['mushaf','./mushaf/','المصحف',I.book],['adhkar','#/adhkar','الأذكار',I.beads],['prayer','#/prayer','المواقيت',I.clock]],
    '3':[['home','#/','الرئيسية',I.home],['mutun',MIRROR+'/mutun/','المتون',I.matn],['mushaf','./mushaf/','المصحف',I.book],['adhkar','#/adhkar','الأذكار',I.beads],['more','#/more','المزيد',I.more]]
  };
  function buildNav(){
    var nav=$('nav.bottom'); if(!nav) return;
    nav.innerHTML=NAVS[V].map(function(x){
      var mid=(V==='3'&&x[0]==='mushaf')?' mid':'';
      return '<a href="'+x[1]+'" data-r="'+x[0]+'" class="'+mid.trim()+'"><span class="ico">'+svg(x[3])+'</span><span>'+x[2]+'</span></a>';
    }).join('');
  }

  /* ---------- مبدّل الاتجاهات ---------- */
  function switcher(){
    var d=document.createElement('div'); d.id='vSwitch';
    d.innerHTML=[['1','١ ليلي'],['2','٢ نهاري'],['3','٣ زمرد']].map(function(x){
      return '<a href="?v='+x[0]+'" class="'+(x[0]===V?'on':'')+'">'+x[1]+'</a>';
    }).join('');
    document.body.appendChild(d);
  }

  /* ================= الاتجاه ١: ليلي ================= */
  function home1(){
    var p=prayerNow(), r=resume(), v=verse(), w=wirdInfo();
    var paper = r
      ? '<div class="v1-lbl">أكمل من حيث توقفت</div><div class="v1-surah">سورة '+esc(r.surah)+' · الآية '+AR(r.a)+'</div>'+
        (v?'<div class="v1-aya">﴿ '+esc(v.text)+' ﴾</div>':'<div class="v1-aya" style="font-size:15px">صفحة '+AR(r.page)+'</div>')+
        '<a class="v1-btn" href="'+mushafHref(r.s,r.a)+'">افتح المصحف</a>'
      : '<div class="v1-lbl">آية اليوم</div><div class="v1-surah">سورة '+esc(v?v.surah:'')+'</div>'+
        '<div class="v1-aya">﴿ '+esc(v?v.text:'')+' ﴾</div>'+
        '<a class="v1-btn" href="'+MIRROR+'/mushaf/">افتح المصحف</a>';
    var rows=[['#/prayer','مواقيت الصلاة',p?esc(p.city):''],['#/adhkar','الأذكار',''],['#/hifz','الحفظ والورد',w.done?AR(w.done)+'/'+AR(w.plan):''],
      ['#/goals','أهدافي اليومية',''],['#/qibla','اتجاه القبلة',''],['#/tuhfa','المتون','']];
    return '<div class="v1">'+
      '<div class="v1-bar"><b>محراب العلم</b><span>'+esc(todayLine())+'</span></div>'+
      '<div class="v1-read">'+paper+'</div>'+
      (p?'<div class="v1-next"><span class="t">'+esc(p.name)+'</span><span class="n">'+esc(p.time)+'</span><span class="c" id="pcd">'+cd(p.d-new Date())+'</span></div>':'')+
      '<div class="v1-list">'+rows.map(function(x){
        return '<a class="v1-item" href="'+x[0]+'"><span class="k">'+x[1]+'</span><span class="s">'+x[2]+'</span></a>';
      }).join('')+'</div>'+
      '<div class="v1-foot">محراب العلم · قراءة بلا تشتيت</div>'+
      '</div>';
  }

  /* ================= الاتجاه ٢: نهاري ================= */
  function home2(){
    var pl=prayerList(), p=prayerNow(), w=wirdInfo(), v=verse();
    var tz=pl.city?pl.city[3]:'Africa/Cairo';
    var items=pl.list;
    var nowI=0; try{ nowI=items.findIndex(function(x){return x.d>new Date();}); }catch(e){ nowI=0; }
    if(nowI<0) nowI=0;
    var dots=items.map(function(x,i){
      var ang=-90+ (360/items.length)*i, rad=ang*Math.PI/180, R=104;
      var x1=116+Math.cos(rad)*R, y1=116+Math.sin(rad)*R;
      return '<i class="v2-dot'+(i===nowI?' on':'')+'" style="left:'+x1.toFixed(1)+'px;top:'+y1.toFixed(1)+'px"></i>';
    }).join('');
    var chips=items.map(function(x,i){
      return '<div class="v2-chip'+(i===nowI?' now':'')+'"><b>'+esc(x.n)+'</b><span>'+esc(hhmm(x.d,tz))+'</span></div>';
    }).join('');
    var dotsN=(w.plan>1)?Math.min(7,w.plan):0, dotHtml='';
    for(var i=0;i<dotsN;i++) dotHtml+='<i class="'+(i<Math.round(w.done/Math.max(1,w.plan)*dotsN)?'on':'')+'"></i>';
    var tiles=[['./mushaf/','المصحف','اقرأ بالصفحة أو بالسورة',I.book],['#/adhkar','الأذكار','أذكار الصباح والمساء',I.beads],
      ['#/hifz','الحفظ والورد','وردك ومراجعتك',I.leaf],['#/prayer','المواقيت','مدينتك والتنبيه',I.clock],['#/offline','أوفلاين','حمّل المصحف على جهازك',I.dl]];
    return '<div class="v2">'+
      '<div class="v2-hi">'+greet()+'</div>'+
      '<div class="v2-sub">'+esc(todayLine())+' · '+esc(pl.city?pl.city[0]:'')+'</div>'+
      '<div class="v2-dial">'+dots+
        '<div class="lbl">الصلاة القادمة</div>'+
        '<div class="nm">'+(p?esc(p.name):'—')+'</div>'+
        '<div class="tm">'+(p?esc(toLatin(p.time)):'')+'</div>'+
        '<div class="cd" id="pcd">'+(p?cd(p.d-new Date()):'')+'</div>'+
      '</div>'+
      '<div class="v2-chips">'+chips+'</div>'+
      '<div class="v2-sec"><div class="v2-sec-h"><b>'+esc(w.title)+'</b><a href="'+w.href+'">فتح</a></div>'+
        '<div class="v2-wird"><div style="flex:1"><div style="font-size:12.5px;color:var(--ink-faint);line-height:1.6">'+esc(w.sub)+'</div>'+
          (dotHtml?'<div class="v2-dots">'+dotHtml+'</div>':'<div style="font-size:12px;color:var(--ink-faint);margin-top:6px">'+esc(w.sub)+'</div>')+
          '</div></div></div>'+
      (v?'<div class="v2-sec"><div class="v2-sec-h"><b>آية اليوم</b><i>'+esc(v.surah)+' · '+AR(v.a)+'</i><a href="'+mushafHref(v.s,v.a)+'">اقرأ</a></div>'+
        '<div class="v2-aya"><div class="q">﴿ '+esc(v.text)+' ﴾</div><div class="r">'+esc(v.surah)+'</div></div></div>':'')+
      '<div class="v2-sec"><div class="v2-sec-h"><b>أدواتك</b></div><div class="v2-grid">'+
        tiles.map(function(t){ return '<a class="v2-t" href="'+t[0]+'">'+svg(t[3])+'<b>'+t[1]+'</b><small>'+t[2]+'</small></a>'; }).join('')+
      '</div></div>'+
      '</div>';
  }

  /* ================= الاتجاه ٣: زمرد ================= */
  function dhikrToday(){
    try{
      var st=LS.get('mal_adhkar',{})||{}, n=0, d=new Date().toISOString().slice(0,10);
      if(st.day!==d) return 0;
      for(var k in st){ if(k!=='day' && +st[k]===0) n++; }
      return n;
    }catch(e){ return 0; }
  }
  function home3(){
    var p=prayerNow(), v=verse(), w=wirdInfo(), n=dhikrToday();
    var pl=prayerList(), tz=pl.city?pl.city[3]:'Africa/Cairo', items=pl.list;
    var nowI=0; try{ nowI=items.findIndex(function(x){return x.d>new Date();}); }catch(e){ nowI=0; }
    if(nowI<0) nowI=0;
    var dots=items.map(function(x,i){
      var ang=-90+(360/items.length)*i, rad=ang*Math.PI/180, R=100;
      var x1=114+Math.cos(rad)*R, y1=114+Math.sin(rad)*R;
      return '<i class="v3-dot'+(i===nowI?' on':'')+'" style="left:'+x1.toFixed(1)+'px;top:'+y1.toFixed(1)+'px"></i>';
    }).join('');
    var _nx=(typeof nextItem==='function')?nextItem(pl.city):null;
    var chips=items.map(function(x,i){
      var shown=(_nx&&_nx.tomorrow&&_nx.x.n===x.n)?_nx.x.d:x.d;
      return '<div class="v3-chip'+(i===nowI?' now':'')+'"><b>'+esc(x.n)+'</b><span>'+esc(hhmm(shown,tz))+'</span></div>';
    }).join('');
    var strip=[['./mushaf/','المصحف',I.book],['#/adhkar','الأذكار',I.beads],['#/prayer','المواقيت',I.clock],
      ['#/hifz','الورد',I.leaf],['#/offline','أوفلاين',I.dl],['./event/','المسابقة',I.cup]];
    var duo=[['#/hifz','الحفظ والمراجعة','وردك اليومي ومراجعة محفوظك',I.leaf],['#/share','بطاقة مشاركة','آية أو فائدة مع رابط التطبيق',I.share]];
    return '<div class="v3">'+
      '<div class="v3-hero">'+
        '<div class="v3-brand">'+svg(I.beads)+'<b>محراب العلم</b></div>'+
        '<div class="v3-hi">'+greet()+'</div>'+
        '<div class="v3-sub">'+esc(todayLine())+' · '+esc(pl.city?pl.city[0]:'')+'</div>'+
        '<div class="v3-cta"><a class="pri" href="#/adhkar">تابع أذكارك</a><a class="sec" href="'+MIRROR+'/mushaf/">المصحف</a></div>'+
      '</div>'+
      '<div class="v3-dialwrap"><div class="v3-dial">'+dots+
        '<div class="lbl">الصلاة القادمة</div>'+
        '<div class="nm">'+(p?esc(p.name):'—')+'</div>'+
        '<div class="tm">'+(p?esc(toLatin(p.time)):'')+'</div>'+
        '<div class="cd" id="pcd">'+(p?cd(p.d-new Date()):'')+'</div>'+
      '</div></div>'+
      '<div class="v3-chips">'+chips+'</div>'+
      '<div class="v3-strip">'+strip.map(function(s){
        return '<a class="v3-s" href="'+s[0]+'">'+svg(s[2])+'<b>'+s[1]+'</b></a>'; }).join('')+'</div>'+
      '<a class="v3-lib" href="#/reciters"><span class="ic"><svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3z"/><path d="M19 11a7 7 0 01-14 0"/><path d="M12 18v3"/><path d="M8 21h8"/></svg></span><span class="tx"><b>مكتبة القرّاء</b><small>٢٤٤ قارئاً · استمع للسور كاملة</small></span><span class="chev">‹</span></a>'+
      (v?'<div class="v3-wide"><div class="k">آية اليوم</div><div class="q">﴿ '+esc(v.text)+' ﴾</div>'+
        '<div class="r">'+esc(v.surah)+' · '+AR(v.a)+'<a href="'+mushafHref(v.s,v.a)+'">اقرأ في المصحف ›</a></div></div>':'')+
      '<div class="v3-h2"><b>وردك</b><a href="'+w.href+'">فتح ›</a></div>'+
      '<div class="v3-duo">'+duo.map(function(t){
        return '<a class="v3-d" href="'+t[0]+'">'+svg(t[3])+'<b>'+t[1]+'</b><small>'+t[2]+'</small></a>'; }).join('')+'</div>'+
      '<div class="v3-h2"><b>يومك</b></div>'+
      '<div class="v3-tiles"><div class="tile"><h3>'+esc(w.title)+'</h3><p>'+esc(w.sub)+'</p></div>'+
        '<div class="tile"><h3>'+AR(n)+' ذكر</h3><p>أتممته اليوم — تابع أذكارك من هنا</p></div></div>'+
      '</div>';
  }

  /* ---------- المزيد ---------- */
  function row(href,icon,title,sub){
    return '<a href="'+href+'"><span class="ic">'+svg(icon)+'</span><span class="tx">'+title+(sub?'<small>'+sub+'</small>':'')+'</span><span class="chev">‹</span></a>';
  }
  window.vMore=function(){
    var app=document.getElementById('app'); if(!app) return;
    try{ setNav('more'); }catch(e){}
    var head=(V==='2')
      ? '<div class="v2-sec-h" style="margin:14px 0 12px"><b>المزيد</b><i>كل الأدوات في مكان واحد</i></div>'
      : '<div class="section-head"><h2 class="ruqaa">المزيد</h2><p>كل الأدوات في مكان واحد</p></div>';
    app.innerHTML=head+
      '<div class="p-list">'+
        row('#/prayer',I.clock,'مواقيت الصلاة','مدينتك والتنبيه بالأذان')+
        row('#/qibla',I.qibla,'اتجاه القبلة','بوصلة من موقعك')+
        row('#/hifz',I.leaf,'الحفظ والورد','وردك اليومي ومراجعتك')+
        row('#/goals',I.target,'أهدافي اليومية','خطة قراءة بمقدار وموعد')+
        row('#/share',I.share,'بطاقة مشاركة','آية أو فائدة مع رابط التطبيق')+
        row('#/offline',I.dl,'العمل بدون نت','حمّل المصحف كامل على جهازك')+
      '</div>'+
      '<div class="p-list">'+
        row('./event/',I.cup,'مسابقة الذكر','ترتيب المشاركين والنتيجة')+
        '<a href="https://whatsapp.com/channel/0029VbEBmOYFsn0i3zqH580V" target="_blank" rel="noopener noreferrer"><span class="ic">'+svg(I.beads)+'</span><span class="tx">قناة المحراب على واتساب<small>جديد الموقع وفوائد يومية</small></span><span class="chev">‹</span></a>'+
        '<a href="https://wa.me/201066147253?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%B9%D9%86%D8%AF%D9%8A%20%D9%85%D8%B4%D9%83%D9%84%D8%A9%20%D9%81%D9%8A%20%D9%85%D9%88%D9%82%D8%B9%20%D9%85%D8%AD%D8%B1%D8%A7%D8%A8%20%D8%A7%D9%84%D8%B9%D9%84%D9%85%3A%0A" target="_blank" rel="noopener noreferrer"><span class="ic">'+svg(I.more)+'</span><span class="tx">الدعم الفني والمشكلات<small>كلّمنا على واتساب</small></span><span class="chev">‹</span></a>'+
      '</div>'+
      '<div class="p-note">محراب العلم · كل الأدوات في مكان واحد</div>';
  };

  /* ---------- الرئيسية ---------- */
  window.vHome=function(){
    var app=document.getElementById('app'); if(!app) return;
    try{
      app.innerHTML = V==='1'?home1() : V==='2'?home2() : home3();
    }catch(e){ try{ console.error(e); }catch(_){ } }
    document.body.classList.add('is-home');
    try{ setNav('home'); }catch(e){}
    try{ startTick(); }catch(e){}
    try{ fetchBoard(); }catch(e){}
  };

  /* ---------- التوجيه ---------- */
  var _route=window.route;
  window.route=function(){
    var h=location.hash||'#/';
    if(h==='#/offline'||h==='#/offline/'){ document.body.classList.remove('is-home'); try{ window.malOfflinePage&&window.malOfflinePage(); }catch(e){} return; }
    if(h==='#/more'||h==='#/more/'){
      document.body.classList.remove('is-home');
      try{ window.vMore(); window.scrollTo(0,0); }catch(e){}
      return;
    }
    document.body.classList.remove('is-home');
    var r=_route.apply(this,arguments);
    return r;
  };
  try{ window.removeEventListener('hashchange',_route); }catch(e){}
  window.addEventListener('hashchange',window.route);

  /* ---------- تشغيل ---------- */
  try{
    var l=document.getElementById('pTheme'); if(l) l.href='themes/v'+V+'.css';
    document.documentElement.setAttribute('data-v',V);
    buildNav();
  }catch(e){}
  try{ window.route(); }catch(e){}
})();
