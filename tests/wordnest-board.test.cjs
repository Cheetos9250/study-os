const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {unit,thin,head}=require('../language-os/wordnest-board.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('pen positions become 0..1 inside the square',()=>{
 const r={left:100,top:50,width:200,height:200};
 assert.deepEqual(unit(200,150,r),[0.5,0.5]);
 assert.deepEqual(unit(0,999,r),[0,1]);
});

test('long strokes are thinned and keep both ends',()=>{
 const p=Array.from({length:900},(_,i)=>i);
 const t=thin(p);
 assert.equal(t.length,150);assert.equal(t[0],0);assert.equal(t.at(-1),899);
 assert.deepEqual(thin([1,2]),[1,2]);
});

test('the board loads before writing practice and stores nothing',()=>{
 const html=read('language-os/index.html');
 assert.ok(html.indexOf('wordnest-board.js')>0&&html.indexOf('wordnest-board.js')<html.indexOf('wordnest-write.js'));
 assert.doesNotMatch(read('language-os/wordnest-board.js'),/localStorage|sessionStorage|indexedDB/);
});

test('the arrow head points the way the stroke goes',()=>{
 const [tip,a,b]=head([[0,0],[100,0]]);
 assert.ok(tip[0]>100&&tip[1]===0);
 assert.ok(a[0]<100&&b[0]<100&&a[1]===-b[1]);
});
