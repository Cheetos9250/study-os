"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('sound effects are made with Web Audio only: no files, no storage',()=>{
 const code=read('language-os/wordnest-fx.js');
 assert.doesNotMatch(code,/localStorage|sessionStorage|indexedDB|fetch\(|\.mp3|\.wav/);
 const fx=require('../language-os/wordnest-fx.js');assert.equal(typeof fx.right,'function');assert.equal(typeof fx.wrong,'function');assert.equal(typeof fx.done,'function');
 assert.doesNotThrow(()=>{fx.right(5);fx.wrong();fx.done();fx.answer(true,3);});      // no AudioContext in Node: must stay silent, not crash
});
test('the games call the effects, colour the bar by streak and show the panda cheer, XP card and slow button',()=>{
 const g=read('language-os/wordnest-zh-games.js');
 assert.match(g,/WordNestFx\.answer\(ok,G\.combo\)/);assert.match(g,/WordNestFx\.done\(\)/);
 assert.match(g,/zg-c'\+\(G\.combo>=5\?3:G\.combo>=3\?2:1\)/);assert.match(g,/in a row/);
 assert.match(g,/class="zg-cheer"/);assert.match(g,/class="zg-card gold"/);assert.match(g,/data-action="zg-slow"/);assert.match(g,/say\(it\.w\.hz,\.45\)/);
 const h=read('language-os/index.html');assert.ok(h.indexOf('wordnest-fx.js')>0&&h.indexOf('wordnest-fx.js')<h.indexOf('wordnest-zh-games.js'));
});
