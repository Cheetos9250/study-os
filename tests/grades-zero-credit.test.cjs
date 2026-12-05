const test=require('node:test'),assert=require('node:assert');
const G=require('../scripts/study-grades.js');
test('a 0-credit course (e.g. Intensive English) is kept at 0 and left out of the GPA',()=>{
 const s=G.load(JSON.stringify({courses:[{name:'A',credits:3,items:[{name:'x',weight:100,max:100,got:90}]},{name:'IE',credits:0,items:[{name:'y',weight:100,max:100,got:40}]}]}));
 assert.deepEqual(s.courses.map(c=>c.credits),[3,0]);
 assert.deepEqual(G.gpa(s.courses),{gpa:4,credits:3});
 assert.equal(G.load(JSON.stringify({courses:[{name:'B',credits:-1,items:[]}]})).courses[0].credits,3,'bad value still falls back to 3');
});
