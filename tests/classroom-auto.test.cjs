const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
const js=fs.readFileSync('scripts/study-classroom-auto.js','utf8');
test('Classroom auto list writes only its own cache key',()=>{
 const sets=[...js.matchAll(/setItem\(([^,]+),/g)].map(m=>m[1]);assert.deepEqual(sets.sort(),['CACHE','HIDE']);assert.match(js,/SKIP=\/\^\\s\*late submission/);assert.match(js,/CACHE='studyos\.classroomauto\.v1'/);
 assert.doesNotMatch(js,/studyos\.home\.v1/,'never touches Today tasks');});
test('Today and Calendar load it; calendar shows cached assignments',()=>{
 assert.match(fs.readFileSync('index.html','utf8'),/study-classroom-auto\.js/);const c=fs.readFileSync('pages/calendar.html','utf8');
 assert.match(c,/study-classroom-auto\.js/);assert.match(c,/classroomTasks\(\)\.filter/);});
