/* Language OS Chinese games (?lang=zh): Match, Listen, Pinyin, Meaning, Tones, Type pinyin and Speak over the 279 Chinese
   flashcards, for all words or only the ones I keep missing.
   Progress goes into the Chinese flashcard schedule (zh-vocab-v1-srs, already backed up and synced):
   - a wrong answer counts as "Again" (the word comes back soon);
   - a right answer on a word that is due or new counts as "Good"; a right answer on a word that is not due yet changes nothing.
   No new storage keys. Deep link: language-os/?lang=zh&game=match|listen|pinyin|meaning|type|speak[&miss=1] */
'use strict';
(function(){
 /* ---------- pinyin helpers (also used by tests) ---------- */
 const MARK={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
 const TONE_MARK=['','\u0304','\u0301','\u030c','\u0300'];
 const PY_OK=/^[a-zü'\s\u0300\u0301\u0304\u030c\u0308]+$/i;
 const nfd=s=>String(s||'').normalize('NFD');
 function toneless(py){return nfd(py).replace(/[\u0300\u0301\u0304\u030c]/g,'').normalize('NFC');}
 function toneOf(syl){for(const ch of nfd(syl))if(MARK[ch])return MARK[ch];return 5;}
 /* put tone 1–5 on a toneless syllable: a/e first, then o in "ou", else the last vowel */
 function withTone(syl,t){
  const base=toneless(syl).replace(/v|u:/g,'ü');if(t<1||t>4)return base;
  let i=base.search(/[ae]/i);if(i<0)i=base.toLowerCase().indexOf('ou');
  if(i<0){const m=[...base.matchAll(/[iouü]/gi)];if(!m.length)return base;i=m[m.length-1].index;}
  return nfd(base.slice(0,i+1)).concat(TONE_MARK[t]).normalize('NFC')+base.slice(i+1);
 }
 /* "ni3 hao3", "ni3hao3", "nǐ hǎo", "Ni Hao" → "nǐhǎo" / "nihao" (lower case, no spaces) */
 function normPy(s){
  s=String(s||'').toLowerCase().trim().replace(/u:|v/g,'ü').normalize('NFC');
  s=s.replace(/([a-zü\u0300-\u036f]+)([1-5])/g,(m,syl,d)=>withTone(syl,+d));
  return s.replace(/[\s'’\-]/g,'').normalize('NFC');
 }
 const noUml=s=>nfd(s).replace(/\u0308/g,'').normalize('NFC');
 function sameLetters(a,b){return toneless(normPy(a))===toneless(normPy(b));}
 /* up to 4 tone-marked spellings: the right one and others with different tones */
 function toneOptions(py,rnd=Math.random){
  const syl=String(py).trim().split(/\s+/),out=[syl.join(' ')],seen=new Set(out);let guard=0;
  while(out.length<4&&guard++<60){
   const v=syl.map(s=>s),k=Math.floor(rnd()*v.length),t=toneOf(v[k]);
   let n=1+Math.floor(rnd()*4);if(n===t)n=n%4+1;v[k]=withTone(v[k],n);
   if(syl.length>1&&rnd()<.4){const k2=Math.floor(rnd()*v.length);if(k2!==k)v[k2]=withTone(v[k2],1+Math.floor(rnd()*4));}
   const s=v.join(' ');if(!seen.has(s)){seen.add(s);out.push(s);}
  }
  return out;
 }
 /* 儿 at the end of a word is no syllable of its own: "nǎ r" is written nǎr, like yì diǎnr */
 const erhua=s=>String(s||'').replace(/(\p{L}) r(?![\p{L}\p{M}\d'])/gu,'$1r');
 /* the separate meanings of a gloss: "a bit; a little" and "a little bit" both contain "little", so they must never be offered
    against each other as right and wrong (owner, 13 Dec 2026); nor "there" and "over there", "how" and "how?" (his clip of 28 Dec 2026) */
 const senses=s=>String(s).toLowerCase().replace(/\([^)]*\)/g,'').split(/[;,\/·]| or /).map(p=>p.trim().replace(/[?!.…]+$/,'').replace(/^(to be|to|a|an|the|over) /,'').replace(/ bit$/,'')).filter(Boolean);
 const PY={toneless,toneOf,withTone,normPy,sameLetters,toneOptions,erhua,senses};
 if(typeof module==='object'&&module.exports){module.exports=PY;return;}
 window.WordNestPinyin=PY;
 /* styles of the lesson screen, for the English lessons (index.html) too; more in wordnest-duo.css */
 const css=document.createElement('style');
 css.textContent='.zg-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;margin:16px 0}'
  +'.zg-mode{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:16px 18px;background:var(--panel);color:var(--text);border:var(--bw,3px) solid var(--ink);border-radius:var(--r,10px);font:inherit}'
  +'.zg-mode:hover{background:var(--panel-2)}.zg-mode b{font:600 17px var(--ui)}.zg-mode small{color:var(--muted);font-size:14px;line-height:1.4}.zg-ic{display:none}'
  +'.zg-q{text-align:center;margin:6px 0 14px}.zg-big{font:700 clamp(54px,12vw,88px)/1.15 "Noto Sans SC","PingFang SC","Hiragino Sans GB",system-ui,sans-serif;margin:8px 0}'
  +'.zg-py{font-size:20px;font-weight:700;margin:0 0 6px}.zg-hzs{font-size:20px;font-weight:700}'
  +'.zg-bigpic{display:block;width:100%;max-width:180px;height:auto;margin:6px auto 14px}.zg-zhline{margin:0}.zg-enw{font-weight:700}.zg-match{display:grid;gap:30px}.zg-match>div{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}.zg-tile{min-height:56px;margin:0 0 10px;text-align:center;overflow-wrap:anywhere}'
  +'.zg-hz{font-size:24px;font-weight:700}.zg-tile.zg-on{background:var(--blue-soft)}'
  +'.u-option[lang=zh]{font-size:24px;font-weight:700}.u-option.zg-tone{font-size:20px;font-weight:700}.zg-miss{display:grid;gap:8px}.zg-miss small{font-size:14px;font-weight:600;color:var(--muted)}'
  +'.zg-type{margin:0 0 6px}.zg-type .pill-row{flex-wrap:wrap}.zg-type input{flex:1;min-width:0;min-height:48px;font-size:20px;padding:0 12px}'
  +'@media(max-width:520px){.zg-tile{font-size:14px;padding:8px}.zg-tile.zg-hz{font-size:22px}}';
 document.head.appendChild(css);
 if(!window.WORDNEST||WORDNEST.lang!=='zh')return;

 const MODES=[
  ['match','🧩','Match','Pair each word with its meaning'],
  ['listen','🎧','Listen','Hear the word, pick the characters'],
  ['pinyin','🔤','Pinyin','See the characters, pick the pinyin'],
  ['meaning','💬','Meaning','See the characters, pick the meaning'],
  ['type','⌨️','Type pinyin','Type the pinyin: nǐ hǎo or ni3 hao3'],
  ['speak','🎤','Speak','Say the word; the app checks it'],
  ['dictate','👂','Dictation','Hear the word, type its pinyin'],
  ['sentence','✍️','Sentences','Type the pinyin of a whole sentence'],
  ['bank','🧱','Build','Tap word tiles to build the sentence']];
 const ROUND=10,PAIRS=5;
 const G={mode:'',mix:false,cat:'all',miss:false,items:[],i:0,answer:null,sel:null,typed:'',heard:'',score:0,missed:[],board:null};
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 function deck(){return typeof uDeck==='function'?uDeck('zh'):null;}
 /* raw card: [cat, characters, back, ref, id, short meaning, full, [characters, pinyin, pinyin]] */
 function words(){
  const d=deck();if(!d)return [];
  return d.cards.map(x=>{
   const py=(Array.isArray(x[7])&&x[7][1])||((/\*\*([^*]+)\*\*/.exec(x[2]||'')||[])[1])||'';
   const lines=String(x[5]||x[2]||'').replace(/\*\*/g,'').split('\n').map(s=>s.trim()).filter(Boolean);
   return {cat:x[0],hz:String(x[1]||''),py:String(py).trim(),en:lines[0]||'',alt:x[8]||'',mid:x[4]};
  }).filter(w=>w.hz&&w.py&&w.en);
 }
 /* answers show one English meaning (owner, 12 Dec 2026); w.alt is the full English, w.en the Thai of the flashcard */
 const NOTE=/^(surname|variant|old variant|CL:|abbr\.|\(bound form\))/i;
 const meaning=w=>{if(!w.alt)return w.en;const s=String(w.alt).split(';').map(x=>x.trim()).filter(Boolean);return s.find(x=>!NOTE.test(x))||s[0]||w.en;};
 /* the first Thai meaning, without its note; a measure word's "ลักษณนาม:" only names the kind of word */
 const thaiOf=w=>{const t=w.alt?String(w.en).replace(/\([^)]*\)/g,'').trim().split(/[\s;,/]/)[0]:'';return t.endsWith(':')?'':t;};
 const sensesOf=w=>meaning(w)+';'+(w.alt||'')+';'+thaiOf(w);          // the shown meaning plus the rest, so same-meaning words are never set against each other
 function srs(){return uReadSrs(deck());}
 /* a word saved from a story is in the review queue but not studied yet: its entry has last:0 (owner, 24 Dec 2026) */
 const learned=v=>!!v&&v.last!==0;
 const seen=()=>Object.fromEntries(Object.entries(srs().s).filter(([,v])=>learned(v)));
 const isMiss=v=>!!v&&(Number(v.lapses)>0||Number(v.last)===1);
 /* the filter is one chapter or one topic ("t:food") */
 const inCat=(w,cat)=>cat==='all'||w.cat===cat||(cat.startsWith('t:')&&!!window.WordNestTopics&&'t:'+WordNestTopics.of(w.hz)===cat);
 /* a card with a sign in it (喝8+1) has no fixed way to say it: never asked in Speak */
 const sayable=w=>!/\p{S}/u.test(w.hz);
 function pool(mode){
  const s=srs().s,now=Date.now();
  let all=words().filter(w=>inCat(w,G.cat));
  if(G.miss)all=all.filter(w=>isMiss(s[w.mid]));
  if(mode==='tones'||mode==='type'||mode==='dictate')all=all.filter(w=>PY_OK.test(nfd(w.py)));
  if(mode==='speak')all=all.filter(sayable);
  const due=all.filter(w=>s[w.mid]&&Number(s[w.mid].due||0)<=now),fresh=all.filter(w=>!s[w.mid]),rest=all.filter(w=>s[w.mid]&&Number(s[w.mid].due||0)>now);
  return WordNestZhDays.order(shuffle(due),w=>s[w.mid],uStartDay,now).concat(shuffle(fresh),shuffle(rest));                 // due words first (those on day 1 or 2 before all), then new, then the rest
 }
 /* record one answer in the Chinese schedule */
 function record(w,correct,kept){          // kept: a held answer being saved now, already counted
  if(w.sent){if(window.WordNestSync)WordNestSync.count(correct,'zs:'+w.mid);return;}          // a sentence is not a card: it only counts toward the daily goal, nothing else is saved
  if(window.WordNestSync&&!kept)WordNestSync.count(correct,'zh:'+w.mid);                 // every answer counts toward the daily goal
  if(w.bank)return;          // a word of the HSK 4-6 bank has no card (wordnest-zh-dict.js)
  const d=deck();if(!d||typeof uSchedule!=='function')return;
  const p=uReadSrs(d),cur=learned(p.s[w.mid])?p.s[w.mid]:undefined,now=Date.now(),isDue=!cur||Number(cur.due||0)<=now;
  if(correct&&!isDue)return;
  /* a path lesson left half way does not mark its new words as studied (owner, 13 Dec 2026): they are saved when the lesson ends */
  if(!cur&&G.hold&&ui.page==='zhgames'){G.held.push([w,correct]);return;}
  const day=uStartDay(now);if(p.m.day!==day){p.m.day=day;p.m.newDone=0;}
  if(!cur)p.m.newDone=(Number(p.m.newDone)||0)+1;
  p.s[w.mid]=uSchedule(cur,correct?3:1);
  store(d,p);
 }
 function store(d,p){
  try{const old=JSON.parse(localStorage.getItem(d.markKey+'-srs')||'{}')||{};localStorage.setItem(d.markKey+'-srs',JSON.stringify({...old,s:p.s,m:p.m}));}catch{toast('Could not save progress');return false;}
  if(window.StudyCloud)StudyCloud.dirty();
  return true;
 }
 /* Read: put a word in the review queue, due now. A word that already has a schedule is left alone. ts:1 makes any real answer
    from another device win the sync merge, so saving can never replace study progress. */
 const inReview=hz=>{const s=srs().s;return words().some(w=>w.hz===hz&&s[w.mid]);};
 function save(w){
  const d=deck();if(!d||inReview(w.hz))return false;
  const p=uReadSrs(d);p.s[w.mid]={st:'learn',step:0,ease:2.5,ivl:0,lapses:0,ts:1,due:Date.now(),last:0};
  return store(d,p);
 }
 /* Android Chrome drops a speak() that comes right after cancel(), and collects an utterance nobody holds: wait a moment and keep it in a variable */
 let said=null,sayTimer=0,quietUntil=0;
/* sounds never run into each other (owner, 13 Dec 2026): a word waits for the right / wrong chime to end, and a new question stops the old word */
function hush(){clearTimeout(sayTimer);if('speechSynthesis' in window)speechSynthesis.cancel();}
function chime(ms){hush();quietUntil=Date.now()+ms;}
 /* done(true) when the text was read to the end, done(false) when the voice failed or was stopped */
 function say(text,rate,done,pitch){
  if(!('speechSynthesis' in window)){toast('This browser cannot read aloud');return;}
  clearTimeout(sayTimer);speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=rate||.8;if(pitch)u.pitch=pitch;said=u;
  if(done){u.onend=()=>done(true);u.onfail=()=>done(false);}          // onfail: also called by useVoice when its second try fails
  if(typeof useVoice==='function')useVoice(u);
  if(done&&!u.onerror)u.onerror=u.onfail;
  sayTimer=setTimeout(()=>{try{speechSynthesis.resume();}catch{}speechSynthesis.speak(u);},Math.max(60,quietUntil-Date.now()));
 }
 function distinct(){const taken=new Set();return text=>{const s=senses(text);if(s.some(x=>taken.has(x)))return false;s.forEach(x=>taken.add(x));return true;};}
 function options(w,field,list){
  if(field==='tone')return shuffle(toneOptions(w.py));
  const val=x=>field==='mean'?meaning(x):x[field];
  /* wrong answers that look or sound like the right one (owner, 13 Dec 2026): a shared character, the same sound without tones, the same first
     syllable or length rank first; a little randomness keeps the choices changing. Shortcut: scans the whole list each question, fine for ~2300 words. */
  const out=[val(w)],seen=new Set(out),fresh=field==='mean'?distinct():()=>true,tl=x=>toneless(x.py).replace(/\s+/g,''),syl=x=>toneless(x.py).split(/\s+/)[0],mine=new Set(w.hz);
  const score=x=>[...x.hz].filter(c=>mine.has(c)).length*4+(tl(x)===tl(w)?4:0)+(syl(x)===syl(w)?1:0)+(x.hz.length===w.hz.length?1:0)+(x.cat===w.cat?1:0)+Math.random()*1.5;
  /* Listen: a word that sounds exactly the same (前 / 钱, both qián) cannot be told apart by ear, so it is never offered as a wrong answer */
  const ranked=list.filter(x=>x.hz!==w.hz&&!(field==='hz'&&normPy(x.py)===normPy(w.py))).map(x=>[score(x),x]).sort((p,q)=>q[0]-p[0]);
  const sense=x=>field==='mean'?sensesOf(x):val(x);
  fresh(sense(w));
  for(const [,x] of ranked){if(out.length>=4)break;const v=val(x);if(!v||seen.has(v)||!fresh(sense(x)))continue;seen.add(v);out.push(v);}
  return shuffle(out);
 }
 /* picture questions: the right word and two other words that have a picture (wordnest-emoji.js) */
 /* every pictured word has a real photo ('p:name', language-os/pics/scene); only digits, arrows and colours are drawings (owner, 25 Dec 2026) */
 const pic=hz=>(window.WordNestEmoji||{})[hz]||'';
 const picSrc=e=>e.startsWith('p:')?'./pics/scene/'+e.slice(2)+'.jpg':'./pics/'+[...e].map(c=>c.codePointAt(0).toString(16)).filter(x=>x!=='fe0f').join('-')+'.svg';      // a photo, or the flat picture for an emoji
 function pictureOptions(w,list){
  if(!pic(w.hz))return null;
  const near=window.WordNestNear||(()=>false),seen=new Set([w.hz,pic(w.hz)]),pick=[],fresh=distinct(),isPhoto=x=>pic(x.hz).startsWith('p:'),alike=list.filter(x=>pic(x.hz)&&isPhoto(x)===isPhoto(w));          // a photo stands among photos, a drawing among drawings: the odd one would give itself away
  fresh(sensesOf(w));
  for(const x of shuffle(alike.filter(x=>x.cat===w.cat)).concat(shuffle(alike),shuffle(list))){if(pick.length>=2)break;if(x.hz===w.hz||!pic(x.hz)||seen.has(x.hz)||seen.has(pic(x.hz))||near(w.hz,x.hz)||pick.some(p=>near(p,x.hz))||!fresh(sensesOf(x)))continue;seen.add(x.hz);seen.add(pic(x.hz));pick.push(x.hz);}
  return pick.length===2?shuffle([w.hz].concat(pick)):null;
 }
 /* "Select the word that matches the picture" (owner, 13 Dec 2026): the picture is the question, the choices are words with their pinyin */
function revHTML(it,w,found,head){
  const byHz=new Map(words().map(x=>[x.hz,x])),e=pic(w.hz);
  const cards=it.opts.map((o,k)=>{const x=byHz.get(o)||{hz:o,py:''},cls=found?(o===w.hz?' right':k===G.answer?' wrong':''):k===G.sel?' zg-sel':'';
   return '<button class="u-option zg-pic zg-wc'+cls+'" data-action="zg-pick" data-k="'+k+'" aria-pressed="'+(k===(found?G.answer:G.sel))+'" '+(found?'disabled':'')+'><b lang="zh">'+esc(o)+'</b><small>'+esc(x.py)+'</small><kbd aria-hidden="true">'+(k+1)+'</kbd></button>';}).join('');
  return head+'<div class="zg-q"><p class="zg-picq">Select the word that matches the picture</p><img class="'+(e.startsWith('p:')?'zg-scene':'zg-bigpic')+'" src="'+picSrc(e)+'" alt="Picture" width="480" height="320"></div><div class="zg-pics">'+cards+'</div>'
   +(found?feedback(w,it.opts[G.answer]===w.hz):'<button type="button" class="btn btn-primary zg-check" data-action="zg-check" '+(G.sel===null?'disabled':'')+'>Check</button>')+'</div>';
 }
 function picHTML(it,w,found,head){
  if(it.rev)return revHTML(it,w,found,head);
  const byHz=new Map(words().map(x=>[x.hz,x]));
  const cards=it.opts.map((o,k)=>{const x=byHz.get(o)||{hz:o,py:''},cls=found?(o===w.hz?' right':k===G.answer?' wrong':''):k===G.sel?' zg-sel':'';
   const e=pic(o);return '<button class="u-option zg-pic'+(e.startsWith('p:')?' zg-photo':'')+cls+'" data-action="zg-pick" data-k="'+k+'" aria-pressed="'+(k===(found?G.answer:G.sel))+'" '+(found?'disabled':'')+'><span class="zg-pic-img" aria-hidden="true"><img src="'+picSrc(pic(o))+'" alt="" width="96" height="96" onerror="this.remove()"></span><span class="zg-pic-txt"><b>'+esc(x.py?meaning(x).split(/[;(]/)[0].trim()||meaning(x):o)+'</b></span><kbd aria-hidden="true">'+(k+1)+'</kbd></button>';}).join('');
  return head+'<div class="zg-q"><p class="zg-picq">Select the correct picture</p><div class="zg-ask-word"><button type="button" class="btn btn-primary" data-action="zg-say" aria-label="Play the word">♫</button><span><small>'+esc(w.py)+'</small><b lang="zh">'+esc(w.hz)+'</b></span></div></div><div class="zg-pics">'+cards+'</div>'
   +(found?feedback(w,it.opts[G.answer]===w.hz):'<button type="button" class="btn btn-primary zg-check" data-action="zg-check" '+(G.sel===null?'disabled':'')+'>Check</button>')+'</div>';
 }
 /* every question plays its word when it appears */
 const speaksOnShow=it=>!!it&&['listen','tones','dictate','meaning','pinyin','type','speak'].includes(G.mode)||!!it&&G.mode==='bank'&&!['zh','gap','fill'].includes(it.dir)||!!it&&G.mode==='trans'&&!it.toZh;
 const FIELD={listen:'hz',pinyin:'py',meaning:'mean',tones:'tone'};
 const rightOf=(mode,w)=>mode==='listen'?w.hz:mode==='pinyin'?w.py:mode==='tones'?w.py.trim().split(/\s+/).join(' '):meaning(w);
 /* a path lesson: one word per question, each asked a different way (read, listen, picture, type, listen again, speak) */
 const KINDS=['meaning','listen','pic','type','listen','speak'];
 const EASY=['pic','meaning'];          // a word met for the first time: see it and pick it out; no listening-only, typing or saying yet
 function mixItems(list,all,seen){
  const ks=KINDS.filter(k=>k!=='speak'||SR);
  return list.map((w,i)=>{
   const fresh=seen&&!seen[w.mid]&&!(w.also||[]).some(m=>seen[m]);
   let k=fresh?EASY[0]:ks[i%ks.length];const it={w,opts:[],isNew:!!fresh};
   if(k==='pic'||k==='meaning'){const o=pictureOptions(w,all);          // a word with a picture is always picked from picture cards (owner, 13 Dec 2026)
    if(o){it.pic=true;it.opts=o;k='meaning';}else if(k==='pic')k=fresh||w.hz.codePointAt(0)%2?'meaning':'listen';}          // no picture: half read, half listen
   if((k==='type'||k==='tones')&&!PY_OK.test(nfd(w.py))||k==='speak'&&!sayable(w))k='meaning';
   if(!it.pic&&FIELD[k])it.opts=options(w,FIELD[k],all);
   it.mode=k;return it;
  });
 }
 const syncMode=()=>{const it=G.items[G.i];if(G.mix&&it){G.mode=it.mode;G.board=it.board||null;}};          // the screens read G.mode, so it follows the question
 /* Sentences: the lines of stories.json, sentences.json (HSK 1–3), tatoeba.json and hsk-sentences.json. A line becomes a question only when every word has pinyin in the deck. Nothing is stored. */
 let SEN=null,RAW=null,SENN=0;
 function buildSentences(j){
  const py=new Map(words().map(w=>[w.hz,w.py])),HZ=/\p{Script=Han}/u,out=[];
  (j||[]).filter(st=>st.level<=3).forEach((st,a)=>st.lines.forEach((l,b)=>{
   const t=l[0].split(/ (?=[^\u0000-ɏ])/).map(x=>{const i=x.indexOf(':'),hz=i<0?x:x.slice(0,i);return{hz,py:i<0?(HZ.test(hz)?py.get(hz)||'':''):erhua(x.slice(i+1))};});
   const han=t.filter(x=>HZ.test(x.hz)),p=han.map(x=>x.py.trim()).join(' ');
   if(han.length>=3&&han.every(x=>x.py)&&PY_OK.test(nfd(p)))out.push({sent:true,toks:han,mid:l[4]?'t'+l[4][0]:a+'-'+b,hz:t.map(x=>x.hz).join(''),py:p,en:l[1],cat:'sentence',alt:l[2]||[],img:l[3]||'',src:l[4]||null});
  }));
  return out;
 }
 function fetchSentences(){const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
  return Promise.all([get('./stories.json?v=4'),get('./sentences.json?v=5').catch(()=>[])]).then(([st,more])=>{RAW=st.concat({level:1,lines:more});SENN=words().length;const b=buildSentences(RAW);SEN=b.length?b:null;if(SEN)moreSentences(get);});}          // an empty list means the deck was not ready: try again next time
 /* Tatoeba sentences (24 Dec 2026; tatoeba.json, built by scripts/build-tatoeba.cjs): a big file, so it comes after the hand-written lines and nothing waits for it.
    w.src = [Chinese id, its author, English id, its author] marks them: written by many people, so they are never the wrong choices next to a right one
    (they may mean the same) and are never asked as "Write this in Chinese" (other word orders may be right too).
    HSK sentences (25 Dec 2026; hsk-sentences.json, built by scripts/build-hsk-sentences.cjs) follow the same rules; their w.src is only [id]. */
 const TT={},FILES={
  './hsk-sentences.json?v=2':j=>j.map(r=>[r[0],r[1],null,null,[r[2]]]),
  './tatoeba.json?v=3':j=>j.rows.map(r=>[r[0],r[1],null,null,[r[2],j.authors[r[3]],r[4],j.authors[r[5]]]])
 };
 function moreSentences(get){for(const [u,rows] of Object.entries(FILES)){if(TT[u])continue;TT[u]=true;
  get(u).then(j=>{RAW=RAW.concat({level:1,lines:rows(j)});SENN=words().length;SEN=buildSentences(RAW);},()=>{TT[u]=false;});}}
 const few=a=>a.length>300?Array.from({length:200},()=>a[Math.floor(Math.random()*a.length)]):a;          // enough sentences to take extra tiles from
 /* sentences for you: those with at most one word you have not studied come first, in a random order */
 const easyFirst=list=>{const had=seen(),know=new Set(words().filter(w=>had[w.mid]||(w.also||[]).some(m=>had[m])).map(w=>w.hz)),odd=x=>Math.max(1,new Set(x.toks.filter(t=>!know.has(t.hz)).map(t=>t.hz)).size);
  return shuffle(list).map(x=>[odd(x),x]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]);};
 function loadSentences(mode){
  const note=toast('Loading sentences…');
  fetchSentences().finally(()=>note.remove()).then(()=>{if(!SEN){toast('No sentences yet');return;}start(mode);paint();},()=>toast('Could not load the sentences. Check your connection.'));
 }
 /* Build (Duolingo style word tiles): read Chinese and build the English, read English and build the Chinese, or hear it and tap the words */
 const enWords=t=>String(t).toLowerCase().replace(/[^a-z0-9' ]+/g,' ').split(/\s+/).filter(Boolean);
 function refreshSentences(){if(RAW&&words().length!==SENN){SENN=words().length;SEN=buildSentences(RAW);}}
 /* extra word tiles: never the sound or a meaning of a word in the answer */
 function other(right){
  const deckW=new Map(words().map(x=>[x.hz,x])),snd=new Set(right.map(t=>normPy(t.py))),sense=distinct();right.forEach(t=>{const c=deckW.get(t.hz);if(c)sense(sensesOf(c));});
  return x=>{if(snd.has(normPy(x.py)))return false;const c=deckW.get(x.hz);return !c||sense(sensesOf(c));};
 }
 function bankItem(w,i,pool=[]){          // pool: sentences of met words, their words are offered first
  const way=['en','zh','gap','listen'][i%4],dir=w.src&&way==='zh'?'listen':way,others=few(SEN||[]).filter(x=>x!==w);pool=few(pool);
  if(dir==='gap'){          // one word of the sentence is blank; pick it from four
   const once=w.toks.filter(t=>w.toks.filter(x=>x.hz.includes(t.hz)).length===1),from=once.length?once:w.toks,gap=from[Math.floor(Math.random()*from.length)],have=new Set(w.toks.map(x=>x.hz)),fits=other([gap]),extra=[];
   let at=0,pos=0;for(const t of w.toks){const k=w.hz.indexOf(t.hz,pos);if(t===gap){at=k;break;}pos=k+t.hz.length;}
   for(const x of shuffle(pool.flatMap(o=>o.toks)).concat(shuffle(others.flatMap(o=>o.toks)))){if(extra.length>=3)break;if(!have.has(x.hz)&&fits(x)){have.add(x.hz);extra.push({t:x.hz,py:x.py});}}
   return {w,opts:[],mode:'bank',dir,at,target:[gap.hz],tiles:shuffle(extra.concat({t:gap.hz,py:gap.py}))};
  }
  const right=dir==='en'?enWords(w.en).map(t=>({t})):w.toks.map(x=>({t:x.hz,py:x.py}));
  if(w.img&&dir==='zh')return {w,opts:[],mode:'bank',dir,target:right.map(x=>x.t),tiles:shuffle(right)};          // picture lesson: use all the words
  const have=new Set(right.map(x=>x.t)),extra=[],ok=dir==='en'?()=>true:other(w.toks);
  const tok=o=>dir==='en'?enWords(o.en).map(t=>({t})):o.toks.map(k=>({t:k.hz,py:k.py}));
  for(const x of shuffle(pool.flatMap(tok)).concat(shuffle(others.flatMap(tok)))){if(extra.length>=3)break;if(!have.has(x.t)&&(dir==='en'||ok({hz:x.t,py:x.py}))){have.add(x.t);extra.push(x);}}
  return {w,opts:[],mode:'bank',dir,target:right.map(x=>x.t),tiles:shuffle(right.concat(extra))};
 }
 /* "Select the correct translation" (HelloChinese style): a Chinese sentence and four English ones, or the other way round */
 function transItem(w,pool,toZh){
  const plain=t=>t.toLowerCase().replace(/can't|cannot/g,'can not').replace(/n't/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'s\b/g,' is').replace(/[^a-z0-9]+/g,' ').trim();          // I'm busy = I am busy
  const mine=new Set(w.toks.map(t=>t.hz)),seen=new Set([plain(w.en),w.hz]),opts=[w];
  const near=x=>x.toks.filter(t=>mine.has(t.hz)).length+Math.random();          // look-alikes first, so every word has to be read
  for(const x of pool.filter(x=>x!==w&&!x.src).map(x=>[near(x),x]).sort((p,q)=>q[0]-p[0]).map(p=>p[1])){if(opts.length>=4)break;if(seen.has(plain(x.en))||seen.has(x.hz)||x.py===w.py)continue;seen.add(plain(x.en));seen.add(x.hz);opts.push(x);}
  return opts.length<4?null:{w,mode:'trans',toZh,choices:shuffle(opts),opts:[]};
 }
 /* "Complete the sentence": two or three words are blank, the rest of the sentence stays */
 function fillItem(w,pool){
  const n=w.toks.length>4?3:2,blanks=shuffle(w.toks.map((t,i)=>i)).slice(0,n).sort((a,b)=>a-b),target=blanks.map(i=>w.toks[i].hz),have=new Set(w.toks.map(t=>t.hz)),fits=other(blanks.map(i=>w.toks[i])),extra=[];
  for(const x of shuffle(few(pool).flatMap(o=>o.toks)).concat(shuffle(few(SEN||[]).flatMap(o=>o.toks)))){if(extra.length>=2)break;if(!have.has(x.hz)&&fits(x)){have.add(x.hz);extra.push({t:x.hz,py:x.py});}}
  return {w,opts:[],mode:'bank',dir:'fill',blanks,target,tiles:shuffle(extra.concat(blanks.map(i=>({t:w.toks[i].hz,py:w.toks[i].py}))))};
 }
 /* "Complete the translation" (owner, 13 Dec 2026): the Chinese sentence with its pinyin, the English one with one or two words missing, English word chips */
 function enFillItem(w,pool){
  const toks=w.en.split(/\s+/),clean=x=>x.replace(/[^A-Za-z0-9']/g,'').toLowerCase(),ok=toks.map((x,i)=>i>0&&clean(x).length>=2?i:-1).filter(i=>i>0);
  if(toks.length<3||!ok.length)return null;
  const blanks=shuffle(ok).slice(0,ok.length>=3&&toks.length>=5?2:1).sort((a,b)=>a-b),target=blanks.map(i=>clean(toks[i])),have=new Set(toks.map(clean)),extra=[];
  for(const x of shuffle([...few(pool),...few(SEN||[])].flatMap(o=>enWords(o.en)))){if(extra.length>=2)break;if(x.length>=2&&!have.has(x)){have.add(x);extra.push({t:x});}}
  return {w,opts:[],mode:'bank',dir:'enfill',eng:toks,blanks,target,tiles:shuffle(extra.concat(target.map(x=>({t:x}))))};
 }
 /* the words of a sentence and the marks between them: without its ？ 你们是朋友？ reads "You are friends" (owner, 25 Dec 2026) */
 function withMarks(w,word,mark){
  let pos=0,out='';
  w.toks.forEach((t,i)=>{const at=w.hz.indexOf(t.hz,pos);if(at>pos)out+=mark(w.hz.slice(pos,at));out+=word(t,i);pos=at+t.hz.length;});
  return pos<w.hz.length?out+mark(w.hz.slice(pos)):out;
 }
 const wordHTML=t=>'<span class="zg-word"><small>'+esc(t.py)+'</small>'+esc(t.hz)+'</span>',punctHTML=s=>'<span class="zg-punct">'+esc(s)+'</span>';
 function enFillHTML(it,w,found){
  const zh=withMarks(w,wordHTML,punctHTML);let k=0;
  const en=it.eng.map((x,i)=>{if(!it.blanks.includes(i))return '<span class="zg-word zg-enw">'+esc(x)+'</span>';
   const n=k++,p=G.picked[n],tail=(x.match(/[^A-Za-z0-9']+$/)||[''])[0];
   return (p===undefined?'<span class="zg-slot"></span>':'<button type="button" class="zg-tile'+(found?(it.tiles[p].t===it.target[n]?' zg-ok':' zg-bad'):'')+'" data-action="zg-untile" data-k="'+n+'"'+(found?' disabled':'')+'>'+tileHTML(it.tiles[p])+'</button>')+(tail?'<span class="zg-punct">'+esc(tail)+'</span>':'');}).join('');
  return '<div class="zg-ask-word"><button type="button" class="btn btn-primary" data-action="zg-say" aria-label="Play the sentence">♫</button><div class="zg-fill zg-zhline" lang="zh">'+zh+'</div></div><div class="zg-fill">'+en+'</div>';
 }
 const FILL=d=>d==='fill'||d==='enfill';
 function fillHTML(it,w,found){
  let k=0;
  return withMarks(w,(t,i)=>{
   if(!it.blanks.includes(i))return wordHTML(t);
   const n=k++,p=G.picked[n];
   return p===undefined?'<span class="zg-slot"></span>':'<button type="button" class="zg-tile'+(found?(it.tiles[p].t===it.target[n]?' zg-ok':' zg-bad'):'')+'" data-action="zg-untile" data-k="'+n+'"'+(found?' disabled':'')+'>'+tileHTML(it.tiles[p])+'</button>';},punctHTML);
 }
 /* "Choose the correct sentence" and "Complete the chat", written by hand so only one answer is right: [question, right, its English, wrong, wrong]; no question = grammar */
 const DRILLS=[
  ['','我 是 学生 。','I am a student.','我 学生 是 。','是 我 学生 。'],['','我 是 老师 。','I am a teacher.','是 我 老师 。','我 老师 是 。'],
  ['','他 是 中国 人 。','He is Chinese.','他 中国 人 是 。','是 他 中国 人 。'],['','我 不 是 老师 。','I am not a teacher.','我 是 不 老师 。','不 我 是 老师 。'],
  ['','爸爸 不 喝 茶 。','Dad does not drink tea.','爸爸 喝 不 茶 。','不 爸爸 喝 茶 。'],['','我 喜欢 喝 茶 。','I like drinking tea.','我 喝 喜欢 茶 。','我 喜欢 茶 喝 。'],
  ['','这 是 我 的 妈妈 。','This is my mom.','这 是 的 我 妈妈 。','这 我 的 是 妈妈 。'],['','你 叫 什么 名字 ？','What is your name?','你 什么 叫 名字 ？','什么 你 叫 名字 ？'],
  ['你 好 吗 ？','我 很 好 。','I am very well.','我 是 中国 人 。','他 是 老师 。'],
  ['你 是 老师 吗 ？','我 不 是 老师 。','I am not a teacher.','他 是 中国 人 。','你 很 好 。'],
  ['他 是 中国 人 吗 ？','他 是 中国 人 。','He is Chinese.','我 很 好 。','你 是 老师 吗 ？'],
  ['你 喜欢 喝 茶 吗 ？','我 喜欢 喝 茶 。','I like drinking tea.','我 是 老师 。','他 是 中国 人 。'],
  ['你 想 喝 水 吗 ？','我 不 想 喝 水 。','I don\'t want to drink water.','这 是 我 的 妈妈 。','他 是 老师 。']];
 const line=(z,en)=>buildSentences([{level:1,lines:[[z,en||'-']]}])[0];
 function drills(met,hz){
  return shuffle(DRILLS).map(row=>{const [q,right,en,...wrong]=row;
   const all=[q,right,...wrong].filter(Boolean),ok=all.every(z=>z.split(' ').every(t=>!/\p{Script=Han}/u.test(t)||met.has(t)));
   if(!ok||!all.some(z=>z.split(' ').some(t=>hz.has(t))))return null;
   const w=line(right,en),ch=wrong.map(z=>line(z)),chat=q?line(q):null;
   if(w)w.mid='d'+DRILLS.indexOf(row);          // its own id in the day's answer log
   return w&&ch.every(Boolean)&&(!q||chat)?{w,mode:'trans',toZh:true,ask:q?'Complete the chat':'Choose the correct sentence',chat,choices:shuffle([w,...ch]),opts:[]}:null;
  }).filter(Boolean);
 }
 const rubyHTML=w=>'<span class="zg-ruby" lang="zh">'+withMarks(w,t=>'<span><small>'+esc(t.py)+'</small>'+esc(t.hz)+'</span>',s=>'<span><small>&nbsp;</small>'+esc(s)+'</span>')+'</span>';
 function transHTML(it,w,found,head){
  const list=it.choices.map((x,k)=>{const cls=found?(x===w?' right':k===G.answer?' wrong':''):k===G.sel?' zg-sel':'';
   return '<button class="u-option'+cls+'" data-action="zg-pick" data-k="'+k+'" aria-pressed="'+(k===(found?G.answer:G.sel))+'" '+(found?'disabled':'')+'>'+(k+1)+'. '+(it.toZh?rubyHTML(x):esc(x.en))+'</button>';}).join('');
  const play=(label)=>'<div class="pill-row zg-center"><button class="btn btn-primary btn-lg" data-action="zg-say">♫ '+label+'</button><button class="btn btn-outline btn-lg" data-action="zg-slow" aria-label="Play slowly">Slow</button></div>';
  const mine=G.answer===null?G.sel:G.answer,chat=it.chat?'<div class="zg-chat"><button type="button" class="zg-said" data-action="zg-sayw" data-hz="'+esc(it.chat.hz)+'" aria-label="Listen">♫ '+rubyHTML(it.chat)+'</button><span class="zg-reply">'+(mine===null?'':rubyHTML(it.choices[mine]))+'</span></div>':'';
  const ask=it.ask?chat:it.hear?play('Play again'):it.toZh?'<p class="zg-picq">'+esc(w.en)+'</p>':'<div class="zg-bubble"><p><button type="button" class="zg-ear" data-action="zg-say" aria-label="Listen">♫</button> '+rubyHTML(w)+'</p></div>';
  return head+'<div class="zg-q"><p class="zg-ask">'+(it.ask||(it.hear?'Listen and select the correct translation':'Select the correct translation'))+'</p>'+ask+'</div>'+list+(found?feedback(w,it.choices[G.answer]===w):'<button type="button" class="btn btn-primary zg-check" data-action="zg-check" '+(G.sel===null?'disabled':'')+'>Check</button>')+'</div>';
 }
 const tileHTML=x=>(x.py?'<small>'+esc(x.py)+'</small>':'')+'<span'+(x.py?' lang="zh"':'')+'>'+esc(x.t==='i'?'I':x.t)+'</span>';
 /* which words of the answer are right: the longest run of words in the same order on both sides */
 function sameOrder(a,b){
  const n=a.length,m=b.length,L=Array.from({length:n+1},()=>Array(m+1).fill(0)),inA=new Set(),inB=new Set();
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  for(let i=0,j=0;i<n&&j<m;){if(a[i]===b[j]){inA.add(i++);inB.add(j++);}else if(L[i+1][j]>=L[i][j+1])i++;else j++;}
  return [inA,inB];
 }
 function isRight(it){
  const mine=G.picked.map(k=>it.tiles[k].t);
  if(it.dir==='en'||it.dir==='gap'||FILL(it.dir))return mine.join(' ')===it.target.join(' ');
  const say=l=>l.map(t=>t.py).join(' ').replace(/\s+/g,' ');          // 他 and 她 sound the same: by ear either one is right
  if(it.dir==='listen'&&say(G.picked.map(k=>it.tiles[k]))===say(it.w.toks))return true;
  const s=mine.join('');return s===it.target.join('')||(it.dir==='zh'&&(it.w.alt||[]).includes(s));
 }
 function bankHTML(it,w,found){
  const right=found&&isRight(it),[good,got]=right?[new Set(G.picked.map((k,p)=>p)),new Set()]:found?sameOrder(G.picked.map(k=>it.tiles[k].t),it.target):[];
  const at=it.at||0;
  const ask=it.dir==='enfill'?'Complete the translation':FILL(it.dir)?'Complete the sentence':it.dir==='gap'?'Fill in the blank':it.dir==='en'?'Write this in English':it.dir==='zh'?(w.img?'Make the sentence, using all the words':'Write this in Chinese'):w.img?'What do you hear?':'Tap what you hear';
  const scene=w.img?'<img class="zg-scene" src="./pics/scene/'+esc(w.img)+'.jpg" alt="" width="480" height="320" onerror="this.remove()">':'';
  const prompt=it.dir==='enfill'?enFillHTML(it,w,found):FILL(it.dir)?'<p class="zg-picq">'+esc(w.en)+'</p><div class="zg-fill" lang="zh">'+fillHTML(it,w,found)+'</div>':it.dir==='gap'?'<div class="zg-bubble">'+WordNestPanda.svg('wave','zg-pd')+'<p><b lang="zh">'+esc(w.hz.slice(0,at))+'<span class="zg-gap'+(found?(right?' zg-ok':' zg-bad'):'')+'">'+(G.picked.length?esc(it.tiles[G.picked[0]].t):'')+'</span>'+esc(w.hz.slice(at+it.target[0].length))+'</b><small>'+esc(w.en)+'</small></p></div>'
   :it.dir==='listen'?'<div class="pill-row zg-center"><button class="btn btn-primary btn-lg" data-action="zg-say">♫ Play again</button><button class="btn btn-outline" data-action="zg-slow" aria-label="Play slowly">Slow</button></div>'
   :'<div class="zg-bubble">'+WordNestPanda.svg('wave','zg-pd')+'<p>'+(it.dir==='en'?'<button type="button" class="zg-ear" data-action="zg-say" aria-label="Listen">♫</button> <b lang="zh">'+hoverHTML(w)+'</b><small>'+esc(w.py)+'</small>':'<b>'+esc(w.en)+'</b>')+'</p></div>';
  const line=G.picked.map((k,p)=>'<button type="button" class="zg-tile'+(found?(good.has(p)?' zg-ok':' zg-bad'):'')+'" data-action="zg-untile" data-k="'+p+'"'+(found?' disabled':'')+'>'+tileHTML(it.tiles[k])+'</button>').join('');
  const bank=it.tiles.map((x,k)=>G.picked.includes(k)?'<span class="zg-tile used" aria-hidden="true">'+tileHTML(x)+'</span>':'<button type="button" class="zg-tile" data-action="zg-tile" data-k="'+k+'"'+(found?' disabled':'')+'>'+tileHTML(x)+'</button>').join('');
  /* after a wrong answer: the right sentence under mine, the words I missed or misplaced in yellow. Not for blanks: the tiles alone are no sentence, and the panel below shows the whole one */
  const answer=found&&!right&&it.dir!=='gap'&&!FILL(it.dir)?'<p class="zg-key">Green: right · Red: wrong or out of place · Yellow: you missed it</p><div class="zg-line zg-answer" aria-label="Correct answer">'
   +it.target.map((t,j)=>'<span class="zg-tile '+(got.has(j)?'zg-ok':'zg-missed')+'">'+tileHTML(it.tiles.find(x=>x.t===t)||{t})+'</span>').join('')+'</div>':'';
  return '<div class="zg-q"><p class="zg-ask">'+ask+'</p>'+scene+prompt+'</div>'+(it.dir==='gap'||FILL(it.dir)?'':'<div class="zg-line">'+line+'</div>')+answer+(found?(w.sent?glossHTML(w):''):'<div class="zg-bank">'+bank+'</div>')
   +(found?feedback(w,G.answer===1):'<button type="button" class="btn btn-primary zg-check" data-action="zg-check" '+(G.picked.length>=(FILL(it.dir)?it.target.length:1)?'':'disabled')+'>Check</button>')+'</div>';
 }
 /* a round of hand-written questions [English, right, wrong, wrong] (Grammar); back = the text of the button that leaves it */
 function startSet(id,rows,back){
  start('set');
  G.items=shuffle(rows).map(([en,right,...wrong])=>{const w=line(right,en);w.mid=id+rows.findIndex(r=>r[0]===en);return {w,mode:'trans',toZh:true,choices:shuffle([w,...wrong.map(z=>line(z))]),opts:[]};});
  G.mix=true;G.back=false;G.set=back;syncMode();
 }
 /* forced: a ready word list (Review weakest 10) instead of the chapter pool; among: more words to take wrong answers from (word bank) */
 function start(mode,forced,among){
  G.set=null;G.path=null;G.hold=false;G.held=[];G.sent=mode==='sentence'||mode==='bank';G.picked=[];G.mix=mode==='mix';G.lenient=false;G.combo=0;G.mode=mode==='sentence'?'type':mode;G.i=0;G.answer=null;G.sel=null;G.typed='';G.heard='';G.score=0;G.skipped=0;G.missed=[];G.board=null;G.wrong=[];G.t0=Date.now();
  if(mode==='set')return;
  if(G.sent){
   refreshSentences();if(!SEN){G.mode='';loadSentences(mode);return;}
   const own=easyFirst(SEN.filter(x=>!x.src));          // every fourth Build question is "Write this in Chinese": hand-written lines only
   G.items=easyFirst(SEN).filter(x=>mode!=='bank'||!own.slice(0,ROUND).includes(x)).slice(0,ROUND).map((w,i)=>mode==='bank'?bankItem(i%4===1&&own.length?own.shift():w,i):({w,opts:[]}));syncMode();
   if(!G.items.length){G.mode='';toast('No sentences yet');return;}
   const first=G.items[0];if(speaksOnShow(first))setTimeout(()=>say(first.w.hz),250);return;
  }
  const list=Array.isArray(forced)&&forced.length?forced.filter(w=>mode!=='type'&&mode!=='dictate'&&mode!=='tones'||PY_OK.test(nfd(w.py))).filter(w=>mode!=='speak'||sayable(w)):pool(mode),all=among?words().concat(among.filter(w=>w.bank)):words();
  if(list.length<(mode==='match'?2:forced||G.miss||mode==='type'||mode==='speak'||mode==='tones'||mode==='dictate'?1:4)){toast(G.miss?list.length?'Match needs two missed words. Try another game.':'No missed words here yet. Play the other games first.':'This chapter has too few words for this game');G.mode='';return;}
  if(mode==='match'){
   /* two tiles with the same text would make one of them "wrong" for no visible reason */
   const fresh=distinct(),pick=list.filter(w=>fresh(sensesOf(w))).slice(0,PAIRS);
   G.board={left:shuffle(pick),right:shuffle(pick),sel:null,done:{},wrong:{},flash:null};
   G.items=pick;
  }else{
   /* in a path lesson (G.known): choices and sentences use only words met so far, in this lesson or before */
   const had=seen(),met=G.mix&&G.known?new Set([...G.known,...all.filter(w=>had[w.mid]).map(w=>w.hz)]):null,near=met?all.filter(w=>met.has(w.hz)):all;
   G.items=G.mix?mixItems(list.slice(0,ROUND),near.length<8?all:near,met&&had):list.slice(0,ROUND).map(w=>({w,opts:FIELD[mode]?options(w,FIELD[mode],all):[]}));
   if(mode==='meaning')G.items.forEach(it=>{const o=pictureOptions(it.w,all);if(o){it.pic=true;it.opts=o;}});          // "which of these is tea?" with pictures
   /* a path lesson ends with up to two word-tile sentences that use this lesson's words */
   refreshSentences();
   if(G.mix&&SEN){const hz=new Set(G.items.map(x=>x.w.hz)),k=Math.floor(Math.random()*3);
    if(!met)G.items=G.items.concat(easyFirst(SEN.filter(x=>x.toks.some(t=>hz.has(t.hz)))).slice(0,3).map((w,i)=>bankItem(w,k+i)));
    else{
     /* A path lesson (owner, 13 Dec 2026, like the big apps): meet a few words, read a sentence after every two, match them,
        hear each once more, then build sentences. Sentences use only met words, this lesson's first, pictured ones first; with few they repeat. */
     const can=SEN.filter(x=>x.toks.every(t=>met.has(t.hz))),rankS=x=>(x.toks.some(t=>hz.has(t.hz))?0:100)+(x.img?0:10)+(x.src?30:0)+x.toks.length+Math.random()*2;          // hand-written ones before Tatoeba's
     const line=can.map(x=>[rankS(x),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]),pick=k=>line[k%line.length];
     const ask=G.items,pool2=near.length<8?all:near,fresh=distinct(),five=ask.map(x=>x.w).filter(w=>fresh(sensesOf(w))).slice(0,PAIRS);
     const match=audio=>five.length>=4&&{w:five[0],opts:[],mode:'match',board:{audio,left:shuffle(five),right:shuffle(five),sel:null,done:{},wrong:{},flash:null}};
     const read=(k,toZh)=>line.length&&transItem(pick(k),can,toZh),own=line.filter(x=>!x.src),build=(k,dir)=>line.length&&bankItem(dir===1&&own.length?own[k%own.length]:pick(k),dir,can);
     const again=shuffle(ask).map(x=>({w:x.w,mode:'listen',opts:options(x.w,'hz',pool2)})),hear=read(2,false),extra=drills(met,hz),chat=extra.find(x=>x.chat),gram=extra.find(x=>!x.chat);
     if(hear)hear.hear=true;
     const enf=line.length&&enFillItem(pick(5),can),revs=ask.map(x=>x.w).filter(w=>pic(w.hz)).slice(0,2).map(w=>{const o=pictureOptions(w,pool2);return o&&{w,opts:o,mode:'revpic',pic:true,rev:true};}).filter(Boolean);
     G.items=[...ask.slice(0,2),read(0,false),...ask.slice(2,4),gram||read(1,true),enf,...ask.slice(4),...revs,match(false),...again,match(true),hear,line.length&&fillItem(pick(3),can),chat,build(4,3),build(1,1)].filter(Boolean);
    }}
   /* otherwise: one round of matching pairs in the middle of the lesson */
   if(G.mix&&!(met&&SEN)){const fresh=distinct(),five=G.items.filter(x=>!x.w.sent).map(x=>x.w).filter(w=>fresh(sensesOf(w))).slice(0,PAIRS);
    if(five.length>=4)G.items.splice(Math.ceil(G.items.length/2),0,{w:five[0],opts:[],mode:'match',board:{left:shuffle(five),right:shuffle(five),sel:null,done:{},wrong:{},flash:null}});}
   syncMode();
   const first=G.items[0];if(speaksOnShow(first))setTimeout(()=>say(first.w.hz),250);
  }
 }
 /* a path lesson left half way goes on (wordnest-resume.js): the same questions, answers and score */
 function resume(old){
  start('set');Object.assign(G,old,{cat:G.cat,miss:false,t0:Date.now()-old.t0});
  if(G.answer===null)G.heard='';if(G.board)G.board.flash=null;
  const it=G.items[G.i];if(G.answer===null&&speaksOnShow(it))setTimeout(()=>say(it.w.hz),250);
 }
 /* ---------- speech recognition (Speak game; Safari on iPad needs Dictation turned on) ---------- */
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 let rec=null;
 /* a live sound meter while the microphone is open (owner, 13 Dec 2026: "show me that it hears me"). Bars follow the loudness of the mic;
    nothing is recorded or stored. Skipped on iPad/iPhone, where a second microphone stream can interrupt speech recognition. */
 let meter=null;
 const NAV=typeof navigator==='object'?navigator:{userAgent:''},IOS=/iPad|iPhone|iPod/.test(NAV.userAgent)||(NAV.maxTouchPoints>1&&/Mac/.test(NAV.platform||NAV.userAgent));
 function stopMeter(){if(meter){meter.stop=true;if(meter.end)meter.end();}}
 function startMeter(){
  stopMeter();if(IOS||!NAV.mediaDevices||!NAV.mediaDevices.getUserMedia)return;
  const m=meter={stop:false,peak:0};
  NAV.mediaDevices.getUserMedia({audio:true}).then(stream=>{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(m.stop||!AC){stream.getTracks().forEach(t=>t.stop());return;}
   const ctx=new AC(),an=ctx.createAnalyser(),buf=new Uint8Array(256);an.fftSize=256;ctx.createMediaStreamSource(stream).connect(an);
   m.end=()=>{stream.getTracks().forEach(t=>t.stop());ctx.close().catch(()=>{});m.end=null;};
   (function tick(){
    if(m.stop){if(m.end)m.end();document.querySelectorAll('#zgWave i').forEach(b=>{b.style.height='';});return;}
    an.getByteTimeDomainData(buf);let sum=0;for(const v of buf)sum+=(v-128)*(v-128);
    const lv=Math.min(1,Math.sqrt(sum/buf.length)/16);m.peak=Math.max(m.peak,lv);
    const bars=document.querySelectorAll('#zgWave i');
    bars.forEach((b,i)=>{const k=1-Math.abs(i-(bars.length-1)/2)/(bars.length/2+.5);b.style.height=Math.round(6+lv*54*(.45+k*.55)*(.8+Math.random()*.4))+'px';});
    requestAnimationFrame(tick);
   })();
  }).catch(()=>{});
 }
 function hear(lang){
  return new Promise((ok,fail)=>{
   if(!SR){fail(Error('Speech recognition is not available in this browser'));return;}
   try{if(rec)rec.abort();}catch{}
   rec=new SR();rec.lang=lang;rec.interimResults=false;rec.maxAlternatives=5;
   let done=false;
   rec.onresult=e=>{done=true;const r=e.results[0];ok([...r].map(a=>a.transcript));};
   rec.onerror=e=>{done=true;fail(Error(e.error==='not-allowed'?'Microphone blocked: allow it in Settings → Safari → Microphone':e.error==='no-speech'?'Nothing was recognised. Press Say it, speak right away, clearly and a little slower, or Skip.':'Could not listen ('+e.error+')'));};
   rec.onend=()=>{if(!done)fail(Error('Nothing was recognised. Press Say it, speak right away, clearly and a little slower, or Skip.'));};
   rec.start();
  });
 }
 const cleanZh=s=>String(s||'').replace(/[\s。，！？、.,!?]/g,'');
 window.WordNestHear=hear;
 /* ---------- screens ---------- */
 /* the words to play with: a chapter or a topic, both kept in G.cat */
 function pickerHTML(all){
  const d=deck(),T=window.WordNestTopics,n={};if(T)for(const w of all){const t=T.of(w.hz);n[t]=(n[t]||0)+1;}
  const opt=(v,name)=>'<option value="'+esc(v)+'"'+(G.cat===v?' selected':'')+'>'+esc(name)+'</option>';
  return '<select class="select-input" id="zgCat" aria-label="ชุดคำที่จะฝึก">'+opt('all','คำทั้งหมด ('+all.length.toLocaleString('en')+')')
   +(d?'<optgroup label="บท">'+d.cats.map(c=>opt(c[0],c[1])).join('')+'</optgroup>':'')
   +(T?'<optgroup label="หัวข้อ">'+T.list.filter(t=>n[t[0]]).map(t=>opt('t:'+t[0],t[1]+' ('+n[t[0]]+')')).join('')+'</optgroup>':'')+'</select>';
 }
 /* the practice page (owner, 2 Jan 2027: Thai, one seal character per practice): [action or mode, seal, name, what it does, seal colour] */
 const HUB=[
  ['ฟังและพูด','r',[['listen','听','ฟัง','ฟังแล้วเลือกตัวจีน'],['zt-pairs','双','ฟังคู่เสียง','แยกวรรณยุกต์ 2 พยางค์'],['zt-tone','调','ตรวจเสียงพูด','ดูเส้นเสียงและคะแนน'],['speak','说','พูด','พูดคำ แอพฟังว่าถูกไหม'],['dictate','默','เขียนตามคำบอก','ฟังแล้วพิมพ์พินอิน']]],
  ['คำและตัวอักษร','o',[['match','配','จับคู่','จับคู่คำกับความหมาย'],['meaning','意','ความหมาย','เห็นตัวจีน เลือกความหมาย'],['pinyin','拼','พินอิน','เห็นตัวจีน เลือกพินอิน'],['type','打','พิมพ์พินอิน','เช่น nǐ hǎo หรือ ni3 hao3'],['zw-start','写','เขียนตัวอักษร','ตามลำดับขีด']]],
  ['ประโยค','g',[['bank','排','เรียงประโยค','แตะคำให้เป็นประโยค'],['sentence','句','พิมพ์ทั้งประโยค','พิมพ์พินอินทั้งประโยค']]],
  ['สอบ HSK 3','b',[['zm-open','考','ข้อสอบจำลอง','จับเวลาและคิดคะแนนให้'],['zp-open','程','แผนถึงวันสอบ','วันนี้ควรทำอะไร']]]];
 function menuHTML(){
  const all=words(),s=srs().s,now=Date.now(),due=all.filter(w=>s[w.mid]&&Number(s[w.mid].due||0)<=now).length,miss=all.filter(w=>isMiss(s[w.mid])).length;
  return '<div class="u-top zg-filter">'+pickerHTML(all)
   +'<div class="u-cats"><button class="'+(G.miss?'on':'')+'" data-action="zg-miss" data-v="'+(G.miss?0:1)+'" aria-pressed="'+G.miss+'">คำที่เคยผิด ('+miss+')</button></div></div>'
   +'<p class="subheading">'+(due?'ถึงกำหนดทบทวน '+due.toLocaleString('en')+' คำ เกมจะเอาคำพวกนี้มาก่อน':'ไม่มีคำค้างทบทวน เกมจะเอาคำใหม่มาให้')+'</p>'
   +HUB.map(([name,tone,list])=>'<section class="zt-group"><h2 class="zt-h">'+name+'</h2><div class="zt-tiles">'+list.map(([id,hz,t,sub])=>'<button type="button" class="zt-tile" data-action="'+(id.includes('-')?id:'zg-start" data-mode="'+id)+'"><span class="zt-seal '+tone+'" lang="zh" aria-hidden="true">'+hz+'</span><span><b>'+t+'</b><small>'+sub+'</small></span></button>').join('')+'</div></section>').join('');
 }
 function matchHTML(){
  const b=G.board,left=b.left.map(w=>{const on=b.sel===w.mid,done=b.done[w.mid],bad=b.flash&&b.flash[0]===w.mid;
    return '<button class="u-option zg-tile zg-hz'+(done?' right':bad?' wrong':on?' zg-on':'')+'" data-action="zg-left" data-id="'+esc(w.mid)+'" '+(done?'disabled':'')+' aria-pressed="'+on+'"'+(b.audio&&!done?' aria-label="Play word '+(b.left.indexOf(w)+1)+'">♫':' lang="zh">'+esc(w.hz)+'<small class="zg-opy">'+esc(w.py)+'</small>')+'</button>';}).join('');
  const right=b.right.map(w=>{const done=b.done[w.mid],bad=b.flash&&b.flash[1]===w.mid;
    return '<button class="u-option zg-tile'+(done?' right':bad?' wrong':'')+'" data-action="zg-right" data-id="'+esc(w.mid)+'" '+(done?'disabled':'')+'>'+esc(meaning(w))+'</button>';}).join('');
  const n=Object.keys(b.done).length;
  return '<div class="panel"><div class="panel-header"><span class="badge">'+n+' / '+b.left.length+' matched</span><span class="question-number">Tap a '+(b.audio?'sound':'word')+', then its meaning</span></div>'
   +'<div class="zg-match"><div>'+left+'</div><div style="counter-reset:zgn '+b.left.length+'">'+right+'</div></div></div>';
 }
 /* after a sentence: every word with its pinyin and meaning (owner, 13 Dec 2026). The meaning is the flashcard's; a word that has no card is
    looked up in CC-CEDICT (data/cedict/, shared with the dictionary page) after painting. Nothing is stored. */
 /* the card of a word in a sentence, unless the word is read another way there (只 zhī, not zhǐ): then its meaning is in this list, or in the dictionary */
 const SECOND={'只 zhī':'measure word: animals, one of a pair','了 liǎo':'after 不 or 得: can or cannot do it','空 kòng':'free time','干 gàn':'to do, to work','得 děi':'must, to have to','得 dé':'to get','还 huán':'to give back','喂 wèi':'to feed','吧 bā':'bar','系 jì':'to fasten','长 zhǎng':'to grow, to look like','更 gēng':'to change, to renew','倒 dào':'to pour; on the contrary','调 tiáo':'to adjust','好 hào':'to like doing','的 dī':'taxi (in 打的)','种 zhòng':'to plant','打 dá':'dozen','行 háng':'line, trade','朝 zhāo':'morning, day','着 zháo':'after a verb: managed to','为 wéi':'to be, to become','发 fà':'hair','哪 na':'(ending, like 啊)','假 jià':'holiday, day off','数 shù':'several','背 bèi':'back; to learn by heart'};
 const cardOf=(deckW,t)=>{const c=deckW.get(t.hz),two=SECOND[t.hz+' '+t.py];return c&&c.py===t.py?c:two?{en:two}:null;};
 /* 点, 对 and 好 mean something else by their neighbours: the card says "o'clock" and "right" (owner, 27 Dec 2026: 对她好点 = be nicer to her) */
 function sense(w,k){
  const ADJ=/^(大|小|少|久|高|长|远|近|热|冷|累|贵|快|慢|难|忙|饿|渴|困|美|漂亮|可爱|重|厚|深|早|晚|香|甜|辣|帅|疼|痛|聪明|安静|干净|奇怪|可怕|开心|高兴|想)$/;
  const hz=i=>(w.toks[i]||{}).hz||'',t=hz(k);
  if(t==='点'){
   const p=hz(k-1),n=hz(k+1);
   if(/^(外卖|菜)/.test(n))return 'to order (food)';
   if(p==='一')return hz(k-2)==='十'||/^[半钟整刻]/.test(n)||['在','现在','到','下午','晚上','中午','凌晨'].includes(hz(k-2))?null:'a little, a bit';
   if(/^[二两三四五六七八九十几\d]+$/.test(p))return null;
   if(/^(我|我们|你|你们|咱们)$/.test(p)&&/^(了|两|菜|个)/.test(n))return 'to order (food)';
   if(p==='高'&&hz(k-2)==='最'||/^第/.test(p))return 'point';
   return 'a little, a bit';
  }
  if(t==='好'&&(ADJ.test(hz(k+1))||hz(k+1)==='多'&&hz(k+2)!=='了'))return 'so, very';
  if(t==='好'&&hz(k+1)==='几')return 'quite (a few)';          // 好大的狗 = what a huge dog, but 好多了 = much better
  if(t==='对'){
   let at=0;for(let i=0;i<=k;i++){const j=w.hz.indexOf(hz(i),at);if(j<0)return null;at=j+hz(i).length;}
   const rest=w.hz.slice(at);
   return rest.startsWith('着')?'facing':/^($|[了吗吧的呢不，。！？…”」"])/.test(rest)?null:'to, towards, for';
  }
  return null;
 }
 const glossOf=(deckW,w,k)=>{const s=sense(w,k);return s?{en:s}:cardOf(deckW,w.toks[k]);};
 function glossHTML(w){
  const deckW=new Map(words().map(x=>[x.hz,x]));
  return '<ul class="zg-gloss" aria-label="Word by word">'+w.toks.map((t,k)=>{const c=glossOf(deckW,w,k);
   return '<li><b lang="zh">'+esc(t.hz)+'</b><small>'+esc(t.py)+'</small><span'+(c?'>'+esc(meaning(c)):' data-gl="'+esc(t.hz)+'" data-py="'+esc(t.py)+'">…')+'</span></li>';}).join('')+'</ul>';
 }
 /* the Chinese sentence of a question: point at a word (tap on an iPad) for its pinyin and English meaning; a click also says it */
 function hoverHTML(w){
  const deckW=new Map(words().map(x=>[x.hz,x]));let at=0,out='';
  for(const [k,t] of w.toks.entries()){
   const i=w.hz.indexOf(t.hz,at);if(i<0)continue;const c=glossOf(deckW,w,k);
   out+=esc(w.hz.slice(at,i))+'<span class="zg-w" tabindex="0" data-action="zg-sayw" data-hz="'+esc(t.hz)+'">'+esc(t.hz)+'<span class="zg-tip" role="tooltip"><b>'+esc(t.hz)+'</b> '+esc(t.py)+' · <span'+(c?'>'+esc(meaning(c)):' data-gl="'+esc(t.hz)+'" data-py="'+esc(t.py)+'">…')+'</span></span></span>';
   at=i+t.hz.length;
  }
  return out+esc(w.hz.slice(at));
 }
 const DICT=new Map();
 function shard(ch){          // 64 shards, as scripts/build-cedict.cjs writes them
  const n=ch.codePointAt(0)%64;
  if(!DICT.has(n)){const p=fetch('../data/cedict/'+n+'.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();});p.catch(()=>DICT.delete(n));DICT.set(n,p);}
  return DICT.get(n);
 }
 /* The speaking check. The recogniser writes characters, and for a short word it often picks another character with the same sound
    (见 comes back as 件 or 建), so the answer counts when the sound is right: same pinyin letters, tones not judged. */
 async function saidIt(alts,w){
  let want=cleanZh(w.hz);const syl=toneless(w.py).toLowerCase().trim().split(/\s+/),NUM='零一二三四五六七八九';
  if(syl.length===[...want].length-1&&want.includes('儿')&&/r$/.test(syl[syl.length-1])){syl[syl.length-1]=syl[syl.length-1].slice(0,-1);if(want.length>2)want=want.replace('儿','');else syl.push('r');}          // erhua: 一点 is fine for 一点儿, but 那 alone is not 那儿
  const heard=alts.map(t=>cleanZh(t).replace(/10/g,'十').replace(/[0-9]/g,d=>NUM[d]));
  if(heard.some(t=>t.includes(want)))return true;
  if(syl.length!==[...want].length)return false;
  const readings=async ch=>((await shard(ch))[ch]||[]).map(e=>e[0].toLowerCase().replace(/u:/g,'ü').replace(/[0-9\s]/g,''));
  try{
   for(const t of heard){const c=[...t];
    for(let i=0;i+syl.length<=c.length;i++){
     let j=0;while(j<syl.length&&(await readings(c[i+j])).includes(syl[j]))j++;
     if(j===syl.length)return true;
    }
   }
  }catch{}          // no dictionary (offline): only the exact characters count
  return false;
 }
 function pickSense(list,py){
  const mine=py.split(/\s+/).map(s=>toneless(s)+toneOf(s)).join('').toLowerCase(),ok=(list||[]).filter(e=>!/^(surname|old variant|variant)/.test(e[1]));
  const e=ok.find(x=>x[0].toLowerCase().replace(/u:/g,'ü').replace(/(\d) r5$/,'r$1').replace(/\s/g,'')===mine)||ok[0]||(list||[])[0];
  return e?e[1].split(/[;\/]/).slice(0,2).join(', ').trim():'';
 }
 function fillGloss(){
  if(!document.querySelectorAll)return;
  document.querySelectorAll('[data-gl]').forEach(el=>{
   const hz=el.dataset.gl;
   shard(hz).then(s=>{el.textContent=pickSense(s[hz],el.dataset.py)||'–';},()=>{el.textContent='–';});
  });
 }
 /* CC BY asks for the authors' names and a link */
 const credit=w=>w.src?w.src.length<2?'<p class="zg-src"><a href="https://github.com/no7z/hsk-sentences-audio" target="_blank" rel="noopener">hsk-sentences-audio</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)</p>':'<p class="zg-src"><a href="https://tatoeba.org/en/sentences/show/'+Number(w.src[0])+'" target="_blank" rel="noopener">Tatoeba</a>: '+esc(w.src[1])+(w.src[3]===w.src[1]?'':', English '+esc(w.src[3]))+' (<a href="https://creativecommons.org/licenses/by/2.0/fr/deed.en" target="_blank" rel="noopener">CC BY</a>)</p>':'';
 function feedback(w,ok,extra){
  const skip=G.mode==='speak'&&G.answer===2,cheer=!G.mix||skip?'':ok?(G.combo>=5?G.combo+" in a row!":G.combo===3?'3 in a row!':''):'Almost! It will come back soon.';
  return '<div class="zg-fb '+(skip?'skip':ok?'ok':'no')+'" role="status"><div class="zg-fbin">'+(cheer?'<div class="zg-cheer">'+WordNestPanda.svg(ok?'cheer':'oops','zg-pd')+'<span>'+cheer+'</span></div>':'')+'<b>'+(skip?'Skipped':ok?'✓ Nice!':'✗ Not quite')+'</b>'+(extra?'<p>'+extra+'</p>':'')+'<p><span lang="zh" class="zg-hzs">'+esc(w.hz)+'</span> · '+(w.sent?'':esc(w.py)+' · ')+esc(meaning(w))+'</p>'+credit(w)
   +'<div class="pill-row"><button class="btn btn-outline" data-action="zg-say">♫ Listen</button>'+'<button class="btn btn-primary" data-action="zg-next">'+(G.i+1<G.items.length||G.mix&&G.wrong.length?'Continue':'See result')+'</button></div></div></div>';
 }
 function questionHTML(){
  let it=G.items[G.i],w=it.w,found=G.answer!==null,done=G.i+(found?1:0),total=G.items.length+(G.mix?G.wrong.length:0),head='<div class="zg-top"><button type="button" class="zg-quit" data-action="zg-menu" aria-label="Quit">✕</button><div class="zg-bar" role="progressbar" aria-label="Question '+(G.i+1)+' of '+total+'" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+done+'"><i class="zg-c'+(G.combo>=5?3:G.combo>=3?2:1)+'" style="width:'+Math.max(4,done/total*100)+'%"></i></div>'+(G.combo>=3?'<span class="zg-combo">'+G.combo+' in a row</span>':'')+'</div><div class="panel">';
  if(it.isNew)head+='<p class="zg-new">New word</p>';
  if(it.again)head+='<p class="zg-new zg-again">Previous mistake</p>';
  if(G.mode==='bank')return head+bankHTML(it,w,found);
  if(G.mode==='match'){const all=Object.keys(G.board.done).length===G.board.left.length;
   return head+matchHTML()+'<button type="button" class="btn btn-primary zg-cont" data-action="zg-next"'+(all?'':' disabled')+'>Continue</button></div>';}          // always there: nothing moves when the last pair is matched
  if(G.mode==='type'||G.mode==='dictate'){
   const ok=found&&G.answer===1,near=found&&!ok&&sameLetters(G.typed,w.py),hide=G.mode==='dictate'&&!found;
   const D=window.WordNestTools,typo=found&&!ok&&D?D.diffHTML(G.typed,w.py):'';
   return head+'<div class="zg-q">'+(hide?'<div class="zg-big"><button class="btn btn-primary btn-lg" data-action="zg-say">♫ Play again</button></div><p class="subheading mt10">Type the pinyin of the word you hear</p>':'<div class="zg-big'+(w.hz.length>6?' zg-long':'')+'" lang="zh">'+esc(w.hz)+'</div><p class="subheading">'+esc(meaning(w))+'</p>')+'</div>'
    +'<form class="zg-type" data-zg-form><label for="zgIn" class="subheading">Type the pinyin with tones (nǐ hǎo, or type ni3 hao3 and it changes as you type)</label><div class="pill-row"><input id="zgIn" class="answer-input" lang="en" inputmode="text" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="'+esc(G.typed)+'" '+(found?'disabled':'')+'>'
    +(found?'':(G.mode==='type'?'<button class="btn btn-outline" type="button" data-action="zg-say">♫ Hint</button>':'')+'<button class="btn btn-primary" type="submit">Check</button>')+'</div></form>'
    +(found?feedback(w,ok,ok?(G.lenient?'The ü is typed v on a keyboard (nv3), but u is accepted.':''):(near?'Letters right, tones wrong.':'')+typo):'')+(found&&w.sent?glossHTML(w):'')+'</div>';
  }
  if(G.mode==='speak'){
   return head+'<div class="zg-q"><div class="zg-big" lang="zh">'+esc(w.hz)+'</div><p class="zg-py">'+esc(w.py)+'</p><p class="subheading">'+esc(meaning(w))+'</p>'
    +(found?'':'<div class="pill-row" style="justify-content:center"><button class="btn btn-outline" data-action="zg-say">♫ Hear it first</button><button class="btn btn-primary btn-lg" data-action="zg-mic">🎤 Say it</button><button class="btn btn-outline" data-action="zg-skip">Skip</button></div><div class="zg-wave" id="zgWave" aria-hidden="true">'+'<i></i>'.repeat(11)+'</div>')
    +(SR?'':'<p class="footnote mt10">This browser cannot check speech. On iPad use Safari with Dictation on (Settings → General → Keyboard).</p>')
    +'<p class="footnote" id="zgHeard" role="status">'+esc(G.heard)+'</p></div>'
    +(found?feedback(w,G.answer===1,G.answer===1?'I heard: '+esc(G.heard):G.answer===2?'':'I heard: '+esc(G.heard||'nothing')):'')+'</div>';
  }
  if(it.mode==='trans')return transHTML(it,w,found,head);
  if(it.pic)return picHTML(it,w,found,head);
  const right=rightOf(G.mode,w);
  const prompt=G.mode==='listen'
   ?'<div class="pill-row zg-center"><button class="btn btn-primary btn-lg" data-action="zg-say">♫ Play again</button><button class="btn btn-outline btn-lg" data-action="zg-slow" aria-label="Play slowly">Slow</button></div><p class="subheading mt10">Which word did you hear?</p>'
   :G.mode==='tones'
   ?'<div class="zg-big" lang="zh">'+esc(w.hz)+'</div><p class="zg-py">'+esc(toneless(w.py))+'</p><button class="btn btn-outline" data-action="zg-say">♫ Play again</button><p class="subheading mt10">Pick the right tones</p>'
   :'<div class="zg-big" lang="zh">'+esc(w.hz)+'</div><span class="zg-hearrow"><button type="button" class="btn btn-outline zg-hear" data-action="zg-say" aria-label="Play the word">♫ Listen</button><button type="button" class="btn btn-outline zg-hear" data-action="zg-slow" aria-label="Play slowly">Slow</button></span>'+(G.mode==='meaning'?'<p class="zg-py">'+esc(w.py)+'</p>':'')
    +'<p class="subheading">'+(G.mode==='pinyin'?'Pick the pinyin':'Pick the meaning')+'</p>';
  const opts=it.opts.map((o,k)=>{const cls=found?(o===right?' right':k===G.answer?' wrong':''):k===G.sel?' zg-sel':'';
   return '<button class="u-option'+cls+(G.mode==='tones'?' zg-tone':'')+'" data-action="zg-pick" data-k="'+k+'" aria-pressed="'+(k===(found?G.answer:G.sel))+'" '+(found?'disabled':'')+(G.mode==='listen'?' lang="zh"':'')+'>'+(k+1)+'. '+esc(o)+'</button>';}).join('');
  return head+'<div class="zg-q">'+prompt+'</div>'+opts+(found?feedback(w,it.opts[G.answer]===right):'<button type="button" class="btn btn-primary zg-check" data-action="zg-check" '+(G.sel===null?'disabled':'')+'>Check</button>')+'</div>';
 }
 function resultHTML(){
  const skipped=G.skipped||0,total=G.items.filter(x=>!x.again).length-skipped,miss=[...new Map(G.missed.map(w=>[w.hz+w.py,w])).values()],secs=Math.round((Date.now()-G.t0)/1000);
  const time=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
  const score=[total?G.score+' / '+total+' correct':'',skipped?skipped+' skipped':''].filter(Boolean).join(' · ');          // a skipped word is neither right nor wrong
  const list=miss.length?'<h3 class="mt20">'+(miss.some(w=>w.sent)?'To practise':'Words to practise')+'</h3><div class="zg-miss">'+miss.map(w=>'<div class="word-row"><div class="word-meta"><h3 lang="zh">'+esc(w.hz)+' <small>'+esc(w.py)+'</small></h3><p>'+esc(w.sent?w.en:meaning(w))+'</p></div><div class="word-trail"><button class="icon-small" data-action="zg-sayw" data-hz="'+esc(w.hz)+'" aria-label="Listen">♫</button></div></div>').join('')+'</div>':total&&G.score===total&&!G.mix?'<p>No mistakes. 加油!</p>':'';
  const btns='<div class="pill-row mt20">'+(G.back&&!G.mix?'':G.mix?'':'<button class="btn btn-primary" data-action="zg-start" data-mode="'+(G.sent?'sentence':G.mode)+'">Play again</button>')
   +'<button class="btn '+(G.mix?'btn-primary':'btn-outline')+'" data-action="zg-menu">'+(G.set||(G.back?'Back to path':'All games'))+'</button></div>';
  /* a lesson ends on its own full screen: the result, then what to practise; the way back stays at the bottom of the screen (owner, 27 Dec 2026) */
  if(!G.mix)return '<div class="panel"><h2>'+score+'</h2>'+list+btns+'</div>';
  return '<div class="panel zg-done"><div class="zg-sum">'+WordNestPanda.svg('cheer','zg-pdbig')+'<h2>'+(G.score===total&&!skipped?'Perfect lesson!':'Lesson complete')+'</h2><p class="subheading">'+score+'</p><div class="zg-cards"><div class="zg-card gold"><small>XP</small><b>'+(G.score*2+(total-G.score))+'</b></div><div class="zg-card green"><small>Accuracy</small><b>'+(total?Math.round(G.score/total*100):0)+'%</b></div><div class="zg-card blue"><small>Time</small><b>'+time+'</b></div></div>'+list+'</div>'+btns+'</div>';
 }
 function html(){
  const m=MODES.find(x=>x[0]===(G.mode==='trans'||G.mode==='revpic'?'meaning':G.mode));          // 'trans' and 'revpic' only occur inside a lesson
  const title=m?m[2]+' · Chinese'+(G.miss?' · mistakes':''):'ฝึก';
  const back=m?'<button class="btn btn-outline" data-action="zg-menu">← All games</button>':'<button class="btn btn-outline" data-page="studymerge">บัตรคำ</button>';
  let body;
  if(!deck())body='<div class="panel"><h3>Loading words…</h3></div>';
  else if(!m)body=menuHTML();
  else if(G.mode==='match'&&!G.mix)body=Object.keys(G.board.done).length===G.board.left.length?resultHTML():matchHTML();
  else body=G.i>=G.items.length?resultHTML():questionHTML();
  if(m&&(G.mode!=='match'||G.mix)&&(G.i<G.items.length||G.mix)&&deck())return '<div class="zg-lesson">'+body+'</div>';
  return heading(title,m?m[3]:'เลือกแบบฝึก หรือเปิดบัตรคำ',back)+body;
 }
 function paint(){
  updateChrome();const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Learn';
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  document.getElementById('mainContent').innerHTML=html();
  fillGloss();
  const f=document.querySelector('[data-zg-form]');
  if(f){f.onsubmit=e=>{e.preventDefault();check(document.getElementById('zgIn').value);};const inp=document.getElementById('zgIn');if(inp&&!inp.disabled)inp.focus({preventScroll:true});}
 }
 /* right answers in a row: colours the progress bar, shows a badge and the panda cheers; the chime or low note plays */
 const fxp=name=>{if(window.WordNestFx&&WordNestFx[name])WordNestFx[name]();};
 function reward(ok){G.combo=ok?(G.combo||0)+1:0;if(ok!==null&&window.WordNestFx){chime(ok?700:600);WordNestFx.answer(ok,G.combo);}}
 function settle(ok){reward(ok);const it=G.items[G.i],w=it.w;G.answer=ok===null?2:ok?1:0;tally(it,ok);if(ok!==null)record(w,ok);}
 /* a wrong answer in a path lesson comes back once at the end; the score counts first tries only */
 function tally(it,ok){if(it.again)return;if(ok===null){G.skipped++;return;}if(ok)G.score++;else{G.missed.push(it.w);if(G.mix)G.wrong.push(it);}}
 function check(text){
  if(G.answer!==null)return;G.typed=String(text||'').trim();if(!G.typed){toast('Type the pinyin first');return;}
  const w=G.items[G.i].w,exact=normPy(G.typed)===normPy(w.py),plainU=!exact&&noUml(normPy(G.typed))===noUml(normPy(w.py));   // nu3 for nǚ: most keyboards have no ü
  G.lenient=plainU;settle(exact||plainU);say(w.hz);paint();
 }
 function act(el){
  const a=el.dataset.action;
  if(a==='zg-miss'){G.miss=el.dataset.v==='1';paint();return true;}
  if(a==='zg-start'){start(el.dataset.mode);paint();window.scrollTo({top:0,behavior:'instant'});return true;}
  if(a==='zg-menu'){hush();G.mode='';paint();return true;}
  if(a==='zg-tile'){const it=G.items[G.i],k=Number(el.dataset.k);if(G.answer===null&&!G.picked.includes(k)){if(it.dir==='gap')G.picked=[];if(FILL(it.dir)&&G.picked.length>=it.target.length)return true;G.picked.push(k);if(it.tiles[k].py)say(it.tiles[k].t);else fxp('tap');paint();}return true;}
  if(a==='zg-untile'){if(G.answer===null){G.picked.splice(Number(el.dataset.k),1);fxp('tap');paint();}return true;}
  if(a==='zg-check'&&G.mode==='bank'){const it=G.items[G.i];if(G.answer===null&&G.picked.length>=(FILL(it.dir)?it.target.length:1)){settle(isRight(it));say(it.w.hz);paint();}return true;}
  if(a==='zg-say'){const it=G.items[G.i];if(it)say(it.w.hz);return true;}
  if(a==='zg-slow'){const it=G.items[G.i];if(it)say(it.w.hz,.45);return true;}
  if(a==='zg-sayw'){say(el.dataset.hz);return true;}
  if(a==='zg-skip'){if(G.answer===null){settle(null);paint();}return true;}
  if(a==='zg-mic'){
   const w=G.items[G.i].w;G.heard='Listening… say the word now';paint();startMeter();
   hear('zh-CN').then(async alts=>{stopMeter();const ok=await saidIt(alts,w);if(G.mode==='speak'&&G.items[G.i]&&G.items[G.i].w===w&&G.answer===null){G.heard=alts[0]||'';settle(ok);paint();}})
    .catch(e=>{const quiet=!!(meter&&meter.end&&meter.peak<.1);stopMeter();G.heard=quiet?'The microphone heard no sound. Check the microphone in your device settings and try again.':String(e.message||e);paint();});
   return true;
  }
  if(a==='zg-pick'){if(G.answer===null){G.sel=Number(el.dataset.k);const it=G.items[G.i];if(it&&it.toZh)say(it.choices[G.sel].hz);else fxp('tap');paint();}return true;}
  if(a==='zg-check'){
   if(G.answer!==null||G.sel===null)return true;const it=G.items[G.i],w=it.w,k=G.sel,ok=it.choices?it.choices[k]===w:it.opts[k]===(it.pic?w.hz:rightOf(G.mode,w));
   G.answer=k;tally(it,ok);record(w,ok);reward(ok);
   if((G.mode!=='listen'&&G.mode!=='tones')||!ok)say(w.hz);          // after checking a sentence or a word, hear it once
   paint();return true;
  }
  if(a==='zg-next'){hush();quietUntil=0;G.i++;
   if(G.mix&&G.i>=G.items.length&&G.wrong.length)G.items.push(...G.wrong.splice(0).map(x=>({...x,again:true,isNew:false})));
   if(G.i>=G.items.length&&G.hold){G.hold=false;G.held.splice(0).forEach(([w,ok])=>record(w,ok,true));}
   if(G.mix&&G.i>=G.items.length&&window.WordNestFx)WordNestFx.done();G.answer=null;G.sel=null;G.typed='';G.heard='';G.picked=[];syncMode();paint();const it=G.items[G.i];if(speaksOnShow(it))setTimeout(()=>say(it.w.hz),200);return true;}
  if(a==='zg-left'){const b=G.board;b.sel=b.sel===el.dataset.id?null:el.dataset.id;b.flash=null;const w=b.left.find(x=>x.mid===b.sel);if(w)say(w.hz);paint();return true;}
  if(a==='zg-right'){
   const b=G.board;if(!b.sel){toast('Tap a word first');return true;}
   const w=b.left.find(x=>x.mid===b.sel);
   if(el.dataset.id===b.sel){b.done[b.sel]=1;if(!b.wrong[b.sel]&&!G.mix)G.score++;record(w,!b.wrong[b.sel]);chime(350);fxp('match');b.sel=null;b.flash=null;
    if(G.mix&&Object.keys(b.done).length===b.left.length&&!Object.keys(b.wrong).length)G.score++;}          // in a lesson the whole round is one question
   else{chime(600);fxp('wrong');if(!b.wrong[b.sel]){b.wrong[b.sel]=1;G.missed.push(w);}b.flash=[b.sel,el.dataset.id];}
   paint();
   if(b.flash){const f=b.flash;setTimeout(()=>{if(G.board===b&&b.flash===f){b.flash=null;paint();}},700);}
   return true;
  }
  return false;
 }
 // nav: "Games" next to Flashcards
 const navCards=document.querySelector('#sideNav [data-page=studymerge]');
 if(navCards){const b=document.createElement('button');b.className='nav-item';b.dataset.page='zhgames';b.innerHTML='<span class="nav-icon">🎮</span> Learn';navCards.after(b);}
 const mobCards=document.querySelector('.mobile-nav [data-page=studymerge]');
 if(mobCards){const b=document.createElement('button');b.dataset.page='zhgames';b.textContent='Learn';mobCards.after(b);}
 const baseRender=render;
 render=function(){if(ui.page==='zhgames')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){if(String(el.dataset.action||'').startsWith('zg-')&&act(el))return;return baseHandle(el);};
 /* typing pinyin on a computer keyboard: "ni3 hao3" turns into "nǐ hǎo" as you type, v becomes ü (only in this field) */
 const MK={a:"āáǎà",e:"ēéěè",i:"īíǐì",o:"ōóǒò",u:"ūúǔù","ü":"ǖǘǚǜ"};
 const liveTones=t=>t.replace(/v/g,"ü").replace(/([a-zü]+)([1-4])/gi,(m,w,n)=>{const l=w.toLowerCase();let i=l.indexOf("a");if(i<0)i=l.indexOf("e");if(i<0&&l.includes("ou"))i=l.indexOf("o");if(i<0)for(let k=l.length-1;k>=0;k--)if("iouü".includes(l[k])){i=k;break;}return i<0?m:w.slice(0,i)+MK[l[i]][n-1]+w.slice(i+1);});
 if(typeof document.addEventListener==="function")document.addEventListener("input",e=>{const el=e.target;if(!el||el.id!=="zgIn"||e.isComposing)return;const v=liveTones(el.value);if(v!==el.value){const d=v.length-el.value.length,p=el.selectionStart;el.value=v;try{el.setSelectionRange(p+d,p+d);}catch(x){}}});
 /* keys: 1–4 (top row or numpad, also with NumLock off) pick an answer; Enter checks / continues */
 if(typeof document.addEventListener==='function')document.addEventListener('change',e=>{if(e.target.id==='zgCat'){G.cat=e.target.value;paint();uRefocus('zgCat');}});
 if(typeof document.addEventListener==='function')document.addEventListener('keydown',e=>{
  if(!G.mode||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName))return;
  const it=G.items&&G.items[G.i];
  if(!it){if(e.key==='Enter'){const b=document.querySelector('.zg-result [data-action="zg-menu"],#mainContent .btn-primary[data-action="zg-menu"]');if(b){e.preventDefault();b.click();}}return;}   // result screen: Enter goes back
  if(e.key==='Enter'){const b=document.querySelector(G.answer===null?'.zg-check:not([disabled]),[data-action="zg-mic"],.zg-cont:not([disabled])':'[data-action="zg-next"]');if(b&&!(e.target&&e.target.dataset&&/^zg-(check|next)$/.test(e.target.dataset.action||''))){e.preventDefault();b.click();}return;}
  if(G.answer!==null||!it.opts&&G.mode!=='match')return;
  if(G.mode==='match'){          // the Chinese column first, then the meanings, numbered on: 1-4 and 5-8 with four pairs
   const n=/^(?:Digit|Numpad)([0-9])$/.exec(e.code||'');if(!n)return;
   const d=(Number(n[1])+9)%10,n1=G.board.left.length,b=document.querySelectorAll('#mainContent .zg-match [data-action="zg-'+(d<n1?'left':'right')+'"]')[d<n1?d:d-n1];
   if(b&&!b.disabled)b.click();return;
  }
  if(G.mode==='bank'){          // 1-9 take a tile, Backspace puts the last one back
   const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code||''),i=n?Number(n[1])-1:-1;
   if(e.key==='Backspace'){e.preventDefault();G.picked.pop();paint();}else if(i>=0){const b=document.querySelector('#mainContent .zg-bank [data-action="zg-tile"][data-k="'+i+'"]');if(b&&!b.disabled)b.click();}
   return;
  }
  const m=/^(?:Digit|Numpad)([1-9])$/.exec(e.code||''),k=m?Number(m[1])-1:Number(e.key)-1;
  if(k>=0&&k<(it.choices||it.opts).length){G.sel=k;if(it.toZh)say(it.choices[k].hz);else fxp('tap');paint();}
 });
 /* drag a word of the answer line to another place (mouse or finger); a tap without moving still takes it back */
 if(typeof document.addEventListener==='function'){
  let drag=null,dropped=false;
  /* the word under the finger follows it, the others glide to their new places. zoom: big screens zoom the lesson */
  const zoom=el=>el.getBoundingClientRect().width/el.offsetWidth||1;
  const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glide=(el,from)=>{if(!el.animate||still())return;const n=el.getBoundingClientRect(),z=zoom(el),dx=(from.left-n.left)/z,dy=(from.top-n.top)/z;if(dx||dy)el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'});};
  const reorder=move=>{const els=[...drag.el.parentNode.children],was=els.map(c=>c.getBoundingClientRect());move();els.forEach((c,i)=>{if(c!==drag.el)glide(c,was[i]);});};
  const follow=e=>{const el=drag.el;el.style.transform='';const r=el.getBoundingClientRect(),z=r.width/el.offsetWidth||1;el.style.transform='translate('+(e.clientX-drag.ox-r.left)/z+'px,'+(e.clientY-drag.oy-r.top)/z+'px) scale(1.06)';};
  document.addEventListener('pointerdown',e=>{
   const t=e.target.closest&&e.target.closest('.zg-line [data-action="zg-untile"]');
   if(t&&!t.disabled&&!e.button){const r=t.getBoundingClientRect();drag={el:t,x:e.clientX,y:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,moved:false};}
  });
  document.addEventListener('pointermove',e=>{
   if(!drag||!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
   drag.moved=true;drag.el.classList.add('zg-drag');
   const line=drag.el.parentNode,under=document.elementFromPoint(e.clientX,e.clientY),over=under&&under.closest('.zg-tile');
   if(over&&over!==drag.el&&over.parentNode===line){const r=over.getBoundingClientRect(),to=e.clientX>r.left+r.width/2?over.nextElementSibling:over;
    if(!(over.getAnimations&&over.getAnimations().length)&&to!==drag.el&&to!==drag.el.nextElementSibling)reorder(()=>line.insertBefore(drag.el,to));}
   else if(under===line&&line.lastElementChild!==drag.el){const r=line.lastElementChild.getBoundingClientRect();if(e.clientX>r.right&&e.clientY>r.top)reorder(()=>line.appendChild(drag.el));}
   follow(e);
  });
  const drop=()=>{
   if(!drag)return;const d=drag;drag=null;
   if(!d.moved||!d.el.parentNode)return;
   const line=d.el.parentNode,at=[...line.children].indexOf(d.el),from=d.el.getBoundingClientRect();
   G.picked=[...d.el.parentNode.children].map(c=>G.picked[Number(c.dataset.k)]);paint();
   const now=document.querySelectorAll('.zg-line [data-action="zg-untile"]')[at];if(now)glide(now,from);   // let go: it settles into its place
   dropped=true;setTimeout(()=>{dropped=false;},50);
  };
  document.addEventListener('pointerup',drop);document.addEventListener('pointercancel',drop);
  document.addEventListener('click',e=>{if(dropped){e.stopPropagation();e.preventDefault();}},true);   // the click after a drag must not remove the word
 }
 window.WordNestZhGames={clear:()=>{const d=deck();return !!d&&store(d,{s:{},m:{day:0,newDone:0}});},saidIt,words,inCat,options,start,startSet,resume,save,inReview,learned,seen,hush,ready:()=>SEN?Promise.resolve():fetchSentences().catch(()=>{}),state:G,record,check,meaning,isMiss,srs,paint,say,fillGloss,MODES};
 if(typeof fetch==='function'){let n=0;const t=setInterval(()=>{if(SEN||++n>20)clearInterval(t);else if(deck()&&n>2)fetchSentences().catch(()=>{});},1000);}          // sentences ready before the first path lesson
 const q=new URLSearchParams(location.search),want=q.get('game');if(q.get('miss')==='1')G.miss=true;
 const open=()=>{ui.page='zhgames';if(want&&MODES.some(m=>m[0]===want))start(want);render();};
 if(want!==null){if(deck())open();else{let n=0;const t=setInterval(()=>{if(deck()||++n>40){clearInterval(t);open();}},250);}}
 // repaint once the deck arrives if the games page is open
 else{let n=0;const t=setInterval(()=>{if(deck()||++n>40){clearInterval(t);if(ui.page==='zhgames')render();}},250);}
})();
