const test=require('node:test'),assert=require('node:assert');
const G=require('../scripts/study-grades.js'),one=c=>G.load(JSON.stringify({courses:[c]})).courses[0];
const half=[{name:'Midterm',weight:50,max:100,got:60},{name:'Final',weight:50,max:100,got:null}];
test('the final grade replaces the worked-out letter and turns the targets off',()=>{
 const c=one({name:'X',credits:3,grade:'b+',items:half}),r=G.result(c);
 assert.equal(r.letter,'B+');assert.deepEqual(r.needs,[]);assert.equal(G.finalNeeds(c),null);
 assert.deepEqual(G.gpa([c]),{gpa:3.5,credits:3});
});
test('a curved course counts once it has a final grade; S does not count',()=>{
 assert.deepEqual(G.gpa([one({name:'Y (curved)',credits:3,grade:'A',items:[]}),one({name:'Z',credits:0,grade:'S',items:[]})]),{gpa:4,credits:3});
});
test('no or bad grade leaves the course as before',()=>{
 for(const grade of [undefined,'','Z','constructor']){const c=one({name:'X',credits:3,grade,items:half});assert.ok(!('grade' in c));assert.equal(G.result(c).letter,'F');}
});
test('import finds the saved course by id, then by name',()=>{
 const saved=[{id:'a',name:'Course One (curved)'},{id:'b',name:'Course Two'}];
 assert.equal(G.findSame(saved,{id:'b',name:'Other'}).id,'b');
 assert.equal(G.findSame(saved,{id:'n',name:'course one'}).id,'a');
 assert.equal(G.findSame(saved,{id:'n',name:'Course Three'}),undefined);
});
test('on a phone each item shows its name on its own line',()=>{
 const g=require('node:fs').readFileSync(require('node:path').join(__dirname,'../pages/grades.html'),'utf8'),m=g.slice(g.indexOf('@media(max-width:560px){'));
 assert.match(m,/table\.items td:first-child\{grid-column:1\/4\}/);
});
