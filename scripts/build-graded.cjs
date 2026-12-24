#!/usr/bin/env node
'use strict';
/* Builds language-os/graded/ (61 graded stories of the Chinese Read page, HSK 1-6) from https://github.com/KarlClinckspoor/bilingual-zh-en-book (texts CC BY 4.0).
   Run: node scripts/build-graded.cjs <folder of the cloned repository>
   index.json: [file, level, Chinese title, English title, English subtitle, number of characters] · <file>.json: {level,title,en,lines:[[words,English,1 for a section title]]}
   A word is [characters, pinyin, English note] (the note where the book has one or CC-CEDICT lacks the word); punctuation and Latin text are plain strings. */
const fs=require('fs'),path=require('path');
const HAN=/\p{Script=Han}/gu;
/* Changes to the text, from the book's own list of open questions (review/qwen-unclear.md): 生日好 is not a birthday greeting */
const fix=(id,tok)=>id==='birthday'?tok.flatMap((t,i)=>t[0]==='生日'&&tok[i+1]&&tok[i+1][0]==='好'?[t,['快乐','kuàilè','happy']]:t[0]==='好'&&i&&tok[i-1][0]==='生日'?[]:[t]):tok;
/* notes for words that neither the book nor CC-CEDICT explains: numbers are worked out, the rest is this list */
const DIG={'〇':0,零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9},UNIT={十:10,百:100,千:1000,万:1e4,亿:1e8};
const NOTES=Object.fromEntries(`很多=many, a lot|买到=to manage to buy|几十=dozens of|来说=(for) … as a topic, speaking of|读到=to come across while reading|几百万=several million|几百=several hundred|多见=common|田边=edge of the field|早早=very early|急病=sudden illness|窗外=outside the window|鼻血=nosebleed|中医药=Chinese medicine|几十万=several hundred thousand|试试=to give it a try|黑黑=dark, black|打来=to call (here)|最早=earliest|十几万=more than a hundred thousand|给出=to give, to put forward|车上=on the bus, in the car|嘴边=on the lips|圆圆=round|小点儿=a bit smaller|女声=female voice|您好=hello (polite)|全家人=the whole family|记不清=cannot remember clearly|回不去=cannot go back|记得住=can remember|睡不着=cannot fall asleep|说不出来=cannot put into words|一天=one day|下雨天=rainy day|送到=to deliver to|长长=long|城里=in the city|下子=moment, time (一下子: all at once)|稳稳=steadily|说完=to finish speaking|几千万=tens of millions|奶茶店=milk tea shop|屋里=in the room|很快=very soon, quickly|饭钱=money for the meal|脚步声=sound of footsteps|夜路=a road at night|很少=rarely, very few|点点头=to nod|清清楚楚=very clearly|做好=to finish, to do well|很久=a long time|这时候=at this moment|干干净净=spotlessly clean|吃到=to get to eat|一开始=at the beginning|矮矮=short, low|一整天=the whole day|几万=tens of thousands|厚厚=thick|同学们=classmates|没有用=useless|想想=to think it over|薄薄=thin|值不值得=is it worth it?|来来往往=coming and going|做成=to make into|看不到=cannot see|红红=red|家里人=family members|不远=not far|分不清=cannot tell apart|还要=still need to, also want|坐不下=not enough seats for|高高=high, tall|安安静静=quietly|里屋=inner room|边上=beside, the edge|海路=sea route|来看=(from this) point of view; to come to see|静静=quietly|不太=not very|排成=to line up as|说成=to call it, to describe as|听听=to have a listen|问问=to ask|朋友们=friends|聊聊=to have a chat|选好=to finish choosing|英文名=English name|用到=to make use of|走来走去=to walk back and forth|大树=big tree|走走=to take a walk|一大半=more than half|这才=only then|要不要=do you want …?|百分之五=5%|百分之八=8%|百分之九十=90%|百分之十一=11%|百分之八十=80%|耳边=by the ear|大人们=the adults|短短=short, brief|初七=the seventh day of a lunar month|竹叶=bamboo leaf|多了=much more; too many|黑点=black dot|学家=scholar, -ist|留下来=to stay behind|都是=to be all|讲讲=to talk about|家家=every family|好几百=several hundred|船边=side of the boat|坐坐=to sit for a while|大官=high official|空处=empty space`.split('|').map(x=>{const i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)];}));
function number(w){
 const m=/^(第?)([〇零一二两三四五六七八九十百千万亿]+)([年日]?)$/.exec(w);if(!m)return '';
 const c=[...m[2]];let n;
 if(c.length>2&&c.every(x=>x in DIG))n=c.map(x=>DIG[x]).join('');                      // a year, read digit by digit
 else if(c.slice(0,-1).some((x,i)=>x in DIG&&c[i+1] in DIG&&DIG[x])){                  // 七八, 六七百: seven or eight, six or seven hundred
  const i=c.findIndex((x,j)=>x in DIG&&c[j+1] in DIG),rest=c.slice(i+2);if(i||rest.some(x=>!(x in UNIT)))return '';
  const u=rest.reduce((a,x)=>a*UNIT[x],1);n=(DIG[c[0]]*u).toLocaleString('en')+' or '+(DIG[c[1]]*u).toLocaleString('en');
 }else{let all=0,part=0,d=0;for(const x of c){if(x in DIG)d=DIG[x];else if(UNIT[x]>=1e4){all+=(part+d)*UNIT[x];part=d=0;}else{part+=(d||1)*UNIT[x];d=0;}}n=(all+part+d).toLocaleString('en');}
 return m[1]?'number '+n:m[3]==='日'?'day '+n:m[3]==='年'?'the year '+n:n;
}
const {DICT}=require('./build-tatoeba.cjs');          // word → its readings in CC-CEDICT
const note=w=>DICT.has(w)?'':number(w)||NOTES[w]||'';
function story(id,level,text){
 const rows=text.trim().split('\n').map(l=>JSON.parse(l)),meta=rows.find(r=>r.type==='meta');
 const lines=rows.flatMap(r=>{
  if(r.type==='meta')return [];
  if(r.type!=='p'&&r.type!=='h2')throw Error(id+': unknown part '+r.type);
  return r.segs.map(g=>{const words=fix(id,g.tok).map(t=>typeof t==='string'?t:[t[0],t[1],...[t[2]||note(t[0])].filter(Boolean)]);return r.type==='h2'?[words,g.en,1]:[words,g.en];});
 });
 return {level,title:meta.title_zh,en:meta.title_en,sub:meta.subtitle_en,lines};
}
if(require.main===module){
 const src=process.argv[2];if(!src)throw Error('Usage: node scripts/build-graded.cjs <bilingual-zh-en-book folder>');
 const out=path.join(__dirname,'..','language-os','graded'),index=[];
 fs.mkdirSync(out,{recursive:true});for(const f of fs.readdirSync(out))if(f.endsWith('.json'))fs.rmSync(path.join(out,f));          // LICENSE.md stays
 for(let level=1;level<=6;level++){const dir=path.join(src,'stories','hsk'+level);
  for(const name of fs.readdirSync(dir).sort()){const f=path.join(dir,name,name+'.jsonl');if(!fs.existsSync(f))continue;
   const id=name.replace(/^\d+-/,''),s=story(id,level,fs.readFileSync(f,'utf8')),chars=s.lines.flatMap(l=>l[0]).map(w=>typeof w==='string'?'':w[0]).join('').match(HAN).length;
   index.push([id,level,s.title,s.en,s.sub,chars]);
   fs.writeFileSync(path.join(out,id+'.json'),'{"level":'+level+',"title":'+JSON.stringify(s.title)+',"en":'+JSON.stringify(s.en)+',"lines":[\n'+s.lines.map(l=>JSON.stringify(l)).join(',\n')+'\n]}\n');
  }}
 fs.writeFileSync(path.join(out,'index.json'),'[\n'+index.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
 console.log(index.length+' stories');
}
module.exports={story,number};
