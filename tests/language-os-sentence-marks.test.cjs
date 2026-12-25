'use strict';
/* The marks of a sentence and translations that match (owner, 25 Dec 2026: 你们是朋友？ was shown without its ？ next to "Are you friends?") */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),J=f=>JSON.parse(read('language-os/'+f)),game=read('language-os/wordnest-zh-games.js');
const {asks,WRONG}=require('../scripts/build-tatoeba.cjs'),hsk=require('../scripts/build-hsk-sentences.cjs');
const plain=h=>h.replace(/<small>.*?<\/small>/g,'').replace(/<button.*?<\/button>/g,'').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,'');

test('every question type shows the marks of the Chinese sentence',()=>{
 const src=game.slice(game.indexOf(' function withMarks('),game.indexOf(' /* "Choose the correct sentence"'))+game.match(/ const rubyHTML=.*\n/)[0];
 const {enFillHTML,fillHTML,rubyHTML}=new Function('esc','G','tileHTML',src+';return {enFillHTML,fillHTML,rubyHTML};')(s=>s,{picked:[]},x=>x.t);
 const w={hz:'“你好，你们是朋友？”',toks:['你','好','你们','是','朋友'].map(hz=>({hz,py:'x'})),en:'Are you friends?'};
 assert.equal(plain(rubyHTML(w)),w.hz);
 assert.equal(plain(fillHTML({blanks:[]},w,false)),w.hz);assert.equal(plain(fillHTML({blanks:[4]},w,false)),'“你好，你们是？”');
 assert.ok(plain(enFillHTML({eng:['Are','you','friends?'],blanks:[1]},w,false)).startsWith(w.hz));
 assert.equal(plain(rubyHTML({hz:'你好',toks:w.toks.slice(0,2)})),'你好');
});

test('both languages ask, or neither does',()=>{
 assert.deepEqual(['Are you?','He said "Why?"','I am.','你好吗？','“好吗？”','好。'].map(asks),[true,true,false,true,true,false]);
 for(const [l,en] of J('tatoeba.json').rows)assert.equal(asks(l.replace(/ /g,'')),asks(en),l+' | '+en);
});

test('sentences and translations found wrong stay out',()=>{
 for(const [l,,id,,eid] of J('tatoeba.json').rows)assert.ok(!WRONG.has(String(id))&&!WRONG.has(String(eid)),l);
 for(const r of J('hsk-sentences.json'))assert.ok(!hsk.WRONG.has(r[2]),r[0]);
 const lines=J('tatoeba.json').rows.map(r=>r[0]);assert.ok(lines.includes('你们 是 朋友 吗 ？')&&!lines.includes('你们 是 朋友 ？'));
});

test('the marked answer moves above the answer sheet, in both languages',()=>{
 const fx=read('language-os/wordnest-fx.js');
 assert.match(fx,/scrollMarginBottom=fb\.offsetHeight\+12\+'px';el\.scrollIntoView\(\{block:'nearest'/);assert.match(fx,/observe\(document\.getElementById\('mainContent'\),\{childList:true\}\)/);
});
