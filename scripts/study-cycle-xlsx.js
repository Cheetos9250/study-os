/* The Cycle problem as an Excel workbook (owner, 25 Dec 2026): journal, trial balance, adjusting entries, worksheet,
   statements and closing on their own sheets. The workbook checks itself: a status cell next to each answer compares it
   with the hidden Answers sheet, so it works offline in Excel (computer, iPad) and nothing has to be sent back here.
   Only basic functions are used (IF, AND, ROUND, ABS, SUM, SUMIFS, COUNT, COUNTIF), so Google Sheets can open it too.
   Pure functions (testable in Node): sheets(p) = the content, build(p) = the .xlsx bytes (a zip without compression). */
(function(root,factory){
 'use strict';const api=factory(typeof module==='object'&&module.exports?require('./study-cycle.js'):root.StudyCycle);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudyCycleXlsx=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const col=n=>String.fromCharCode(64+n); // 1 → A (no sheet is wider than Z)
 const RIGHT='Right',NOT='Not yet',DIFF='Debits and credits differ';
 /* cell styles: index in <cellXfs> below */
 const X={text:0,title:1,bold:2,muted:3,head:4,inText:5,inNum:6,num:7,wrap:8,status:9,total:10,headR:11,totalText:12,headC:13};
 const STYLES='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  +'<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00;\\-#,##0.00;&quot;–&quot;"/></numFmts>'
  +'<fonts count="5"><font><sz val="12"/><name val="Calibri"/></font><font><b/><sz val="18"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF6B7280"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'
  +'<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F2430"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF8E1"/></patternFill></fill></fills>'
  +'<borders count="3"><border/><border><left style="thin"><color rgb="FFD6D3C8"/></left><right style="thin"><color rgb="FFD6D3C8"/></right><top style="thin"><color rgb="FFD6D3C8"/></top><bottom style="thin"><color rgb="FFD6D3C8"/></bottom></border><border><left/><right/><top style="thin"><color rgb="FF1F2430"/></top><bottom style="double"><color rgb="FF1F2430"/></bottom></border></borders>'
  +'<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="14">'
  +[[0,0,0,0,'vertical="center"'],[0,1,0,0,''],[0,2,0,0,'vertical="center"'],[0,3,0,0,'vertical="center" wrapText="1"'],[0,4,2,0,'vertical="center" wrapText="1"'],[0,0,3,1,'vertical="center"'],[164,0,3,1,'vertical="center"'],[164,0,0,0,'vertical="center"'],[0,0,0,0,'vertical="center" wrapText="1"'],[0,2,0,0,'horizontal="center" vertical="center"'],[164,2,0,2,''],[0,4,2,0,'horizontal="right" vertical="center" wrapText="1"'],[0,2,0,2,''],[0,4,2,0,'horizontal="center" vertical="center"']]
   .map(([n,f,b,d,a])=>'<xf numFmtId="'+n+'" fontId="'+f+'" fillId="'+b+'" borderId="'+d+'" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"'+(a?' applyAlignment="1"><alignment '+a+'/></xf>':'/>')).join('')
  +'</cellXfs><dxfs count="3">'+[['FF1E7B48','FFDDF3E4'],['FFB3372F','FFFBE3E1'],['FF8A5A00','FFFDEFCB']].map(([f,b])=>'<dxf><font><color rgb="'+f+'"/></font><fill><patternFill patternType="solid"><bgColor rgb="'+b+'"/></patternFill></fill></dxf>').join('')+'</dxfs></styleSheet>';

 /* one sheet: cells {ref: {v, s, f, want}}; `want` is the right answer of an input cell (used by tests, never written to the file) */
 function sheet(name,widths,o){
  const cells=new Map(),me={name,widths,cells,heights:{},merge:[],lists:[],status:[],freeze:0,...o};
  me.put=(c,r,v,s,f)=>{cells.set(col(c)+r,{c,r,v,s:s||0,f});};
  me.input=(c,r,want,text)=>{cells.set(col(c)+r,{c,r,s:text?X.inText:X.inNum,want});};
  me.row=(r,list,s)=>list.forEach((v,i)=>{if(v!=null)me.put(i+1,r,v,Array.isArray(s)?s[i]:s);});
  me.check=(c,r,f)=>{me.put(c,r,'',X.status,f);me.status.push(col(c)+r);};
  return me;
 }
 /* all sheets of a problem */
 function sheets(p){
  const F=C.full(p),M=p.month.slice(0,3),out=[],ACC=C.CHART.concat('Income Summary');
  const ans=sheet('Answers',[26,30,16,16,4,30],{hidden:true});let ar=1;
  ans.row(1,['Step','Account or line','Debit','Credit',null,'Account names'],X.head);ACC.forEach((a,i)=>ans.put(6,i+2,a));
  /* adds one answer row and returns its number; signed amounts are split into debit and credit */
  const key=(step,label,dr,cr)=>{ar++;ans.row(ar,[step,label,dr||0,cr||0],[0,0,X.num,X.num]);return ar;};
  const A=(c,r)=>'Answers!$'+c+'$'+r,near=(a,b)=>'ROUND('+a+'-('+b+'),2)=0';
  const verdict=(started,ok)=>'IF('+started+',IF('+ok+',"'+RIGHT+'","'+NOT+'"),"")';
  /* a journal entry: heading, blank lines, one status. Any line order is fine; each account and both totals must agree. */
  const entry=(sh,r,no,text,je,lines,step)=>{
   sh.row(r,[no,text],[X.bold,X.wrap]);sh.merge.push('B'+r+':D'+r);sh.heights[r]=16.5*Math.max(1,Math.ceil(text.length/72))+2;
   for(let i=0;i<lines;i++){const l=je[i];sh.input(2,r+1+i,l&&l.acct,true);sh.input(3,r+1+i,l&&l.dr);sh.input(4,r+1+i,l&&l.cr);}
   const a=r+1,z=r+lines,B='B'+a+':B'+z,D='C'+a+':C'+z,K='D'+a+':D'+z,ks=je.map(l=>key(step,l.acct,l.dr,l.cr));sh.lists.push(B);
   const ok=ks.map(k=>near('SUMIFS('+D+','+B+','+A('B',k)+')',A('C',k))+','+near('SUMIFS('+K+','+B+','+A('B',k)+')',A('D',k))).join(',')
    +','+near('SUM('+D+')','SUM('+A('C',ks[0])+':$C$'+ks[ks.length-1]+')')+','+near('SUM('+K+')','SUM('+A('D',ks[0])+':$D$'+ks[ks.length-1]+')');
   sh.check(5,r,'IF(COUNT(C'+a+':D'+z+')=0,"",IF(ROUND(SUM('+D+')-SUM('+K+'),2)<>0,"'+DIFF+'",IF(AND('+ok+'),"'+RIGHT+'","'+NOT+'")))');
   return z+2;
  };
  const side=v=>[Math.max(0,v),Math.max(0,-v)];

  /* Problem */
  const pr=sheet('Problem',[6,40,17,17,24]);out.push(pr);
  pr.put(1,1,p.company+' · '+p.month,X.title);
  pr.put(1,2,'Fill the yellow cells on each sheet, from left to right. A check beside each answer says "'+RIGHT+'" or "'+NOT+'". Stuck? Right-click (iPad: hold) a sheet tab, choose Unhide, then "Answers".',X.muted);pr.merge.push('A2:E2');pr.heights[2]=34;
  let r=4;const steps=r;pr.row(r,['','Your progress',null,null,null],X.head);pr.put(3,r,'Right',X.headR);r+=9;
  pr.row(r,['','Opening balances, '+M+' 1','Debit','Credit'],[X.head,X.head,X.headR,X.headR]);r++;
  for(const a of C.CHART)if(F.open[a]){const [d,c]=side(F.open[a]);pr.row(r++,['',a,d||null,c||null],[0,0,X.num,X.num]);}
  r++;pr.row(r,['','Customers and suppliers, '+M+' 1','Owes us','We owe'],[X.head,X.head,X.headR,X.headR]);r++;
  p.cust.forEach(c=>pr.row(r++,['',c.name,c.beg],[0,0,X.num]));p.sup.forEach(s=>pr.row(r++,['',s.name,null,s.beg],[0,0,0,X.num]));
  r++;pr.row(r,['No.','Transactions in '+p.month,'','',''],X.head);r++;
  const long=(n,t)=>{pr.row(r,[n,t],[X.bold,X.wrap]);pr.merge.push('B'+r+':E'+r);pr.heights[r]=16.5*Math.ceil(t.length/96)+2;r++;};
  p.tx.forEach(t=>long(t.n,M+' '+t.day+' · '+t.text));
  r++;pr.row(r,['','At the end of '+p.month,'','',''],X.head);r++;p.adj.forEach((x,i)=>long(String.fromCharCode(97+i),x.text));

  /* 1 Journal */
  const jr=sheet('1 Journal',[6,40,16,16,26],{freeze:3});out.push(jr);
  jr.put(1,1,'1 · General journal',X.title);jr.put(1,2,'Pick each account from the list. The lines of an entry can be in any order; spare lines stay empty.',X.muted);jr.merge.push('A2:E2');
  jr.row(3,['No.','Account','Debit','Credit','Check'],[X.head,X.head,X.headR,X.headR,X.headC]);r=4;
  p.tx.forEach((t,i)=>{r=entry(jr,r,t.n,M+' '+t.day+' · '+t.text,F.lines[i],5,'1 Journal, No. '+t.n);});

  /* 2 Trial balance: opening balances + postings, and the subsidiary ledgers */
  const tb=sheet('2 Trial balance',[30,15,15,15,15,15,15,14],{freeze:4});out.push(tb);
  tb.put(1,1,'2 · Post to the ledger and take a trial balance',X.title);
  tb.put(1,2,"Post = opening balance + all debits − all credits of the account. Excel can add them for you: =SUMIF('1 Journal'!B:B,A5,'1 Journal'!C:C) gives the debits posted to the account in A5.",X.muted);tb.merge.push('A2:H2');tb.heights[2]=32;
  tb.row(3,['','Opening','','Posted','','Trial balance','',''],X.head);tb.merge.push('B3:C3','D3:E3','F3:G3');
  tb.row(4,['Account','Debit','Credit','Debit','Credit','Debit','Credit','Check'],[X.head,X.headR,X.headR,X.headR,X.headR,X.headR,X.headR,X.headC]);
  const T0=5,TN=T0+C.CHART.length-1,flat=F.lines.flat();
  C.CHART.forEach((a,i)=>{const q=T0+i,[od,oc]=side(F.open[a]||0),[d,c]=side(F.tb[a]||0),sum=k=>flat.filter(l=>l.acct===a).reduce((n,l)=>n+l[k],0);
   tb.row(q,[a,od,oc],[0,X.num,X.num]);tb.input(4,q,sum('dr'));tb.input(5,q,sum('cr'));tb.input(6,q,d);tb.input(7,q,c);
   const k=key('2 Trial balance',a,d,c),zero=!F.tb[a];
   tb.check(8,q,zero?'IF(ROUND(F'+q+'-G'+q+',2)=0,"","'+NOT+'")':verdict('COUNT(F'+q+':G'+q+')>0',near('F'+q+'-G'+q,A('C',k)+'-'+A('D',k))));});
  tb.row(TN+1,['Total'],X.totalText);for(let c=2;c<8;c++)tb.put(c,TN+1,c<4?C.CHART.reduce((n,a)=>n+side(F.open[a]||0)[c-2],0):0,X.total,'SUM('+col(c)+T0+':'+col(c)+TN+')');
  let q=TN+4;tb.row(q,['Customers and suppliers','Opening','End of month','Check'],[X.head,X.headR,X.headR,X.headC]);q++;const sub0=q;
  [...p.cust.map((c,i)=>[c.name,c.beg,p.answer.custEnd[i]]),...p.sup.map((s,i)=>[s.name,s.beg,p.answer.supEnd[i]])].forEach(([n,b,e])=>{
   tb.row(q,[n,b],[0,X.num]);tb.input(3,q,e);const k=key('2 Subsidiary ledger',n,e);tb.check(4,q,verdict('COUNT(C'+q+')>0',near('C'+q,A('C',k))));q++;});
  tb.put(1,q,'Customers must add up to Accounts Receivable, and suppliers to Accounts Payable. Type 0 when nothing is owed.',X.muted);tb.merge.push('A'+q+':H'+q);

  /* 3 Adjusting entries */
  const aj=sheet('3 Adjusting',[6,40,16,16,26],{freeze:2});out.push(aj);aj.put(1,1,'3 · Adjusting entries',X.title);
  aj.row(2,['','Account','Debit','Credit','Check'],[X.head,X.head,X.headR,X.headR,X.headC]);r=3;
  p.adj.forEach((x,i)=>{r=entry(aj,r,String.fromCharCode(97+i),x.text,x.je,3,'3 Adjusting '+String.fromCharCode(97+i));});

  /* 4 Worksheet: 10 columns; the trial balance comes from sheet 2 */
  const ws=sheet('4 Worksheet',[28,...Array(10).fill(13.5),14],{freeze:4});out.push(ws);
  ws.put(1,1,'4 · Worksheet',X.title);ws.put(1,2,'The trial balance comes from sheet 2. Add the adjustments, then carry each balance to the income statement or the balance sheet.',X.muted);ws.merge.push('A2:L2');
  ws.row(3,['','Trial balance','','Adjustments','','Adjusted trial balance','','Income statement','','Balance sheet and equity','',''],X.head);['B3:C3','D3:E3','F3:G3','H3:I3','J3:K3'].forEach(m=>ws.merge.push(m));
  ws.row(4,['Account',...Array(5).fill(['Debit','Credit']).flat(),'Check'],[X.head,...Array(10).fill(X.headR),X.headC]);
  const adj=p.adj.flatMap(x=>x.je);
  C.CHART.forEach((a,i)=>{const w=T0+i,v=F.adjusted[a]||0,[d,c]=side(v),tmp=C.TEMP.test(a),s=k=>adj.filter(l=>l.acct===a).reduce((n,l)=>n+l[k],0);
   ws.put(1,w,a);ws.put(2,w,0,X.num,"'2 Trial balance'!F"+w);ws.put(3,w,0,X.num,"'2 Trial balance'!G"+w);ws.input(4,w,s('dr'));ws.input(5,w,s('cr'));
   ws.input(6,w,d);ws.input(7,w,c);ws.input(tmp?8:10,w,d);ws.input(tmp?9:11,w,c);ws.input(tmp?10:8,w);ws.input(tmp?11:9,w);
   const k=key('4 Adjusted balance',a,d,c),want=A('C',k)+'-'+A('D',k),[on,off]=tmp?['H'+w+'-I'+w,'J'+w+'-K'+w]:['J'+w+'-K'+w,'H'+w+'-I'+w];
   ws.check(12,w,v?verdict('COUNT(F'+w+':K'+w+')>0','AND('+[near('F'+w+'-G'+w,want),near(on,want),near(off,'0')].join(',')+')'):'IF(AND('+['F'+w+'-G'+w,on,off].map(x=>near(x,'0')).join(',')+'),"","'+NOT+'")');});
  const ni=p.answer.income.ni,[loss,gain]=side(-ni),n=TN+1,kn=key('4 Net income (loss)','Income statement columns',gain,loss);
  ws.put(1,n,'Net income (loss)',X.bold);ws.input(8,n,gain);ws.input(9,n,loss);ws.input(10,n,loss);ws.input(11,n,gain);
  ws.check(12,n,verdict('COUNT(H'+n+':K'+n+')>0','AND('+near('H'+n+'-I'+n,A('C',kn)+'-'+A('D',kn))+','+near('K'+n+'-J'+n,A('C',kn)+'-'+A('D',kn))+')'));
  ws.row(n+1,['Total'],X.totalText);for(let c=2;c<12;c++)ws.put(c,n+1,0,X.total,'SUM('+col(c)+T0+':'+col(c)+n+')');

  /* 5 Statements */
  const st=sheet('5 Statements',[44,18,14]);out.push(st);st.put(1,1,'5 · Financial statements',X.title);st.put(1,2,p.company+', '+p.month+'. Write a net loss with a minus sign.',X.muted);st.merge.push('A2:C2');r=4;
  const bal=a=>F.adjusted[a]||0,I=p.answer.income;let last='';
  const section=t=>{st.row(r++,[t,'Amount','Check'],[X.head,X.headR,X.headC]);last=t;};
  const line=(t,v,o)=>{st.put(1,r,t,o&&o.b?X.bold:0);st.input(2,r,v);const k=key('5 '+last,t,v),got=o&&o.less?'ABS(B'+r+')':'B'+r;
   st.check(3,r,v?verdict('COUNT(B'+r+')>0',near(got,A('C',k))):'IF(ROUND(B'+r+',2)=0,"","'+NOT+'")');r++;};
  section('Income statement');line('Sales',I.sales);line('Less: Sales returns and allowances',I.sret,{less:1});line('Less: Sales discounts',I.sdisc,{less:1});line('Net sales',I.netSales,{b:1});line('Less: Cost of goods sold',I.cogs,{less:1});line('Gross profit',I.gp,{b:1});
  C.CHART.filter(a=>/Expense$/.test(a)).forEach(a=>line(a,bal(a)));line('Total operating expenses',I.opex,{b:1});line('Net income (loss)',I.ni,{b:1});r++;
  const inv=p.tx[0].row.acct==='Owner Capital'?p.tx[0].row.other:0,end=-F.post['Owner Capital'];
  section('Statement of owner’s equity');line('Owner Capital, '+M+' 1',-F.open['Owner Capital']);line('Add: Investment by the owner',inv);line('Add: Net income (loss)',I.ni);line('Owner Capital, end of month',end,{b:1});r++;
  section('Balance sheet');const cur=C.CHART.slice(0,5);cur.forEach(a=>line(a,bal(a)));line('Total current assets',cur.reduce((x,a)=>x+bal(a),0),{b:1});
  line('Equipment',bal('Equipment'));line('Less: Accumulated Depreciation',-bal('Accumulated Depreciation'),{less:1});const li=['Accounts Payable','Salaries Payable','Notes Payable'],tl=-li.reduce((x,a)=>x+bal(a),0);
  line('Total assets',tl+end,{b:1});li.forEach(a=>line(a,-bal(a)));line('Total liabilities',tl,{b:1});line('Owner Capital',end);line('Total liabilities and equity',tl+end,{b:1});

  /* 6 Closing */
  const cl=sheet('6 Closing',[6,40,16,16,26]);out.push(cl);cl.put(1,1,'6 · Closing entries',X.title);
  cl.row(2,['','Account','Debit','Credit','Check'],[X.head,X.head,X.headR,X.headR,X.headC]);r=3;
  F.closing.forEach((x,i)=>{r=entry(cl,r,i+1,x.text,x.je,i===1?11:3,'6 Closing '+(i+1));});
  cl.row(r,['','Post-closing trial balance','Debit','Credit','Check'],[X.head,X.head,X.headR,X.headR,X.headC]);r++;const p0=r;
  C.CHART.concat('Income Summary').filter(a=>!C.TEMP.test(a)).forEach(a=>{const v=F.post[a]||0,[d,c]=side(v),k=key('6 Post-closing',a,d,c);cl.put(2,r,a);cl.input(3,r,d);cl.input(4,r,c);
   cl.check(5,r,v?verdict('COUNT(C'+r+':D'+r+')>0',near('C'+r+'-D'+r,A('C',k)+'-'+A('D',k))):'IF(ROUND(C'+r+'-D'+r+',2)=0,"","'+NOT+'")');r++;});
  cl.put(2,r,'Total',X.totalText);[3,4].forEach(c=>cl.put(c,r,0,X.total,'SUM('+col(c)+p0+':'+col(c)+(r-1)+')'));

  /* progress: how many checks can say Right (a line whose answer is zero shows nothing) */
  const can=(s,c)=>s.status.filter(a=>a.startsWith(c)&&s.cells.get(a).f.includes('"'+RIGHT+'"')).length;
  [[jr,'E','Journal entries'],[tb,'H','Trial balance'],[tb,'D','Customers and suppliers'],[aj,'E','Adjusting entries'],[ws,'L','Worksheet'],[st,'C','Financial statements'],[cl,'E','Closing entries and post-closing trial balance']].forEach(([s,c,t],i)=>{
   const n=can(s,c),w=steps+1+i;pr.row(w,[s.name[0],t]);pr.put(3,w,'0 of '+n,X.text,"COUNTIF('"+s.name+"'!"+c+':'+c+',"'+RIGHT+'")&" of '+n+'"');});
  out.push(ans);out.names=ACC.length;return out;
 }
 function sheetXML(s){
  const rows=new Map();[...s.cells.values()].sort((a,b)=>a.r-b.r||a.c-b.c).forEach(x=>{if(!rows.has(x.r))rows.set(x.r,[]);rows.get(x.r).push(x);});
  const cell=x=>{const a='<c r="'+col(x.c)+x.r+'" s="'+x.s+'"',str=typeof x.v==='string';
   if(x.f)return a+(str?' t="str"':'')+'><f>'+esc(x.f)+'</f><v>'+esc(x.v)+'</v></c>';
   if(x.v==null||x.v==='')return a+'/>';return str?a+' t="inlineStr"><is><t xml:space="preserve">'+esc(x.v)+'</t></is></c>':a+'><v>'+x.v+'</v></c>';};
  const first=s.status[0];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"'+(s.name==='Problem'?' tabSelected="1"':'')+'>'
   +(s.freeze?'<pane ySplit="'+s.freeze+'" topLeftCell="A'+(s.freeze+1)+'" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/>'
   +'<cols>'+s.widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'
   +[...rows].map(([r,l])=>'<row r="'+r+'"'+(s.heights[r]?' ht="'+s.heights[r]+'" customHeight="1"':'')+'>'+l.map(cell).join('')+'</row>').join('')+'</sheetData>'
   +(s.merge.length?'<mergeCells count="'+s.merge.length+'">'+s.merge.map(m=>'<mergeCell ref="'+m+'"/>').join('')+'</mergeCells>':'')
   +(first?'<conditionalFormatting sqref="'+s.status.join(' ')+'">'+[RIGHT,NOT,DIFF].map((t,i)=>'<cfRule type="cellIs" dxfId="'+i+'" priority="'+(i+1)+'" operator="equal"><formula>"'+t+'"</formula></cfRule>').join('')+'</conditionalFormatting>':'')
   +(s.lists.length?'<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Account" error="Pick the account from the list." sqref="'+s.lists.join(' ')+'"><formula1>Accounts</formula1></dataValidation></dataValidations>':'')
   +'<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="'+(s.widths.length>6?'landscape':'portrait')+'" fitToWidth="1" fitToHeight="0"/></worksheet>';
 }
 function files(p){
  const S=sheets(p),NS='http://schemas.openxmlformats.org/',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',CT='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return [
   ['[Content_Types].xml',H+'<Types xmlns="'+NS+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+CT+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+CT+'styles+xml"/>'+S.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+CT+'worksheet+xml"/>').join('')+'</Types>'],
   ['_rels/.rels',H+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+NS+'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
   ['xl/workbook.xml',H+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+NS+'officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+S.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'"'+(s.hidden?' state="hidden"':'')+' r:id="rId'+(i+1)+'"/>').join('')+'</sheets><definedNames><definedName name="Accounts">Answers!$F$2:$F$'+(S.names+1)+'</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
   ['xl/_rels/workbook.xml.rels',H+'<Relationships xmlns="'+NS+'package/2006/relationships">'+S.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+NS+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(S.length+1)+'" Type="'+NS+'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
   ['xl/styles.xml',STYLES],...S.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXML(s)])];
 }
 const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0;});
 function crc32(b){let c=0xFFFFFFFF;for(const x of b)c=CRC[(c^x)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
 /* zip, stored (no compression): local headers + data, then the central directory */
 function zip(list){
  const te=new TextEncoder(),parts=[],dir=[];let at=0;
  const rec=(sig,fields)=>{const u=new Uint8Array(4+fields.reduce((n,f)=>n+f[1],0)),d=new DataView(u.buffer);d.setUint32(0,sig,true);let o=4;for(const [v,n] of fields){n===2?d.setUint16(o,v,true):d.setUint32(o,v,true);o+=n;}return u;};
  for(const [name,text] of list){const n=te.encode(name),b=te.encode(text),same=[[20,2],[0x0800,2],[0,2],[0,2],[0x5C21,2],[crc32(b),4],[b.length,4],[b.length,4],[n.length,2],[0,2]]; // dated 1 Jan 2026
   dir.push(rec(0x02014b50,[[20,2],...same,[0,2],[0,2],[0,2],[0,4],[at,4]]),n);const h=rec(0x04034b50,same);parts.push(h,n,b);at+=h.length+n.length+b.length;}
  const size=dir.reduce((n,x)=>n+x.length,0),all=parts.concat(dir,rec(0x06054b50,[[0,2],[0,2],[list.length,2],[list.length,2],[size,4],[at,4],[0,2]])),out=new Uint8Array(all.reduce((n,x)=>n+x.length,0));
  let o=0;for(const x of all){out.set(x,o);o+=x.length;}return out;
 }
 return {RIGHT,NOT,DIFF,sheets,files,zip,crc32,build:p=>zip(files(p))};
});
