/* Study deck of the accounting textbook (27 Dec 2026): answers stay hidden until asked for, check questions are sound, drawings add up. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T=require('../scripts/study-today.js'),{split,html,order}=require('../scripts/study-slides.js');
const D=T.parseCourseData(read('data/courses/textbook.js')),secs=D.sum.filter(s=>s.cards),all=D.cats.map(([c,l])=>split(D.sum.filter(s=>s.cat===c),['1',l]));
const text=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
test('every teaching section has a takeaway, a check question and worked problems that use each example once',()=>{
 for(const s of secs){assert.ok(s.key&&s.chk,s.h);if(!s.ex)continue;assert.ok(s.prob,s.h);
  const used=s.prob.flatMap(p=>[...p.g.filter(g=>typeof g==='number'),...p.s.map(x=>Array.isArray(x)?x[0]:x)]).sort((a,b)=>a-b);assert.deepEqual(used,s.ex.map((e,i)=>i),s.h);
  for(const p of s.prob){assert.ok(p.t&&p.s.length,s.h);for(const g of p.g)if(typeof g==='number')assert.doesNotMatch(s.ex[g],/==/,'a given shows an answer: '+s.h);}}
});
test('a closed step is not in the HTML: neither its working nor its journal entry',()=>{
 let n=0;for(const S of all)for(const s of S){if(s.type!=='prob'&&s.type!=='drill')continue;
  assert.equal(s.open,s.type==='prob'?s.steps.length:1);assert.doesNotMatch(html(s,0).split('<div class="dk-steps">')[1],/class="ans"|class="jl/,s.h);
  for(let k=0;k<s.open;k++){const now=html(s,k),next=html(s,k+1);assert.notEqual(now,next);n++;
   if(s.steps)assert.equal((now.match(/class="dk-step"/g)||[]).length,k);}
  assert.doesNotMatch(html(s),/Try it first/);}
 assert.ok(n>250,n);
});
test('check questions: four different answers, a reason, the right one is not always in the same place',()=>{
 const place=[0,0,0,0];for(const s of secs){const c=s.chk;assert.equal(new Set(c.o).size,4,c.q);assert.ok(c.w&&c.q,s.h);
  const o=order(c);assert.deepEqual(o,order(c));assert.deepEqual(o.map(x=>x[1]).sort(),[0,1,2,3]);place[o.findIndex(x=>x[1]===0)]++;}
 assert.ok(place.every(n=>n>secs.length*.12),place.join());
 const s=all[0].find(x=>x.type==='check'),shut=html(s,0),wrong=html(s,0,2),right=html(s,0,0);
 assert.doesNotMatch(shut,/dk-why|Correct/);assert.match(wrong,/✓ Correct[\s\S]*dk-why|✗ Your answer[\s\S]*dk-why/);assert.match(wrong,/✗ Your answer/);assert.doesNotMatch(right,/✗/);
});
test('drawings add up: totals follow from the steps, T-accounts balance, every point has a label',()=>{
 let n=0;for(const s of secs)for(const v of s.viz||[]){n++;assert.ok(v.t,s.h);
  if(v.k==='fall'){let run=0;for(const r of v.r){if(r[2]){if(run)assert.ok(Math.abs(run-r[1])<.01,s.h+' '+r[0]);run=r[1];}else run+=r[1];}}
  if(v.k==='t')for(const a of v.a){const sum=l=>(l||[]).reduce((n,x)=>n+x[1],0);if(a.b)assert.ok(Math.abs((sum(a.d)-sum(a.c))*(a.b[0]==='d'?1:-1)-a.b[2])<.01,s.h+' '+a.n);}
  if(v.s)for(const x of v.s){assert.equal(x[1].length,v.x.length,s.h);assert.ok(x[1].every(y=>y>=(v.lo||0)),s.h);if(v.lo)assert.match(v.y,/starts at/);}}
 assert.ok(n>90,n);
});
test('every slide draws in every state without raw marks',()=>{
 for(const S of all)for(const s of S)for(let k=0;k<=s.open;k++)assert.doesNotMatch(text(html(s,k,s.c?1:undefined,{})),/\*\*|==|undefined|NaN|\[object/,s.h);
});
test('the summary counts answered checks and offers a review of the wrong ones',()=>{
 const S=all[9],e=S[S.length-1],k=e.keys.map(x=>x[2]);assert.doesNotMatch(html(e,0,undefined,{}),/Review|Check questions right/);
 const h=html(e,0,undefined,{[k[0]]:0,[k[1]]:2});assert.match(h,/Check questions right: 1 of 2/);assert.equal((h.match(/>Review</g)||[]).length,1);
});
