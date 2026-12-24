const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),rd=f=>fs.readFileSync(path.join(root,f),'utf8');
const list=(d,re)=>fs.readdirSync(path.join(root,d)).filter(f=>re.test(f)).map(f=>path.posix.join(d,f));
test('no page, style or script asks for a retired web font',()=>{
 const files=[...list('.',/\.html$/),...['pages','study','subjects','language-os','assets','scripts'].flatMap(d=>list(d,/\.(html|css|js)$/))];
 assert.ok(files.length>60);
 for(const f of files)assert.doesNotMatch(rd(f),/["'](DM Sans|Outfit|M PLUS Rounded 1c|Zen Maru Gothic|Kaisei Decol|IBM Plex [A-Za-z ]+)["']/,f);
});
test('--hi-t is the paper colour: only use it as text on a --hi background',()=>{
 for(const f of ['pages','study','subjects'].flatMap(d=>list(d,/\.html$/)))
  for(const m of rd(f).matchAll(/\{[^{}]*[{;]?color:var\(--hi-t[^{}]*\}/g))assert.match(m[0],/background:var\(--hi\)/,f);
});
test('Stats redraws its charts when their own width changes, not only the window',()=>{
 assert.match(rd('pages/stats.html'),/new ResizeObserver\(.*observe\(\$\('#qChart'\)\)/);
});
