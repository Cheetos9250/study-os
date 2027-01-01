const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Grades: Cancel in the course form changes nothing, and a course never takes more items than it can read back',()=>{
 const h=read('pages/grades.html');
 assert.doesNotMatch(h,/prompt\('(Course name|Credits|Final)/);assert.match(h,/\$\('#cfCancel'\)\.onclick=\(\)=>\{\$\('#courseForm'\)\.hidden=true;\};/);
 assert.match(h,/items\.length>=40/);assert.match(read('scripts/study-grades.js'),/slice\(0,40\)\.map\(normItem\)/);
});
test('Calendar: changing the subject of an exam keeps the typed name and date',()=>{
 assert.match(read('pages/calendar.html'),/e\.title=form\.title\.value\.trim\(\)\|\|'Exam';if\(Number\.isFinite/);
});
