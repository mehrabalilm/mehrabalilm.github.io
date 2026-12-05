/* PREVIEW: goals-style daily wird (set intention, range, portion, schedule; today's goals; session bars; completion screen) */
(function(){
  var DAY=86400000, DN=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'], ACT={hifz:'أحفظ',review:'أراجع',recite:'أقرأ'}, ACTN={hifz:'حفظ',review:'مراجعة',recite:'تلاوة'};
  function $q(s){return document.querySelector(s);}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function key(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
  function today(){return key(new Date());}
  function pd(s){var a=s.split('-');return new Date(+a[0],+a[1]-1,+a[2],12);}
  function addD(s,n){return key(new Date(pd(s).getTime()+n*DAY));}
  function diff(a,b){return Math.round((pd(b)-pd(a))/DAY);}
  function ar(n){return AR_NUM(n);}
  function fmtT(t){var p=(t||'').split(':'); if(p.length<2) return ''; var h=+p[0],ap=h>=12?'م':'ص'; h=h%12||12; return ar(h)+':'+p[1].replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];})+' '+ap;}
  function surahOf(p){return QURAN[PAGE_START[p-1][0]-1].n;}
  function pagesW(n){return n===1?'صفحة':(n===2?'صفحتان':(n<=10?'صفحات':'صفحة'));}
  function pg(n){return n===2?'صفحتان':ar(n)+' '+pagesW(n);}
  function G(){var a=LS.get('mal_goals',[]);return Array.isArray(a)?a:[];}
  function save(a){LS.set('mal_goals',a);}
  function total(g){return g.to-g.from+1;}
  function pos(g){var n=0;Object.keys(g.done||{}).forEach(function(k){n+=g.done[k].n;});return Math.min(n,total(g));}
  function sched(g,d){ if(g.sched==='days') return g.dows.indexOf(pd(d).getDay())>=0; return true; }
  /* pages of today's session; null when not scheduled today or finished */
  function session(g,d){
    var t=total(g), p=pos(g), doneRec=g.done&&g.done[d];
    if(doneRec) return {s:g.from+p-doneRec.n,e:g.from+p-1,done:true,n:doneRec.n};
    if(p>=t) return null;
    if(!sched(g,d)||d<g.start) return null;
    var n;
    if(g.mode==='portion') n=g.portion;
    else{
      var end=addD(g.start,g.days-1), left=0, x=d; if(x>end) x=d, end=d;
      for(;diff(x,end)>=0;x=addD(x,1)) if(sched(g,x)||g.sched==='any') left++;
      n=Math.ceil((t-p)/Math.max(1,left));
    }
    n=Math.max(1,Math.min(n,t-p));
    return {s:g.from+p,e:g.from+p+n-1,done:false,n:n};
  }
  function nextDay(g,d){for(var i=1;i<=14;i++){var x=addD(d,i); if(sched(g,x)) return x;} return null;}
  function range(s,e){return s===e?'صفحة '+ar(s)+' · '+surahOf(s):'من صفحة '+ar(s)+' إلى '+ar(e)+' · '+surahOf(s)+(surahOf(e)!==surahOf(s)?' ← '+surahOf(e):'');}
  function intention(g){
    var w=ACT[g.action]+' ';
    var amt=g.mode==='portion'?pg(g.portion):'ما يناسب خطتي';
    var sc=g.sched==='daily'?'كل يوم':(g.sched==='days'?'كل '+g.dows.map(function(i){return DN[i];}).join(' و'):'في أي وقت');
    return 'نويتُ أن '+w+(g.mode==='portion'?amt+' ':'')+'من صفحة '+ar(g.from)+' إلى '+ar(g.to)+' '+sc+(g.mode==='flex'?' وأنهيها في '+ar(g.days)+(g.days<=10?' أيام':' يوماً'):'');
  }
  /* streak shared with the memorization tracker */
  function hdays(){var h=LS.get('mal_hifz',null); return (h&&Array.isArray(h.days))?h.days:[];}
  function streakN(){var s={};hdays().forEach(function(x){s[x]=1;});var d=today(),n=0; if(!s[d]) d=addD(d,-1); while(s[d]){n++;d=addD(d,-1);} return n;}
  function logDay(){var h=LS.get('mal_hifz',null); if(!h||typeof h!=='object') h={pages:{},days:[]}; h.pages=h.pages||{}; h.days=h.days||[]; var t=today(); if(h.days.indexOf(t)<0) h.days.push(t); LS.set('mal_hifz',h);}

  /* ---------- styles ---------- */
  var st=document.createElement('style');
  st.textContent=
  '.gl-card{background:linear-gradient(160deg,var(--card),var(--bg2));border:1px solid var(--gold-dim);border-radius:18px;padding:14px;margin:12px 0}'+
  '.gl-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.gl-h b{font-family:"Aref Ruqaa",serif;font-weight:400;font-size:20px;color:var(--gold2)}'+
  '.gl-tag{font-size:12px;border:1px solid var(--gold-dim);border-radius:10px;padding:2px 8px;color:var(--gold2);white-space:nowrap}'+
  '.gl-row{display:flex;gap:10px;align-items:center}.gl-ring{flex:none}'+
  '.gl-sess{font-size:17px;margin:2px 0}.gl-dim{color:var(--ink-dim);font-size:14px}'+
  '.gl-bars{display:flex;gap:6px;margin:12px 0 4px;direction:rtl}.gl-bars div{flex:1;text-align:center;font-size:11px;color:var(--ink-dim)}.gl-bars i{display:block;height:22px;border-radius:7px;margin-bottom:3px;background:rgba(255,255,255,.07)}'+
  '.gl-bars .g i{background:#3fae6a}.gl-bars .y i{background:#e0b83c}.gl-bars .r i{background:#c4524a}.gl-bars .t i{outline:2px solid var(--gold2)}'+
  '.gl-btn{background:linear-gradient(180deg,#e9cf7a,#c9a227);color:#07110f;border:0;border-radius:14px;padding:12px 16px;font-family:inherit;font-size:17px;cursor:pointer;flex:1}'+
  '.gl-btn.alt{background:transparent;color:var(--gold2);border:1px solid var(--gold-dim);flex:none}.gl-btn:disabled{opacity:.5}'+
  '.gl-seg{display:flex;gap:6px;margin:6px 0 10px;flex-wrap:wrap}.gl-seg button{flex:1;min-width:70px;background:var(--card);color:var(--ink);border:1px solid var(--border);border-radius:12px;padding:10px 6px;font-family:inherit;font-size:15px;cursor:pointer}.gl-seg button.on{background:rgba(201,162,39,.2);border-color:var(--gold2);color:var(--gold2)}'+
  '.gl-lab{font-size:14px;color:var(--ink-dim);margin:10px 0 2px}'+
  '.gl-in{background:var(--card);color:var(--ink);border:1px solid var(--border);border-radius:12px;padding:10px;font-family:inherit;font-size:16px;min-width:0;width:100%}'+
  '.gl-two{display:flex;gap:8px}.gl-two>div{flex:1}'+
  '.gl-pre{display:flex;flex-direction:column;gap:8px}.gl-pre button{text-align:right;background:var(--card);color:var(--ink);border:1px solid var(--border);border-radius:14px;padding:12px;font-family:inherit;font-size:16px;cursor:pointer}.gl-pre small{display:block;color:var(--ink-dim);font-size:13px}'+
  '.gl-plan{border:1px dashed var(--gold-dim);border-radius:12px;padding:10px;margin:10px 0;font-size:15px;line-height:1.7}'+
  '.gl-ov{position:fixed;inset:0;z-index:9999;background:rgba(3,12,10,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;animation:glf .35s}'+
  '@keyframes glf{from{opacity:0}to{opacity:1}}@keyframes glr{from{stroke-dashoffset:339}to{stroke-dashoffset:0}}@keyframes glp{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}'+
  '@keyframes gls{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-120px) rotate(200deg);opacity:0}}'+
  '.gl-ov .ring circle.f{stroke-dasharray:339;stroke-dashoffset:339;animation:glr .9s .1s forwards}.gl-ov .chk{animation:glp .5s .8s both}'+
  '.gl-sp{position:absolute;width:8px;height:8px;border-radius:50%;background:#e9cf7a;animation:gls 1.6s ease-out forwards}'+
  '.gl-ov h2{font-family:"Aref Ruqaa",serif;font-weight:400;color:var(--gold2);font-size:32px}.gl-ov .n{font-size:44px;color:var(--gold2);font-family:"Aref Ruqaa",serif}'+
  '@media (prefers-reduced-motion:reduce){.gl-ov *{animation:none!important}.gl-ov .ring circle.f{stroke-dashoffset:0}}';
  document.head.appendChild(st);

  function ring(frac,size,label){
    var r=size/2-5,c=2*Math.PI*r,o=c*(1-Math.max(0,Math.min(1,frac)));
    return '<svg class="gl-ring" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" role="img" aria-label="'+Math.round(frac*100)+'٪"><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="6"/><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="#e0b83c" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+o+'" transform="rotate(-90 '+size/2+' '+size/2+')"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#e9cf7a" font-size="'+(size/4.2)+'" font-family="inherit">'+label+'</text></svg>';
  }
  function bars(g){
    var t=today(),out='';
    for(var i=6;i>=0;i--){
      var d=addD(t,-i),cls='',rec=g.done&&g.done[d];
      if(rec) cls='g'; else if(d<g.start||!sched(g,d)) cls=''; else if(d===t) cls='y'; else if(g.sched!=='any'&&pos(g)<total(g)) cls='r';
      if(d===t) cls+=' t';
      out+='<div class="'+cls+'"><i></i>'+DN[pd(d).getDay()].slice(0,3)+'</div>';
    }
    return '<div class="gl-bars" aria-label="آخر ٧ أيام">'+out+'</div>';
  }

  /* ---------- goal card ---------- */
  function goalCard(g,i){
    var t=today(),s=session(g,t),p=pos(g),tot=total(g),fin=p>=tot,body;
    if(fin) body='<div class="gl-sess">🎉 أتممت هذا الهدف كاملاً</div><div class="gl-dim">'+esc(range(g.from,g.to))+'</div>';
    else if(s&&s.done) body='<div class="gl-sess">✓ أتممت جلسة اليوم: '+pg(s.n)+'</div><div class="gl-dim">'+esc(range(s.s,s.e))+'</div>';
    else if(s) body='<div class="gl-dim">جلسة اليوم</div><div class="gl-sess">'+pg(s.n)+'</div><div class="gl-dim">'+esc(range(s.s,s.e))+'</div>';
    else{var nd=nextDay(g,t); body='<div class="gl-sess">لا جلسة اليوم</div><div class="gl-dim">'+(nd?'الجلسة القادمة: '+DN[pd(nd).getDay()]:'')+'</div>';}
    var btns='';
    if(s&&!s.done) btns='<div class="gl-row" style="margin-top:8px"><button class="gl-btn" onclick="glStart('+i+')">ابدأ الجلسة</button><button class="gl-btn alt" onclick="glDone('+i+')">أتممتها ✓</button></div>';
    else if(s&&s.done) btns='<div class="gl-row" style="margin-top:8px"><button class="gl-btn alt" onclick="glUndo('+i+')">تراجع عن إتمام اليوم</button></div>';
    return '<div class="gl-card" id="gl'+i+'"><div class="gl-h"><b>'+esc(g.name)+'</b><span class="gl-tag">'+ACTN[g.action]+'</span></div>'+
      '<div class="gl-row" style="margin-top:8px">'+ring(p/tot,76,ar(Math.round(p/tot*100))+'٪')+'<div style="flex:1;min-width:0">'+body+'</div></div>'+
      '<div class="gl-dim" style="margin-top:6px">'+esc(intention(g))+(g.time?' · تذكير '+fmtT(g.time):'')+'</div>'+bars(g)+btns+
      '<div class="gl-row" style="margin-top:6px"><button class="gl-btn alt" style="font-size:14px;padding:7px 12px" onclick="glDel('+i+')">حذف الهدف</button></div></div>';
  }
  window.glStart=function(i){var g=G()[i]; if(!g) return; var s=session(g,today()); if(s) location.hash='#/page/'+s.s;};
  window.glDone=function(i){
    var a=G(),g=a[i]; if(!g) return; var t=today(),s=session(g,t); if(!s||s.done) return;
    g.done=g.done||{}; g.done[t]={n:s.n}; save(a); logDay(); wirdSync();
    celebrate(g,pos(g)>=total(g));
  };
  window.glUndo=function(i){var a=G(),g=a[i]; if(!g||!g.done) return; delete g.done[today()]; save(a); wirdSync(); glRender();};
  window.glDel=function(i){var g=G()[i]; if(!g) return; if(!confirm('حذف هدف «'+g.name+'»؟')) return; var a=G(); a.splice(i,1); save(a); wirdSync(); glRender();};
  function celebrate(g,fin){
    var o=document.createElement('div'); o.className='gl-ov'; o.setAttribute('role','dialog'); o.id='glOv';
    var sp=''; for(var k=0;k<14;k++) sp+='<span class="gl-sp" style="left:'+(10+Math.random()*80)+'%;top:'+(45+Math.random()*20)+'%;animation-delay:'+(Math.random()*.6+.7)+'s"></span>';
    var s=streakN();
    o.innerHTML=sp+'<svg class="ring" width="130" height="130" viewBox="0 0 130 130"><circle cx="65" cy="65" r="54" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="8"/><circle class="f" cx="65" cy="65" r="54" fill="none" stroke="#e0b83c" stroke-width="8" stroke-linecap="round" transform="rotate(-90 65 65)"/><text class="chk" x="65" y="68" text-anchor="middle" dominant-baseline="middle" fill="#e9cf7a" font-size="52">✓</text></svg>'+
      '<h2>'+(fin?'ما شاء الله، أتممت الهدف':'تقبّل الله منك')+'</h2><div class="gl-dim" style="font-size:16px">'+esc(g.name)+'</div>'+
      '<div class="n">'+ar(s)+'</div><div class="gl-dim" style="font-size:16px">'+(s===1?'يوم متواصل':'أيام متواصلة')+' 🔥</div>'+
      '<button class="gl-btn" style="flex:none;min-width:180px;margin-top:10px" onclick="glCloseOv()">تم</button>';
    document.body.appendChild(o);
  }
  window.glCloseOv=function(){var o=$q('#glOv'); if(o) o.remove(); if((location.hash||'')==='#/goals') glRender();};

  /* ---------- reminders while the app is closed (Web Push, same server as the prayer alerts) ---------- */
  function pushOK(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && typeof PUSH_API!=='undefined'; }
  function wcfg(){ var c=LS.get('mal_wird_push',null); return (c&&c.on)?c:{on:false}; }
  function wirdItems(){
    var t=today();
    return G().filter(function(g){return g.time&&pos(g)<total(g);}).map(function(g){
      return {id:'g'+g.id,time:g.time,dows:g.sched==='days'?g.dows:null,body:'حان وقت وردك: «'+g.name+'»',skipToday:!!(g.done&&g.done[t])};
    });
  }
  async function wirdSync(welcome){
    try{
      if(!pushOK()||!wcfg().on||Notification.permission!=='granted') return false;
      var reg=await navigator.serviceWorker.ready, sub=await reg.pushManager.getSubscription();
      if(!sub){ var k=await (await fetch(PUSH_API+'/vapid')).json(); sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64(k.key)}); }
      var r=await fetch(PUSH_API+'/wird',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sub:sub.toJSON(),tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||'Africa/Cairo'),items:wirdItems(),welcome:!!welcome})});
      return r.ok;
    }catch(e){ return false; }
  }
  window.malWirdSync=function(){return wirdSync(false);};
  window.glPushOn=async function(){
    if(!pushOK()){ window._glMsg='هذا المتصفح لا يدعم إشعارات التطبيق المغلق. على الآيفون أضف التطبيق للشاشة الرئيسية أولاً.'; glRender(); return; }
    var p=Notification.permission==='granted'?'granted':await Notification.requestPermission();
    if(p!=='granted'){ window._glMsg='لم يُسمح بالإشعارات. فعّلها من إعدادات المتصفح للموقع ثم حاول مرة أخرى.'; glRender(); return; }
    LS.set('mal_wird_push',{on:true});
    var ok=await wirdSync(true);
    window._glMsg=ok?'':'تعذر الاتصال بخادم التذكير الآن، حاول مرة أخرى بعد قليل.';
    if(!ok) LS.set('mal_wird_push',{on:false});
    glRender();
  };
  window.glPushOff=async function(){
    LS.set('mal_wird_push',{on:false}); window._glMsg='';
    try{ var reg=await navigator.serviceWorker.ready, sub=await reg.pushManager.getSubscription(); if(sub){ await fetch(PUSH_API+'/wird/off',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})}); var n=LS.get('mal_notif',null); if(!(n&&n.on)) await sub.unsubscribe(); } }catch(e){}
    glRender();
  };
  function pushCard(){
    var on=wcfg().on&&pushOK()&&Notification.permission==='granted', denied=pushOK()&&Notification.permission==='denied';
    var h='<div class="gl-card"><div class="gl-h"><b>تذكير والتطبيق مغلق</b><span class="gl-tag">'+(on?'مفعّل ✓':'غير مفعّل')+'</span></div>';
    h+='<div class="gl-dim" style="margin:6px 0">يصلك إشعار في موعد كل هدف حتى لو التطبيق مغلق، مثل إشعارات الصلاة. اضبط وقتاً لكل هدف.</div>';
    if(window._glMsg) h+='<div class="gl-plan">'+esc(window._glMsg)+'</div>';
    if(denied&&!on) h+='<div class="gl-plan">الإشعارات محجوبة لهذا الموقع. فعّلها من إعدادات المتصفح ثم عد هنا.</div>';
    h+=on?'<button class="gl-btn alt" onclick="glPushOff()">إيقاف التذكير</button>':'<button class="gl-btn" style="width:100%" onclick="glPushOn()">فعّل التذكير والتطبيق مغلق</button>';
    h+='<div class="gl-dim" style="margin-top:8px;font-size:13px">على أندرويد قد يتأخر الإشعار قليلاً لو وفّر البطارية مفعّل للمتصفح.</div></div>';
    return h;
  }
  try{ navigator.serviceWorker.addEventListener('message',function(e){ if(e.data&&e.data.type==='wird-open') location.hash='#/goals'; }); }catch(e){}

  /* ---------- goals screen ---------- */
  var W=null; /* wizard state */
  function startPage(surah){for(var i=0;i<PAGE_START.length;i++) if(PAGE_START[i][0]===surah) return i+1; return 1;}
  function endOfSurah(surah){var n=surah>=114?604:startPage(surah+1); if(surah<114&&PAGE_START[n-1][1]!==1) return n; return surah>=114?604:n-1;}
  function presets(){
    var k=startPage(18),ke=endOfSurah(18);
    return [
      {name:'سورة الكهف كل جمعة',action:'recite',from:k,to:ke,mode:'flex',portion:1,days:1,sched:'days',dows:[5],time:'08:00',sub:'جلسة واحدة يوم الجمعة'},
      {name:'ورد صفحتين يومياً',action:'recite',from:1,to:604,mode:'portion',portion:2,days:30,sched:'daily',dows:[],time:'20:00',sub:'من أول المصحف، كل يوم'},
      {name:'ختمة في ٣٠ يوماً',action:'recite',from:1,to:604,mode:'flex',portion:1,days:30,sched:'daily',dows:[],time:'20:00',sub:'تتوزع الصفحات تلقائياً وتتعدّل لو تأخرت'},
      {name:'حفظ جزء عمّ',action:'hifz',from:582,to:604,mode:'portion',portion:1,days:23,sched:'daily',dows:[],time:'06:00',sub:'صفحة كل يوم'}
    ];
  }
  function newW(p){
    p=p||{}; return {name:p.name||'',action:p.action||'recite',from:p.from||1,to:p.to||604,mode:p.mode||'portion',portion:p.portion||1,days:p.days||30,sched:p.sched||'daily',dows:(p.dows||[]).slice(),time:p.time||'20:00'};
  }
  function planText(w){
    var tot=w.to-w.from+1; if(!(w.from>=1&&w.to<=604&&w.to>=w.from)) return 'اختر مدى صحيحاً من صفحة ١ إلى ٦٠٤';
    if(w.sched==='days'&&!w.dows.length) return 'اختر يوماً واحداً على الأقل';
    var per=w.mode==='portion'?w.portion:null, sessions;
    if(w.mode==='portion'){ if(!(w.portion>=1)) return 'اكتب الكمية في الجلسة'; sessions=Math.ceil(tot/w.portion); }
    else { if(!(w.days>=1)) return 'اكتب عدد الأيام'; var cnt=0; for(var i=0;i<w.days;i++){ if(w.sched!=='days'||w.dows.indexOf(pd(addD(today(),i)).getDay())>=0) cnt++; } if(!cnt) return 'لا توجد أيام جلسات ضمن المدة'; sessions=Math.min(cnt,tot); per=Math.ceil(tot/sessions); }
    var perD=w.sched==='days'?w.dows.length:7, days=w.sched==='daily'||w.sched==='any'?sessions:Math.ceil(sessions/perD*7);
    return 'المدى: '+ar(tot)+' '+pagesW(tot)+'<br>عدد الجلسات: '+ar(sessions)+(w.mode==='flex'?' (حوالي '+ar(per)+' '+pagesW(per)+' للجلسة)':'')+(w.sched==='any'?'':'<br>تنتهي تقريباً بعد '+ar(days)+' يوماً');
  }
  function wiz(){
    var w=W, h='<div class="gl-card"><div class="gl-h"><b>هدف جديد</b><button class="gl-btn alt" style="font-size:14px;padding:6px 12px" onclick="glCancel()">إلغاء</button></div>';
    if(!w.picked&&!w.custom){
      h+='<div class="gl-lab">اختر هدفاً جاهزاً، وتقدر تعدّله</div><div class="gl-pre">'+presets().map(function(p,i){return '<button onclick="glPreset('+i+')">'+esc(p.name)+'<small>'+esc(p.sub)+'</small></button>';}).join('')+'<button onclick="glCustom()">هدف مخصص<small>أحدد المدى والكمية والجدول بنفسي</small></button></div></div>';
      return h;
    }
    function seg(k,opts){return '<div class="gl-seg">'+opts.map(function(o){return '<button class="'+(w[k]===o[0]?'on':'')+'" onclick="glSet(\''+k+'\',\''+o[0]+'\')">'+o[1]+'</button>';}).join('')+'</div>';}
    h+='<div class="gl-lab">اسم الهدف (اختياري)</div><input class="gl-in" id="glName" value="'+esc(w.name)+'" placeholder="مثلاً: ورد الفجر" oninput="glIn()">'+
      '<div class="gl-lab">النية</div>'+seg('action',[['hifz','حفظ'],['review','مراجعة'],['recite','تلاوة']])+
      '<div class="gl-lab">المدى (برقم الصفحة)</div><div class="gl-two"><div><input class="gl-in" id="glFrom" type="number" inputmode="numeric" min="1" max="604" value="'+w.from+'" oninput="glIn()" aria-label="من صفحة"></div><div><input class="gl-in" id="glTo" type="number" inputmode="numeric" min="1" max="604" value="'+w.to+'" oninput="glIn()" aria-label="إلى صفحة"></div></div><div class="gl-dim" id="glRng"></div>'+
      '<div class="gl-lab">الكمية</div>'+seg('mode',[['portion','كمية ثابتة كل جلسة'],['flex','مرنة: أنهيه في مدة']])+
      (w.mode==='portion'?'<input class="gl-in" id="glPor" type="number" inputmode="numeric" min="1" max="604" value="'+w.portion+'" oninput="glIn()" aria-label="عدد الصفحات في الجلسة"><div class="gl-dim">صفحات في الجلسة</div>':'<input class="gl-in" id="glDays" type="number" inputmode="numeric" min="1" max="3650" value="'+w.days+'" oninput="glIn()" aria-label="عدد الأيام"><div class="gl-dim">أيام لإنهاء المدى، وتتعدّل الكمية تلقائياً لو تأخرت أو تقدّمت</div>')+
      '<div class="gl-lab">الجدول</div>'+seg('sched',[['daily','كل يوم'],['days','أيام محددة'],['any','بلا جدول']])+
      (w.sched==='days'?'<div class="gl-seg">'+DN.map(function(n,i){return '<button class="'+(w.dows.indexOf(i)>=0?'on':'')+'" style="min-width:44px;padding:8px 2px;font-size:13px" onclick="glDow('+i+')">'+n.replace('ال','')+'</button>';}).join('')+'</div>':'')+
      '<div class="gl-lab">وقت التذكير داخل التطبيق</div><input class="gl-in" id="glTime" type="time" value="'+w.time+'" oninput="glIn()">'+
      '<div class="gl-plan" id="glPlan"></div><div class="gl-row"><button class="gl-btn" onclick="glCreate()">أنشئ الخطة</button></div></div>';
    return h;
  }
  function wizRefresh(){
    var e=$q('#glName'); if(!e) return;
    W.name=e.value; var f=$q('#glFrom'),t=$q('#glTo'),po=$q('#glPor'),da=$q('#glDays'),ti=$q('#glTime');
    W.from=Math.floor(+f.value)||0; W.to=Math.floor(+t.value)||0; if(po) W.portion=Math.floor(+po.value)||0; if(da) W.days=Math.floor(+da.value)||0; W.time=ti.value||'';
    var ok=W.from>=1&&W.to<=604&&W.to>=W.from;
    $q('#glRng').textContent=ok?range(W.from,W.to):'';
    $q('#glPlan').innerHTML=planText(W);
  }
  window.glIn=wizRefresh;
  window.glSet=function(k,v){wizRefresh(); W[k]=v; if(k==='sched'&&v==='days'&&!W.dows.length) W.dows=[new Date().getDay()]; glRender();};
  window.glDow=function(i){wizRefresh(); var x=W.dows.indexOf(i); if(x>=0) W.dows.splice(x,1); else W.dows.push(i); glRender();};
  window.glPreset=function(i){W=newW(presets()[i]); W.picked=1; glRender();};
  window.glCustom=function(){W=newW(); W.custom=1; glRender();};
  window.glCancel=function(){W=null; glRender();};
  window.glNew=function(){W={}; glRender();};
  window.glCreate=function(){
    wizRefresh(); var msg=planText(W); if(/^(اختر|اكتب|لا توجد)/.test(msg)){alert(msg.replace(/<br>.*/,'')); return;}
    var a=G(), name=W.name.trim()||(ACTN[W.action]+' من صفحة '+ar(W.from)+' إلى '+ar(W.to));
    a.push({id:Date.now(),name:name,action:W.action,from:W.from,to:W.to,mode:W.mode,portion:W.portion,days:W.days,sched:W.sched,dows:W.sched==='days'?W.dows.slice().sort():[],time:W.time,start:today(),done:{}});
    save(a); W=null; wirdSync(); glRender();
  };
  function glRender(){
    var a=G(),h='<span class="back-link" onclick="location.hash=\'#/\'">→ الرئيسية</span><div class="section-head"><h2 class="ruqaa">أهدافي</h2><p>حدّد نيتك والمدى والكمية، وتابع جلسة اليوم</p></div>';
    var s=streakN();
    h+='<div class="gl-card" style="text-align:center"><div class="n" style="font-size:38px;color:var(--gold2);font-family:\'Aref Ruqaa\',serif">'+ar(s)+'</div><div>'+(s===1?'يوم متواصل':'أيام متواصلة')+' 🔥</div></div>';
    if(W) h+=wiz();
    else{
      h+=a.length?a.map(goalCard).join(''):'<div class="gl-card gl-dim" style="text-align:center">لا توجد أهداف بعد. ابدأ بهدف جاهز أو أنشئ هدفك.</div>';
      h+='<div class="gl-row"><button class="gl-btn" onclick="glNew()">＋ ابدأ هدفاً جديداً</button></div>';
      h+=pushCard();
      h+='<div class="gl-dim" style="text-align:center;margin:12px 0">أهدافك محفوظة على جهازك فقط.</div>';
    }
    app.innerHTML=h; setNav('home'); window.scrollTo(0,0);
    if(W&&(W.picked||W.custom)) wizRefresh();
  }
  window.glRender=glRender;

  /* ---------- home: today's goals + reminder ---------- */
  function homeCard(){
    var a=G(),t=today(); if(!a.length) return '';
    var items=a.map(function(g,i){var s=session(g,t); return {g:g,i:i,s:s};}).filter(function(x){return x.s||pos(x.g)<total(x.g);});
    var rows=items.map(function(x){
      var g=x.g,s=x.s,p=pos(g)/total(g);
      var txt=!s?'لا جلسة اليوم':(s.done?'✓ تمّت: '+pg(s.n):pg(s.n)+' · '+range(s.s,s.e));
      var due=s&&!s.done&&g.time&&(function(){var q=g.time.split(':'),n=new Date();return n.getHours()*60+n.getMinutes()>=+q[0]*60+ +q[1];})();
      return '<div class="gl-row" style="padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer" onclick="'+(s&&!s.done?'glStart('+x.i+')':'location.hash=\'#/goals\'')+'">'+ring(s&&s.done?1:p,46,'')+'<div style="flex:1;min-width:0"><div style="font-size:16px">'+esc(g.name)+(due?' <span class="gl-tag">حان وقتها</span>':'')+'</div><div class="gl-dim">'+esc(txt)+'</div></div><span style="color:var(--gold2)">‹</span></div>';
    }).join('');
    if(!rows) return '';
    return '<div class="gl-card" id="glHome"><div class="gl-h"><b>أهداف اليوم</b><span class="gl-tag" onclick="location.hash=\'#/goals\'" style="cursor:pointer">كل الأهداف</span></div>'+rows+'</div>';
  }
  var _vH=window.vHome; window.vHome=function(){
    var r=_vH.apply(this,arguments);
    try{ var tl=document.querySelector(".tile[onclick*='#/hifz']"); if(tl&&!document.querySelector(".tile[onclick*='#/goals']")) tl.insertAdjacentHTML('beforebegin','<div class="tile" onclick="location.hash=\'#/goals\'"><div class="ibadge"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.500"/></svg></div><h3>أهدافي</h3><p>ورد يومي بنية ومدى وجدول، وجلسة كل يوم</p><span class="stat">جديد</span></div>'); }catch(e){}
    try{ var c=homeCard(); if(c){ var rs=$q('.resume'), g=$q('.grp-h'); if(rs) rs.insertAdjacentHTML('afterend',c); else if(g) g.insertAdjacentHTML('beforebegin',c); } }catch(e){}
    return r;
  };
  /* replace the earlier simple wird card with a link to the goals screen, and the old tile text */
  var _fH=window.fxHifz; window.fxHifz=function(){
    var r=_fH.apply(this,arguments);
    try{ var c=$q('.fx-card'); if(c&&/وردي اليومي/.test(c.innerText)){ c.outerHTML='<div class="gl-card" onclick="location.hash=\'#/goals\'" style="cursor:pointer"><div class="gl-h"><b>أهدافي ووردي اليومي</b><span class="gl-tag">‹</span></div><div class="gl-dim" style="margin-top:6px">'+(G().length?ar(G().length)+' '+(G().length>10?'هدف':'أهداف')+' · اضغط لمتابعة جلسة اليوم':'حدّد نيتك والمدى والكمية والجدول')+'</div></div>'; } }catch(e){}
    return r;
  };
  try{ localStorage.removeItem('mal_wird'); }catch(e){}
  var _r=window.route; window.route=function(){
    if((location.hash||'')==='#/goals'){document.body.classList.remove('reading'); stopPlayer(); unwatchReading(); clearInterval(pTimer); glRender(); return;}
    return _r.apply(this,arguments);
  };
  window.removeEventListener('hashchange',_r); window.addEventListener('hashchange',window.route);
  window.route();
  /* re-send the reminder list when the app opens, so the server keeps the right goals and times */
  setTimeout(function(){ try{ if(wcfg().on) wirdSync(); }catch(e){} },3000);

  /* one-time "what's new" notice on first open after this update */
  (function(){
    var V='29nov-feat';
    try{ localStorage.setItem('mal_new',V); }catch(e){}
    return;
    try{
      if(localStorage.getItem('mal_new')===V) return;
      var tries=0;
      (function show(){
        if(localStorage.getItem('mal_new')===V) return;
        if(document.querySelector('.upd')&&tries++<40){ setTimeout(show,1500); return; }
        var d=document.createElement('div'); d.className='upd'; d.id='glNew';
        d.innerHTML='<div class="upd-c"><div class="upd-t">✨ جديد في محراب العلم</div><div class="upd-s">تم تحديث التطبيق تلقائياً، وإليك الجديد:</div><ul class="upd-l">'+
          '<li>أهدافي: ورد يومي بنية ومدى وكمية وجدول، مع جلسة كل يوم وشاشة إتمام</li>'+
          '<li>تذكير الورد يصلك حتى والتطبيق مغلق (فعّله من أهدافي)</li>'+
          '<li>الحفظ والمراجعة: سلسلة أيام ومراجعة في موعدها</li>'+
          '<li>علامات المصحف ونجمة على كل صفحة</li>'+
          '<li>بطاقة مشاركة لآية أو فائدة تجويد</li>'+
          '<li>قارئان جديدان: عبد الباسط وعلي البنا</li>'+
          '<li>مصحف بصفحة بيضاء بملء الشاشة</li></ul>'+
          '<button type="button">جرّب أهدافي</button><button type="button" style="background:transparent;color:inherit;border:1px solid rgba(201,162,39,.5)">لاحقاً</button></div>';
        var bs=d.querySelectorAll('button');
        bs[0].onclick=function(){localStorage.setItem('mal_new',V);d.remove();location.hash='#/goals';};
        bs[1].onclick=function(){localStorage.setItem('mal_new',V);d.remove();};
        document.body.appendChild(d);
      })();
    }catch(e){}
  })();
})();
