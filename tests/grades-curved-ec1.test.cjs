const test=require('node:test'),assert=require('node:assert/strict'),G=require('../scripts/study-grades.js');
const mk=(name,got)=>({courses:[{name,credits:3,items:[{name:'All',weight:100,max:100,got}]}]});
test('English for Communication 1 uses its own cut-offs (A from 84.5)',()=>{
 let c=G.load(JSON.stringify(mk('English for Communication 1',82))).courses[0];assert.equal(G.result(c).letter,'B+');
 c=G.load(JSON.stringify(mk('English for Communication 1',84.5))).courses[0];assert.equal(G.result(c).letter,'A');
 c=G.load(JSON.stringify(mk('Foundations of Accounting',82))).courses[0];assert.equal(G.result(c).letter,'A');
});
test('a saved custom scale is kept for EC1',()=>{
 const o=mk('English for Communication 1',82);o.courses[0].scale=[[90,'A'],[0,'F']];
 assert.equal(G.result(G.load(JSON.stringify(o)).courses[0]).letter,'F');
});
test('curved course: no letter, not in GPA, no targets',()=>{
 const o={courses:[...mk('Mathematics for Life (curved)',20).courses,...mk('Foundations of Accounting',90).courses]};
 const st=G.load(JSON.stringify(o)),r=G.result(st.courses[0]);
 assert.equal(r.letter,'');assert.equal(r.curved,true);assert.deepEqual(r.needs,[]);
 const g=G.gpa(st.courses);assert.equal(g.credits,3);assert.equal(g.gpa,4);
 assert.equal(G.finalNeeds(st.courses[0]),null);
});
test('Spreadsheet uses its own cut-offs (A from 79.5, D from 49.5); Economics keeps the standard ones',()=>{
 const L=(n,g)=>G.result(G.load(JSON.stringify(mk(n,g))).courses[0]).letter;
 assert.equal(L('Spreadsheet for Accounting',79.5),'A');assert.equal(L('Spreadsheet for Accounting',49.5),'D');
 assert.equal(L('Principles of Economics',79.5),'B+');assert.equal(L('Principles of Economics',80),'A');
});
test('letter uses points earned so far, no projection (open items count as 0)',()=>{
 const o={courses:[{name:'Principles of Economics',credits:3,items:[{name:'Mid',weight:65,max:65,got:60.5},{name:'Final',weight:35,max:100,got:null}]}]};
 const r=G.result(G.load(JSON.stringify(o)).courses[0]);assert.equal(r.letter,'C');assert.equal(r.final,false);
});
test('Intensive English is non-credit: 0 credits, S/U not a letter, never in GPA',()=>{
 const o={courses:[...mk('Intensive English (0 credits)',48.56).courses,...mk('Foundations of Accounting',90).courses]};
 o.courses[0].credits=3;
 const st=G.load(JSON.stringify(o));assert.equal(st.courses[0].credits,0);
 assert.equal(G.result(st.courses[0]).letter,'U');/* 48.56 of 100 */
 const half={courses:[{name:'Intensive English',credits:0,items:[{name:'a',weight:50,max:50,got:48.56},{name:'b',weight:50,max:50,got:null}]}]};
 assert.equal(G.result(G.load(JSON.stringify(half)).courses[0]).letter,'S','pass rate so far counts for S/U');
 assert.deepEqual(G.gpa(st.courses),{gpa:4,credits:3});
 o.courses[0].items[0].got=60;assert.equal(G.result(G.load(JSON.stringify(o)).courses[0]).letter,'S');
});
