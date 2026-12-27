'use strict';
/* Tatoeba sentences of the Chinese games (24 Dec 2026) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),J=f=>JSON.parse(read('language-os/'+f));
const {line,flat,DECK,DICT,RUDE,RUDEZH}=require('../scripts/build-tatoeba.cjs');
const data=J('tatoeba.json'),game=read('language-os/wordnest-zh-games.js');
const toks=l=>l.split(/ (?=[^\u0000-\u024f])/).map(x=>{const i=x.indexOf(':');return i<0?[x,'']:[x.slice(0,i),x.slice(i+1)];}),HAN=/\p{Script=Han}/u;

test('every sentence has both credits, its own text, and pinyin for every word',()=>{
 assert.ok(data.rows.length>13000);const ids=new Set(),text=new Set();
 for(const r of data.rows){
  assert.equal(r.length,6);const [l,en,id,by,eid,eby]=r;
  assert.ok(Number.isInteger(id)&&Number.isInteger(eid)&&data.authors[by]&&data.authors[eby],l);assert.ok(en.length>1&&en===en.trim(),l);
  ids.add(id);text.add([...l.replace(/:[^\u3000-\u9fff\uff00-\uffef“”…]+/g,'')].filter(c=>HAN.test(c)).join(''));
  for(const [hz,py] of toks(l))if(HAN.test(hz)){assert.ok(py||DECK.has(hz),l);if(py)assert.match(py,/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü ]+$/,l);}else assert.match(hz,/^[，。？！；：、“”…]$/,l);
  assert.ok(toks(l).filter(t=>HAN.test(t[0])).length>=3,l);
  assert.ok(!RUDE.test(en)&&!RUDEZH.test(l.replace(/ /g,'')),l);
 }
 assert.equal(ids.size,data.rows.length);assert.equal(text.size,data.rows.length);
});
test('words with two readings get the one the sentence needs, unsure ones are left out',()=>{
 const none=()=>null,py=(t,l)=>line(t,l,none);
 assert.match(py('你得走了。','ni3 dei3 zou3 le5 .'),/得:děi/);assert.doesNotMatch(py('他跑得很快。','ta1 pao3 de5 hen3 kuai4 .'),/得:/);
 assert.match(py('我把书还给他。','wo3 ba3 shu1 huan2 gei3 ta1 .'),/还:huán/);assert.equal(py('我把书还给他。','wo3 ba3 shu1 hai2 gei3 ta1 .'),null);
 assert.match(py('我有一只猫。','wo3 you3 yi1 zhi1 mao1 .'),/只:zhī/);assert.match(py('我有空。','wo3 you3 kong4 .'),/空:kòng/);
 assert.match(py('你听她的话吗?','ni3 ting1 ta1 de5 hua4 ma5 ?'),/的 话 吗 ？$/);
});
test('the "More words" cards have the pinyin of their Thai meaning',()=>{
 for(const [w,p] of Object.entries({重:'zhòng',背:'bēi',场:'chǎng',假:'jiǎ',结果:'jié guǒ',弄:'nòng',片:'piàn',提:'tí',重点:'zhòng diǎn',厂:'chǎng',大夫:'dài fu',合:'hé',化:'huà',区:'qū',任:'rèn',约:'yuē',转:'zhuǎn',追:'zhuī',称:'chēng',教学:'jiào xué'}))assert.equal(DECK.get(w),p);
 const num=p=>flat(p.toLowerCase().replace(/u:/g,'v'));          // every card's letters are a reading the dictionary knows
 for(const [w,p] of DECK){const d=DICT.get(w);if(!d||p.includes('/'))continue;assert.ok(d.some(x=>num(x)[0]===num(p)[0]),w+' '+p);}
});
test('Tatoeba sentences are credited, never wrong choices, never "Write this in Chinese"',()=>{
 const src=game.slice(game.indexOf(' const few='),game.indexOf(' /* "Complete the sentence"'));
 const make=(way)=>new Function('SEN','words','shuffle','normPy','distinct','sensesOf','seen',src+';return {bankItem,transItem,easyFirst};');
 const w=(hz,en,s)=>({hz,en,py:hz,src:s?[1,'a',2,'b']:null,toks:[...hz].map(c=>({hz:c,py:c})),alt:[]});
 const hand=[w('我很忙','I am busy.'),w('我很好','I am well.'),w('他很忙','He is busy.'),w('她很好','She is well.')],tt=[w('我好忙','I\'m busy.',1),w('你很忙','You are busy.',1)],SEN=hand.concat(tt);
 const deck=[...'我很忙'].map(c=>({hz:c,py:c,mid:c}));
 const g=make()(SEN,()=>deck,a=>a.slice(),x=>x,()=>()=>true,x=>x.hz,()=>({我:1,很:1,忙:1}));
 for(let i=0;i<4;i++)assert.equal(g.bankItem(tt[0],i,SEN).dir,['en','listen','gap','listen'][i]);
 assert.equal(g.bankItem(hand[0],1,SEN).dir,'zh');
 const c=g.transItem(tt[0],SEN,false).choices.map(x=>x.hz);assert.ok(!c.includes('你很忙')&&!c.includes('我很忙'));
 assert.equal(g.easyFirst([w('她好吗','x'),hand[0]])[0].hz,'我很忙');
 const cardOf=new Function(game.match(/const SECOND=.*\n.*const cardOf=.*/)[0]+';return cardOf;')(),zhi=new Map([['只',{py:'zhǐ'}]]);assert.match(cardOf(zhi,{hz:'只',py:'zhī'}).en,/^measure word/);
 for(const [hz,py] of data.rows.flatMap(r=>toks(r[0])))if(py&&DECK.has(hz)&&DECK.get(hz)!==py)assert.ok(cardOf(new Map(),{hz,py}),hz+' '+py);assert.ok(cardOf(zhi,{hz:'只',py:'zhǐ'}));
 /* 他 and 她 sound the same: either order is right by ear, not in writing */
 const right=new Function('G','FILL',game.slice(game.indexOf(' function isRight('),game.indexOf(' function bankHTML('))+';return isRight;')({picked:[1,0]},()=>false),ear=[{t:'他',hz:'他',py:'tā'},{t:'她',hz:'她',py:'tā'}],it=dir=>({dir,tiles:ear,target:['他','她'],w:{toks:ear,alt:[]}});
 assert.equal(right(it('listen')),true);assert.equal(right(it('zh')),false);
 assert.match(game,/\+credit\(w\)/);assert.match(game,/i%4===1&&own\.length\?own\.shift\(\)/);
});
