"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Chinese questions play their word when they appear, except picture questions',()=>{
 const g=read('language-os/wordnest-zh-games.js');
 assert.match(g,/const speaksOnShow=it=>!!it&&!it\.pic&&\['listen','tones','dictate','meaning','pinyin','type','speak'\]\.includes\(G\.mode\)/);
 assert.match(g,/if\(speaksOnShow\(G\.items\[0\]\)\)setTimeout/);   // first question
 assert.match(g,/if\(speaksOnShow\(it\)\)setTimeout/);              // next questions
 assert.match(g,/if\(it&&it\.pic\)say\(it\.opts\[G\.sel\]\)/);        // a picture card says its word when tapped
 assert.match(g,/data-action="zg-say" aria-label="Play the word"/);  // and there is always a button
});
test('English lesson steps that show the word say it, and the script is loaded',()=>{
 const s=read('language-os/wordnest-sound.js');
 assert.match(s,/l\.stage<2/);assert.match(s,/speak\(w\.en\)/);
 assert.doesNotMatch(s,/localStorage|sessionStorage/);
 assert.match(read('language-os/index.html'),/wordnest-path\.js\?v=\d+"><\/script>\s*<script src="\.\/wordnest-sound\.js\?v=\d+">/);
});
