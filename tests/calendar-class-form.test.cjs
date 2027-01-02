const test=require('node:test'),assert=require('node:assert/strict');
const c=require('fs').readFileSync('pages/calendar.html','utf8');

test('adding a class opens a draft without writing the timetable',()=>{
 assert.doesNotMatch(c,/New class/);
 assert.match(c,/\$\('#addClass'\)\.onclick=\$\('#addFirst'\)\.onclick=\(\)=>openClass\(null\);/);
 const open=c.match(/function openClass\(id\)\{[^]*?\n\}/)[0];
 assert.doesNotMatch(open,/settings\.timetable\s*=|\bsave\(/);
});
test('the time error follows both time inputs',()=>{
 assert.match(c,/id="clStart"[^]*?id="clEnd"[^]*?id="clTimeErr" role="alert"/);
 assert.ok(c.includes('Enter a start and an end time.'));
 assert.ok(c.includes('End must be after start.'));
});
test('the week toolbar always offers Add class',()=>{
 const toolbar=c.match(/<div class="wk-tools">[^]*?<div class="wk-sc">/)[0];
 assert.match(toolbar,/data-addclass>\+ Add class<\/button>/);
 assert.doesNotMatch(toolbar,/timetable\.length/);
});
test('inline scripts parse',()=>{
 for(const [,script] of c.matchAll(/<script>([^]*?)<\/script>/g))new Function(script);
});
