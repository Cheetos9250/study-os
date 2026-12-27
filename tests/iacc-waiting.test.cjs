/* Intermediate Accounting 1 waits for the lecturer's slides (owner, 25 Dec 2026): it shows as a class with no lessons, and nothing saved is lost. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T=require('../scripts/study-today.js'),S=require('../scripts/study-search.js');
const HUB=/function termClasses\(\)\{[\s\S]*?\n\}/.exec(read('pages/hub.html'))[0];
const rows=timetable=>new Function('settings','esc','window','StudyToday',HUB+';return termClasses();')({timetable},String,{StudyToday:T},T);
const cls=o=>({day:2,start:'09:00',end:'10:50',name:'Intermediate Accounting 1',code:'',course:'',skip:false,...o});
test('the course stays in the list, so saved exams, sync and backup keep working',()=>{
 const c=T.COURSES.find(x=>x.key==='iacc');assert.equal(c.wait,true);assert.ok(T.waiting('iacc'));assert.ok(!T.waiting('acc'));
 const exams=T.normalizeExams([{id:'m',course:'iacc',title:'Midterm',date:'2030-03-06',cats:['c1','c2']}]);
 assert.deepEqual(exams.map(e=>[e.id,e.course,e.cats]),[['m','iacc',['c1','c2']]]);
});
test('pages leave it out like a finished course, but Archive does not call it finished',()=>{
 assert.ok(T.archived().has('iacc'));assert.ok(!T.archived().has('bmath'));
 assert.ok(!T.archivedKeys([],Date.now()).has('iacc'),'the rule shared with the Worker is unchanged');
 assert.match(read('pages/archive.html'),/filter\(c=>!c\.wait&&T\.archived\(\)/);
 for(const f of ['study/mock.html','study/mistakes.html','pages/stats.html','pages/hub.html'])assert.match(read(f),/T\.COURSES\.filter\(c=>!c\.wait\)/,f);
});
test('Lessons shows its class time with "no lessons yet", with or without the subject set',()=>{
 for(const course of ['','iacc']){const r=rows([cls({course})]);assert.equal(r.length,1);assert.match(r[0],/Intermediate Accounting 1<small>Tue 09:00–10:50 · no lessons yet/);}
 assert.deepEqual(rows([cls({name:'Foundation Mathematics for Business'}),cls({course:'bmath'})]),[]);
});
test('a saved exam of the waiting course does not break or silence the plan',()=>{
 const now=Date.parse('2030-03-01T05:00:00Z'),st=T.loadSettings(null);
 const e=T.normalizeExams([{id:'i',course:'iacc',title:'Midterm A',date:'2030-03-04',cats:['c1']},{id:'b',course:'bmath',title:'Midterm B',date:'2030-03-06',cats:['c1']}]);
 const D=T.parseCourseData(read('data/courses/bmath.js')),plan=T.buildPlan(e,{bmath:T.summarize(D,null,null,now)},st,now);
 assert.ok(plan.tasks.some(t=>t.course==='bmath'));assert.ok(!plan.tasks.some(t=>t.course==='iacc'));
});
test('search does not open it, and the textbook holds the lessons itself',()=>{
 assert.doesNotMatch(read('scripts/study-search.js'),/\['iacc',/);assert.equal(typeof S.buildIndex,'function');
 const book=T.parseCourseData(read('data/courses/textbook.js')),nums=s=>(JSON.stringify(s.ex||'').replace(/\\n/g,' ').match(/\d[\d,.]*\d|\d/g)||[]).join(' '),have=book.sum.map(nums),own=T.parseCourseData(read('data/courses/iacc.js')).sum.filter(s=>/^c[1-9]$/.test(s.cat));
 assert.ok(!book.sum.some(s=>s.link));assert.equal(own.length,36);for(const s of own)assert.ok(have.includes(nums(s)),s.h);   // the textbook is in English, so compare the numbers
});
