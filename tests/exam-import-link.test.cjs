const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
const c=fs.readFileSync('pages/calendar.html','utf8');
test('calendar imports exams from #exams= links, add-only',()=>{
 assert.match(c,/function importExams\(text\)/);assert.match(c,/#exams=\(\[A-Za-z0-9_-\]\{8,8000\}\)/);
 assert.match(c,/id="pasteExams"/);assert.doesNotMatch(c.slice(c.indexOf('function importExams'),c.indexOf("if(/^#exams=/")),/settings\.exams=\[\]|splice|filter\(x=>x\.id!==/);});
