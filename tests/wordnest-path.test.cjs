"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {units,SIZE}=require('../language-os/wordnest-path.js');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const words=(cat,n,from=0)=>Array.from({length:n},(_,i)=>({cat,mid:cat+(from+i)}));
test('a chapter is cut into even lessons of about 10 words, never a tiny last one',()=>{
 for(const [n,want] of [[10,[10]],[14,[7,7]],[15,[8,7]],[36,[9,9,9,9]],[41,[9,8,8,8,8]],[467,[]]]){
  const got=units(words('c',n),{},{})[0].nodes.map(x=>x.total);
  assert.equal(got.reduce((a,b)=>a+b,0),n);
  assert.ok(Math.min(...got)>=Math.min(4,n),'tiny lesson in '+n);
  assert.ok(Math.max(...got)<=SIZE,"lesson longer than the 10 questions it plays");
  if(n<=41)assert.deepEqual(got,want);
 }
});
test('the first lesson not finished is "now", earlier ones are done, later ones are open',()=>{
 const seen={};for(const w of words('a',20).slice(0,10))seen[w.mid]=1;
 const u=units(words('a',20).concat(words('b',10)),seen,{a:'Alpha'});
 assert.equal(u[0].name,'Alpha');assert.equal(u[1].name,'b');
 assert.deepEqual(u.flatMap(x=>x.nodes.map(n=>n.state)),['done','now','open']);
 assert.equal(u[0].done,10);assert.equal(u[0].total,20);
});
test('everything studied: no "now" lesson',()=>{
 const w=words('a',10),seen=Object.fromEntries(w.map(x=>[x.mid,1]));
 assert.deepEqual(units(w,seen,{})[0].nodes.map(n=>n.state),['done']);
});
test('the path is loaded on the Language OS page for both languages, and stores nothing',()=>{
 assert.match(read('language-os/index.html'),/wordnest-plan\.js\?v=\d+"><\/script>\s*<script src="\.\/wordnest-path\.js\?v=\d+">/);
 const code=read('language-os/wordnest-path.js');
 assert.doesNotMatch(code,/localStorage\.setItem|sessionStorage/);
 assert.match(code,/en:\{/);assert.match(code,/zh:\{/);
});
test('the Chinese path runs core words, then HSK 1, 2, 3 by topic, then the book lessons',()=>{
 const code=read('language-os/wordnest-path.js');
 assert.match(code,/function zhWords/);
 assert.match(code,/'HSK '\+lv\)\+' · '\+t\[1\]/);
 const {order}=require('../language-os/wordnest-path.js');
 const T={list:[['people'],['food'],['other']],words:[['people','People','爸 哥'],['food','Food','饭']],of:hz=>'爸哥'.includes(hz)?'people':hz==='饭'?'food':'other'};
 const w=(cat,hz)=>({cat,hz,py:hz,mid:cat+hz});
 const out=order([w('zr','书本'),w('h2','爸'),w('h1','饭'),w('h1','哥'),w('zr','爸爸'),w('z6','我'),w('h4','难'),w('z7','马')],{'马':1},T).map(x=>x.cat+' '+x.hz);
 assert.deepEqual(out.slice(0,2),['h1:start 我','h1:start 爸爸']);
 assert.ok(out.indexOf('h1:people 哥')<out.indexOf('h1:food 饭'),'topic order inside a level');
 assert.ok(out.indexOf('h1:food 饭')<out.indexOf('h2:people 爸'),'level before topic');
 assert.ok(out.indexOf('h2:people 爸')<out.indexOf('zr 书本'),'rest of the book after HSK 1-3');
 assert.equal(out.at(-1),'h4:other 难');
});
