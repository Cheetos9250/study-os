"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const src=read('scripts/study-course-engine.js'),body=src.slice(src.indexOf('const CELLN=30;'),src.indexOf('function wireCells'));
const cells=(n,qpos,from,ans={})=>new Function('deck','store','qpos','reviewFresh',body+';return cellsHtml('+from+');')(Array.from({length:n},(_,i)=>({id:i,right:0})),{ans},qpos,()=>false);
const nums=h=>[...h.matchAll(/data-i="(\d+)"/g)].map(m=>+m[1]);
test('question numbers come 30 at a time and keep their real index',()=>{
  const first=cells(281,0,0,{0:0,1:2});
  assert.deepEqual(nums(first),Array.from({length:30},(_,i)=>i));
  assert.match(first,/1–30 of 281/);assert.match(first,/aria-label="Earlier questions" disabled/);
  assert.match(first,/class="cell ok cur" data-i="0"/);assert.match(first,/class="cell no" data-i="1"/);
  const last=cells(281,280,270);
  assert.equal(nums(last).length,11);assert.equal(nums(last).at(-1),280);assert.match(last,/271–281 of 281/);assert.match(last,/aria-label="Later questions" disabled/);
  assert.doesNotMatch(cells(30,0,0),/cells-nav/,'a short set has no range row');
});
test('Lessons and Flashcards explain an empty list after the term',()=>{
  for(const f of ['pages/hub.html','study/flashcards.html']){const s=read(f);assert.match(s,/Term finished/);assert.match(s,/href="pages\/archive\.html">Open Archive/);assert.match(s,/href="pages\/calendar\.html">Add exam date/);}
});
test('Lessons opens lessons, and says so when nothing is answered',()=>{
  const h=read('pages/hub.html');
  assert.match(h,/link\(nc,'sum',first\)/);
  for(const c of ['acc','eco','math']){const D=new Function(read('data/courses/'+c+'.js')+';return D;')();for(const [id] of D.cats)assert.ok(D.sum.some(s=>s.cat===id),c+' '+id+' has no lesson');}
  assert.match(h,/'% quiz score':done\?'no quiz answers yet':'not started'/);
});
test('Home keeps Tasks between the plan and the timer',()=>{
  const h=read('index.html'),at=x=>h.indexOf(x);
  assert.ok(at('id="planBox"')<at('aria-label="Tasks"')&&at('aria-label="Tasks"')<at('class="pomo" aria-label'));
});
test('Formulas lists straight-line depreciation once',()=>{
  const f=JSON.parse(read('data/formulas.json')).courses.acc.items;
  assert.equal(f.filter(x=>x.title==='Straight-line depreciation').length,1);
});
