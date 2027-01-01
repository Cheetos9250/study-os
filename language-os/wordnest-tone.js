/* Mandarin tones. Time in seconds, pitch in Hz, contours on the 1–5 Chao scale. */
'use strict';
(function(){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const sum=a=>a.reduce((s,x)=>s+x,0);
 const mean=a=>sum(a)/a.length;
 function median(a){
  const b=a.slice().sort((x,y)=>x-y),i=b.length>>1;
  return (b[i]+b[(b.length-1)>>1])/2;
 }
 // YIN compares equal overlaps so a long period gets no advantage.
 function candidates(frame,rate){
  const lo=Math.floor(rate/500),hi=Math.ceil(rate/70),size=frame.length-hi-1;
  if(size<hi*.75||lo<2)return [];
  let power=0;
  for(const x of frame)power+=x*x;
  if(power<frame.length*.00001)return [];
  const d=new Float64Array(hi+2);
  let total=0;
  for(let lag=1;lag<=hi+1;lag++){
   let diff=0;
   for(let i=0;i<size;i++){
    const x=frame[i]-frame[i+lag];
    diff+=x*x;
   }
   total+=diff;
   d[lag]=total?diff*lag/total:1;
  }
  const out=[];
  for(let lag=lo;lag<=hi;lag++){
   const a=d[lag-1],b=d[lag],c=d[lag+1];
   if(b>a||b>c||b>.55)continue;
   const period=lag+(a-c)/(2*(a+c-2*b)||1);
   const hz=clamp(rate/period,70,500);
   out.push({hz,cost:b+.09*Math.log2(500/hz)});
  }
  return out;
 }
 function pitch(frame,rate){
  let best={hz:0,cost:.34};
  for(const p of candidates(frame,rate))if(p.cost<best.cost)best=p;
  return best.hz;
 }
 function track(samples,rate){
  // Average before decimation to suppress high frequencies that would alias.
  const step=Math.max(1,Math.round(rate/12000)),r=rate/step;
  const data=new Float32Array(Math.floor(samples.length/step));
  for(let i=0;i<data.length;i++){
   let sum=0;
   for(let j=0;j<step;j++)sum+=samples[i*step+j];
   data[i]=sum/step;
  }
  const size=Math.round(r*.028),out=[];
  let prev=[{hz:0,cost:0}];
  // A weak minimum can bridge good frames, but a jump of an octave
  // costs more than a brief break in voicing.
  for(let i=0;i*rate<samples.length*100;i++){
   const start=clamp(Math.round(i*r/100-size/2),0,Math.max(0,data.length-size));
   const choices=candidates(data.subarray(start,start+size),r);
   choices.push({hz:0,cost:.46});
   for(const p of choices){
    let best=Infinity;
    for(const q of prev){
     const change=p.hz&&q.hz?Math.min(.6,Math.abs(Math.log2(p.hz/q.hz))*.9):p.hz===q.hz?0:.19;
     const cost=q.cost+change;
     if(cost<best){best=cost;p.prev=q;}
    }
    p.cost+=best;
   }
   prev=choices;
   out.push({t:i/100,hz:0});
  }
  let p=prev.reduce((a,b)=>a.cost<b.cost?a:b);
  for(let i=out.length-1;i>=0;i--){out[i].hz=p.hz;p=p.prev;}
  return out;
 }
 function tones(py){
  const marks=['\u0304','\u0301','\u030c','\u0300'];
  return py.trim().split(/\s+/).filter(Boolean).map(s=>{
   const mark=s.normalize('NFD').match(/[\u0304\u0301\u030c\u0300]/);
   return mark?marks.indexOf(mark[0])+1:5;
  });
 }
 function sandhi(tones,hz){
  const chars=Array.from(hz||''),aligned=chars.length===tones.length;
  return tones.map((tone,i)=>{
   const next=tones[i+1];
   if(tone===3&&next===3)return 2;
   if(aligned&&chars[i]==='不'&&next===4)return 2;
   if(aligned&&chars[i]==='一'&&chars[i-1]!=='第'&&next<5)return next===4?2:4;
   return tone;
  });
 }
 function model(tones,n=24){
  return tones.map((tone,i)=>Array.from({length:n},(_,j)=>{
   const x=j/Math.max(1,n-1);
   if(tone===1)return 5;
   if(tone===2)return 3+2*x;
   if(tone===3)return i<tones.length-1?2-x:x<.5?2-2*x:1+6*(x-.5);
   if(tone===4)return 5-4*x;
   return [0,2,3,4,1][tones[i-1]]||3;
  }));
 }
 /* What the tones look like in real speech, in semitones from the speaker's own middle pitch: the median of about 200 words
    read by six different computer voices. s = one-syllable word, a = first syllable, b = last, 5x = neutral after tone x. */
 const shapes={
  '51':[1.9,1.7,1.5,1,0.4,-0.4,-1,-1.5,-1.8,-1.8],
  '52':[-0.3,-0.4,-0.8,-1.4,-2.3,-2.9,-3.5,-4.1,-4.5,-4.7],
  '53':[-3.4,-3.1,-2.9,-2.7,-2.9,-3.3,-3.8,-4.3,-4.5,-4.6],
  '54':[-2.3,-2.5,-2.7,-3,-3.2,-3.7,-4.5,-5.1,-5.5,-5.5],
  '1a':[4.5,4.6,4.7,4.9,5,5,4.9,4.4,3.8,3.5],
  '1b':[2.4,2.3,2,1.8,1.7,1.8,2,2.1,2.3,2.4],
  '1s':[1.4,1.2,1,0.8,0.7,0.8,0.9,1.1,1.3,1.4],
  '2a':[0.1,-0.1,-0.4,-0.6,-0.5,-0.2,0.4,0.8,1.1,1.1],
  '2b':[-2.6,-3,-3.6,-3.9,-3.8,-3.4,-2.7,-1.6,-0.6,-0.1],
  '2s':[-0.2,-1,-2.1,-3.1,-3.4,-3.1,-2.5,-1.4,-0.2,0.4],
  '3a':[0.8,0.6,0,-0.7,-1.5,-2.3,-3,-3.4,-3.6,-3.6],
  '3b':[-1.5,-1.9,-2.7,-3.5,-4.2,-4.7,-5,-4.9,-4.6,-4.5],
  '3s':[1.1,0.8,0.1,-0.7,-1.8,-2.7,-3.5,-3.9,-3.9,-4],
  '4a':[6.1,5.8,5.2,4.2,3,1.8,0.6,-0.5,-1.2,-1.6],
  '4b':[2.7,2.5,1.9,0.8,-0.5,-1.8,-2.9,-3.3,-3.2,-3.1],
  '4s':[2.9,2.7,1.9,0.6,-0.9,-2.3,-3.5,-3.9,-4,-3.7]
 };
 const N=10;
 const keys=t=>t.map((x,i)=>x===5?i?'5'+(t[i-1]===5?1:t[i-1]):'1s':x+(t.length===1?'s':i?'b':'a'));
 /* Drop octave jumps and short bursts, cut off the silence, and turn Hz into semitones above 100 Hz. */
 function clean(track){
  const runs=[];
  let run=null;
  track.forEach(({hz},i)=>{
   if(!hz){run=null;return;}
   if(!run||Math.abs(12*Math.log2(hz/track[i-1].hz))>3.5)runs.push(run={at:i,hz:[]});
   run.hz.push(hz);
  });
  const long=runs.filter(r=>r.hz.length>=5);
  if(!long.length)return null;
  const mid=median(long.flatMap(r=>r.hz));
  const keep=long.filter(r=>Math.abs(12*Math.log2(median(r.hz)/mid))<(r.hz.length<9?7:12));
  if(!keep.length)return null;
  const from=keep[0].at,last=keep[keep.length-1],out=Array(last.at+last.hz.length-from).fill(null);
  for(const r of keep)r.hz.forEach((hz,i)=>{out[r.at-from+i]=12*Math.log2(hz/100);});
  return out;
 }
 /* n points from the first voiced frame to the last, straight across gaps */
 function resample(a,n){
  const at=a.flatMap((v,i)=>v==null?[]:[i]);
  if(at.length<4)return null;
  const from=at[0],to=at[at.length-1];
  return Array.from({length:n},(_,i)=>{
   const x=from+(to-from)*i/(n-1);
   let j=0;
   while(j<at.length-2&&at[j+1]<x)j++;
   const f=clamp((x-at[j])/(at[j+1]-at[j]),0,1);
   return a[at[j]]*(1-f)+a[at[j+1]]*f;
  });
 }
 /* Places where the second syllable can start: the one clear gap near the middle, or else every other frame there. */
 function cuts(p){
  let gap=null,from=-1;
  p.forEach((v,i)=>{
   if(v===null){if(from<0)from=i;return;}
   if(from>=0&&i-from>=4){
    const at=Math.round((from+i)/2);
    if(at>p.length*.22&&at<p.length*.78&&(!gap||i-from>gap.size))gap={at,size:i-from};
   }
   from=-1;
  });
  return gap?[gap.at]:p.flatMap((_,i)=>i>p.length*.3&&i<p.length*.7&&i%2===0?[i]:[]);
 }
 /* Best match of the voice to these tones. Voices differ in range (gain) and height (offset);
    pull = how strongly the height is held to the speaker's middle pitch. */
 function match(splits,tones,pull){
  const want=keys(tones).flatMap(k=>shapes[k]),mw=mean(want);
  let best=null;
  for(const heard of splits){
   const mh=mean(heard);
   for(let gain=.7;gain<1.65;gain+=.1){
    const off=(mh-gain*mw)/(1+pull);
    const error=Math.sqrt(sum(heard.map((v,i)=>(v-off-gain*want[i])**2))/heard.length+pull*off*off);
    if(!best||error<best.error)best={error,gain,off,heard};
   }
  }
  return best;
 }
 const ALL=[1,2,3,4].map(t=>[t]),PAIRS=[1,2,3,4].flatMap(a=>[1,2,3,4,5].map(b=>[a,b])).filter(p=>p.join()!=='3,3');
 const height=x=>clamp(3+x/2.5,1,5);
 /* the line to copy, on the same scale as the voice line of score() */
 const guide=tones=>keys(tones).map(k=>shapes[k].map(height));
 /* One or two syllables. The score is not "how close to one perfect line" (good speakers differ too much) but
    "do the asked tones fit this voice as well as the best other tones do". ref = the speaker's middle pitch, if known. */
 function score(track,tones,ref){
  const p=clean(track);
  if(!p)return {ok:false,why:track.some(x=>x.hz)?'short':'quiet'};
  const voiced=p.filter(v=>v!==null),mid=median(voiced);
  const own=p.map(v=>v===null?null:v-(ref??mid));
  const splits=(tones.length===1?[[own]]:cuts(p).map(c=>[own.slice(0,c),own.slice(c)]))
   .map(parts=>parts.map(x=>resample(x,N))).filter(parts=>parts.every(Boolean)).map(parts=>parts.flat());
  if(voiced.length<8||!splits.length)return {ok:false,why:'short'};
  const pull=ref==null?.05:1,fit=t=>match(splits,t,pull);
  const asked=fit(tones),others=(tones.length===1?ALL:PAIRS).map(t=>({t,error:fit(t).error}));
  const points=(error,best)=>Math.round(clamp(100-35*Math.max(0,error-best-.3)-6*Math.max(0,error-1.5),0,100));
  const pct=points(asked.error,Math.min(asked.error,...others.map(o=>o.error)));
  // a syllable is judged by changing only its own tone
  const syl=tones.map((_,i)=>points(asked.error,Math.min(asked.error,...others.filter(o=>tones.every((x,j)=>j===i||o.t[j]===x)).map(o=>o.error))));
  const line=tones.map((_,i)=>asked.heard.slice(i*N,i*N+N).map(v=>height((v-asked.off)/asked.gain)));
  return {ok:true,pct,syl,line,mid};
 }
 if(typeof module==='object'&&module.exports){module.exports={shapes,pitch,track,tones,sandhi,model,guide,score};return;}
 window.WordNestTone={pitch,track,tones,sandhi,model,guide,score};
})();
