/* Two-pane layout (18 Dec 2026): only moves elements; never touches study data. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('scripts/study-pro.js','utf8');
test('the two-pane script reads and writes no storage',()=>{assert.doesNotMatch(js,/localStorage|sessionStorage|indexedDB/);});
test('the nav loads it and the service worker caches it',()=>{
 assert.match(fs.readFileSync('scripts/study-nav.js','utf8'),/study-pro\.js/);
 assert.match(fs.readFileSync('sw.js','utf8'),/scripts\/study-pro\.js/);});
test('it only applies on wide screens',()=>{assert.match(js,/min-width:1100px/);});
