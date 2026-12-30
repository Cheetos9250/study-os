/* 30 Dec 2026: with "Start" and "Unanswered" the count covered the course name on phones. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('on phones a course row with two or more buttons puts them on their own line',()=>{
 const s=fs.readFileSync(path.join(__dirname,'..','assets/study-bento.css'),'utf8');
 assert.match(s,/:has\(\.acts a\+a\)>\.acts\{flex:1 1 100%/);assert.match(s,/:has\(\.acts a\+a\)>\.nm\{flex:1 1 calc\(100% - 170px\)/);
});
