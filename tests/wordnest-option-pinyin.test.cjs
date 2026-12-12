"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.resolve(__dirname,'../language-os/wordnest-zh-games.js'),'utf8');
test('Listen answers are characters only; Match word tiles keep their pinyin',()=>{
 assert.doesNotMatch(code,/py\[o\]/);
 assert.match(code,/zg-hz[^\n]*zg-opy/);
});
test('the Meaning question shows the pinyin before you answer',()=>{
 assert.match(code,/G\.mode==='meaning'\?'<p class="zg-py">'/);
});
