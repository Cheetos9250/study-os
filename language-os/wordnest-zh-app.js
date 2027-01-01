/* Language OS Chinese (owner, 2 Jan 2027: a warm look in the spirit of a Thai Chinese-learning app, with our own panda and pictures; screens in Thai).
   Five places in a bar at the bottom: วันนี้ (today), เส้นทาง (the map), ฝึก (games), คลัง (words, stories), โปรไฟล์ (rank, progress, settings).
   This file draws today, the map and the profile; the lessons and games stay in their own files. Loaded last. Colours: wordnest-zh-look.css.
   Nothing new is stored: everything is read from the Chinese schedule and the daily answers. */
'use strict';
(function(){
 /* where each page lives: the tab that is lit while it is open */
 const TAB={home:'home',zhpath:'zhpath',zhplan:'zhpath',zhdict:'zhdict',zhread:'zhdict',zhgrammar:'zhdict',zhme:'zhme',progress:'zhme',settings:'zhme'};
 const tabOf=page=>TAB[page]||'zhgames';
 /* the map: x of every step from the middle, and one curve through them. ROW = height of a step */
 const ROW=112,BEND=[0,62,88,62,0,-62,-88,-62],xOf=i=>BEND[i%BEND.length];
 const curve=(n,mid)=>Array.from({length:n},(_,i)=>{const x=mid+xOf(i),y=i*ROW+36;return i?' C'+(mid+xOf(i-1))+' '+(y-ROW/2)+' '+x+' '+(y-ROW/2)+' '+x+' '+y:'M'+x+' '+y;}).join('');
 /* words by how many days in a row they were remembered: [not yet, 1, 2, passed] */
 const tally=(words,s,dayOf)=>words.reduce((n,w)=>{if(s[w.mid]&&s[w.mid].last!==0)n[dayOf(s[w.mid])]++;return n;},[0,0,0,0]);
 if(typeof module==='object'&&module.exports){module.exports={tabOf,curve,xOf,tally};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames||!window.WordNestPath)return;
 const ZG=window.WordNestZhGames,P=window.WordNestPath,D=window.WordNestZhDays,Panda=window.WordNestPanda;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=n=>Number(n).toLocaleString('en'),zh=t=>'<span lang="zh">'+esc(t)+'</span>';
 const ICON={home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',zhpath:'M6 20a2.5 2.5 0 1 1 0-5h11a3.5 3.5 0 0 0 0-7H9M9 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',zhgames:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',zhdict:'M12 6c-2-1.6-5-2-8-1.6V18c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.4C17 4 14 4.400 12 6zM12 6v13.600',zhme:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500',
  check:'M5 13l4.500 4.500L19 7',fire:'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z',bolt:'M13 3L6 13h5l-1 8 7-10h-5z',go:'M9 5l7 7-7 7'};
 const icon=(k,w=24)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+ICON[k]+'"/></svg>';
 const seal=(hz,tone)=>'<span class="zt-seal'+(tone?' '+tone:'')+'" lang="zh" aria-hidden="true">'+hz+'</span>';
 const bar=(part,label,cls)=>'<div class="zt-bar'+(cls?' '+cls:'')+'" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(part*100)+'"><i style="width:'+Math.max(part>0?3:0,Math.min(100,part*100))+'%"></i></div>';
 const TOPIC={people:'คนและครอบครัว',food:'อาหารและเครื่องดื่ม',time:'เวลาและตัวเลข',study:'เรียนและทำงาน',places:'สถานที่และการเดินทาง',things:'ของใช้และซื้อของ',actions:'การกระทำ',feelings:'ลักษณะและความรู้สึก',other:'คำอื่น ๆ'};
 const FIRST=['สวัสดี สบายดีไหม','ครอบครัวและเครื่องดื่ม','อาหาร เพื่อน และสิ่งของ','ชื่อและการเรียน'];
 const nameOf=b=>b.cat==='h1:start'?FIRST[b.from/2]:TOPIC[b.cat.split(':')[1]]||b.name;
 const LEVELS=['1','2','3','4','5','6','7','x'],LV={7:'คำเสริม',x:'คำในหนังสือ'},levelName=v=>LV[v]||'HSK '+v;
 const sum=(b,k)=>b.nodes.reduce((n,x)=>n+x[k],0),isNow=b=>b.nodes.some(x=>x.state==='now');
 const counts=()=>tally(ZG.words(),ZG.srs().s,D.dayOf);
 const dueWords=()=>{const s=ZG.srs().s,now=Date.now();return D.order(ZG.words().filter(w=>s[w.mid]&&Number(s[w.mid].due||0)<=now).sort((a,b)=>s[a.mid].due-s[b.mid].due),w=>s[w.mid],uStartDay,now);};
 const loading='<div class="zt"><p class="zt-note">กำลังโหลดคำศัพท์…</p></div>';
 /* ---------- วันนี้ ---------- */
 const lessonData=(b,l)=>'data-action="dp-go" data-cat="'+b.cat+'" data-n="'+(b.from+l.n)+'" data-kind="'+l.kind+'" data-from="'+b.from+'" data-count="'+b.nodes.length+'"';
 const stepOf=b=>P.steps(b).find(x=>x.kind==='lesson'&&x.state!=='done');
 const daysHTML=c=>'<ol class="zt-days">'+[['วันที่ 1',c[1]],['วันที่ 2',c[2]],['ผ่านแล้ว',c[3]]].map(([t,n],i)=>'<li class="d'+(i+1)+'"><b>'+num(n)+'</b><span>'+t+'</span></li>').join('')+'</ol>';
 function today(){
  const list=P.chapters();if(!ZG.words().length||!list.length)return loading;
  const c=counts(),r=D.rank(c[3]),b=list.find(isNow),l=b&&stepOf(b),old=l&&P.half(b.cat,b.from+l.n,l),due=dueWords().length,d=dayData(),goal=Math.max(1,Number(data.settings.goal)||10),left=window.WordNestPlan?WordNestPlan.daysLeft():-1;
  const quick=[['zt-pairs','双','ฟังคู่เสียง','แยกวรรณยุกต์ 2 พยางค์','o'],['zt-tone','调','ตรวจเสียงพูด','ดูเส้นเสียงและคะแนน','r'],['zt-order','排','เรียงประโยค','แตะคำให้เป็นประโยค','g'],['zw-start','写','เขียนตัวอักษร','ตามลำดับขีด','b']];
  return '<div class="zt zt-today">'
   +'<section class="zt-hero"><div><h1>'+(d.answered>=goal?'วันนี้ครบเป้าแล้ว เก่งมาก!':'วันนี้เรียนอะไรกันดี')+'</h1><p class="zt-rank">'+zh(r.hz)+' <small>'+esc(r.py)+' · '+esc(r.th)+'</small></p>'
   +bar(r.part,'ความคืบหน้าถึงยศถัดไป')+'<p class="zt-sub">'+(r.next?'อีก '+num(r.left)+' คำถึงยศ '+zh(r.next.hz):'ถึงยศสูงสุดแล้ว')+'</p></div>'+Panda.rank(r.n,'zt-pd')+'</section>'
   +'<div class="dp-top"><div class="dp-stats"><span class="dp-chip" aria-label="เรียนต่อเนื่อง '+streakCount()+' วัน">'+icon('fire')+' <b>'+streakCount()+' วัน</b></span><span class="dp-chip" aria-label="วันนี้ตอบแล้ว '+d.answered+' จากเป้า '+goal+' ข้อ">'+icon('check')+' <b>'+d.answered+'/'+goal+'</b></span></div></div>'
   +'<div class="zt-cols"><div>'
   +(l?'<section class="zt-card zt-next"><p class="zt-kick">บทเรียนต่อไป · '+levelName(P.levelOf(b.cat))+'</p><h2>'+esc(nameOf(b))+'</h2><p class="zt-words" lang="zh">'+l.words.map(w=>'<span><small>'+esc(w.py)+'</small>'+esc(w.hz)+'</span>').join('')+'</p>'
     +'<button type="button" class="btn btn-primary zt-big" '+lessonData(b,l)+'>'+(old||l.done?'เรียนต่อ':'เริ่มบทเรียน')+'</button></section>'
    :'<section class="zt-card"><h2>เรียนครบทุกบทแล้ว</h2><p>ทบทวนคำที่ถึงกำหนดเพื่อให้จำได้นาน</p></section>')
   +'<section class="zt-card zt-review"><div class="zt-row">'+seal('复')+'<div><h2>'+(due?'ทบทวน '+num(due)+' คำ':'ไม่มีคำค้างทบทวน')+'</h2><p>จำได้ 3 วันติดกันถึงจะผ่าน ลืมเมื่อไรคำจะกลับมา</p></div></div>'+daysHTML(c)
   +(due?'<div class="zt-acts"><button type="button" class="btn btn-primary" data-action="zt-review">ทบทวน '+Math.min(10,due)+' คำ</button><button type="button" class="btn btn-outline" data-page="studymerge">ใช้บัตรคำ</button></div>':'')+'</section></div><div>'
   +(left>=0?'<button type="button" class="zt-card zt-exam" data-action="zp-open">'+seal('考')+'<span><b>'+(left?'อีก '+left+' วันสอบ HSK 3':'วันนี้สอบ HSK 3 加油!')+'</b><small>'+new Date(WordNestPlan.exam()+'T00:00:00').toLocaleDateString('th-TH',{day:'numeric',month:'long',year:'numeric'})+' · เปิดแผน</small></span>'+icon('go',20)+'</button>':'')
   +'<h2 class="zt-h">ฝึกเร็ว ๆ</h2><div class="zt-quick">'+quick.map(([a,hz,t,sub,tone])=>'<button type="button" class="zt-tile" data-action="'+a+'">'+seal(hz,tone)+'<span><b>'+t+'</b><small>'+sub+'</small></span></button>').join('')+'</div></div></div></div>';
 }
 homeHTML=today;
 /* ---------- เส้นทาง ---------- */
 let lv=null,open=null;                                // the level and the chapter shown, when chosen
 const MARK={lesson:null,practice:'练',review:'复',speak:'说'},KIND={practice:'ฝึกซ้ำ',review:'ทบทวนทั้งบท',speak:'ฝึกพูด'};
 function trailHTML(b){
  const steps=P.steps(b),cur=steps.find(x=>x.kind==='lesson'&&x.state!=='done'),W=360,H=(steps.length-1)*ROW+72,done=cur?steps.indexOf(cur):steps.length-1;
  return '<div class="zt-trail"><svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" aria-hidden="true"><path class="way" d="'+curve(steps.length,W/2)+'"/><path class="gone" d="'+curve(done+1,W/2)+'"/><path class="dash" d="'+curve(steps.length,W/2)+'"/></svg><ol>'
   +steps.map((l,i)=>{const on=l===cur&&isNow(b),ok=l.state==='done',n=b.from+l.n+1,x=xOf(i),name=KIND[l.kind]||'บทเรียนที่ '+n;
    return '<li class="'+(on?'now':ok?'done':'open')+' k-'+l.kind+'" style="--x:'+x+'px"><button type="button" class="zt-node" '+lessonData(b,l)+(on?' aria-current="step"':'')+' aria-label="'+esc(name+(ok?' เสร็จแล้ว':'')+(l.kind==='lesson'?': '+l.words.map(w=>w.hz).join(' '):''))+'">'+(ok?icon('check',30):l.kind==='lesson'?n:'<span lang="zh">'+MARK[l.kind]+'</span>')+'</button>'
     +'<span class="zt-lab'+(x>0?' l':'')+'" aria-hidden="true">'+(l.kind==='lesson'?'<b lang="zh">'+l.words.slice(0,3).map(w=>esc(w.hz)).join(' ')+(l.words.length>3?' …':'')+'</b>':'<b>'+name+'</b>')+(on?'<em>'+(l.done||P.half(b.cat,b.from+l.n,l)?'เรียนต่อ':'เริ่มตรงนี้')+'</em>':'')+'</span>'
     +(on?Panda.svg('wave','zt-me'+(x>0?' r':'')):'')+'</li>';}).join('')+'</ol></div>';
 }
 function map(){
  const list=P.chapters();if(!ZG.words().length||!list.length)return loading;
  const now=list.find(isNow)||list[list.length-1],level=lv||P.levelOf(now.cat),mine=list.filter(b=>P.levelOf(b.cat)===level);
  const show=mine.find(b=>b.key===open)||(open===''?null:mine.find(isNow)||mine.find(b=>sum(b,'done')<sum(b,'total'))||mine[0]);
  const part=v=>{const a=list.filter(b=>P.levelOf(b.cat)===v),t=a.reduce((n,b)=>n+sum(b,'total'),0);return t?a.reduce((n,b)=>n+sum(b,'done'),0)/t:null;};
  return '<div class="zt zt-map"><h1>เส้นทาง</h1><p class="zt-sub">จากศูนย์ถึง HSK 6 แตะบทไหนก่อนก็ได้ ไม่มีล็อก</p>'
   +'<div class="zt-levels" role="group" aria-label="ระดับ">'+LEVELS.map(v=>[v,part(v)]).filter(x=>x[1]!==null).map(([v,p])=>'<button type="button" data-action="zt-level" data-v="'+v+'" aria-pressed="'+(v===level)+'"><b>'+levelName(v)+'</b><small>'+(p>=1?'ครบแล้ว':Math.floor(p*100)+'%')+'</small></button>').join('')+'</div>'
   +mine.map((b,i)=>{const t=sum(b,'total'),n=sum(b,'done'),on=b===show;
    return '<section class="zt-stop'+(on?' on':'')+(n>=t?' ok':'')+'"><button type="button" class="zt-sign" data-action="zt-open" data-key="'+(on?'':b.key)+'" aria-expanded="'+on+'"><span class="zt-ring" style="--p:'+(n/t*100)+'%"><i>'+(n>=t?icon('check',22):i+1)+'</i></span><span><b>'+esc(nameOf(b))+'</b><small>เรียนแล้ว '+n+' จาก '+t+' คำ</small></span>'+icon('go',20)+'</button>'+(on?trailHTML(b):'')+'</section>';}).join('')+'</div>';
 }
 /* ---------- โปรไฟล์ ---------- */
 function me(){
  if(!ZG.words().length)return loading;
  const c=counts(),r=D.rank(c[3]),all=Object.values(data.days||{}),ans=all.reduce((n,d)=>n+(+d.answered||0),0),right=all.reduce((n,d)=>n+Math.min(+d.answered||0,+d.correct||0),0);
  const deck=uDeck('zh'),s=ZG.srs().s,by={};for(const w of ZG.words()){const v=deck.level&&deck.level[w.hz]<=3?deck.level[w.hz]:(window.WordNestLevels||{})[w.hz];if(v){by[v]=by[v]||[0,0];by[v][1]++;if(D.passed(s[w.mid]))by[v][0]++;}}
  const pinyin=!data.settings.hidePinyin,line=(attr,t,sub)=>'<button type="button" '+attr+'><span><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+icon('go',18)+'</button>',T=window.StudyTheme,mode={auto:'ตามเครื่อง',light:'สว่าง',dark:'มืด'};
  return '<div class="zt zt-mepage"><section class="zt-hero zt-mehero">'+Panda.rank(r.n,'zt-pd')+'<div><h1>'+zh(r.hz)+'</h1><p class="zt-rank"><small>'+esc(r.py)+' · '+esc(r.th)+'</small></p>'+bar(r.part,'ความคืบหน้าถึงยศถัดไป')+'<p class="zt-sub">จำได้จริง '+num(c[3])+' คำ'+(r.next?' · อีก '+num(r.left)+' คำถึง '+zh(r.next.hz):'')+'</p></div></section>'
   +'<div class="zt-nums"><div><b>'+num(c[3])+'</b><span>คำที่ผ่านแล้ว</span></div><div><b>'+streakCount()+'</b><span>วันต่อเนื่อง</span></div><div><b>'+(ans?Math.round(right/ans*100)+'%':'–')+'</b><span>ตอบถูก</span></div></div>'
   +'<div class="zt-cols"><div><section class="zt-card"><h2>ยศของแพนด้า</h2><p>นับเฉพาะคำที่จำได้ 3 วันติดกัน</p><ol class="zt-ranks">'+D.RANKS.map(x=>'<li class="'+(x.n===r.n?'me':x.n<r.n?'had':'')+'"'+(x.n===r.n?' aria-current="true"':'')+'>'+Panda.rank(x.n).replace('pd-wave','')+'<b lang="zh">'+x.hz+'</b><small>'+num(x.from)+' คำ</small></li>').join('')+'</ol></section></div><div>'
   +'<section class="zt-card"><h2>คำที่ผ่านแล้วในแต่ละระดับ</h2>'+Object.keys(by).map(v=>'<div class="zt-lv"><span>HSK '+v+'</span>'+bar(by[v][0]/by[v][1],'HSK '+v)+'<small>'+num(by[v][0])+'/'+num(by[v][1])+'</small></div>').join('')+'</section>'
   +'<section class="zt-list">'+line('data-action="zp-open"','แผนสอบ HSK 3')+line('data-page="progress"','สถิติการเรียน')
    +line('data-action="wn-pinyin"','พินอิน',pinyin?'แสดงอยู่':'ซ่อนอยู่')+(T?line('data-action="zt-theme"','สีหน้าจอ',mode[T.mode()]||''):'')
    +line('data-page="settings"','ตั้งค่า','เป้าต่อวัน สำรองข้อมูล ซิงก์')+'<a href="./?lang=en"><span><b>ไปฝั่งภาษาอังกฤษ</b></span>'+icon('go',18)+'</a><a href="../"><span><b>กลับไป Study OS</b></span>'+icon('go',18)+'</a></section></div></div></div>';
 }
 /* ---------- frame ---------- */
 const nav=document.querySelector('.mobile-nav');
 nav.setAttribute('aria-label','เมนูหลัก');
 nav.innerHTML=[['home','วันนี้'],['zhpath','เส้นทาง'],['zhgames','ฝึก'],['zhdict','คลัง'],['zhme','โปรไฟล์']].map(([p,t])=>'<button type="button" data-page="'+p+'">'+icon(p)+'<span>'+t+'</span></button>').join('');
 const main=document.getElementById('mainContent');
 function light(){const t=tabOf(ui.page);nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.page===t;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
 new MutationObserver(light).observe(main,{childList:true});
 const MINE={zhpath:map,zhme:me};
 let was='';
 const baseRender=render;
 render=function(){
  const mine=MINE[ui.page];
  if(!mine){was=ui.page;return baseRender();}
  updateChrome();main.innerHTML=mine();
  if(ui.page==='zhpath'&&was!=='zhpath'){const b=main.querySelector('li.now');if(b)b.scrollIntoView({block:'center',behavior:'instant'});}          // the map opens at the next lesson
  was=ui.page;
 };
 const top=()=>window.scrollTo({top:0,behavior:'instant'});
 const BACK='กลับหน้าวันนี้';
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zt-level'){lv=el.dataset.v;open=null;render();return;}
  if(a==='zt-open'){const key=el.dataset.key;open=key;render();if(key){const b=main.querySelector('.zt-stop.on');if(b)b.scrollIntoView({block:'start',behavior:'instant'});}return;}
  if(a==='zt-theme'){StudyTheme.cycle();render();return;}
  if(a==='zt-order'){ZG.ready().then(()=>{ZG.start('bank');ui.page='zhgames';render();top();});return;}
  if(a==='zt-review'){const pick=dueWords().slice(0,10);if(pick.length<1)return render();
   ZG.ready().then(()=>{ZG.state.miss=false;ZG.start(pick.length<4?'type':'mix',pick);ZG.state.back=false;ZG.state.set=BACK;ui.page='zhgames';render();top();});return;}
  if(a==='zg-menu'&&ZG.state.set===BACK){ZG.hush();ZG.state.set=null;ZG.state.mode='';ui.page='home';render();top();return;}
  return baseHandle(el);
 };
 render();
})();
