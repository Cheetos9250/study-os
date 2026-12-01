const test=require('node:test');const assert=require('node:assert');const fs=require('fs');
test('every page with the accent sheet loads the Bento sheet right after it',()=>{
 for(const p of fs.readdirSync('.').filter(f=>f.endsWith('.html'))){const h=fs.readFileSync(p,'utf8');
  const a=h.indexOf('study-accent.css');if(a<0)continue;const b=h.indexOf('study-bento.css');assert.ok(b>a,p);}});
test('Bento sheet has light and dark palettes and only hides decorations',()=>{
 const c=fs.readFileSync('assets/study-bento.css','utf8');
 assert.match(c,/prefers-color-scheme:dark/);assert.match(c,/data-theme="dark"/);
 for(const m of c.matchAll(/([^{}]+)\{[^}]*display:none/g))assert.match(m[1],/::(before|after)/,m[1]);});
