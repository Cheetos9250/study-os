/* Motion rules found in the 24 Dec 2026 review. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('the menu switch never uses a view transition (it crashed WebKit)',()=>{
 assert.doesNotMatch(R('scripts/study-nav.js'),/startViewTransition/);
 assert.doesNotMatch(R('assets/study-bento.css'),/sn-tog::view-transition/);
});
test('the menu, Search pill and Account button stay still on a page change, open or folded',()=>{
 assert.match(R('assets/study-bento.css'),/\{#studyNav\{view-transition-name:sn-nav-page\}#snRight\{view-transition-name:sn-right\}#studyAcct\{view-transition-name:sn-acct\}\}/);
});
test('pop and shake play only on the render right after an answer',()=>{
 const C=R('assets/study-bento.css'),E=R('scripts/study-course-engine.js');
 for(const a of ['m-pop','m-shake'])for(const l of C.split('\n').filter(l=>l.includes('animation:'+a)))assert.match(l,/^\.qcard\.just /);
 assert.match(E,/const just=justId===q\.id; justId=null;/);
 assert.equal(E.split('justId=q.id; renderQ()').length-1,3);
});
test('scripts do not force smooth scrolling (the CSS does it, and turns it off with Reduce Motion)',()=>{
 const files=['index.html',...['pages','study','subjects','scripts'].flatMap(d=>fs.readdirSync(path.join(__dirname,'..',d)).filter(f=>/\.(html|js)$/.test(f)).map(f=>d+'/'+f))];
 for(const f of files)assert.doesNotMatch(R(f),/behavior:\s*['"]smooth/,f);
});
test('the old page is held until the new one is built, and Reduce Motion wins over the page slide',()=>{
 const C=R('assets/study-bento.css');
 assert.match(C,/::view-transition-old\(\*\)\{animation:vtHold \.7s both\}/);
 assert.ok(C.lastIndexOf('::view-transition-new(root){animation:none}')>C.lastIndexOf('::view-transition-new(root){animation:sos-in'));
});
test('every page with the menu stays hidden until the menu is built',()=>{
 assert.match(R('assets/study-bento.css'),/html\.sn-on:not\(\.sn-ready\) body\{visibility:hidden;animation:snReveal 0s 10s forwards\}/);
});
