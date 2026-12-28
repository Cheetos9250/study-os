'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const games=read('language-os/wordnest-zh-games.js'),pathJs=read('language-os/wordnest-path.js');
const lines=JSON.parse(read('language-os/sentences.json'));

test('every lesson photo exists and is credited',()=>{
 const credits=read('language-os/pics/scene/CREDITS.md'),{pictures}=require('../language-os/wordnest-emoji.js');
 const english=/const PHOTOS=new Set\('([^']+)'/.exec(read('language-os/index.html'))[1].split(' ');
 const used=new Set([...lines.map(l=>l[3]).filter(Boolean),...Object.values(pictures).filter(e=>e.startsWith('p:')).map(e=>e.slice(2)),...english]);
 for(const name of used){
  assert.ok(fs.existsSync(path.join(root,'language-os/pics/scene',name+'.jpg')),name);
  assert.match(credits,new RegExp('\\| '+name+'\\.jpg \\| [^|\\n]+ \\| [^|\\n]+ \\| (CC0|PDM|Public domain|CC BY(-SA)? \\d\\.\\d)[^|\\n]* \\| https://'),name);
 }
 for(const file of fs.readdirSync(path.join(root,'language-os/pics/scene')).filter(x=>x.endsWith('.jpg')))assert.ok(used.has(file.slice(0,-4)),file+' is not used');
});
test('each of the first eight 5-word lessons has sentences made only of words met so far',()=>{
 const core=/const CORE='([^']+)'/.exec(pathJs)[1].split(' ');
 assert.match(pathJs,/zh:\{size:5,/);
 for(let n=1;n<=8;n++){
  const met=new Set(core.slice(0,n*5));
  const ok=lines.filter(l=>{const t=l[0].split(' ').filter(x=>/\p{Script=Han}/u.test(x));return t.length>=3&&t.every(x=>met.has(x));});
  assert.ok(ok.length>=3,'lesson '+n+': '+ok.length);
 }
});
test('a wrong answer comes back once and does not change the score count',()=>{
 assert.match(games,/G\.items\.push\(\.\.\.G\.wrong\.splice\(0\)\.map\(x=>\(\{\.\.\.x,again:true,isNew:false\}\)\)\)/);
 assert.match(games,/function tally\(it,ok\)\{if\(it\.again\)return;if\(ok===null\)\{G\.skipped\+\+;return;\}/);
 assert.match(games,/G\.items\.filter\(x=>!x\.again\)\.length/);
});
test('hand-written drills use only first-lesson words and have one right answer',()=>{
 const core=new Set(/const CORE='([^']+)'/.exec(pathJs)[1].split(' '));
 const rows=eval(/const DRILLS=(\[[\s\S]*?\]);\r?\n/.exec(games)[1]);
 assert.ok(rows.filter(r=>r[0]).length>=4&&rows.filter(r=>!r[0]).length>=6,'chats and grammar questions');
 for(const [q,right,en,...wrong] of rows){
  assert.ok(en&&wrong.length===2,right);assert.equal(new Set([right,...wrong]).size,3,right);
  for(const z of [q,right,...wrong].filter(Boolean))for(const t of z.split(' '))if(/\p{Script=Han}/u.test(t))assert.ok(core.has(t),z+': '+t);
  if(!q)for(const w of wrong)assert.deepEqual(w.split(' ').sort(),right.split(' ').sort(),'a grammar question only reorders the words');
 }
});
