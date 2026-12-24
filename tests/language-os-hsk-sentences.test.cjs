'use strict';
/* HSK sentences of the Chinese games and the examples of the Words page (25 Dec 2026) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','language-os',f),'utf8'),J=f=>JSON.parse(read(f));
const {DECK,RUDEZH}=require('../scripts/build-tatoeba.cjs'),{parts,sure,same,build}=require('../scripts/build-hsk-sentences.cjs');
const lines=J('hsk-sentences.json'),ex=J('zh-examples.json'),game=read('wordnest-zh-games.js'),dict=read('wordnest-zh-dict.js'),HAN=/\p{Script=Han}/u;
const toks=l=>l.split(/ (?=[^\u0000-\u024f])/).map(x=>{const i=x.indexOf(':');return i<0?[x,'']:[x.slice(0,i),x.slice(i+1)];}),text=l=>toks(l).map(t=>t[0]).filter(t=>HAN.test(t)).join('');
const PY=/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü ]+$/i;

test('practice sentences use only words of the app, once each, and none that another file has',()=>{
 assert.ok(lines.length>1500);
 const had=new Set(J('tatoeba.json').rows.map(r=>text(r[0]))),seen=new Set();
 const second=new Set([...game.match(/const SECOND=\{(.*?)\};/)[1].matchAll(/'([^' ]+ [^']+)':/g)].map(m=>m[1]));
 for(const [l,en,id] of lines){
  const w=toks(l),h=text(l);assert.match(id,/^hsk[1-7]-\d{4}$/);assert.match(en,/^[A-Z"'“0-9]/,l);assert.ok(!RUDEZH.test(h),l);
  assert.ok(!had.has(h)&&!seen.has(h),l);seen.add(h);assert.ok(w.filter(t=>HAN.test(t[0])).length>=3,l);
  for(const [hz,py] of w){if(!HAN.test(hz)){assert.match(hz,/^[，。？！；：、“”…]$/,l);continue;}assert.ok(DECK.has(hz),hz);if(py){assert.match(py,PY);assert.ok(second.has(hz+' '+py),hz+' '+py);}}
 }
});

test('an example has its word, a syllable for every character and English',()=>{
 assert.ok(Object.keys(ex).length>5300);
 for(const [w,[zh,py,en]] of Object.entries(ex)){
  assert.ok(zh.includes(w),w);assert.match(py,PY,w);assert.match(en,/[a-z]/,w);assert.ok(!RUDEZH.test(zh),w);
  const h=[...zh].filter(c=>HAN.test(c)).length,n=py.split(' ').length;assert.ok(n===h||n<h&&zh.includes('儿'),w+' '+zh);
 }
 const bank=J('bank-zh.json');assert.ok(bank.filter(r=>ex[r[1]]).length>4000);
});

test('the build leaves out readings that are not certain and texts it cannot cut',()=>{
 const x=(chinese,tokens,en)=>({id:'hsk1-0001',hsk_level:1,chinese,translation:{en:en||'x y'},tokens:tokens.map(([word,pinyin])=>({word,pinyin}))});
 assert.equal(parts(x('我很好。',[['我','wǒ'],['好','hǎo']])),null);
 const a=x('我把书还给他。',[['我','wǒ'],['把','bǎ'],['书','shū'],['还','hái'],['给','gěi'],['他','tā']]);assert.equal(sure(a,parts(a)),false);
 a.tokens[3].pinyin='huán';assert.equal(sure(a,parts(a)),true);
 assert.equal(same('一定','yī dìng','yí dìng'),true);assert.equal(same('长','cháng','zhǎng'),false);
 const r=build([a,x('我爱你。',[['我','wǒ'],['爱','ài'],['你','nǐ']],'I love you.')],[['爱','ài',1]],new Set());
 assert.deepEqual(r.ex.爱,['我爱你。','wǒ ài nǐ','I love you.']);assert.match(r.lines[0][0],/还:huán/);
});

test('both files load only when needed, are credited, and follow the rules of lines by other people',()=>{
 assert.match(game,/'\.\/hsk-sentences\.json\?v=\d+':j=>j\.map\(r=>\[r\[0\],r\[1\],null,null,\[r\[2\]\]\]\)/);
 const credit=new Function('esc',game.match(/const credit=.*;/)[0]+';return credit;')(s=>s);
 assert.match(credit({src:['hsk1-0001']}),/hsk-sentences-audio.*CC BY-SA 4\.0/);assert.match(credit({src:[1,'a',2,'b']}),/tatoeba.*English b/i);assert.equal(credit({}),'');
 assert.equal(dict.split('zh-examples.json?v=').length,2);assert.match(dict,/zd-src">Example: <a href="https:\/\/github\.com\/no7z\/hsk-sentences-audio".*CC BY-SA 4\.0/);          // inside the example, so it shows from a search too
 assert.doesNotMatch(read('index.html')+fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/zh-examples|hsk-sentences/);
});
