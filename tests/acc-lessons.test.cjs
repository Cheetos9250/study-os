/* Foundations of Accounting: full lessons for chapters 1-9, written from the lecturer's slides in our own words and numbers (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),T=require('../scripts/study-today.js'),K=require('./lesson-checks.cjs');
const D=T.parseCourseData(read('data/courses/acc.js')),L=D.sum.filter(s=>s.lesson),of=c=>JSON.stringify(L.filter(s=>s.cat===c));
test('every chapter opens with its lessons, then the recap tables',()=>{
 assert.equal(D.cats.length,9);
 for(const [c] of D.cats){const all=D.sum.filter(s=>s.cat===c),n=all.filter(s=>s.lesson).length;
  assert.ok(n>=5,c+' '+n);assert.ok(all.slice(0,n).every(s=>s.lesson)&&all.length>n,c+' order');}
 for(const s of L){assert.ok(s.cards.length&&s.ex.length,s.h);for(const c of s.cards)for(const [k,v] of c.items){assert.ok(['p','li','f','note'].includes(k),s.h);assert.ok(v);}
  for(const t of s.tables||[])for(const r of t.rows)assert.equal(r.length,t.head.length,s.h+' '+t.t);}
});
test('entries balance, written sums are right, marks are paired',()=>{assert.ok(K.entries(L)>=100);assert.ok(K.sums(L)>=190);K.marks(D.sum);});
test('every topic of the slides is taught in its chapter',()=>{
 const topics={c1:['External users','Taxation','Full disclosure','Going concern','Sole proprietorship','Faithful representation','Verifiability','Cost constraint','Statement of changes in equity','ROA','Financing'],
  c2:['Source documents','Chart of accounts','Normal balance','Compound entry','Balance column','Trial balance','Debt ratio'],
  c3:['Cash basis','Accumulated Depreciation','Unearned revenues','Accrued interest','ถ้าลืมปรับปรุง','Profit margin','Appendix 3A'],
  c4:['Work sheet','Income Summary','Post-closing','Intangible assets','Current ratio','Reversing entries'],
  c5:['Operating cycle','Trade discount','Debit memorandum','FOB destination','Sales Returns and Allowances','Shrinkage','Acid-test','Gross margin ratio','Transportation-In','Appendix 5B'],
  c6:['Consignment','Physical count','Specific identification','FIFO','Weighted average','Consistency','Lower of cost and NRV','Inventory turnover','Retail inventory method','Gross profit method','LIFO'],
  c7:['Compatibility','ERP','Batch','Controlling account','Schedule of accounts receivable','Sales tax','Crossfoot','Cash payments journal','Segment return on assets','Days’ payable outstanding','Appendix 7A'],
  c8:['bond key employees','Human error','Cash equivalents','Cash Over and Short','Voucher system','Petty Cash','Outstanding check','NSF','Days’ sales uncollected','Discounts Lost'],
  c9:['Credit Card Expense','Installment','Direct write-off','Realizable value','Aging','Individual','Maturity value','Dishonored','Interest Receivable','Factor','Pledging','Accounts receivable turnover']};
 for(const c in topics)for(const t of topics[c])assert.ok(of(c).includes(t),c+' '+t);
});
test('IFRS edition: statement names as on the slides, no names or text from the slides',()=>{
 assert.match(of('c1'),/Statement of financial position/);assert.match(of('c6'),/LIFO ไม่อนุญาตใน IFRS/);
 assert.doesNotMatch(JSON.stringify(L),/FastForward|Z-Mart|Trekking|TechCom|Musicland|VideoBuster|McGraw/i);
});
test('cards and questions of the finished course are untouched',()=>{assert.equal(D.cards.length,240);assert.equal(D.quiz.length,260);assert.match(read('subjects/acc.html'),/courses\/acc\.js\?v=2"/);});
