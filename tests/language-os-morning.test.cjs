'use strict';
/* Owner, 27 Dec 2026: 早上 offered "early morning" as right and "morning (a.m.)" as wrong. Words that mean the same,
   in English or in Thai, are never offered against each other. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'..','language-os'),read=f=>fs.readFileSync(path.join(dir,f),'utf8'),J=f=>JSON.parse(read(f));
const {merge,addThai}=require('../language-os/wordnest-hsk.js');
const deck=addThai(merge(J('study-decks.json').decks.find(d=>d.key==='zh'),J('hsk-cards.json')),J('zh-thai.json'));
const ctx={document:{querySelector:()=>null,head:{appendChild(){}},createElement:()=>({}),getElementById:()=>null,querySelectorAll:()=>[]},
 location:{search:''},URLSearchParams,setInterval:()=>0,clearInterval(){},setTimeout(){},WORDNEST:{lang:'zh'},
 uDeck:()=>deck,uReadSrs:()=>({s:{},m:{day:0,newDone:0}}),render(){},handleAction(){},toast(){},ui:{page:'studymerge'}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('wordnest-zh-games.js'),ctx);
const G=ctx.WordNestZhGames,words=G.words(),word=hz=>words.find(w=>w.hz===hz);
const first=w=>String(w.alt).split(';')[0].trim();
/* asks for a from a list that has b in it: b's meaning must not be among the answers */
const against=(a,b)=>{const list=[word(a),word(b),...words.filter(w=>['水','学校','苹果','老师'].includes(w.hz))];return [...G.options(word(a),'mean',list)];};

test('早上 is morning, and no other morning word stands against it',()=>{
 assert.equal(first(word('早上')),'morning');
 for(let i=0;i<30;i++){const o=[...G.options(word('早上'),'mean',words)];assert.equal(o.length,4);assert.ok(o.includes('morning'));assert.equal(o.filter(x=>/morning|early/.test(x)).length,1,o.join(' | '));}
 for(const hz of ['上午','早晨'])for(let i=0;i<30;i++)assert.equal(G.options(word(hz),'mean',words).filter(x=>/morning/.test(x)).length,1,hz);
});

test('words with the same Thai meaning are not offered against each other',()=>{
 for(const [a,b] of [['照相','拍照'],['突然','忽然'],['简单','容易'],['漂亮','好看']]){
  assert.ok(!against(a,b).includes(first(word(b))),a+' / '+b);assert.ok(!against(b,a).includes(first(word(a))),b+' / '+a);
 }
});

test('measure words still stand against each other, and a word still gets four answers',()=>{
 assert.ok(against('本','张').some(x=>/flat things/.test(x)));
 for(const w of words.filter((x,i)=>i%15===0))assert.equal(G.options(w,'mean',words).length,4,w.hz);
});

test('sentence tiles: no extra word means the same as the answer',()=>{
 const src=read('wordnest-zh-games.js'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
 const code=cut(' const NOTE=',' function srs()')+cut(' function distinct(',' function options(')+cut(' const few=',' /* "Complete the translation"');
 const tok=hz=>({hz,py:word(hz).py}),line=(en,...w)=>({hz:w.join(''),en,py:w.join(' '),toks:w.map(tok),alt:[]});
 const w=line('take a photo','照相'),SEN=[w,line('b','拍照'),line('c','水'),line('d','老师'),line('e','苹果')];
 const g=new Function('senses','SEN','words','shuffle','normPy','seen',code+';return {bankItem,fillItem};')(require('../language-os/wordnest-zh-games.js').senses,SEN,()=>words,a=>a.slice(),x=>x,()=>({}));
 for(const it of [g.bankItem(w,2,SEN),g.fillItem(w,SEN)]){const all=it.tiles.map(x=>x.t);assert.ok(all.includes('照相')&&all.includes('水'));assert.ok(!all.includes('拍照'),it.dir);}
});
