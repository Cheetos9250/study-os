'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const games=read('language-os/wordnest-zh-games.js'),pathJs=read('language-os/wordnest-path.js');

test('a first meeting is see-and-pick only; listen, type and speak come later',()=>{
 assert.match(games,/const EASY=\['pic','meaning'\]/);
});
test('lesson sentences use only words met so far',()=>{
 assert.match(games,/SEN\.filter\(x=>x\.toks\.every\(t=>met\.has\(t\.hz\)\)\)/);
 assert.match(pathJs,/ZG\.state\.known=known\(l\.words\)/);
});
test('the first words come first and have sentences of their own',()=>{
 const core=/const CORE='([^']+)'/.exec(pathJs)[1].split(' ');
 assert.equal(core.length,new Set(core).size);
 const lines=JSON.parse(read('language-os/sentences.json'));
 const only=n=>{const met=new Set(core.slice(0,n));return lines.filter(l=>{const t=l[0].split(' ').filter(x=>/\p{Script=Han}/u.test(x));return t.length>=3&&t.every(x=>met.has(x));}).length;};
 assert.ok(only(10)>=4,'first lesson');assert.ok(only(20)>=8,'second lesson');
});
