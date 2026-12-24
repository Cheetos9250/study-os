'use strict';
/* the Cycle problem as an Excel workbook that checks itself (scripts/study-cycle-xlsx.js) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const C=require('../scripts/study-cycle.js'),X=require('../scripts/study-cycle-xlsx.js');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const seeds=Array.from({length:300},(_,i)=>i*7919+13),eq=(a,b)=>Math.abs(a-b)<0.005,sum=o=>Object.values(o).reduce((n,v)=>n+v,0);

test('old problems stay the same: a saved link (#s=…) still opens the problem it opened before',()=>{
 const h=crypto.createHash('sha256').update(JSON.stringify([1,7,42,123456789].map(s=>C.make(s)))).digest('hex').slice(0,16);
 assert.equal(h,'69b6d130da5429f9');
});
test('the whole cycle balances at every step and agrees with the page answers',()=>{
 for(const s of seeds){const p=C.make(s),f=C.full(p),a=p.answer;
  for(const k of ['open','tb','adjusted','post'])assert.ok(eq(sum(f[k]),0),s+' '+k);
  f.lines.concat(f.closing.map(x=>x.je)).forEach(e=>assert.ok(e.length>1&&eq(e.reduce((n,l)=>n+l.dr-l.cr,0),0),s+' entry'));
  assert.ok(eq(f.adjusted['Accounts Receivable'],a.arEnd)&&eq(-f.adjusted['Accounts Payable'],a.apEnd),s+' AR AP');
  assert.ok(eq(-sum(Object.fromEntries(Object.entries(f.adjusted).filter(([k])=>C.TEMP.test(k)))),a.income.ni),s+' net income');
  for(const k in f.post)if(C.TEMP.test(k)||k==='Income Summary')assert.ok(eq(f.post[k],0),s+' closed '+k);
  const run={...f.open};f.lines.forEach(e=>{e.forEach(l=>{run[l.acct]=(run[l.acct]||0)+l.dr-l.cr;});assert.ok(run.Cash>0&&run['Merchandise Inventory']>0,s+' overdrawn');});
 }
});
/* a small reader of the formulas in the workbook, so the checks run without Excel */
function calc(S){
 const by=Object.fromEntries(S.map(s=>[s.name,s])),memo=new Map();
 const cell=(n,a)=>{const id=n+'!'+a;if(memo.has(id))return memo.get(id);const c=by[n].cells.get(a);let v=c?c.typed!==undefined?c.typed:c.v:null;if(c&&c.f)v=run(c.f,n);if(v===undefined||v==='')v=c&&c.f?'':null;memo.set(id,v);return v;};
 const area=(n,r)=>{const m=/^([A-Z])(\d*)(?::([A-Z])(\d*))?$/.exec(r.replace(/\$/g,''));if(!m[3])return [cell(n,m[1]+m[2])];
  const o=[],max=Math.max(...[...by[n].cells.values()].map(c=>c.r));for(let r2=+(m[2]||1);r2<=+(m[4]||max);r2++)for(let c=m[1].charCodeAt(0);c<=m[3].charCodeAt(0);c++)o.push(cell(n,String.fromCharCode(c)+r2));return o;};
 const nums=a=>a.flat().filter(v=>typeof v==='number'),F={IF:(c,a,b)=>c?a():b(),AND:(...a)=>a.every(Boolean),ROUND:(v,d)=>Math.round((v+Number.EPSILON)*10**d)/10**d||0,ABS:Math.abs,SUM:(...a)=>nums(a).reduce((x,y)=>x+y,0),COUNT:(...a)=>nums(a).length,
  COUNTIF:(a,v)=>a.filter(x=>x===v).length,SUMIFS:(a,k,v)=>a.reduce((n,x,i)=>n+(k[i]===v[0]&&typeof x==='number'?x:0),0),V:a=>a[0]===null?0:a[0]};
 function split(s){const o=[];let d=0,q=false,b=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"')q=!q;else if(!q&&c==='(')d++;else if(!q&&c===')')d--;else if(!q&&c===','&&!d){o.push(s.slice(b,i));b=i+1;}}o.push(s.slice(b));return o;}
 function js(s,n){ // IF is lazy; ranges stay lists inside SUM, COUNT, COUNTIF and SUMIFS, and single cells are values elsewhere
  let m;s=s.trim();
  const out=[];let i=0;while(i<s.length){const t=s.slice(i);
   if((m=/^"[^"]*"/.exec(t))){out.push(m[0]);i+=m[0].length;}
   else if((m=/^([A-Z]+)\(/.exec(t))){assert.ok(F[m[1]],'function '+m[1]);let d=0,j=i+m[1].length,q=false;for(;;j++){if(s[j]==='"')q=!q;if(q)continue;if(s[j]==='(')d++;if(s[j]===')'&&!--d)break;}
    const args=split(s.slice(i+m[0].length,j)),list=/^(SUM|COUNT|COUNTIF|SUMIFS)$/.test(m[1]);
    out.push('F.'+m[1]+'('+args.map((a,k)=>m[1]==='IF'&&k?'()=>'+js(a,n):list&&/^('[^']+'!|Answers!)?\$?[A-Z]\$?\d*(:\$?[A-Z]\$?\d*)?$/.test(a)?ref(a,n):js(a,n)).join(',')+')');i=j+1;}
   else if((m=/^('[^']+'!|Answers!)?\$?[A-Z]\$?\d+/.exec(t))){out.push('F.V('+ref(m[0],n)+')');i+=m[0].length;}
   else if(t.startsWith('<>')){out.push('!==');i+=2;}else if(t[0]==='='){out.push('===');i++;}else if(t[0]==='&'){out.push('+');i++;}else{out.push(t[0]);i++;}}
  return out.join('');}
 function ref(a,n){const k=a.lastIndexOf('!');return 'area('+JSON.stringify(k<0?n:a.slice(0,k).replace(/'/g,''))+','+JSON.stringify(a.slice(k+1))+')';}
 function run(f,n){return new Function('F','area','return '+js(f,n))(F,area);}
 return cell;
}
const shown=S=>S.filter(s=>!s.hidden);
const type=(S,fn)=>shown(S).forEach(s=>s.cells.forEach((c,a)=>{if(c.want!=null)c.typed=fn?fn(c.want,s,a):c.want;}));
const statuses=S=>{const v=calc(S);return shown(S).flatMap(s=>s.status.map(a=>[s.name,a,v(s.name,a),s.cells.get(a).f.includes('"Right"')]));};
test('empty file: no check says anything; right answers: every check says Right',()=>{
 for(const s of [10,5,1,...seeds.slice(0,20)]){const S=X.sheets(C.make(s));
  assert.deepEqual([...new Set(statuses(S).map(x=>x[2]))],[''],s+' empty');
  type(S);for(const [n,a,t,can] of statuses(S))assert.equal(t,can?'Right':'',s+' '+n+' '+a);
  const v=calc(S);for(let r=5;r<12;r++){const [a,b]=v('Problem','C'+r).split(' of ');assert.equal(a,b,s+' progress '+r);assert.ok(+b>3);}}
});
test('one wrong amount: only its own check changes; the order of the lines does not matter',()=>{
 const S=X.sheets(C.make(10));type(S);const j=S.find(s=>s.name==='1 Journal'),at=a=>j.cells.get(a);
 const say=()=>statuses(S).filter(x=>x[3]&&x[2]!=='Right').map(x=>x.slice(0,3).join(' '));
 const line=r=>['B','C','D'].map(c=>at(c+r).typed),put=(r,v)=>['B','C','D'].forEach((c,i)=>{at(c+r).typed=v[i];});
 const a=line(5);put(5,[undefined,undefined,undefined]);put(9,a);assert.deepEqual(say(),[]);
 put(9,[a[0],a[1]+1,a[2]]);assert.deepEqual(say(),['1 Journal E4 Debits and credits differ']);
 put(9,['Equipment',a[1],a[2]]);assert.deepEqual(say(),['1 Journal E4 Not yet']);
});
test('the file is a sound zip of sound XML, with names escaped and no answers on the visible sheets',()=>{
 assert.equal(X.crc32(new TextEncoder().encode('123456789')),0xCBF43926);
 const p=C.make(10);assert.ok(p.cust.some(c=>c.name.includes('&')),'this problem has a name with &');
 const b=Buffer.from(X.build(p)),end=b.length-22;assert.equal(b.readUInt32LE(end),0x06054b50);
 let at=b.readUInt32LE(end+16);const names=[];
 for(let i=0;i<b.readUInt16LE(end+10);i++){assert.equal(b.readUInt32LE(at),0x02014b50);const n=b.readUInt16LE(at+28),name=b.toString('utf8',at+46,at+46+n),h=b.readUInt32LE(at+42),size=b.readUInt32LE(at+24);
  assert.equal(b.readUInt32LE(h),0x04034b50);const data=b.subarray(h+30+n,h+30+n+size);assert.equal(X.crc32(data),b.readUInt32LE(at+16),name);names.push(name);
  const x=data.toString('utf8');assert.doesNotMatch(x,/&(?!amp;|lt;|gt;|quot;)/,name);assert.doesNotMatch(x,/NaN|undefined/,name);
  const open=[];for(const [,close,tag,self] of x.replace(/<\?[^>]*\?>/,'').matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)){if(close)assert.equal(open.pop(),tag,name);else if(!self)open.push(tag);}assert.deepEqual(open,[],name);
  at+=46+n;}
 assert.equal(names.length,13);
 const files=new Map(X.files(p));X.sheets(p).forEach((s,i)=>{const x=files.get('xl/worksheets/sheet'+(i+1)+'.xml');if(!s.hidden)s.cells.forEach((c,a)=>{if('want' in c)assert.ok(x.includes('<c r="'+a+'" s="'+c.s+'"/>'),s.name+' '+a+' is empty');});});
 assert.match(files.get('xl/workbook.xml'),/<sheet name="Answers" sheetId="8" state="hidden"/);
});
test('page: the button builds the file for the problem on screen; Practice shows the drill for both accounting courses',()=>{
 const h=R('subjects/cycle.html');
 assert.match(h,/id="cyXl">Do it in Excel</);assert.match(h,/StudyCycleXlsx\.build\(p\)/);assert.match(h,/scripts\/study-cycle-xlsx\.js\?v=\d+/);assert.match(h,/navigator\.canShare/);
 assert.match(R('study/practice.html'),/data-s="acc iacc"><h3>[^\n]*Journal entry drill/);
});
