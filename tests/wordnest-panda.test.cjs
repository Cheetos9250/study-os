const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','language-os');
const P=require(path.join(root,'wordnest-panda.js'));
test('panda svg has all three states and the class',()=>{
 for(const s of ['wave','cheer','oops']){const x=P.svg(s,'my-cls');assert.match(x,/^<svg/);assert.ok(x.includes('my-cls'));}
 assert.notEqual(P.svg('wave','a'),P.svg('cheer','a'));
});
test('panda script loads before the scripts that use it and stores nothing',()=>{
 const h=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const i=h.indexOf('wordnest-panda.js');
 assert.ok(i>0);
 for(const f of ['wordnest-zh-games.js','wordnest-path.js','wordnest-plan.js'])assert.ok(i<h.indexOf(f),f);
 assert.ok(!/localStorage/.test(fs.readFileSync(path.join(root,'wordnest-panda.js'),'utf8')));
});
