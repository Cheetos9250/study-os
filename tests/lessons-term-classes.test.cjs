const test=require('node:test'),assert=require('node:assert'),fs=require('fs');
const src=fs.readFileSync('pages/hub.html','utf8');
const body=/function termClasses\(\)\{[\s\S]*?\n\}/.exec(src)[0];
const window={StudyToday:require('../scripts/study-today.js')};
const run=timetable=>new Function('settings','esc','window','StudyToday',body+';return termClasses();')({timetable},s=>String(s).replace(/</g,'&lt;'),window,window.StudyToday);
const cls=o=>({day:1,start:'08:00',end:'09:50',name:'Sample Class',code:'',course:'',skip:false,...o});
test('Lessons lists timetable classes without lessons, one row per name',()=>{
 const rows=run([cls({}),cls({day:3,start:'13:00',end:'14:50'}),cls({name:'<b>',day:5})]);
 assert.equal(rows.length,2);
 assert.match(rows[0],/Mon 08:00–09:50, Wed 13:00–14:50/);
 assert.match(rows[0],/>SC</);
 assert.ok(!rows[1].includes('<b>'));
});
test('skipped classes and classes tied to a course are left out; no timetable gives no rows',()=>{
 assert.deepEqual(run([cls({skip:true}),cls({course:'acc'})]),[]);
 assert.deepEqual(run([]),[]);
});
