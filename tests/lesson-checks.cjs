/* Shared checks for lesson sections (data `sum` rows with cards, examples and tables). Not a test file itself. */
const assert=require('node:assert/strict');
const text=s=>(s.cards||[]).flatMap(c=>c.items.map(i=>i[1])).concat(s.ex||[]);
const num=t=>+t.replace(/,/g,'');
/* every journal entry ("Dr …" lines, then indented "Cr …" lines) balances; returns how many were found */
function entries(L){let n=0;
 for(const s of L)for(const t of text(s)){let dr=0,cr=0,seen=false;const end=()=>{if(dr||cr){assert.ok(Math.abs(dr-cr)<.01,s.h+': '+dr+' / '+cr+'\n'+t);n++;}dr=cr=0;seen=false;};
  for(const line of t.split('\n')){const m=/^(\u00a0*)(Dr|Cr) .* ([\d,.]+)$/.exec(line);if(!m){end();continue;}
   if(m[2]==='Dr'){if(seen)end();dr+=num(m[3]);}else{assert.equal(m[1].length,3,'Cr lines are indented: '+line);seen=true;cr+=num(m[3]);}}
  end();}
 return n;}
/* "a × b ÷ c = d" written in a line is right (to the rounding shown); returns how many were checked */
function sums(L){let n=0;
 for(const s of L)for(const t of text(s))for(const line of t.split('\n'))
  for(const m of line.matchAll(/([(\d−][\d,.%()+−×÷ ]*) (?=(?:=|→) (?:[ก-๙ ]*)(?:==)?(−?[\d,]+(?:\.\d+)?)(%?)(?![\d/a-zA-Zπ√(]| [+−×÷]))/g)){
   if(!/[+−×÷]/.test(m[1].slice(1)))continue;
   if((m[1][0]==='−'?/[A-Za-z²³⁴-⁹ⁿ)] ?$/:/[A-Za-z²³⁴-⁹ⁿ] ?[+−×÷] ?$|[A-Za-z′⁻¹]$/).test(line.slice(0,m.index)))continue; /* the tail of an algebra line such as "9k − 15 + 6 = 0" or "f(−1) = 18" */
   const e=m[1].replace(/,/g,'').replace(/([\d.]+)%/g,'($1/100)').replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/');let v;try{v=Function('return '+e)();}catch(_){continue;}
   const want=num(m[2].replace('−','-'))/(m[3]?100:1),dec=(m[2].split('.')[1]||'').length,unit=Math.pow(10,-dec)*(m[3]?.01:1);
   assert.ok(Math.abs(v-want)<=Math.max(unit*.51,Math.abs(want)*1e-4),s.cat+' '+line+' → '+v);n++;}
 return n;}
/* marks only where the page draws them, and always in pairs */
function marks(L){for(const s of L){for(const r of s.rows||[])assert.doesNotMatch(r.join(' '),/==/,s.h);assert.doesNotMatch(s.tip||'',/==/,s.h);
 for(const t of text(s).concat((s.tables||[]).flatMap(x=>x.rows.flat()))){assert.equal((t.match(/==/g)||[]).length%2,0,t);assert.equal((t.match(/\*\*/g)||[]).length%2,0,t);assert.doesNotMatch(t,/undefined|NaN|Infinity|\$\{|\[object/);}}}
module.exports={text,num,entries,sums,marks};
