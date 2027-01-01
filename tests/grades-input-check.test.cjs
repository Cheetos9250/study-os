const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const G=require('../scripts/study-grades.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('grade items: typing slips are refused with the field they are in',()=>{
 for(const [w,g,m,bad] of [['999','50','100','weight'],['abc','50','100','weight'],['','15','20','weight'],['-1','','100','weight'],['30','50','0','max'],['30','50','','max'],['30','999','100','got'],['30','151','100','got'],['30','abc','100','got'],['30','-5','100','got']]){
  const r=G.checkItem(w,g,m);assert.equal(r.bad,bad,[w,g,m].join());assert.ok(r.msg);}
});
test('grade items: normal, open and bonus scores are saved',()=>{
 assert.deepEqual(G.checkItem('30','85,5','100'),{weight:30,got:85.5,max:100,msg:''});
 assert.deepEqual(G.checkItem('0','','20'),{weight:0,got:null,max:20,msg:''});
 const b=G.checkItem('10','105','100');assert.equal(b.got,105);assert.match(b.msg,/bonus/);
 assert.equal(G.checkItem('10','150','100').got,150);
});
test('JE Drill: amounts stay on one line and an empty check says so',()=>{
 const h=read('subjects/je-drill.html');assert.match(h,/\.jd-ans td\.n,\.jd-ans th\.n\{[^}]*white-space:nowrap/);assert.match(h,/if\(!r\.entered\)\{out\(/);
});
test('Timetable blocks use the theme text colour',()=>{assert.match(read('pages/calendar.html'),/\.week \.cl\{[^}]*color:var\(--text\)/);});
