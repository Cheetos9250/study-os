"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.resolve(__dirname,'../language-os/wordnest-zh-games.js'),'utf8');
test('speech waits a moment after cancel and keeps the utterance (Android Chrome drops it otherwise)',()=>{
 assert.match(code,/said=u/);assert.match(code,/sayTimer=setTimeout\(/);
});
test('the answer screen of the Chinese games no longer shows "Don\'t mix up with"',()=>{
 const fb=code.slice(code.indexOf('function feedback'),code.indexOf('function questionHTML'));
 assert.doesNotMatch(fb,/WordNestConfuse/);
});
test('a path lesson ends on its own screen: "Lesson complete" with the way back always in reach',()=>{
 assert.match(code,/'Lesson complete'/);assert.match(fs.readFileSync('language-os/wordnest-duo.css','utf8'),/\.zg-done>\.pill-row\{position:sticky/);
 assert.match(code,/\(G\.i<G\.items\.length\|\|G\.mix\)&&deck\(\)/);
});
test('typing pinyin accepts plain u for ü (nu3 for nǚ) and the field asks for an English keyboard',()=>{
 assert.match(code,/const noUml=/);assert.match(code,/exact\|\|plainU/);
 assert.match(code,/id="zgIn" class="answer-input" lang="en" inputmode="text"/);
});
