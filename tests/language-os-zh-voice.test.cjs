'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const T=require('../language-os/wordnest-tone.js');
const {pairRound,sandhiLine,lines}=require('../language-os/wordnest-zh-voice.js');
const words=require('../language-os/hsk-cards.json').filter(([n])=>n<=3)
 .map(([,hz,py],mid)=>({hz,py,mid}));
const hello={hz:'你好',py:'nǐ hǎo',mid:'hi',en:'สวัสดี'};
function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

test('ten distinct spoken pairs with four plausible choices each',()=>{
 for(let seed=0;seed<20;seed++){
  const round=pairRound(words,seeded(seed),10);
  assert.equal(round.length,10);
  assert.equal(new Set(round.map(q=>q.right)).size,10);
  for(const {w,right,options} of round){
   assert.equal(Array.from(w.hz).length,2);
   assert.equal(w.py.split(' ').length,2);
   assert.equal(right,T.sandhi(T.tones(w.py),w.hz).join('-'));
   assert.equal(options.length,4);
   assert.equal(new Set(options).size,4);
   assert.ok(options.includes(right));
   for(const p of options){
    assert.match(p,/^[1-4]-[1-5]$/);
    assert.notEqual(p,'3-3');
   }
   assert.ok(options.filter(p=>p!==right&&(p[0]===right[0]||p[2]===right[2])).length>=2);
  }
 }
});
test('a short pool keeps every usable word, including neutral endings',()=>{
 const dad={hz:'爸爸',py:'bà ba'};
 const pool=[hello,dad,{hz:'我',py:'wǒ'},{hz:'你好',py:'nǐ'},
  {hz:'你好',py:'nǐ ?'},{hz:'你好',py:'ni3 hao3'},{hz:'你好',py:'ni hǎo'}];
 const round=pairRound(pool,seeded(1),10);
 assert.deepEqual(round.map(q=>q.right).sort(),['2-3','4-5']);
 assert.deepEqual(pairRound([],seeded(1),10),[]);
 assert.deepEqual(pairRound(pool,seeded(1),0),[]);
});
test('learned words lead, repeated pairs fill spare places, seed repeats the round',()=>{
 const known=[hello,{hz:'很好',py:'hěn hǎo'}];
 const pool=[...words,...known];
 const pick=()=>pairRound(pool,seeded(42),10,w=>known.includes(w));
 const round=pick();
 assert.deepEqual(round,pick());
 assert.ok(known.includes(round[0].w));
 assert.equal(new Set(round.map(q=>q.right)).size,10);
 const short=pairRound([...known,{hz:'爸爸',py:'bà ba'}],seeded(42),3,w=>known.includes(w));
 assert.ok(short.slice(0,2).every(q=>known.includes(q.w)));
 assert.equal(new Set(short.map(q=>q.right)).size,2);
});
test('explain only changed tones',()=>{
 assert.equal(sandhiLine(hello),'เขียน 3 + 3 แต่พูดเป็น 2 + 3');
 assert.equal(sandhiLine({hz:'不是',py:'bù shì'}),'เขียน 4 + 4 แต่พูดเป็น 2 + 4');
 assert.equal(sandhiLine({hz:'一个',py:'yī gè'}),'เขียน 1 + 4 แต่พูดเป็น 2 + 4');
 assert.equal(sandhiLine({hz:'爸爸',py:'bà ba'}),'');
});
test('SVG coordinates stay finite, with gaps for unvoiced frames',()=>{
 for(const curve of [...T.model([1,2,3,4,5]),[3],[null,2,NaN,4,Infinity]]){
  const points=lines(curve).flat();
  assert.equal(points.length,curve.filter(Number.isFinite).length);
  assert.ok(points.flat().every(Number.isFinite));
 }
 assert.equal(lines([2,null,3,4]).length,2);
 assert.deepEqual(lines([]),[]);
});

// Run the page wrappers with a delayed permission prompt and no physical microphone.
function app(){
 const events={},main={querySelector:()=>null},calls=[],audio=[];
 const listen=(key,fn)=>{events[key]=fn;};
 const document={getElementById:()=>main,querySelectorAll:()=>[],querySelector:()=>null,
  createElement:()=>({}),head:{appendChild(){}},addEventListener:listen};
 class Audio{
  constructor(){this.sampleRate=16000;audio.push(this);}
  resume(){return Promise.resolve();}
  close(){this.closed=true;return Promise.resolve();}
  createMediaStreamSource(){return {connect(){},disconnect(){}};}
  createScriptProcessor(){return this.node=this.createMediaStreamSource();}
 }
 const ZG={words:()=>[hello,{hz:'我',py:'wǒ',mid:'me'},{hz:'高级',py:'gāo jí'}],
  seen:()=>({hi:true}),srs:()=>({s:{}}),hush(){},say(){}};
 const ui={page:'zhdict'};
 const box={ui,document,window:{WORDNEST:{lang:'zh'},WordNestTone:T,WordNestZhGames:ZG,
  AudioContext:Audio,addEventListener:listen,scrollTo(){}},
  navigator:{mediaDevices:{}},uDeck:()=>({level:{你好:1,我:1,高级:4}}),
  render(){},handleAction(){},updateChrome(){},setTimeout,clearTimeout,
  WordNestSync:{count(...args){calls.push(args);}}};
 box.window.WordNestSync=box.WordNestSync;
 vm.runInNewContext(fs.readFileSync(require.resolve('../language-os/wordnest-zh-voice.js'),'utf8'),box);
 return {ui,document,main,calls,audio,events,media:box.navigator.mediaDevices,
  tap:(action,data)=>box.handleAction({dataset:{action,...data}})};
}
test('quiz hides the answer, counts once and returns to the starting page',()=>{
 const a=app();
 a.tap('zt-pairs');
 assert.doesNotMatch(a.main.innerHTML,/你好|nǐ|สวัสดี|高级/);
 a.tap('tv-pick',{p:'2-3'});
 a.tap('tv-pick',{p:'2-3'});
 assert.match(a.main.innerHTML,/你好/);
 assert.deepEqual(a.calls,[[true,'zs:tp-hi']]);
 a.tap('tv-next');
 assert.match(a.main.innerHTML,/ถูก 1 \/ 1/);
 a.tap('zt-pq');
 assert.equal(a.ui.page,'zhdict');
});
test('a late permission grant after Escape stops every track',async()=>{
 const a=app();
 let grant,stopped=0;
 a.media.getUserMedia=()=>new Promise(resolve=>{grant=resolve;});
 a.tap('zt-tone',{w:'我'});
 assert.match(a.main.innerHTML,/我/);
 a.tap('tv-mic');
 a.events.keydown({key:'Escape',preventDefault(){}});
 grant({getTracks:()=>[{stop(){stopped++;}}]});
 await Promise.resolve();
 assert.equal(stopped,1);
 assert.ok(a.audio[0].closed);
 assert.equal(a.ui.page,'zhdict');
});
test('stopping before the first audio frame and hiding the page release the mic',async()=>{
 const a=app();
 let stopped=0;
 a.media.getUserMedia=async()=>({getTracks:()=>[{stop(){stopped++;}}]});
 a.tap('zt-tone');
 a.tap('tv-mic');
 await Promise.resolve();
 a.tap('tv-mic');
 assert.match(a.main.innerHTML,/ไม่ได้ยินเสียงชัด/);
 a.tap('tv-mic');
 await Promise.resolve();
 a.document.hidden=true;
 a.events.visibilitychange();
 assert.equal(stopped,2);
 assert.ok(a.audio.every(ctx=>ctx.closed));
 assert.doesNotMatch(a.main.innerHTML,/หยุด/);
});
test('silence after speech ends the try, draws the voice and clears it on next word',async()=>{
 const a=app();
 let stopped=0;
 a.media.getUserMedia=async()=>({getTracks:()=>[{stop(){stopped++;}}]});
 a.tap('zt-tone',{w:'我'});
 a.tap('tv-mic');
 await Promise.resolve();
 const ctx=a.audio[0];
 const frame=data=>ctx.node.onaudioprocess({inputBuffer:{getChannelData:()=>data}});
 const tone=Float32Array.from({length:1024},(_,i)=>.1*Math.sin(2*Math.PI*200*i/ctx.sampleRate));
 frame(tone);                                                     // a tap on the screen
 for(let i=0;i<12;i++)frame(new Float32Array(1024));
 assert.equal(stopped,0,'still listening after a short knock');
 for(let i=0;i<6;i++)frame(tone);
 for(let i=0;i<9;i++)frame(new Float32Array(1024));
 assert.equal(stopped,0);
 frame(new Float32Array(1024));
 assert.equal(stopped,1);
 assert.ok(ctx.closed);
 assert.match(a.main.innerHTML,/class="tv-me"/);
 assert.match(a.main.innerHTML,/class="tv-score [^"]+">\d+%/);
 assert.match(a.main.innerHTML,/ฟังเสียงตัวเอง/);
 a.tap('tv-next');
 assert.doesNotMatch(a.main.innerHTML,/tv-me"|ฟังเสียงตัวเอง/);
 a.tap('zt-pq');
});
