/* PREVIEW features: Mushaf bookmarks, memorization tracker, share card */
(function(){
  var APP_URL='https://mehrabalilm.github.io';
  var DAY=86400000;
  function $q(s){return document.querySelector(s);}
  function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
  function esc2(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function surahOfPage(p){var st=PAGE_START[p-1];return QURAN[st[0]-1].n;}

  /* ---------- styles ---------- */
  var st=document.createElement('style');
  st.textContent=
  '.fx-card{background:linear-gradient(160deg,var(--card),var(--bg2));border:1px solid var(--gold-dim);border-radius:16px;padding:14px;margin:12px 0}'+
  '.fx-card h3{font-family:"Aref Ruqaa",serif;font-weight:400;color:var(--gold2);font-size:20px;margin-bottom:6px}'+
  '.fx-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}'+
  '.fx-btn{background:linear-gradient(180deg,#e9cf7a,#c9a227);color:#07110f;border:0;border-radius:14px;padding:11px 16px;font-family:inherit;font-size:16px;cursor:pointer}'+
  '.fx-btn.alt{background:transparent;color:var(--gold2);border:1px solid var(--gold-dim)}'+
  '.fx-btn:disabled{opacity:.45}'+
  '.fx-in{background:var(--card);color:var(--ink);border:1px solid var(--border);border-radius:12px;padding:9px;font-family:inherit;font-size:16px;min-width:0}'+
  '.fx-big{font-size:38px;color:var(--gold2);font-family:"Aref Ruqaa",serif;line-height:1.2}'+
  '.fx-dim{color:var(--ink-dim);font-size:14px}'+
  '.fx-bar{height:10px;border-radius:8px;background:rgba(255,255,255,.08);overflow:hidden;margin:8px 0}'+
  '.fx-bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a227,#e9cf7a)}'+
  '.fx-li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 4px;border-bottom:1px solid var(--border)}'+
  '.fx-li:last-child{border-bottom:0}.fx-li b{cursor:pointer;font-weight:400}'+
  '.fx-x{background:none;border:0;color:var(--ink-faint);font-size:20px;cursor:pointer;padding:2px 8px}'+
  '.fx-star{background:var(--card);color:var(--gold2);border:1px solid var(--border);border-radius:12px;padding:6px 9px;font-size:20px;cursor:pointer;line-height:1;flex:none}.pg-top{gap:5px!important}.pg-top input{width:52px!important;padding:6px 4px!important}.pg-top .back-link{padding-inline:10px!important;font-size:14px!important}'+
  '.fx-tabs{display:flex;gap:8px;margin:12px 0}.fx-tabs .fx-btn{flex:1}'+
  '#fxCv{width:100%;border-radius:14px;border:1px solid var(--gold-dim);display:block}'+
  '.fx-mini{display:flex;gap:10px;margin:14px 0}.fx-mini .card{flex:1;padding:14px;margin:0;text-align:center}.fx-mini h3{font-size:17px}';
  document.head.appendChild(st);

  /* ---------- bookmarks ---------- */
  function bms(){var a=LS.get('mal_bm',[]);return Array.isArray(a)?a:[];}
  function hasBm(p){return bms().some(function(b){return b.p===p;});}
  function toggleBm(p){var a=bms(),i=a.findIndex(function(b){return b.p===p;}); if(i>=0)a.splice(i,1); else a.unshift({p:p,t:Date.now()}); LS.set('mal_bm',a); return i<0;}
  function addStar(){
    var top=$q('.pg-top'); if(!top||$q('#fxStar')||typeof curPage==='undefined') return;
    var b=document.createElement('button'); b.id='fxStar'; b.className='fx-star'; b.setAttribute('aria-label','علامة على هذه الصفحة');
    function paint(){b.textContent=hasBm(curPage)?'★':'☆';}
    paint(); b.onclick=function(){toggleBm(curPage);paint();};
    top.appendChild(b);
  }
  function bmCard(){
    var a=bms(); if(!a.length) return '';
    return '<div class="fx-card" id="fxBm"><h3>★ علاماتي</h3>'+a.map(function(b){
      return '<div class="fx-li"><b onclick="location.hash=\'#/page/'+b.p+'\'">صفحة '+AR_NUM(b.p)+' · سورة '+surahOfPage(b.p)+'</b><button class="fx-x" aria-label="حذف" onclick="fxDelBm('+b.p+')">✕</button></div>';
    }).join('')+'</div>';
  }
  window.fxDelBm=function(p){var a=bms().filter(function(b){return b.p!==p;});LS.set('mal_bm',a);var e=$q('#fxBm'); if(e){var h=bmCard(); if(h){e.outerHTML=h;}else e.remove();}};


  /* ---------- daily wird ---------- */
  var UNITS={page:'صفحات',juz:'جزء',custom:'مخصص'};
  function W(){var w=LS.get('mal_wird',null); return (w&&typeof w==='object')?w:null;}
  function wirdText(w){ if(!w) return ''; if(w.unit==='custom') return w.label||'وردي'; var n=w.amount||1; return AR_NUM(n)+' '+(w.unit==='juz'?(n===1?'جزء':'أجزاء'):(n===1?'صفحة':(n<=10?'صفحات':'صفحة'))); }
  function wirdDoneToday(w){return !!(w&&w.done&&w.done[today()]);}
  function wirdDueNow(w){ if(!w||!w.on||!w.time||wirdDoneToday(w)) return false; var p=w.time.split(':'),n=new Date(); return (n.getHours()*60+n.getMinutes())>=(+p[0]*60+ +p[1]); }
  function wirdCard(){
    var w=W(), done=wirdDoneToday(w);
    var sel=function(v){return w&&w.unit===v?' selected':'';};
    return '<div class="fx-card"><h3>وردي اليومي</h3>'+
      (w?'<div class="fx-dim">وردك: <b style="color:var(--gold2)">'+esc2(wirdText(w))+'</b> كل يوم الساعة '+esc2(fmtTime(w.time))+'</div>'+
        '<div class="fx-row"><button class="fx-btn" '+(done?'disabled':'')+' onclick="fxWirdDone()">'+(done?'أتممت وردك اليوم ✓':'أتممت وردي ✓')+'</button><button class="fx-btn alt" onclick="fxWirdClear()">حذف الورد</button></div>':
        '<div class="fx-dim">حدّد كمية تقرؤها كل يوم ووقتاً يذكّرك</div>')+
      '<div class="fx-row"><select id="fxWu" class="fx-in" onchange="fxWuChg()"><option value="page"'+sel('page')+'>صفحات</option><option value="juz"'+sel('juz')+'>جزء</option><option value="custom"'+sel('custom')+'>كمية أخرى</option></select>'+
      '<input id="fxWa" class="fx-in" type="number" inputmode="numeric" min="1" max="60" value="'+(w&&w.amount||2)+'" style="width:70px" aria-label="الكمية">'+
      '<input id="fxWl" class="fx-in" type="text" placeholder="مثلاً: سورة الكهف" value="'+esc2(w&&w.label||'')+'" style="flex:1;min-width:120px;display:none"></div>'+
      '<div class="fx-row"><span class="fx-dim">وقت القراءة</span><input id="fxWt" class="fx-in" type="time" value="'+((w&&w.time)||'20:00')+'"><button class="fx-btn" onclick="fxWirdSave()">حفظ الورد</button></div>'+
      '<div class="fx-dim" id="fxWn">'+wirdNote()+'</div></div>';
  }
  function fmtTime(t){var p=(t||'').split(':'); if(p.length<2) return t||''; var h=+p[0],m=p[1],ap=h>=12?'م':'ص'; h=h%12||12; return AR_NUM(h)+':'+m.replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];})+' '+ap;}
  function wirdNote(){ return 'التذكير يظهر داخل التطبيق عند فتحه بعد وقت الورد، وهنا في الرئيسية. تذكير على الموبايل والتطبيق مغلق يحتاج تحديثاً في خادم الإشعارات، ولم نفعّله بعد.'; }
  window.fxWuChg=function(){var u=$q('#fxWu').value; $q('#fxWa').style.display=u==='custom'?'none':''; $q('#fxWl').style.display=u==='custom'?'':'none';};
  window.fxWirdSave=function(){
    var u=$q('#fxWu').value, a=Math.max(1,Math.min(60,Math.floor(+$q('#fxWa').value)||1)), l=($q('#fxWl').value||'').trim(), t=$q('#fxWt').value||'20:00';
    if(u==='custom'&&!l){ $q('#fxWn').textContent='اكتب الكمية، مثلاً: سورة الكهف'; return; }
    var old=W(); LS.set('mal_wird',{unit:u,amount:a,label:l,time:t,on:true,done:(old&&old.done)||{}}); fxHifz();
  };
  window.fxWirdDone=function(){var w=W(); if(!w) return; w.done=w.done||{}; w.done[today()]=1; LS.set('mal_wird',w); var h=H(); logDay(h); LS.set('mal_hifz',h); fxHifz();};
  window.fxWirdClear=function(){LS.remove?LS.remove('mal_wird'):localStorage.removeItem('mal_wird'); fxHifz();};
  function wirdBanner(){
    var w=W(); if(!wirdDueNow(w)) return '';
    return '<div class="resume" onclick="location.hash=\'#/mushaf\'"><div class="ic">📖</div><div><div class="t1">حان وقت وردك: '+esc2(wirdText(w))+'</div><div class="t2">اضغط لتكمل القراءة، ثم سجّل إتمامه من متابعة الحفظ</div></div></div>';
  }

  /* ---------- memorization tracker ---------- */
  var IV=[1,3,7,14,30];
  function H(){var h=LS.get('mal_hifz',null); if(!h||typeof h!=='object') h={pages:{},days:[]}; h.pages=h.pages||{}; h.days=h.days||[]; return h;}
  function logDay(h){var t=today(); if(h.days.indexOf(t)<0) h.days.push(t);}
  function streak(h){
    var set={}; h.days.forEach(function(d){set[d]=1;});
    var d=new Date(); var n=0;
    function key(x){return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2);}
    if(!set[key(d)]) d=new Date(d.getTime()-DAY);   /* today not logged yet: count from yesterday */
    while(set[key(d)]){n++; d=new Date(d.getTime()-DAY);}
    return n;
  }
  function due(h){
    var now=Date.now(), out=[];
    Object.keys(h.pages).forEach(function(p){var o=h.pages[p]; var iv=IV[Math.min(o.r||0,IV.length-1)]; if((now-o.last)>=iv*DAY-3600000) out.push(+p);});
    return out.sort(function(a,b){return a-b;});
  }
  window.fxHifz=function(){
    var h=H(), d=due(h), n=Object.keys(h.pages).length, s=streak(h), doneToday=h.days.indexOf(today())>=0;
    var maxp=n?Math.max.apply(null,Object.keys(h.pages).map(Number)):0;
    setNav('home'); app.innerHTML=
    '<span class="back-link" onclick="location.hash=\'#/\'">→ الرئيسية</span>'+
    '<div class="section-head"><h2 class="ruqaa">الحفظ والورد</h2><p>ورد يومي، وحفظ جديد، ومراجعة في موعدها</p></div>'+
    wirdCard()+
    '<div class="fx-card" style="text-align:center"><div class="fx-big">'+AR_NUM(s)+'</div><div>'+(s===1?'يوم متواصل':'أيام متواصلة')+' 🔥</div>'+
      '<div class="fx-dim" style="margin-top:6px">'+(doneToday?'سجّلت وردك اليوم، بارك الله فيك':'لم تسجّل وردك اليوم بعد')+'</div>'+
      '<div class="fx-row" style="justify-content:center"><button class="fx-btn" '+(doneToday?'disabled':'')+' onclick="fxDay()">سجّلت وردي اليوم ✓</button></div></div>'+
    '<div class="fx-card"><h3>حفظ جديد</h3><div class="fx-dim">حفظت '+AR_NUM(n)+' من ٦٠٤ صفحة</div><div class="fx-bar"><i style="width:'+(n/604*100)+'%"></i></div>'+
      '<div class="fx-row"><input id="fxPg" class="fx-in" type="number" inputmode="numeric" min="1" max="604" value="'+(Math.min(604,maxp+1))+'" style="width:90px" aria-label="رقم الصفحة"><button class="fx-btn" onclick="fxAdd()">حفظت هذه الصفحة</button></div>'+
      '<div class="fx-dim">يظهر لك موعد مراجعتها بعد ١ ثم ٣ ثم ٧ ثم ١٤ ثم ٣٠ يوماً</div></div>'+
    '<div class="fx-card"><h3>للمراجعة اليوم ('+AR_NUM(d.length)+')</h3>'+
      (d.length? d.map(function(p){return '<div class="fx-li"><b onclick="location.hash=\'#/page/'+p+'\'">صفحة '+AR_NUM(p)+' · سورة '+surahOfPage(p)+'</b><button class="fx-btn" style="padding:7px 12px;font-size:15px" onclick="fxRev('+p+')">راجعتها ✓</button></div>';}).join('') : '<div class="fx-dim">لا توجد صفحات مستحقة للمراجعة الآن</div>')+'</div>'+
    '<div class="fx-dim" style="text-align:center;margin:8px 0">التذكير يظهر لك داخل التطبيق عند فتحه. بياناتك محفوظة على جهازك فقط.</div>';
    window.scrollTo(0,0); fxWuChg();
  };
  window.fxDay=function(){var h=H(); logDay(h); LS.set('mal_hifz',h); fxHifz();};
  window.fxAdd=function(){var p=Math.floor(+$q('#fxPg').value); if(!(p>=1&&p<=604)) return; var h=H(); h.pages[p]={added:Date.now(),last:Date.now(),r:0}; logDay(h); LS.set('mal_hifz',h); fxHifz();};
  window.fxRev=function(p){var h=H(),o=h.pages[p]; if(!o) return; o.r=(o.r||0)+1; o.last=Date.now(); logDay(h); LS.set('mal_hifz',h); fxHifz();};
  function hifzBanner(){
    var h=H(), n=Object.keys(h.pages).length; if(!n) return '';
    var d=due(h); if(!d.length) return '';
    return '<div class="resume" onclick="location.hash=\'#/hifz\'"><div class="ic">🔔</div><div><div class="t1">عندك '+AR_NUM(d.length)+(d.length>10?' صفحة':' صفحات')+' للمراجعة</div><div class="t2">افتح متابعة الحفظ وراجعها</div></div></div>';
  }

  /* ---------- share card ---------- */
  var SAFE=[[2,255],[94,5],[94,6],[13,28],[65,3],[2,286],[39,53],[2,152],[20,114],[3,139],[2,153],[40,60]];
  var shareState={mode:'ayah',s:2,a:255,tj:0};
  function tajBenefits(){
    var out=[]; try{CONTENT.tuhfa_lessons.forEach(function(L){
      var t=(L.explanation||'').replace(/\s+/g,' ').trim(); var cut=t.indexOf('.',90); if(cut<0||cut>260) cut=t.length; 
      var x=t.slice(0,cut+1).trim(); if(x.length>=40 && L.id!==1) out.push({title:L.title,text:x});
    });}catch(e){} return out;
  }
  window.fxShare=function(){
    if(!shareState.init){var d=new Date(); var k=SAFE[(d.getFullYear()*372+d.getMonth()*31+d.getDate())%SAFE.length]; shareState.s=k[0]; shareState.a=k[1]; shareState.init=1;}
    setNav('home');
    var opts=QURAN.map(function(s,i){return '<option value="'+(i+1)+'"'+(i+1===shareState.s?' selected':'')+'>'+AR_NUM(i+1)+'. '+s.n+'</option>';}).join('');
    app.innerHTML=
    '<span class="back-link" onclick="location.hash=\'#/\'">→ الرئيسية</span>'+
    '<div class="section-head"><h2 class="ruqaa">بطاقة مشاركة</h2><p>آية أو فائدة تجويد، جاهزة للإرسال مع رابط التطبيق</p></div>'+
    '<div class="fx-tabs"><button class="fx-btn '+(shareState.mode==='ayah'?'':'alt')+'" onclick="fxMode(\'ayah\')">آية</button><button class="fx-btn '+(shareState.mode==='taj'?'':'alt')+'" onclick="fxMode(\'taj\')">فائدة تجويد</button></div>'+
    (shareState.mode==='ayah'?
      '<div class="fx-row"><select id="fxS" class="fx-in" style="flex:1" onchange="fxPick()">'+opts+'</select><input id="fxA" class="fx-in" type="number" inputmode="numeric" min="1" value="'+shareState.a+'" style="width:76px" onchange="fxPick()" aria-label="رقم الآية"></div>':
      '<div class="fx-row"><button class="fx-btn alt" onclick="fxNextTaj()">فائدة أخرى ↻</button></div>')+
    '<canvas id="fxCv"></canvas>'+
    '<div class="fx-row" style="margin-top:12px"><button class="fx-btn" style="flex:1" onclick="fxSend()">أرسل على واتساب</button><button class="fx-btn alt" onclick="fxSave()">حفظ الصورة</button></div>'+
    '<div class="fx-dim" id="fxMsg" style="text-align:center;margin-top:6px"></div>';
    window.scrollTo(0,0); fxDraw();
  };
  window.fxMode=function(m){shareState.mode=m; fxShare();};
  window.fxNextTaj=function(){shareState.tj++; fxShare();};
  window.fxPick=function(){var s=+$q('#fxS').value, a=Math.floor(+$q('#fxA').value)||1; var max=QURAN[s-1].a.length; if(a>max)a=max; if(a<1)a=1; shareState.s=s; shareState.a=a; $q('#fxA').value=a; fxDraw();};
  function cardContent(){
    if(shareState.mode==='ayah'){
      var s=shareState.s,a=shareState.a;
      return {head:'',body:'﴿ '+ayahText(s,a)+' ﴾',foot:'سورة '+QURAN[s-1].n+' · الآية '+AR_NUM(a),
        share:'﴿'+ayahText(s,a)+'﴾\n[سورة '+QURAN[s-1].n+': '+a+']'};
    }
    var L=tajBenefits(); var it=L[shareState.tj%L.length]||{title:'',text:''};
    return {head:'فائدة تجويد · '+it.title,body:it.text,foot:'',share:'فائدة تجويد (' + it.title + '):\n'+it.text};
  }
  window.fxCard=cardContent; window.fxState=shareState;
  function wrap(ctx,text,maxW){
    var words=text.split(' '),lines=[],cur='';
    words.forEach(function(w){var t=cur?cur+' '+w:w; if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;} else cur=t;});
    if(cur) lines.push(cur); return lines;
  }
  function fxDraw(){
    var cv=$q('#fxCv'); if(!cv) return;
    var run=function(){
      var c=cardContent(), W=1080, PAD=90, ctx=cv.getContext('2d');
      var isA=shareState.mode==='ayah';
      var fam='"Amiri Quran","Amiri","Noto Naskh Arabic",serif', fs=isA?64:50, lh, lines;
      cv.width=W; cv.height=1350; ctx=cv.getContext('2d'); ctx.direction='rtl'; ctx.textAlign='center';
      for(;fs>=30;fs-=4){ ctx.font=fs+'px '+fam; lines=wrap(ctx,c.body,W-2*PAD); lh=fs*(isA?1.9:1.8); if(lines.length*lh<=820) break; }
      var bodyH=lines.length*lh, H0=Math.max(1080,bodyH+560);
      cv.height=H0; ctx=cv.getContext('2d'); ctx.direction='rtl'; ctx.textAlign='center';
      var g=ctx.createLinearGradient(0,0,W,H0); g.addColorStop(0,'#0b1a16'); g.addColorStop(1,'#10312a'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H0);
      ctx.strokeStyle='#c9a227'; ctx.lineWidth=4; ctx.strokeRect(36,36,W-72,H0-72); ctx.lineWidth=1.5; ctx.strokeRect(52,52,W-104,H0-104);
      ctx.fillStyle='#e9cf7a'; ctx.font='56px "Aref Ruqaa",serif'; ctx.fillText('محرابُ العلم',W/2,160);
      ctx.fillStyle='#c9a227'; ctx.font='40px serif'; ctx.fillText('۞',W/2,225);
      var y=(H0-bodyH)/2+fs*0.3+20;
      if(c.head){ ctx.fillStyle='#e9cf7a'; ctx.font='46px "Aref Ruqaa",serif'; ctx.fillText(c.head,W/2,Math.max(300,y-lh*0.9)); }
      ctx.fillStyle='#efe8d4'; ctx.font=fs+'px '+fam;
      lines.forEach(function(l,i){ctx.fillText(l,W/2,y+i*lh+lh*0.6);});
      if(c.foot){ctx.fillStyle='#e9cf7a'; ctx.font='44px "Aref Ruqaa",serif'; ctx.fillText(c.foot,W/2,H0-250);}
      ctx.fillStyle='#b3ad97'; ctx.font='36px "Aref Ruqaa",serif'; ctx.fillText('تعلّم التجويد واقرأ القرآن',W/2,H0-170);
      ctx.fillStyle='#e9cf7a'; ctx.font='38px sans-serif'; ctx.direction='ltr'; ctx.fillText('mehrabalilm.github.io',W/2,H0-112);
    };
    var fl=['64px "Amiri Quran"','46px "Aref Ruqaa"'];
    if(document.fonts&&document.fonts.load){ Promise.all(fl.map(function(f){return document.fonts.load(f,'ا');})).then(run,run); } else run();
  }
  function blobOf(cb){ $q('#fxCv').toBlob(cb,'image/png'); }
  window.fxSend=function(){
    var c=cardContent(), msg=c.share+'\n\n🌿 محراب العلم\n'+APP_URL, m=$q('#fxMsg');
    blobOf(function(b){
      try{
        var f=new File([b],'mehrab-alilm.png',{type:'image/png'});
        if(navigator.canShare&&navigator.canShare({files:[f]})){ navigator.share({files:[f],text:msg}).catch(function(){}); return; }
      }catch(e){}
      window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank');
      if(m) m.textContent='فتحنا واتساب بالنص والرابط. لو عاوز الصورة اضغط "حفظ الصورة" وأرسلها.';
    });
  };
  window.fxSave=function(){ blobOf(function(b){var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='mehrab-alilm.png'; document.body.appendChild(a); a.click(); a.remove(); }); };

  /* ---------- hooks ---------- */
  var _vPage=window.vPage; window.vPage=function(){ var r=_vPage.apply(this,arguments); try{addStar();}catch(e){} return r; };
  var _vM=window.vMushaf; window.vMushaf=function(){ var r=_vM.apply(this,arguments); try{ var h=$q('.section-head'); if(h){ h.insertAdjacentHTML('afterend', bmCard()); } }catch(e){} return r; };
  var _vH=window.vHome; window.vHome=function(){
    var r=_vH.apply(this,arguments);
    try{
      var b=wirdBanner()+hifzBanner();
      if(b){ var rs=$q('.resume'), g=$q('.grp-h'); if(rs) rs.insertAdjacentHTML('afterend', b); else if(g) g.insertAdjacentHTML('beforebegin', b); }
      var db=$q('.dua-banner');
      var grp='<div class="grp-h">رحلتي مع القرآن<small>حفظ ومشاركة</small></div><div class="tiles">'+
        '<div class="tile" onclick="location.hash=\'#/hifz\'"><div class="ibadge"><svg viewBox="0 0 24 24"><path d="M12 21v-9"/><path d="M12 12c0-4 2.5-6 7-6 0 4-2.500 6-7 6z"/><path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z"/></svg></div><h3>الحفظ والورد</h3><p>وردك اليومي ووقته، وحفظك ومراجعتك</p><span class="stat">جديد</span></div>'+
        '<div class="tile" onclick="location.hash=\'#/share\'"><div class="ibadge"><svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg></div><h3>بطاقة مشاركة</h3><p>آية أو فائدة تجويد مع رابط التطبيق</p><span class="stat">جديد</span></div></div>';
      if(db) db.insertAdjacentHTML('beforebegin',grp);
    }catch(e){}
    return r;
  };
  var _r=window.route; window.route=function(){
    var h=location.hash||'#/';
    if(h==='#/hifz'){document.body.classList.remove('reading'); stopPlayer(); unwatchReading(); clearInterval(pTimer); fxHifz(); return;}
    if(h==='#/share'){document.body.classList.remove('reading'); stopPlayer(); unwatchReading(); clearInterval(pTimer); fxShare(); return;}
    return _r.apply(this,arguments);
  };
  window.removeEventListener('hashchange',_r); window.addEventListener('hashchange',window.route);
  window.route();
})();
