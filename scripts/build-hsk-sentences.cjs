#!/usr/bin/env node
'use strict';
/* Builds two files from dist/sentences.json of https://github.com/no7z/hsk-sentences-audio (CC BY-SA 4.0; its audio is not used):
     language-os/hsk-sentences.json   practice lines of the Chinese games: only words of the app
     language-os/zh-examples.json     one example for each word of the Words page: {word: [sentence, pinyin, English]}
   Run: node scripts/build-hsk-sentences.cjs <sentences.json>
   A sentence is left out when a reading differs from the app's card or from the rules in build-tatoeba.cjs, or when its content does not suit a study app. */
const fs=require('fs'),path=require('path');
const {DECK,READ,flat,syll,mark,RUDE,RUDEZH}=require('./build-tatoeba.cjs');
const L=path.join(__dirname,'..','language-os'),J=f=>JSON.parse(fs.readFileSync(path.join(L,f),'utf8')),HAN=/\p{Script=Han}/u;
const han=t=>[...t].filter(c=>HAN.test(c)).join(''),rude=x=>RUDEZH.test(x.chinese)||RUDE.test(x.translation.en.replace(/\bstab(ly|le|ility|ilize)\w*/gi,''));
/* readings a card does not have: the game shows their own meaning (SECOND in wordnest-zh-games.js) */
const SECOND=new Set([...fs.readFileSync(path.join(L,'wordnest-zh-games.js'),'utf8').match(/const SECOND=\{(.*?)\};/)[1].matchAll(/'([^' ]+ [^']+)':/g)].map(m=>m[1]));
/* the characters are often two words (这个 人), so the example must have what follows the real word */
const MUST={个人:/个人(信息|经历|意见|隐私|资料|观点|财产|特点|能力|问题)/};
/* the English says something else than the Chinese (read by hand on 25 Dec 2026): 通道很长 "narrow" */
const WRONG=new Set('hsk4-0089 hsk4-0223 hsk4-0337 hsk4-0422 hsk6-0421 hsk6-0764 hsk6-0954'.split(' '));
/* same letters, and the same tones except a neutral one and the changing tones of 一 and 不 */
const same=(w,a,b)=>{const [x,s]=flat(a),[y,t]=flat(b);return x===y&&(s===t||s.length!==t.length||/[一不]/.test(w));};
/* the words of a sentence with the text between them; null when they do not fit the text */
function parts(x){
 const out=[];let at=0;
 for(const t of x.tokens){if(!HAN.test(t.word))continue;const i=x.chinese.indexOf(t.word,at);if(i<0||HAN.test(x.chinese.slice(at,i)))return null;for(const c of x.chinese.slice(at,i))if(c.trim())out.push([c]);out.push([t.word,t.pinyin,i]);at=i+t.word.length;}
 if(HAN.test(x.chinese.slice(at)))return null;
 for(const c of x.chinese.slice(at))if(c.trim())out.push([c]);
 return out;
}
/* false when the reading of a word with several readings does not fit its neighbours */
const sure=(x,p)=>p.every(([w,py,i])=>{if(!py||!READ[w])return true;const want=syll(READ[w](x.chinese.slice(0,i),x.chinese.slice(i+w.length)))[0];return !!want&&(flat(py)[0]===want[0]&&(want[1]===5||flat(py)[1]===''||flat(py)[1]===String(want[1])));});
function build(all,words,had){
 const lines=[],drop={},no=k=>{drop[k]=(drop[k]||0)+1;},by=new Map(),want=new Set(words.map(w=>w[0])),add=(w,x,py)=>{if(!by.has(w))by.set(w,[]);by.get(w).push([x,py]);};
 for(const x of all){
  if(WRONG.has(x.id)){no('wrong English');continue;}
  const p=parts(x);if(!p){no('words do not fit the text');continue;}
  if(!sure(x,p)){no('reading not certain');continue;}
  x.p=p;
  p.forEach(([w,py],k)=>{if(!py)return;add(w,x,py);const n=p[k+1];if(n&&n[1]&&want.has(w+n[0]))add(w+n[0],x,py+' '+n[1]);});          // 报 到 → 报到
  const ws=p.filter(t=>t[1]);if(ws.length<3||ws.some(t=>!DECK.has(t[0]))||rude(x)||had.has(han(x.chinese)))continue;
  const bad=ws.some(t=>!same(t[0],DECK.get(t[0]),t[1])&&!SECOND.has(t[0]+' '+t[1]));if(bad){no('not the reading of the card');continue;}
  if(!p.every(t=>t[1]||/^[，。？！；：、“”…]$/.test(t[0]))){no('odd punctuation');continue;}
  had.add(han(x.chinese));
  lines.push([p.map(t=>t[0]+(t[1]&&!same(t[0],DECK.get(t[0]),t[1])?':'+t[1]:'')).join(' '),x.translation.en,x.id]);
 }
 /* the example of a word: short, of its own level or below, and with the reading the app shows */
 const ex={},none=[];
 for(const [w,py,level] of words){
  const fit=(by.get(w)||[]).filter(e=>same(w,py,e[1])).map(([x])=>{const n=han(x.chinese).length;return [(rude(x)?100:0)+Math.max(0,x.hsk_level-Math.max(level,1))*8+(n<5?(5-n)*4:n>16?n-16:0)+n/20,x];}).filter(e=>!RUDEZH.test(e[1].chinese)&&(!MUST[w]||MUST[w].test(e[1].chinese))).sort((a,b)=>a[0]-b[0])[0];
  if(!fit){none.push(w);continue;}
  ex[w]=[fit[1].chinese,fit[1].p.filter(t=>t[1]).map(t=>t[1]).join(' '),fit[1].translation.en];
 }
 return {lines,ex,none,drop};
}
module.exports={WRONG,parts,sure,same,build};
if(require.main===module){
 const src=process.argv[2];if(!src)throw Error('Usage: node scripts/build-hsk-sentences.cjs <sentences.json>');
 const had=new Set(),text=l=>han(l.split(/ (?=[^\u0000-\u024f])/).map(x=>x.split(':')[0]).join(''));
 J('tatoeba.json').rows.forEach(r=>had.add(text(r[0])));J('stories.json').forEach(s=>s.lines.forEach(l=>had.add(text(l[0]))));J('sentences.json').forEach(l=>had.add(text(l[0])));
 const words=[...DECK].map(([w,py])=>[w,py,3]).concat(J('bank-zh.json').filter(r=>r[2]).map(r=>[r[1],r[2],r[0]]));
 const {lines,ex,none,drop}=build(JSON.parse(fs.readFileSync(src,'utf8')),words,had);
 fs.writeFileSync(path.join(L,'hsk-sentences.json'),'[\n'+lines.map(l=>JSON.stringify(l)).join(',\n')+'\n]\n');
 fs.writeFileSync(path.join(L,'zh-examples.json'),'{\n'+Object.entries(ex).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
 console.log('lines',lines.length,'examples',Object.keys(ex).length,'of',words.length,'without',none.length,none.slice(0,80).join(' '),drop);
}
