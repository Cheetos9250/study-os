'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..','language-os'),js=fs.readFileSync(path.join(dir,'wordnest-zh-games.js'),'utf8');
const list=JSON.parse(fs.readFileSync(path.join(dir,'sentences.json'),'utf8'));
test('another word order uses exactly the characters of its sentence',()=>{
 const han=s=>[...s].filter(c=>/\p{Script=Han}/u.test(c)).sort().join('');
 let n=0;for(const [zh,,alt] of list)for(const a of alt||[]){n++;assert.equal(han(a),han(zh.split(/ (?=[^\u0000-ɏ])/).map(t=>t.split(':')[0]).join('')),a);}
 assert.ok(n>=14);
});
test('answers are judged by isRight; the blank keeps its own place',()=>{
 assert.match(js,/settle\(isRight\(it\)\)/);assert.match(js,/const at=it\.at\|\|0;/);
});
