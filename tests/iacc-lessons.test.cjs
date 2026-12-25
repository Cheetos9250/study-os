/* Intermediate Accounting 1: full lessons for chapters 1-9 on the Lessons page (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),T=require('../scripts/study-today.js');
const D=T.parseCourseData(fs.readFileSync(path.join(root,'data/courses/iacc.js'),'utf8'));
const L=D.sum.filter(s=>s.lesson),BOOK=['c1','c2','c3','c4','c5','c6','c7','c8','c9'];
const text=s=>s.cards.flatMap(c=>c.items.map(i=>i[1])).concat(s.ex);
const num=t=>+t.replace(/,/g,'');
test('chapters 1-9 have at least two lessons with worked examples, before the recap table',()=>{
 for(const c of BOOK){const all=D.sum.filter(s=>s.cat===c),n=all.filter(s=>s.lesson).length;
  assert.ok(n>=2,c);assert.ok(all.slice(0,n).every(s=>s.lesson),c+' order');assert.ok(all.length>n&&all.slice(n).every(s=>s.rows&&/สรุปสั้น$/.test(s.h)),c+' recap');}
 for(const s of L){assert.ok(s.cards.length>=2&&s.ex.length>=2,s.h);for(const c of s.cards)for(const [k,v] of c.items){assert.ok(['p','li','f','note'].includes(k),s.h);assert.ok(v);}}
});
test('every journal entry in the lessons balances',()=>{
 let entries=0;
 for(const s of L)for(const t of text(s)){let dr=0,cr=0,seen=false;const end=()=>{if(dr||cr){assert.ok(Math.abs(dr-cr)<.01,s.h+': '+dr+' / '+cr+'\n'+t);entries++;}dr=cr=0;seen=false;};
  for(const line of t.split('\n')){const m=/^(\u00a0*)(Dr|Cr) .* ([\d,.]+)$/.exec(line);if(!m){end();continue;}
   if(m[2]==='Dr'){if(seen)end();dr+=num(m[3]);}else{assert.equal(m[1].length,3,'Cr lines are indented: '+line);seen=true;cr+=num(m[3]);}}
  end();}
 assert.ok(entries>=45,'found '+entries);
});
test('sums written out in the lessons are right',()=>{
 let n=0;
 for(const s of L)for(const t of text(s))for(const line of t.split('\n'))
  for(const m of line.matchAll(/([(\d][\d,.%()+−×÷ ]*) (?=(?:=|→) (?:[ก-๙ ]*)(?:==)?([\d,]+(?:\.\d+)?)(%?))/g)){
   if(!/[+−×÷]/.test(m[1]))continue;
   const e=m[1].replace(/,/g,'').replace(/([\d.]+)%/g,'($1/100)').replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/');let v;try{v=Function('return '+e)();}catch(_){continue;}
   const want=num(m[2])/(m[3]?100:1);assert.ok(Math.abs(v-want)<=Math.max(.51*(m[3]?.01:1),Math.abs(want)*1e-4),line+' → '+v);n++;}
 assert.ok(n>=60,'checked '+n);
});
test('==answer== marks only stand where the page turns them red',()=>{
 for(const s of D.sum){for(const r of s.rows||[])assert.doesNotMatch(r.join(' '),/==/,s.h);assert.doesNotMatch(s.tip||'',/==/,s.h);}
 for(const s of L)for(const t of text(s)){assert.equal((t.match(/==/g)||[]).length%2,0,t);assert.equal((t.match(/\*\*/g)||[]).length%2,0,t);assert.doesNotMatch(t,/undefined|NaN|\$\{/);}
});
