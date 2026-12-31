const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Redo missed also brings the questions left empty in the mock exam',()=>{
 assert.match(read('study/mock.html'),/'&blank='\+blank\.join/);
 assert.match(read('scripts/study-course-engine.js'),/missedOnly&&\(wrong\(q\)\|\|linkBlank\(q\)\)/);
});
