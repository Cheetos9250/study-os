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
