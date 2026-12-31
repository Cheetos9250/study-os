const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Grades: Cancel keeps the credits, and a course never takes more items than it can read back',()=>{
 const h=read('pages/grades.html');
 assert.doesNotMatch(h,/G\.num\(prompt\(/);assert.match(h,/return r&&r\.trim\(\)\?G\.num\(r\):null/);
 assert.match(h,/items\.length>=40/);assert.match(read('scripts/study-grades.js'),/slice\(0,40\)\.map\(normItem\)/);
});
test('Calendar: changing the subject of an exam keeps the typed name and date',()=>{
 assert.match(read('pages/calendar.html'),/e\.title=form\.title\.value\.trim\(\)\|\|e\.title;if\(Number\.isFinite/);
});
