'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..','language-os');
const list=JSON.parse(fs.readFileSync(path.join(dir,'sentences.json'),'utf8'));
const stories=JSON.parse(fs.readFileSync(path.join(dir,'stories.json'),'utf8')).flatMap(s=>s.lines);
test('exercise sentences: many, none repeated, each with English and at least three words',()=>{
 assert.ok(list.length>=150);
 const all=list.concat(stories).map(l=>l[0].replace(/:[^ ]+( [a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)*/g,'').replace(/ /g,''));
 assert.equal(new Set(all).size,all.length);
 for(const [zh,en] of list){assert.ok(en.trim(),zh);assert.ok(zh.split(' ').filter(t=>/\p{Script=Han}/u.test(t)).length>=3,zh);}
});
