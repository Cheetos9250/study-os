// Language OS and focus time for GET /summary, as Markdown. Read-only: built from the synced zh, eng and home documents.
// The numbers mean the same as in the app: Progress page (language-os/index.html), HSK 3 plan (wordnest-plan.js), streak (study-wordnest.js).
import T from '../../scripts/study-today.js';
import W from '../../scripts/study-wordnest.js';
import P from '../../language-os/wordnest-plan.js';

const DAY=86400000,DATE=/^\d{4}-\d{2}-\d{2}$/;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const num=v=>Math.max(0,Number(v)||0);

/** hsk = {1:[[card id, ...] per word], 2:…, 3:…} from bank.json; zh, eng, home = progress documents or null. */
export function languageSummary({zh,eng,home},hsk,now){
 const today=T.dayKey(now),week=Array.from({length:7},(_,i)=>T.dayKey(now-i*DAY));
 const zs=obj(obj(obj(zh).srs).s),es=obj(obj(obj(eng).srs).s),h=obj(obj(home).home);
 const learned=v=>!!v&&typeof v==='object'&&v.last!==0;          // last:0 = saved for later, not studied yet
 const zc=Object.values(zs).filter(learned);
 const words=[],days={},right={};let enCards=0;
 for(const [k,e] of Object.entries(es)){
  if(!k.startsWith('vb/')){if(e&&num(e.due)<=now)enCards++;continue;}
  const v=obj(obj(e).value),d=k.split('/').pop();
  if(k.startsWith('vb/v1/word/')){if(v.seen)words.push(v);}
  else if(k.startsWith('vb/v1/day/')&&DATE.test(d)){days[d]=(days[d]||0)+num(v.answered);right[d]=(right[d]||0)+num(v.correct);}   // one entry per device
 }
 const sum=(m,list)=>list.reduce((n,d)=>n+num(m[d]),0),active=Object.keys(days).filter(d=>days[d]>0).sort();
 const L=['## Language OS',''];
 const exam=P.DATES.includes(obj(h._hskplan).exam)?h._hskplan.exam:'';
 L.push(exam?'- HSK test day in the HSK 3 plan: '+exam+' (in '+T.daysUntil(exam,now)+' days)':'- HSK test day: not chosen in the app');
 if(!zh&&!eng)L.push('- No synced language progress.');
 else{
  for(const n of [1,2,3]){const list=(hsk&&hsk[n])||[];if(list.length)L.push('- HSK '+n+' words studied: '+list.filter(ids=>ids.some(id=>learned(zs[id]))).length+' of '+list.length);}
  L.push('- Chinese cards: '+zc.length+' studied, '+zc.filter(s=>s.st==='rev'&&num(s.ivl)>=21).length+' known well (next review 21+ days apart), '+zc.filter(s=>num(s.due)<=now).length+' due now');
  L.push('- English words: '+words.length+' practised, '+words.filter(w=>w.mastered).length+' mastered, '+words.filter(w=>w.due&&String(w.due)<=today).length+' due today or earlier; English flashcards due now: '+enCards);
  const a=sum(days,week);
  L.push('- Answers (both languages): '+num(days[today])+' today, '+a+' in the last 7 days'+(a?' ('+Math.round(sum(right,week)/a*100)+'% right)':'')+'; streak '+W.streak(days,now)+' days; last practice '+(active.pop()||'never'));
 }
 const log=obj(h._pomolog),per=obj(log.days),names=Object.fromEntries([...T.COURSES,...T.LANGS].map(c=>[c.key,c.name])),by={};
 for(const d of week)for(const [k,v] of Object.entries(obj(obj(log.bySub)[d])))by[names[k]||k]=(by[names[k]||k]||0)+num(v);
 const subs=Object.entries(by).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+' '+v);
 L.push('','## Focus time (finished 25-minute timers)','',
  '- Minutes: '+num(per[today])+' today, '+sum(per,week)+' in the last 7 days, '+sum(per,Object.keys(per))+' in all',
  ...(subs.length?['- Last 7 days by subject: '+subs.join(', ')]:[]));
 return L.join('\n')+'\n';
}
