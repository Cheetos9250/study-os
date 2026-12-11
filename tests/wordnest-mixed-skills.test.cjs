"use strict";
// A Chinese path lesson asks each word a different way: read, listen, picture, pinyin, tones, type, speak.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const games=read('language-os/wordnest-zh-games.js'),pathJs=read('language-os/wordnest-path.js'),html=read('language-os/index.html');
test('the path starts lessons in mixed mode and the games engine builds one skill per word',()=>{
 assert.match(pathJs,/ZG\.start\('mix',l\.words\)/);
 assert.match(games,/const KINDS=\['meaning','listen','pic','meaning','tones','type','speak'\]/);
 assert.match(games,/G\.mix\?mixItems\(/);
});
test('speaking is only asked when the browser can listen; typing and tones need plain pinyin',()=>{
 assert.match(games,/k!=='speak'\|\|SR/);
 assert.match(games,/\(k==='type'\|\|k==='tones'\)&&!PY_OK\.test/);
});
test('the screen mode follows each question and "Play again" is hidden in a lesson',()=>{
 assert.match(games,/syncMode\(\);paint\(\)/);
 assert.match(games,/G\.mix\?'':'<button class="btn btn-primary" data-action="zg-start"/);
});
test('script versions were bumped so the Home Screen app picks the change up',()=>{
 assert.match(html,/wordnest-zh-games\.js\?v=(1[8-9]|[2-9]\d)/);assert.match(html,/wordnest-path\.js\?v=([6-9]|\d\d)/);
});
test('a path lesson never asks you to pick the pinyin (answers are meanings, characters, tones, typed or spoken)',()=>{
 assert.doesNotMatch(games.match(/const KINDS=\[[^\]]*\]/)[0],/pinyin/);
});
