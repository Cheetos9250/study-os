const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
const c=fs.readFileSync('pages/calendar.html','utf8');
test('calendar tidies itself: empty timetable hidden, past exams folded, no Reset button shown',()=>{
 assert.match(c,/\$\('#ttBox'\)\.hidden=noTT/);assert.match(c,/Past exams \('\+past\.length\+'\)/);assert.match(c,/#resetExams\{display:none\}/);});
