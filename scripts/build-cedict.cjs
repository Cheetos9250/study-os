/* Builds data/cedict/NN.json from CC-CEDICT (CC BY-SA 4.0, https://www.mdbg.net/chinese/dictionary?page=cc-cedict).
   Usage: node scripts/build-cedict.cjs cedict_ts.u8
   Each shard is {"simplified word": [["pin1 yin1", "meaning; meaning"], …]}, picked by the first character,
   so the Chinese dictionary page downloads only the shard it needs. */
'use strict';
const fs=require('fs'),path=require('path');
const {shard,SHARDS}=require('../language-os/wordnest-zh-dict.js');
const out=path.join(__dirname,'..','data','cedict');
const shards=Array.from({length:SHARDS},()=>({}));
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 const m=/^\S+ (\S+) \[([^\]]*)\] \/(.*)\/$/.exec(line);
 if(!m)continue;
 const [,word,pinyin,defs]=m;
 const s=shards[shard(word)];
 if(!Object.hasOwn(s,word))s[word]=[];
 s[word].push([pinyin,defs.split('/').slice(0,6).join('; ')]);
}
fs.mkdirSync(out,{recursive:true});
shards.forEach((s,i)=>fs.writeFileSync(path.join(out,i+'.json'),JSON.stringify(s)+'\n'));
console.log(shards.reduce((n,s)=>n+Object.keys(s).length,0),'words');
