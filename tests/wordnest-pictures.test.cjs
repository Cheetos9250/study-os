"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),{pictures:E}=require('../language-os/wordnest-emoji.js');
const hex=e=>[...e].map(c=>c.codePointAt(0).toString(16)).filter(x=>x!=='fe0f').join('-');
test('every drawn word has its flat picture file',()=>{
 const missing=[...new Set(Object.values(E))].filter(e=>!e.startsWith('p:')).filter(e=>!fs.existsSync(path.join(root,'language-os/pics',hex(e)+'.svg')));
 assert.deepEqual(missing,[]);
});
test('picture files are plain SVG with no scripts or outside links, and the license note is kept',()=>{
 const dir=path.join(root,'language-os/pics');
 for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.svg'))){
  const s=fs.readFileSync(path.join(dir,f),'utf8');
  assert.match(s,/^<svg /,f);assert.doesNotMatch(s,/<script|foreignObject|onload|https?:\/\/(?!www\.w3\.org)/i,f);
 }
 assert.match(fs.readFileSync(path.join(dir,'LICENSE.md'),'utf8'),/CC-BY 4\.0/);
});
test('the picture question needs three different pictured words and is wired into the Meaning game',()=>{
 const code=fs.readFileSync(path.join(root,'language-os/wordnest-zh-games.js'),'utf8');
 assert.match(code,/function pictureOptions/);assert.match(code,/pick\.length===2/);
 assert.match(code,/it\.pic\?w\.hz:rightOf/);
 const html=fs.readFileSync(path.join(root,'language-os/index.html'),'utf8');
 assert.match(html,/wordnest-emoji\.js\?v=\d+"><\/script>\s*<script src="\.\/wordnest-zh-games\.js/);
});
