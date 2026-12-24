/* Cycle problem (owner, 1 Dec 2026): one long month of a merchandising business, worked like an exam problem.
   Steps: 1) pick the journal for each transaction, 2) fill the special journals (sales, purchases, cash receipts,
   cash payments) and the general journal, 3) post to the subsidiary ledgers and agree them with the controlling
   accounts, 4) month-end adjusting entries, 5) the income statement.
   Perpetual inventory and the special-journal columns of the course textbook (Wild & Shaw, Fundamental Accounting
   Principles): the sales journal has a Cost of Goods Sold Dr. / Inventory Cr. column; purchase discounts reduce
   Inventory (gross method). Names and amounts are made up from a seed, so a problem can be reopened from its seed.
   Pure functions (testable in Node). No storage here: subjects/cycle.html keeps the score in studyos.jedrill.v1. */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudyCycle=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function rng(seed){let s=(Number(seed)>>>0)||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
 const pick=(r,a)=>a[Math.floor(r()*a.length)];
 const amt=(r,lo,hi,step)=>{step=step||100;return Math.round((lo+r()*(hi-lo))/step)*step;};
 const r2=n=>Math.round(n*100)/100;
 function shuffle(r,a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2});
 function num(t){let s=String(t==null?'':t).trim().replace(/[$,\s฿]/g,'').replace(/−/g,'-');const m=s.match(/^\((.*)\)$/);if(m)s='-'+m[1];
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s)?parseFloat(s):null;}
 const same=(a,b)=>Math.abs((a||0)-(b||0))<0.005;

 const COMPANY=['Bright Home Supply','Siam Office Goods','Northstar Gifts','Green Leaf Trading','Blue Bay Electronics','Golden Sun Kitchenware','Lanna Craft Store'];
 const CUSTOMERS=['Arun Shop','Mali Traders','Nara Store','Pim & Co.','Kai Ltd.','Lin Co.','Ploy Mart','Tara Goods','Wit Retail'];
 const SUPPLIERS=['Somchai Supply','Delta Wholesale','Orchid Imports','River Distributors','Summit Trading','Lotus Partners','Mekong Makers'];
 const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
 const JOURNALS=[['S','Sales journal'],['P','Purchases journal'],['CR','Cash receipts journal'],['CP','Cash payments journal'],['G','General journal']];
 /* columns of each special journal, as in the textbook */
 const COLS={
  S:[['ar','Accounts Receivable Dr. / Sales Cr.'],['cogs','Cost of Goods Sold Dr. / Inventory Cr.']],
  P:[['ap','Accounts Payable Cr.'],['inv','Inventory Dr.'],['sup','Office Supplies Dr.']],
  CR:[['cash','Cash Dr.'],['sdisc','Sales Discounts Dr.'],['ar','Accounts Receivable Cr.'],['sales','Sales Cr.'],['other','Other Accounts Cr.'],['cogs','Cost of Goods Sold Dr. / Inventory Cr.']],
  CP:[['cash','Cash Cr.'],['inv','Inventory Cr.'],['ap','Accounts Payable Dr.'],['other','Other Accounts Dr.']]
 };
 /* account names used in this problem (shown to the learner so names can match) */
 const CHART=['Cash','Accounts Receivable','Merchandise Inventory','Office Supplies','Prepaid Insurance','Equipment','Accumulated Depreciation',
  'Accounts Payable','Salaries Payable','Notes Payable','Owner Capital','Sales','Sales Returns and Allowances','Sales Discounts',
  'Cost of Goods Sold','Salaries Expense','Utilities Expense','Advertising Expense','Supplies Expense','Insurance Expense','Depreciation Expense'];
 const OTHER=['Owner Capital','Notes Payable','Salaries Expense','Utilities Expense','Advertising Expense'];
 const L=(acct,dr,cr)=>({acct,dr:r2(dr||0),cr:r2(cr||0)});
 const sale=(r,lo,hi)=>{const c=amt(r,lo,hi),s=Math.round(c*(1.3+r()*0.5)/100)*100;return {c,s};};

 /* one problem from a seed */
 function make(seed){
  seed=(Number(seed)>>>0)||1;
  const r=rng(seed),company=pick(r,COMPANY),month=pick(r,MONTHS);
  const cn=shuffle(r,CUSTOMERS).slice(0,3),sn=shuffle(r,SUPPLIERS).slice(0,3);
  const cust=cn.map(n=>({name:n,beg:amt(r,1000,6000)})),sup=sn.map(n=>({name:n,beg:amt(r,1000,7000)}));
  if(r()<0.4)cust[0].beg=0;
  const begSupplies=amt(r,200,800,10),insMonth=amt(r,100,300,10),begIns=insMonth*12;
  const tx=[];let inv=101;
  const add=(j,text,row,extra)=>{tx.push(Object.assign({j,text,row:row||null},extra||{}));return tx[tx.length-1];};
  /* 1 owner money or bank loan */
  const own=amt(r,5000,20000,500),loan=r()<0.5;
  add('CR',loan?'Borrowed '+money(own)+' from the bank by signing a note payable.':'The owner invested '+money(own)+' cash in the business.',
   {cash:own,other:own,acct:loan?'Notes Payable':'Owner Capital'});
  /* 2 purchase on credit from supplier A, 2/10 n/30 */
  const pA=amt(r,3000,12000);
  const t2=add('P','Purchased merchandise on credit from '+sup[0].name+', '+money(pA)+', terms 2/10, n/30.',{ap:pA,inv:pA},{sub:['s',0,pA]});
  /* 3 sale on credit to customer 1 */
  const s1=sale(r,2000,8000),i1=inv++;
  add('S','Sold merchandise on credit to '+cust[0].name+', invoice No. '+i1+', '+money(s1.s)+', terms 2/10, n/30 (cost '+money(s1.c)+').',{ar:s1.s,cogs:s1.c,acct:cust[0].name},{sub:['c',0,s1.s]});
  /* 4 and 5 in either order: office supplies on credit, cash sale */
  const u=amt(r,200,1200,10),cs=sale(r,800,5000);
  const four=()=>add('P','Purchased office supplies on credit from '+sup[1].name+', '+money(u)+', terms n/30.',{ap:u,sup:u},{sub:['s',1,u]});
  const five=()=>add('CR','Sold merchandise for '+money(cs.s)+' cash (cost '+money(cs.c)+').',{cash:cs.s,sales:cs.s,cogs:cs.c});
  if(r()<0.5){four();five();}else{five();four();}
  /* 6 pay supplier A within the discount period */
  const dA=r2(pA*0.02);
  add('CP','Paid '+sup[0].name+' for the purchase of '+money(pA)+', less the 2% discount.',{cash:r2(pA-dA),inv:dA,ap:pA},{sub:['s',0,-pA],ref:t2});
  /* 7 sale on credit to customer 2 */
  const s2=sale(r,2500,9000),i2=inv++;
  add('S','Sold merchandise on credit to '+cust[1].name+', invoice No. '+i2+', '+money(s2.s)+', terms 2/10, n/30 (cost '+money(s2.c)+').',{ar:s2.s,cogs:s2.c,acct:cust[1].name},{sub:['c',1,s2.s]});
  /* 8 customer 1 pays invoice 1 less 2% */
  const d1=r2(s1.s*0.02);
  add('CR','Received payment from '+cust[0].name+' for invoice No. '+i1+', less the 2% discount.',{cash:r2(s1.s-d1),sdisc:d1,ar:s1.s},{sub:['c',0,-s1.s]});
  /* 9 customer 2 returns part of invoice 2 */
  const ret=Math.round(s2.s*(0.1+r()*0.2)/10)*10,retC=Math.round(s2.c*ret/s2.s/10)*10;
  add('G',cust[1].name+' returned merchandise from invoice No. '+i2+' and received credit of '+money(ret)+'. The goods (cost '+money(retC)+') go back into inventory.',null,
   {je:[L('Sales Returns and Allowances',ret),L('Accounts Receivable',0,ret),L('Merchandise Inventory',retC),L('Cost of Goods Sold',0,retC)],sub:['c',1,-ret]});
  /* 10 salaries */
  const sal=amt(r,1500,5000,50);
  add('CP','Paid salaries of '+money(sal)+'.',{cash:sal,other:sal,acct:'Salaries Expense'});
  /* 11 purchase on credit from supplier B, n/30 */
  const pB=amt(r,2000,9000);
  add('P','Purchased merchandise on credit from '+sup[1].name+', '+money(pB)+', terms n/30.',{ap:pB,inv:pB},{sub:['s',1,pB]});
  /* 12 return part of it */
  const rB=Math.round(pB*(0.1+r()*0.15)/10)*10;
  add('G','Returned '+money(rB)+' of defective merchandise to '+sup[1].name+' for credit.',null,{je:[L('Accounts Payable',rB),L('Merchandise Inventory',0,rB)],sub:['s',1,-rB]});
  /* 13 customer 3 pays the beginning balance in full */
  add('CR','Received '+money(cust[2].beg)+' from '+cust[2].name+' in full payment of the beginning balance.',{cash:cust[2].beg,ar:cust[2].beg},{sub:['c',2,-cust[2].beg]});
  /* 14 pay supplier C's beginning balance in full */
  add('CP','Paid '+sup[2].name+' '+money(sup[2].beg)+' in full payment of the beginning balance.',{cash:sup[2].beg,ap:sup[2].beg},{sub:['s',2,-sup[2].beg]});
  /* 15 utilities or advertising */
  const ex=amt(r,300,1500,10),exA=pick(r,['Utilities Expense','Advertising Expense']);
  add('CP','Paid the '+(exA==='Utilities Expense'?'electricity and water bill':'advertising bill')+', '+money(ex)+'.',{cash:ex,other:ex,acct:exA});
  /* days: 1–2 days apart, from day 1–2 */
  let day=1+Math.floor(r()*2);tx.forEach((t,i)=>{if(i)day+=1+Math.floor(r()*2);t.day=day;t.n=i+1;});
  /* check numbers for cash payments */
  let ck=301;tx.forEach(t=>{if(t.j==='CP')t.ck=ck++;});

  /* month-end adjustments */
  const dep=amt(r,150,600,10),onHand=Math.min(begSupplies+u-50,amt(r,100,Math.max(150,begSupplies+u-60),10)),used=r2(begSupplies+u-onHand),accr=amt(r,300,1500,10);
  const adj=[
   {text:'Depreciation on equipment for the month is '+money(dep)+'.',je:[L('Depreciation Expense',dep),L('Accumulated Depreciation',0,dep)]},
   {text:'A count shows '+money(onHand)+' of office supplies on hand at the end of the month.',je:[L('Supplies Expense',used),L('Office Supplies',0,used)]},
   {text:'The '+money(begIns)+' of Prepaid Insurance at the start of the month is a 12-month policy that began this month.',je:[L('Insurance Expense',insMonth),L('Prepaid Insurance',0,insMonth)]},
   {text:'Employees earned '+money(accr)+' of salaries at the end of the month that will be paid next month.',je:[L('Salaries Expense',accr),L('Salaries Payable',0,accr)]}
  ];

  /* answers */
  const totals={};
  for(const j of ['S','P','CR','CP']){totals[j]={};for(const [k] of COLS[j])totals[j][k]=r2(tx.filter(t=>t.j===j).reduce((n,t)=>n+(t.row[k]||0),0));}
  const custEnd=cust.map(c=>c.beg),supEnd=sup.map(s=>s.beg);
  tx.forEach(t=>{if(!t.sub)return;const [side,i,d]=t.sub;if(side==='c')custEnd[i]=r2(custEnd[i]+d);else supEnd[i]=r2(supEnd[i]+d);});
  const arBeg=cust.reduce((n,c)=>n+c.beg,0),apBeg=sup.reduce((n,s)=>n+s.beg,0);
  const arEnd=r2(arBeg+totals.S.ar-totals.CR.ar-ret),apEnd=r2(apBeg+totals.P.ap-totals.CP.ap-rB);
  const sales=r2(totals.S.ar+totals.CR.sales),netSales=r2(sales-ret-totals.CR.sdisc),cogs=r2(totals.S.cogs+totals.CR.cogs-retC),gp=r2(netSales-cogs);
  const opex=r2(sal+ex+dep+used+insMonth+accr),ni=r2(gp-opex);
  const income={sales,sret:ret,sdisc:totals.CR.sdisc,netSales,cogs,gp,opex,ni};
  return {seed,company,month,cust,sup,beg:{supplies:begSupplies,insurance:begIns},tx,adj,
   answer:{totals,custEnd,supEnd,arEnd,apEnd,arBeg,apBeg,income}};
 }

 /* debit and credit lines of any transaction, also of one that belongs in a special journal */
 function entry(t){
  if(t.je)return t.je;const w=t.row,o=[],push=(a,d,c)=>{if(d||c)o.push(L(a,d,c));};
  if(t.j==='S'){push('Accounts Receivable',w.ar);push('Sales',0,w.ar);}
  if(t.j==='P'){push('Merchandise Inventory',w.inv);push('Office Supplies',w.sup);push('Accounts Payable',0,w.ap);}
  if(t.j==='CR'){push('Cash',w.cash);push('Sales Discounts',w.sdisc);push('Accounts Receivable',0,w.ar);push('Sales',0,w.sales);push(w.acct,0,w.other);}
  if(t.j==='CP'){push('Accounts Payable',w.ap);push(w.acct,w.other);push('Merchandise Inventory',0,w.inv);push('Cash',0,w.cash);}
  push('Cost of Goods Sold',w.cogs);push('Merchandise Inventory',0,w.cogs);return o;
 }
 /* The same problem as a whole cycle, for the Excel workbook: every opening balance, trial balances, closing entries.
    Balances are signed: debit +, credit −. The extra opening balances have their own random numbers, so make() and old seeds stay as they are. */
 const TEMP=/^(Sales|Cost of Goods Sold)|Expense$/;
 function full(p){
  const r=rng(p.seed^0x5bd1e995),dep=p.adj[0].je[0].dr,lines=p.tx.map(entry);
  const low=a=>{let b=0,m=0;lines.forEach(e=>{e.forEach(l=>{if(l.acct===a)b+=l.dr-l.cr;});m=Math.min(m,b);});return Math.ceil(-m/100)*100;}; // never overdrawn during the month
  const open={'Cash':low('Cash')+amt(r,10000,25000,500),'Accounts Receivable':p.answer.arBeg,'Merchandise Inventory':low('Merchandise Inventory')+amt(r,3000,9000),
   'Office Supplies':p.beg.supplies,'Prepaid Insurance':p.beg.insurance,'Equipment':dep*60,'Accumulated Depreciation':-dep*(3+Math.floor(r()*22)),'Accounts Payable':-p.answer.apBeg};
  open['Owner Capital']=-r2(Object.values(open).reduce((n,v)=>n+v,0));
  const post=(from,entries)=>{const o={...from};entries.forEach(e=>e.forEach(l=>{o[l.acct]=r2((o[l.acct]||0)+l.dr-l.cr);}));return o;};
  const tb=post(open,lines),adjusted=post(tb,p.adj.map(x=>x.je)),temp=CHART.filter(a=>TEMP.test(a)&&adjusted[a]),ni=p.answer.income.ni,IS='Income Summary',flip=a=>L(a,Math.max(0,-adjusted[a]),Math.max(0,adjusted[a]));
  const credits=temp.filter(a=>adjusted[a]<0),debits=temp.filter(a=>adjusted[a]>0),sum=a=>Math.abs(a.reduce((n,x)=>n+adjusted[x],0));
  const closing=[
   {text:'Close the revenue account (credit balance) to Income Summary.',je:credits.map(flip).concat(L(IS,0,sum(credits)))},
   {text:'Close the accounts with debit balances (contra revenue, cost of goods sold, expenses) to Income Summary.',je:[L(IS,sum(debits))].concat(debits.map(flip))},
   {text:'Close Income Summary to Owner Capital.',je:ni<0?[L('Owner Capital',-ni),L(IS,0,-ni)]:[L(IS,ni),L('Owner Capital',0,ni)]}];
  return {open,lines,tb,adjusted,closing,post:post(adjusted,closing.map(x=>x.je))};
 }

 /* a list of what each step should contain, for checking */
 const INCOME=[['sales','Sales'],['sret','Less: Sales returns and allowances'],['sdisc','Less: Sales discounts'],['netSales','Net sales'],
  ['cogs','Cost of goods sold'],['gp','Gross profit'],['opex','Total operating expenses'],['ni','Net income']];

 /* step 1: journal per transaction. picks = ['S','P',…] */
 function checkJournals(p,picks){const res=p.tx.map((t,i)=>picks&&picks[i]===t.j);return {res,ok:res.filter(Boolean).length,total:res.length};}
 /* step 2: one special-journal row. entry = {col: text, acct: name} */
 function checkRow(t,entry){
  const bad=[];entry=entry||{};
  for(const [k] of COLS[t.j]){const v=num(entry[k]);if(!same(v||0,t.row[k]||0))bad.push(k);}
  if(t.row.other&&String(entry.acct||'')!==t.row.acct)bad.push('acct');
  return {ok:!bad.length,bad};
 }
 function checkTotals(p,j,entry){const bad=[];entry=entry||{};for(const [k] of COLS[j]){if(!same(num(entry[k])||0,p.answer.totals[j][k]))bad.push(k);}return {ok:!bad.length,bad};}
 /* debits = credits for a special journal's column totals */
 function crossfoot(j,t){
  if(j==='S')return true;
  if(j==='P')return same(t.ap,(t.inv||0)+(t.sup||0));
  if(j==='CR')return same((t.cash||0)+(t.sdisc||0),(t.ar||0)+(t.sales||0)+(t.other||0));
  if(j==='CP')return same((t.ap||0)+(t.other||0),(t.cash||0)+(t.inv||0));
  return false;
 }
 /* step 3: subsidiary balances. entry = {c:[..], s:[..], ar, ap} */
 function checkSub(p,entry){entry=entry||{};const a=p.answer;
  const c=a.custEnd.map((v,i)=>same(num((entry.c||[])[i]),v)&&num((entry.c||[])[i])!==null),s=a.supEnd.map((v,i)=>same(num((entry.s||[])[i]),v)&&num((entry.s||[])[i])!==null);
  const ar=num(entry.ar)!==null&&same(num(entry.ar),a.arEnd),ap=num(entry.ap)!==null&&same(num(entry.ap),a.apEnd);
  return {c,s,ar,ap,ok:c.every(Boolean)&&s.every(Boolean)&&ar&&ap};
 }
 /* step 5: income statement. entry = {sales:…, …} */
 function checkIncome(p,entry){entry=entry||{};const res={};let ok=true;
  for(const [k] of INCOME){const v=num(entry[k]);res[k]=v!==null&&same(v,p.answer.income[k]);if(!res[k])ok=false;}return {res,ok};}
 return {rng,make,entry,full,TEMP,money,num,COLS,JOURNALS,CHART,OTHER,INCOME,checkJournals,checkRow,checkTotals,crossfoot,checkSub,checkIncome};
});
