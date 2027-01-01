const test=require('node:test'),assert=require('node:assert');
const {pitch,track,tones,sandhi,model,guide,score}=require('../language-os/wordnest-tone.js');
const rate=48000;
function noise(){
 let seed=17;
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
}
// Keep phase continuous across pitch changes. The second harmonic is loudest.
function voice(curves,base,gap=0,r=rate){
 const random=noise(),out=[],amp=[.035,.32,.21,.14,.09,.07,.05,.03];
 let phase=0;
 curves.forEach((curve,i)=>{
  if(i)for(let j=0;j<gap*r;j++)out.push(0);
  const size=Math.round(r*(.28+.04*(i%2)));
  for(let j=0;j<size;j++){
   const x=j*(curve.length-1)/(size-1),k=Math.floor(x);
   const height=curve[k]+((curve[k+1]??curve[k])-curve[k])*(x-k);
   const hz=base*2**((height-3)*3/12);
   phase+=2*Math.PI*hz*(1+.004*random())/r;
   let s=0;
   for(let h=0;h<amp.length;h++)s+=amp[h]*Math.sin((h+1)*phase);
   out.push(s+.012*random());
  }
 });
 return Float32Array.from(out);
}
test('pitch finds the fundamental at both sample rates and rejects silence and noise',()=>{
 for(const r of [44100,rate]){
  for(const hz of [80,110,165,220,330,400,450]){
   const frame=voice([[3]],hz,0,r).subarray(0,2048);
   assert.ok(Math.abs(pitch(frame,r)/hz-1)<.02,hz+' Hz at '+r);
  }
  assert.equal(pitch(new Float32Array(2048),r),0);
  assert.equal(pitch(Float32Array.from({length:2048},noise()),r),0);
 }
});
test('pinyin marks, neutral syllables and spoken tones',()=>{
 assert.deepEqual(tones('nǐ hǎo'),[3,3]);
 assert.deepEqual(tones('Lǚ  ń  mā mà ma nu\u0308\u0300'),[3,2,1,4,5,4]);
 assert.deepEqual(tones(' '),[]);
 for(const [hz,py,want] of [
  ['你好','nǐ hǎo',[2,3]],['不是','bù shì',[2,4]],['不好','bù hǎo',[4,3]],
  ['一个','yī gè',[2,4]],['一起','yī qǐ',[4,3]],['一天','yī tiān',[4,1]],
  ['第一','dì yī',[4,1]],['第一名','dì yī míng',[4,1,2]],['展览馆','zhǎn lǎn guǎn',[2,2,3]]
 ])assert.deepEqual(sandhi(Object.freeze(tones(py)),hz),want,hz);
 assert.deepEqual(sandhi([1,4,3,3],'一'),[1,4,2,3]);
});
test('Chao contours include half thirds and the four neutral heights',()=>{
 assert.deepEqual(model([1,2,3,4,3],3),[[5,5,5],[3,4,5],[2,1.5,1],[5,3,1],[2,1,4]]);
 assert.deepEqual([1,2,3,4].map(t=>model([t,5])[1][0]),[2,3,4,1]);
});
test('quiet, noise and a 60 ms blip cannot earn a score',()=>{
 assert.deepEqual(score(track(new Float32Array(rate),rate),[1]),{ok:false,why:'quiet'});
 assert.equal(score(track(Float32Array.from({length:rate},noise()),rate),[1]).ok,false);
 assert.deepEqual(score(track(voice([[3]],110).slice(0,2880),rate),[1]),{ok:false,why:'short'});
 const padded=new Float32Array(rate);
 padded.set(voice([[3]],220).slice(0,2880),rate/2);
 assert.equal(score(track(padded,rate),[1]).ok,false);
});
// Pitch tracks (Hz every 10 ms, 0 = no voice) of words read by a computer voice: [word, tones, track]
const spoken=[
 ['今天',[1,1],'237 238 240 239 241 241 241 244 246 249 250 250 249 246 245 244 243 244 246 0 0 0 0 0 0 0 0 0 0 0 0 0 0 272 266 261 259 258 258 256 252 250 250 250 246 246 245 244 241 240 239 240 241 241 245 246 246 247 249 246 251 251 252 263'],
 ['明年',[2,2],'208 208 207 202 200 200 198 198 198 198 199 200 203 207 214 225 234 239 248 257 267 272 279 285 286 285 286 286 284 278 272 261 250 236 225 213 199 188 182 177 171 159 156 147 145 141 138 138 136 135 134 134 134 135 135 135 136 136 137 139 140 144 146 154 159 167 172 174 176 183 186'],
 ['学校',[2,4],'173 173 171 171 171 171 172 176 178 182 184 186 190 193 0 0 0 0 0 0 0 0 0 0 0 0 0 216 210 204 199 196 0 0 167 164 154 150 143 139 135 132 129 124 121 117 114 113 112 110 109'],
 ['火车',[3,1],'193 189 188 186 183 179 172 170 166 163 159 151 151 149 147 148 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 246 250 250 251 251 250 250 250 250 250 251 248 246 247 247 246 246 245 244 243 233 243'],
 ['好看',[3,4],'190 187 184 182 179 173 164 160 156 154 152 151 151 148 147 147 147 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 199 195 192 186 180 178 0 0 160 153 151 148 146 141 138 133 131 128 125 124 125 127 132 135 137 140 151'],
 ['电脑',[4,3],'319 313 309 309 306 300 296 289 281 274 266 254 249 241 229 224 216 209 199 194 190 185 179 177 173 168 164 163 162 151 147 140 0 0 0 127 124 122 121 118 117 116 0 0 0 0 92 92 89 85 84'],
 ['电话',[4,4],'314 311 309 307 303 297 292 285 275 269 261 256 250 238 230 219 207 196 191 187 187 0 0 0 0 0 0 0 0 0 0 0 222 219 217 213 206 198 193'],
 ['七',[1],'258 258 258 257 258 258 258 258 258 258 258 258 258 258 258 255 250 250 249 250 246 243'],
 ['点',[3],'182 180 178 166 163 161 158 148 145 140 138 138 136 135 133 133 133 133 133 133 134 136 138 139 142 145 146 148']
].map(([hz,t,hzs])=>({hz,t,track:hzs.split(' ').map((v,i)=>({t:i/100,hz:Number(v)}))}));
const heights=spoken.map(w=>score(w.track,w.t).mid).sort((a,b)=>a-b),ref=heights[heights.length>>1];
test('real speech: the right tones score high, other tones lower',()=>{
 for(const at of [undefined,ref]){
  const wrong=[];
  for(const w of spoken){
   const right=score(w.track,w.t,at);
   assert.ok(right.pct>=60,w.hz+' '+right.pct);
   assert.deepEqual(right.line.map(x=>x.length),w.t.map(()=>10));
   assert.ok(right.line.flat().every(x=>x>=1&&x<=5));
   for(const o of spoken)if(o.t.length===w.t.length&&o.t.every((t,i)=>t!==w.t[i]))wrong.push(score(w.track,o.t,at).pct);
  }
  const mean=wrong.reduce((a,b)=>a+b)/wrong.length;
  assert.ok(mean<50,'wrong tones get '+mean+' on average');
 }
});
test('the score names the syllable that is off',()=>{
 const w=spoken.find(x=>x.hz==='电话');          // said 4-4
 const first=score(w.track,[1,4],ref),last=score(w.track,[4,2],ref);
 assert.ok(first.syl[0]<first.syl[1],String(first.syl));
 assert.ok(last.syl[1]<last.syl[0],String(last.syl));
});
test('a higher or lower voice gets the same score',()=>{
 for(const w of spoken){
  const up=w.track.map(p=>({...p,hz:p.hz*1.6}));
  assert.equal(score(up,w.t).pct,score(w.track,w.t).pct,w.hz);
 }
});
test('a line to copy for every tone the page can ask',()=>{
 for(let a=1;a<=4;a++){
  assert.equal(guide([a])[0].length,10);
  for(let b=1;b<=5;b++)assert.ok(guide([a,b]).flat().every(x=>x>=1&&x<=5));
 }
 assert.ok(guide([4])[0][0]>guide([4])[0][9]);
 assert.ok(guide([1])[0][9]>guide([3])[0][9]);
});
test('four seconds at 48 kHz, one point per 10 ms',()=>{
 const samples=voice(Array.from({length:14},()=>[3]),110).slice(0,rate*4);
 const start=performance.now(),points=track(samples,rate),elapsed=performance.now()-start;
 assert.equal(points.length,400);
 assert.ok(points.every((p,i)=>p.t===i/100&&Math.abs(p.hz-110)<2.2));
 assert.ok(elapsed<1000,elapsed+' ms');
});
