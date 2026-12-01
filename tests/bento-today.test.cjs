const test=require('node:test');const assert=require('node:assert');const fs=require('fs');
test('Today loads the Bento sheet last, after the accent sheet',()=>{
 const h=fs.readFileSync('index.html','utf8');const a=h.indexOf('study-accent.css'),b=h.indexOf('study-bento.css');
 assert.ok(a>0&&b>a);});
test('Bento sheet has light and dark palettes and no layout-breaking rules',()=>{
 const c=fs.readFileSync('assets/study-bento.css','utf8');
 assert.match(c,/prefers-color-scheme:dark/);assert.match(c,/data-theme="dark"/);assert.doesNotMatch(c,/display:none/);});
