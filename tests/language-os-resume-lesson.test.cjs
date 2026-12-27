/* a path lesson left half way opens where it was (owner, 27 Dec 2026) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {pack,unpack,keyOf}=require('../language-os/wordnest-resume.js');
const J=f=>JSON.parse(read('language-os/'+f));

test('the kept lesson comes back with the right choice still being the word of the question',()=>{
 const w={hz:'再',mid:'z8-187',py:'zài'},other={hz:'天',mid:'z1-1',py:'tiān'};
 const s=unpack(pack('c|10|lesson','a,b',{i:3,items:[{w,choices:[other,w]}],missed:[w]}),'c|10|lesson','a,b');
 assert.equal(s.i,3);assert.equal(s.items[0].choices[1],s.items[0].w);assert.equal(s.missed[0],s.items[0].w);
 assert.notEqual(s.items[0].choices[0],s.items[0].w);
});
test('another lesson, changed words or broken data start a new lesson',()=>{
 const t=pack('c|10|lesson','a,b',{i:3});
 assert.equal(unpack(t,'c|9|lesson','a,b'),null);assert.equal(unpack(t,'c|10|lesson','a,c'),null);
 assert.equal(unpack(null,'c|10|lesson','a,b'),null);assert.equal(unpack('{oops','c|10|lesson','a,b'),null);
});
test('the place marker is its own key and is not in the backup',()=>{
 const {keys}=require('../scripts/study-progress-backup.js');
 assert.ok(!keys.includes(keyOf('zh'))&&!keys.includes(keyOf('en')));
 assert.match(read('language-os/index.html'),/wordnest-resume\.js\?v=\d+"><\/script>[\s\S]*wordnest-path\.js/);
});
test('再 shows both meanings, again first',()=>{
 const c=J('study-decks.json').decks.find(d=>d.key==='zh').cards.find(x=>x[1]==='再');
 assert.equal(c[5],'again, then');assert.match(read('data/courses/zh.js'),/again, then/);
});
