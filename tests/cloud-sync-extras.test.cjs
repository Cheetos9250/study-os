'use strict';
/* Own formulas, HSK exam date and Desk events sync inside the 'home' document (19 Dec 2026, no Worker redeploy). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../scripts/study-cloud.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const f=(id,t)=>({id,title:t,formula:t+' = A − B'});

test('formulas: each device keeps what it added, a delete here wins over an unchanged copy there',()=>{
 const base={acc:[f('a','Old'),f('b','Gone')]};
 const local={acc:[f('a','Old'),f('c','Mine')]};          // deleted b, added c
 const remote={acc:[f('a','Old'),f('b','Gone'),f('d','Theirs')],eco:[f('e','Eco')]};
 const m=C.mergeFormulas(base,local,remote);
 assert.deepEqual(m.acc.map(x=>x.id).sort(),['a','c','d']);assert.deepEqual(m.eco.map(x=>x.id),['e']);
 assert.deepEqual(C.mergeFormulas(null,{acc:[f('a','A')]},{}),{acc:[f('a','A')]});
});

test('desk events merge by id and stay under 300',()=>{
 const e=(id)=>({id,date:'2026-12-20',title:id,time:''});
 assert.deepEqual(C.mergeDeskEvents([e('a')],[e('a'),e('b')],[e('a'),e('c')]).map(x=>x.id).sort(),['a','b','c']);
 assert.ok(C.mergeDeskEvents(null,[...Array(400)].map((_,i)=>e('x'+i)),[]).length<=300);
});

test('splitExtra takes the three fields out of the home document',()=>{
 const x=C.splitExtra({tasks:[1],_formulas:{acc:[]},_hskplan:{exam:'2027-01-01'},_desk:{events:[]},_pomolog:{days:{}}});
 assert.deepEqual(x.rest,{tasks:[1],_pomolog:{days:{}}});assert.deepEqual(x.hsk,{exam:'2027-01-01'});assert.deepEqual(x.formulas,{acc:[]});
});

test('the client sends and writes them back, and the pages mark changes for sync',()=>{
 const s=read('scripts/study-cloud.js');
 assert.match(s,/hx\._formulas = mf/);assert.match(s,/hx\._hskplan = mk/);assert.match(s,/hx\._desk = \{ events: mde \}/);
 assert.match(s,/ls\.set\(FORMK, J\(mf\)\)/);assert.match(s,/ls\.set\(HSKK, J\(mk\)\)/);assert.match(s,/ls\.set\(DESKK,/);
 assert.match(s,/ls\.get\(FORMK\) !== fraw/);
 assert.match(read('study/formulas.html'),/StudyCloud\.dirty/);assert.match(read('language-os/wordnest-plan.js'),/StudyCloud\.dirty/);assert.match(read('scripts/study-desk-ui.js'),/function saveState\(\) \{[^}]*dirty/);
});
