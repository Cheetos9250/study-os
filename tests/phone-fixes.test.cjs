/* Phone fixes from the UX check of 30 Dec 2026. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Practice: the main button never carries a course name, so it fits on a phone',()=>{
 assert.doesNotMatch(R('study/practice.html'),/'(Start|Practise) '\+\w+\.name/);
});
test('the Account button scrolls away with the page on phones instead of covering other buttons',()=>{
 assert.match(R('scripts/study-nav.js'),/max-width:899\.98px\)\{#studyAcct\{position:absolute/);
});
test('Today: the plan checkbox sits in a label at least 44px high',()=>{
 const h=R('index.html');assert.match(h,/<label class="ck"><input type="checkbox" data-i=/);assert.match(h,/\.plan \.ck\{[^}]*min-height:44px/);
});
