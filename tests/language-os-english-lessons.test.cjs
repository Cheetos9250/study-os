'use strict';
/* The English lessons and games of Language OS (language-os/index.html), run without a browser: the page script gets a tiny document
   that keeps the HTML of #mainContent, and the tests press buttons through handleAction and type through the answer field. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('language-os/index.html'),main=html.match(/<script>([\s\S]*?)<\/script>/g).find(s=>s.includes('const RAW')).replace(/<\/?script>/g,'');
const cards=JSON.parse(read('data/cards.json'));

function open({saved,sound}={}){
 const els={},on={},timers=[],said=[],notes=[],fetched=[],store={};if(saved)store.vocabloom_mvp_v1=JSON.stringify(saved);
 const el=()=>({innerHTML:'',textContent:'',hidden:true,value:'',classList:{add(){},remove(){},toggle(){}},append(){},remove(){},focus(){},addEventListener(){}});
 const document={getElementById:id=>/^(lesson|game)Answer$/.test(id)&&!els.mainContent.innerHTML.includes(`id="${id}"`)?null:els[id]||(els[id]=el()),querySelector:()=>null,querySelectorAll:()=>[],createElement:el,body:el(),head:el(),
  addEventListener:(type,f)=>(on[type]=on[type]||[]).push(f)};
 const context={document,location:{search:'?lang=en'},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},navigator:{onLine:true},URLSearchParams,structuredClone,AbortController,console:{warn(){}},
  setTimeout:f=>timers.push(f),clearTimeout:n=>{if(n)timers[n-1]=null},scrollTo(){},innerWidth:1440,history:{state:null},MutationObserver:class{observe(){}},addEventListener(){},confirm:()=>true,fetch:async u=>{fetched.push(u);return {ok:true,json:async()=>cards}},
  speechSynthesis:{getVoices:()=>[],cancel(){},speak:u=>said.push(u.text)},SpeechSynthesisUtterance:function(text){this.text=text},
  WordNestFx:{tap(){},match(){notes.push('match')},wrong(){notes.push('wrong')},done(){notes.push('done')},answer(ok,combo){notes.push(ok?'right '+combo:'wrong')}},WordNestTools:require('../language-os/wordnest-tools.js')};
 context.window=context;els.mainContent=el();vm.createContext(context);vm.runInContext(main,context);if(sound)vm.runInContext(read('language-os/wordnest-sound.js'),context);
 const js=code=>vm.runInContext(code,context);
 return {js,on,said,notes,fetched,store,document,page:()=>els.mainContent.innerHTML,
  /* text on the screen, without the tags */text:()=>els.mainContent.innerHTML.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),
  press:(action,more={})=>{context.__el={dataset:{action,...more}};js('handleAction(__el)')},
  type:v=>{const id=js("ui.page==='learn'")?'lessonAnswer':'gameAnswer';document.getElementById(id).value=v;on.submit[0]({target:{id:id+'Form'},preventDefault(){}});},
  wait:()=>timers.splice(0).forEach(f=>f&&f()),day:()=>{const d=js('dayData()');return [d.answered,d.correct]}};
}

test('a pick only selects; Check grades it once; Continue goes on',()=>{
 const a=open();a.js("startGame('picture')");
 const [right,wrong]=[a.js('ui.game.ids[0]'),a.js('ui.game.choices.find(id=>id!==ui.game.ids[0])')];
 assert.match(a.page(),/zg-check" data-action="answer-check" disabled/);
 a.press('answer-check');assert.equal(a.js('ui.game.answer'),null,'Check without a pick does nothing');
 a.press('answer-choice',{choice:right});a.press('answer-choice',{choice:wrong});
 assert.deepEqual(a.day(),[0,0],'nothing is saved before Check');assert.equal(a.page().split(' zg-sel').length,2,'one card is picked');
 a.press('answer-check');assert.deepEqual(a.day(),[1,0]);
 assert.match(a.page(),/u-option wrong/);assert.match(a.page(),/u-option right/);assert.match(a.text(),/✗ Not quite/);
 a.press('answer-check');a.press('answer-choice',{choice:right});assert.deepEqual(a.day(),[1,0],'the answer is final');
 a.press('game-next');assert.equal(a.js('ui.game.index'),1);assert.doesNotMatch(a.page(),/zg-fb/);
});

test('a lesson: see, spell, fill the blank; a word is saved once at its end, and a word with an error is wrong',()=>{
 const a=open();a.js("openLesson('everyday',['base-1','base-2'],true)");
 const [one,two]=a.js("['base-1','base-2'].map(id=>getWord(id).en)");
 assert.match(a.text(),/New word/);assert.match(a.text(),new RegExp(one));
 a.press('learn-continue');assert.doesNotMatch(a.text(),new RegExp('\\b'+one+'\\b','i'),'the spelling step does not show the word');
 a.press('learn-continue');assert.equal(a.js('ui.learn.stage'),1,'no way on without an answer');
 a.type('zzz');assert.match(a.text(),/✗ Not quite/);assert.deepEqual(a.day(),[0,0]);
 a.press('learn-continue');assert.doesNotMatch(a.text(),new RegExp('\\b'+one+'\\b','i'),'nor does the sentence');
 a.type(one.toUpperCase());assert.match(a.text(),/✓ Nice!/,'capitals do not matter');
 a.press('learn-continue');assert.deepEqual(a.day(),[1,0]);
 for(let i=0;i<2;i++){a.press('learn-continue');a.type(two);}a.press('learn-continue');
 assert.deepEqual(a.day(),[2,1]);assert.match(a.text(),/Lesson complete\s*1 \/ 2 correct/);assert.match(a.text(),new RegExp('Words to practise '+one));assert.match(a.text(),/Back to path/);
 a.press('learn-continue');assert.deepEqual(a.day(),[2,1],'the end saves nothing more');
});

test('a sentence is compared without capitals or punctuation, and an error is shown word by word',()=>{
 const a=open();a.js("GAMES.push({mode:'sdict',name:'Sentence dictation'});openGame({mode:'sdict',ids:['base-1','base-2']})");/* wordnest-plus.js adds this game */
 a.type(a.js("getWord('base-1').example").toUpperCase().replace(/[.,!?']/g,' '));assert.equal(a.js('ui.game.score'),1);
 a.press('game-next');const s=a.js("getWord('base-2').example").replace(/[.!?]$/,'').split(' ');a.type([...s.slice(0,-1),'zebra'].join(' '));
 assert.match(a.page(),/You typed:.*<del class="wd-extra" title="extra">zebra<\/del>.*Correct:.*<ins class="wd-miss" title="missing">/s);assert.equal((a.page().match(/<ins/g)||[]).length,1);
});

test('matching: a wrong pair is red for a moment and counts as wrong; no two words share one meaning',()=>{
 const twin=Array.from({length:80},(_,i)=>({id:'custom-'+i,en:'word'+i,th:'เหมือนกัน',example:'I say word'+i+'.',emoji:'',category:'personal',level:'B1'}));
 const a=open({saved:{progress:{},days:{},custom:twin,notion:[],settings:{}}});
 for(let i=0;i<20;i++){a.js("startGame('match')");const th=a.js('ui.game.ids.map(id=>getWord(id).th)');assert.equal(new Set(th).size,6);}
 const ids=a.js('[...ui.game.ids]');a.press('match-left',{match:ids[0]});a.press('match-right',{match:ids[1]});
 assert.equal(a.page().split('zg-tile wrong').length,3,'both cards are red');assert.deepEqual(a.day(),[1,0]);a.wait();assert.doesNotMatch(a.page(),/zg-tile wrong/);
 for(const id of ids){a.press('match-right',{match:id});a.press('match-left',{match:id});}
 assert.match(a.text(),/5 \/ 6 correct/);assert.deepEqual(a.day(),[7,6]);
});

test('my own words are a topic of their own, only when there are some',()=>{
 const word={id:'custom-1',en:'ledger',th:'บัญชีแยกประเภท',example:'Post it to the ledger.',emoji:'',category:'personal',level:'B1'};
 const without=open(),withOne=open({saved:{progress:{},days:{},custom:[word],notion:[],settings:{}}});
 for(const a of [without,withOne])a.js("page('practice')");
 assert.doesNotMatch(without.text(),/My words/);assert.match(withOne.text(),/My words 1 word /);
 withOne.press('start-learn',{category:'personal'});assert.match(withOne.text(),/ledger/);
});

test('the Study OS word list: the Thai meaning is found in all its layouts',()=>{
 const a=open(),list=a.js('parseNotionExport')({rows:[['walk','v. | เดิน | I walk home. = ฉันเดินกลับบ้าน'],['bank','ธนาคาร | n | Example: The bank is open. = ธนาคารเปิด'],['rent','n — ค่าเช่า\nExample: The rent is due.\nแปล: ถึงกำหนดค่าเช่า']].map(([Front,Back])=>({Status:'Verified',Subject:'English Vocab',Front,Back,url:'https://x/'+Front}))}).words;
 assert.deepEqual(JSON.parse(JSON.stringify(list.map(w=>[w.id,w.en,w.th,w.example]))),[['notion-httpsxwalk','walk','เดิน','I walk home.'],['notion-httpsxbank','bank','ธนาคาร','The bank is open.'],['notion-httpsxrent','rent','ค่าเช่า','The rent is due.']]);
 const real=a.js('parseNotionExport')(cards).words;assert.ok(real.length>=570,String(real.length));
 for(const w of real){assert.match(w.th,/[\u0E00-\u0E7F]/,w.en);assert.doesNotMatch(w.th,/^(Example|แปล)| = /,w.en);assert.ok(w.example.toLowerCase().includes(w.en.toLowerCase()),w.en);}
});

test('a list that was saved with "v" or "n" as the meaning is read again once; a good one is not',async()=>{
 const saved=th=>({progress:{'notion-x':{seen:true,correct:2}},days:{},custom:[],notion:[{id:'notion-x',en:'zz',th,example:'zz',emoji:'',category:'notion',level:'B1'}],settings:{}});
 const good=open({saved:saved('ดี')});assert.equal(good.fetched.length,0);assert.equal(open().fetched.length,0,'nor is anything downloaded on a new device');
 const bad=open({saved:saved('v')});assert.equal(bad.fetched.length,1);await new Promise(r=>setImmediate(r));
 const now=JSON.parse(bad.store.vocabloom_mvp_v1);assert.ok(now.notion.length>=570);assert.ok(now.notion.every(w=>/[\u0E00-\u0E7F]/.test(w.th)));assert.deepEqual(now.progress,{'notion-x':{seen:true,correct:2}},'progress stays');
});

test('every word has a real blank in its sentence, and the sentence does not give it away',()=>{
 const a=open();a.js('data.notion='+JSON.stringify(a.js('parseNotionExport')(cards).words));
 const words=a.js('BASE_WORDS.concat(data.notion)'),text=s=>s.replace(/<[^>]+>/g,'').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
 for(const w of words){const q=a.js('gapHTML')(w,false).split('<small')[0],full=a.js('gapHTML')(w,true).split('<small')[0];
  assert.equal(q.split('<span class="zg-gap"></span>').length,2,w.en);assert.doesNotMatch(text(q).toLowerCase(),new RegExp('\\b'+w.en.toLowerCase()+'\\b'),w.en);
  assert.equal(text(full).replace('Fill in the blank',''),w.example,'after the answer the sentence is whole');}
 const own=(en,example)=>a.js('gapHTML')({en,th:'ไทย',example,category:'personal'},false);
 assert.match(own('untangle','She untangled it.'),/She <span class="zg-keep"><span class="zg-gap"><\/span>d<\/span> it\./);assert.match(own('go','I went home.'),/I went home\.<span class="zg-keep"><span class="zg-gap"><\/span><\/span>/);
 assert.match(read('language-os/wordnest-duo.css'),/\.zg-keep\{white-space:nowrap\}/,'the ending stays on the line of the blank');
});

test('a word without a picture of its own shows its Thai, also when Thai is switched off',()=>{
 const a=open();a.js("data.settings.thai=false;data.notion=[{id:'notion-a',en:'consumer price index',th:'ดัชนีราคาผู้บริโภค',example:'The consumer price index rose.',emoji:'📰',category:'notion',level:'B1'}]");
 a.js("openLesson('notion',['notion-a'])");assert.doesNotMatch(a.page(),/📰/);assert.match(a.text(),/ดัชนีราคาผู้บริโภค/);
 a.press('learn-continue');assert.match(a.text(),/ดัชนีราคาผู้บริโภค/);assert.match(a.text(),/Type the phrase: 3 words, 18 letters, starts with C/);
 a.js("openLesson('everyday',['base-1'])");a.press('learn-continue');assert.match(a.page(),/zg-scene" src="\.\/pics\/scene\/apple\.jpg/);assert.doesNotMatch(a.text(),/[\u0E00-\u0E7F]/);
});

test('reading the word list again keeps the known words in place, so finished lessons stay finished',async()=>{
 const {units}=require('../language-os/wordnest-path.js'),real=open().js('parseNotionExport')(cards).words,known=real.slice(200,500).map((w,i)=>i?w:{...w,th:'v'});/* one read wrong, so the list is read again */
 const a=open({saved:{progress:{},days:{},custom:[],notion:known,settings:{}}});await new Promise(r=>setImmediate(r));
 const now=JSON.parse(a.store.vocabloom_mvp_v1).notion,ids=l=>Array.from(l,w=>w.id);assert.equal(now.length,real.length);assert.deepEqual(ids(now.slice(0,300)),ids(known));
 const seen=Object.fromEntries(ids(known).slice(0,40).map(id=>[id,1])),done=l=>units(l.map(w=>({cat:'notion',mid:w.id})),seen,{})[0].nodes.filter(n=>n.state==='done').length;assert.equal(done(known),4);assert.equal(done(now),4);
});

test('voice: a new word is read, a blank is not given away, and an answer plays its note before the word',()=>{
 const a=open({sound:true}),hear=()=>{a.wait();return [a.said.splice(0),a.notes.splice(0)]};
 a.js("openLesson('everyday',['base-1'])");const w=a.js("getWord('base-1')");
 assert.deepEqual(hear(),[[w.en],[]]);a.js('render()');assert.deepEqual(hear(),[[],[]],'a redraw of the same question is silent');a.press('learn-continue');assert.deepEqual(hear(),[[w.en],[]]);
 a.type(w.en);assert.deepEqual(hear(),[[w.en],['right 1']]);a.press('learn-continue');assert.deepEqual(hear(),[[],[]],'silent at the blank');
 a.type('zzz');assert.deepEqual(hear(),[[w.example],['wrong']]);a.press('learn-continue');assert.deepEqual(hear(),[[],['done']]);
 a.js("openGame({mode:'dictation',ids:['base-1','base-2']})");assert.deepEqual(hear(),[[w.en],[]]);a.type(w.en);assert.deepEqual(hear(),[[],['right 1']],'a word just heard and typed is not read again');
});

test('keyboard: 1-4 pick, Enter presses the main button, a held key or an open box does nothing',()=>{
 const a=open(),pressed=[],button=name=>({click:()=>pressed.push(name)}),key=a.on.keydown[1],send=(o,tag='BODY')=>key({target:{tagName:tag},preventDefault(){},...o});let box=null;
 a.document.querySelectorAll=()=>[1,2,3,4].map(n=>button('card '+n));a.document.querySelector=s=>/dialog/.test(s)?box:button('main');
 send({code:'Digit2'});send({code:'Numpad4'});send({key:'Enter'});assert.deepEqual(pressed.splice(0),['card 2','card 4','main']);
 send({code:'Digit5'});send({key:'Enter',repeat:true});send({key:'Enter'},'BUTTON');send({code:'Digit1'},'INPUT');send({code:'Digit1',ctrlKey:true});box={};send({key:'Enter'});assert.deepEqual(pressed,[]);
 /* Enter on "Back to path" is used up there: the path must not start the next lesson with the same press */
 assert.match(read('language-os/wordnest-path.js'),/e\.defaultPrevented/);
});

test('English uses the lesson styles of the Chinese side',()=>{
 const js=read('language-os/wordnest-zh-games.js');assert.ok(js.indexOf('document.head.appendChild(css)')<js.indexOf("WORDNEST.lang!=='zh')return"),'the shared styles come before the Chinese only part');
 const css=read('language-os/wordnest-duo.css');for(const part of ['.zg-quit','.zg-fb .btn-primary','.zg-lesson .zg-check','.zg-gap','.zg-bubble p'])assert.ok(css.includes('body:is(.wn-en,.wn-zh) '+part),part);
});

test('the activity calendar shows its colours: the grey rule must not be stronger',()=>{
 const css=read('language-os/wordnest-bento.css'),grey=/body :is\(([^{]*\.day-cell[^{]*)\)\{/.exec(css);
 /* :is() is as strong as its strongest part, so one long selector in the list turned every day grey */
 assert.ok(grey);assert.doesNotMatch(grey[1],/\s/);assert.ok(css.indexOf(grey[0])<css.indexOf('body .day-cell.has-1{'));
});

test('the clock of the quick review is right at a full minute',()=>{
 const clock=new Function(read('language-os/wordnest-plus.js').match(/const clock=.*;\};/)[0]+'return clock')();
 assert.deepEqual([180000,179990,179000,120000,119500,60000,59001,1,0].map(clock),['3:00','3:00','2:59','2:00','2:00','1:00','1:00','0:01','0:00']);
});
