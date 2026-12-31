const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Mock exam leaves out what the course pages hide',()=>{
 const m=read('study/mock.html'),hide=JSON.parse(read('subjects/eco.html').match(/hideCats:(\[[^\]]*\])/)[1].replace(/'/g,'"'));
 assert.ok(m.includes("({eco:["+hide.map(x=>"'"+x+"'")+"]})"));
 assert.match(m,/!D\.hidden\.has\(String\(x\.i\)\)/);assert.match(m,/StudyCourseExtra\.hide/);
});
