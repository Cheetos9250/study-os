/* Foundation Mathematics for Business: full lessons for all nineteen chapters (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),T=require('../scripts/study-today.js'),K=require('./lesson-checks.cjs');
const D=T.parseCourseData(read('data/courses/bmath.js')),L=D.sum.filter(s=>s.lesson),of=c=>JSON.stringify(L.filter(s=>s.cat===c));
const topics={c1:['Power set','De Morgan','Proper subset','n(A ∪ B ∪ C)'],c3:['Discriminant','Remainder theorem','Synthetic division','Absolute value','Conjugate'],
 c4:['Domain','Depreciation','Vertex','Break-even','Market equilibrium','Piecewise','Composite','Inverse'],c5:['log(MN)','Exponential','Learning curve','Asymptote'],
 c8:['Transpose','Identity','Determinant','Singular','Cramer','Augmented matrix'],c9:['Common difference','Common ratio','อนันต์','Telescoping','Converge'],
 c10:['Simple interest','Compound interest','Equation of value','Effective annual rate','Sinking fund','Amortization schedule','Annuity due','Deferred annuity','Perpetuity','Flat rate'],
 c17:['0/0','Horizontal asymptote','Continuity','Intermediate Value Theorem','Removable'],c18:['Tangent line','Product rule','Chain rule','Implicit','Inflection','Optimization','MR = MC','Elasticity'],
 c2:['Contrapositive','Tautology','Modus tollens','Disjunctive syllogism','∀x','นิเสธ'],c6:['เรเดียน','Unit circle','มุมสองเท่า','Law of sines','Law of cosines','arcsin','Amplitude','Period'],c7:['Conjugate','Modulus','Polar','De Moivre','รากที่ n','สังยุค'],
 c11:['ความชัน','ตั้งฉาก','Circle','เส้นสัมผัส','Parabola','ไดเรกทริกซ์','Ellipse','Hyperbola','Asymptote'],c12:['หนึ่งหน่วย','Dot product','Cross product','Parallelepiped','ขนาน'],
 c13:['กฎการคูณ','Permutation','Combination','วงกลม','ติดกัน','Binomial theorem'],c14:['Sample space','Complement','Union','Mutually exclusive','อย่างน้อยหนึ่ง'],
 c15:['Mean','Median','Mode','Percentile','Variance','IQR','Outlier','Coefficient of variation'],c16:['Random variable','Expected value','Binomial distribution','z-score','Normal distribution','Percentile'],
 c19:['+ C','Definite integral','พื้นที่','ความเร็ว','Marginal','ต้นทุนคงที่']};
test('every chapter opens with lessons, then the recap',()=>{
 assert.equal(D.sum.length-L.length,25); /* 19 topics (22 recap rows) + 3 midterm chapters */
 for(const [c] of D.cats){const all=D.sum.filter(s=>s.cat===c),n=all.filter(s=>s.lesson).length;
  assert.ok(n>=4,c+' '+n);assert.ok(all.slice(0,n).every(s=>s.lesson)&&all.length>n,c+' order');}
 for(const s of L){assert.ok(s.cards.length&&s.ex.length,s.h);for(const c of s.cards)for(const [k,v] of c.items){assert.ok(['p','li','f','note'].includes(k),s.h);assert.ok(v);}
  for(const t of s.tables||[])for(const r of t.rows)assert.equal(r.length,t.head.length,s.h+' '+t.t);}
});
test('every topic is taught in its chapter',()=>{for(const c in topics)for(const t of topics[c])assert.ok(of(c).includes(t),c+' '+t);});
test('written sums are right, marks are paired, every matrix is drawn as a grid',()=>{
 assert.ok(K.sums(L)>=180);K.marks(D.sum);let n=0;
 for(const t of K.text({cards:L.flatMap(s=>s.cards),ex:L.flatMap(s=>s.ex)}))for(const m of t.match(/\[\[.*?\]\]/g)||[]){const r=m.slice(2,-2).split('], [').map(x=>x.split(', ').length);assert.ok(r.every(x=>x===r[0]),m);n++;}
 assert.ok(n>=25,String(n));
});
test('lesson cards use the site card colour and readable text',()=>{
 const css=read('assets/study-course-layout.css');assert.match(css,/\.sum-card\{background:var\(--panel/);assert.match(css,/\.sum-k\{[^}]*color:var\(--ink/);assert.doesNotMatch(css,/\.sum-note\{[^}]*opacity/);
});
