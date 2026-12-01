const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const C=require('../scripts/study-cycle.js');
const rd=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const seeds=Array.from({length:300},(_,i)=>i*7919+13);
const bal=je=>Math.abs(je.reduce((n,l)=>n+l.dr-l.cr,0))<0.005;

test('cycle problem: same seed, same problem; 15 transactions over one month',()=>{
 assert.deepStrictEqual(C.make(42),C.make(42));
 assert.notDeepStrictEqual(C.make(42).tx.map(t=>t.text),C.make(43).tx.map(t=>t.text));
 for(const s of seeds){const p=C.make(s);
  assert.equal(p.tx.length,15);
  p.tx.forEach((t,i)=>{assert.ok(['S','P','CR','CP','G'].includes(t.j));assert.ok(t.day>=1&&t.day<=30,'day '+t.day);if(i)assert.ok(t.day>p.tx[i-1].day);});
  assert.deepStrictEqual([...new Set(p.tx.map(t=>t.j))].sort(),['CP','CR','G','P','S']);
 }
});
test('every special journal crossfoots and every general/adjusting entry balances',()=>{
 for(const s of seeds){const p=C.make(s),a=p.answer;
  for(const j of ['P','CR','CP'])assert.ok(C.crossfoot(j,a.totals[j]),s+' '+j);
  p.tx.filter(t=>t.j==='G').forEach(t=>assert.ok(bal(t.je),s+' G'));
  p.adj.forEach(x=>{assert.ok(bal(x.je),s+' adj');x.je.forEach(l=>assert.ok(l.dr>0||l.cr>0));});
  p.tx.filter(t=>t.row).forEach(t=>{for(const k in t.row)if(k!=='acct')assert.ok(t.row[k]>0,s+' '+k);});
 }
});
test('subsidiary ledgers agree with the controlling accounts; no negative balances',()=>{
 for(const s of seeds){const a=C.make(s).answer;
  assert.ok(Math.abs(a.custEnd.reduce((n,v)=>n+v,0)-a.arEnd)<0.005,s+' AR');
  assert.ok(Math.abs(a.supEnd.reduce((n,v)=>n+v,0)-a.apEnd)<0.005,s+' AP');
  a.custEnd.concat(a.supEnd).forEach(v=>assert.ok(v>=0,s+' '+v));
 }
});
test('income statement adds up',()=>{
 for(const s of seeds){const i=C.make(s).answer.income;const e=(x,y)=>assert.ok(Math.abs(x-y)<0.005,s);
  e(i.netSales,i.sales-i.sret-i.sdisc);e(i.gp,i.netSales-i.cogs);e(i.ni,i.gp-i.opex);assert.ok(i.cogs>0&&i.opex>0);}
});
test('checkers accept the right answer and point at the wrong cell',()=>{
 const p=C.make(7);
 assert.equal(C.checkJournals(p,p.tx.map(t=>t.j)).ok,15);
 const picks=p.tx.map(t=>t.j);picks[0]='G';assert.equal(C.checkJournals(p,picks).ok,14);
 const t=p.tx.find(x=>x.j==='CR'&&x.row.other);
 const right=Object.assign({},t.row);for(const k in right)if(k!=='acct')right[k]=String(right[k].toLocaleString('en-US'));
 assert.ok(C.checkRow(t,right).ok,'commas are fine');
 assert.deepStrictEqual(C.checkRow(t,Object.assign({},right,{acct:'Sales'})).bad,['acct']);
 assert.deepStrictEqual(C.checkRow(t,Object.assign({},right,{cash:'1'})).bad,['cash']);
 const s=p.tx.find(x=>x.j==='S');assert.deepStrictEqual(C.checkRow(s,{ar:s.row.ar}).bad,['cogs']);
 assert.ok(C.checkTotals(p,'CP',p.answer.totals.CP).ok);
 const a=p.answer;assert.ok(C.checkSub(p,{c:a.custEnd,s:a.supEnd,ar:a.arEnd,ap:a.apEnd}).ok);
 assert.ok(!C.checkSub(p,{c:a.custEnd,s:a.supEnd,ar:a.arEnd}).ok,'blank is not right');
 assert.ok(C.checkIncome(p,a.income).ok);assert.ok(!C.checkIncome(p,Object.assign({},a.income,{ni:a.income.ni+1})).ok);
});
test('page: loads the engine and the journal grid, keeps the score in the JE Drill key only, linked from JE Drill and Practice',()=>{
 const h=rd('subjects/cycle.html');
 assert.match(h,/scripts\/study-cycle\.js\?v=\d+/);assert.match(h,/scripts\/je-grid\.js\?v=\d+/);assert.match(h,/scripts\/study-je-drill\.js\?v=\d+/);
 assert.doesNotMatch(h,/localStorage\.setItem\((?!J\.KEY)/,'only the JE Drill score is written to localStorage');
 assert.match(rd('subjects/je-drill.html'),/href="subjects\/cycle\.html"/);assert.match(rd('study/practice.html'),/cycle\.html/);
 assert.match(rd('sw.js'),/'subjects\/cycle\.html'/);
});
