const test=require('node:test'),assert=require('node:assert');
const C=require('../scripts/study-formula-calc.js');
const run=(line,v)=>{const p=C.parse(line);return p&&C.evaluate(p,v);};
test('ROA',()=>assert.strictEqual(run('ROA = Net Income ÷ Average Total Assets',{'Net Income':50000,'Average Total Assets':400000}),0.125));
test('brackets and precedence',()=>assert.strictEqual(run('SL = (Asset cost − Residual value) ÷ Useful life',{'Asset cost':1000,'Residual value':200,'Useful life':4}),200));
test('constants',()=>assert.strictEqual(run('Days = (Ending inventory ÷ COGS) × 365',{'Ending inventory':10,'COGS':73}),50));
test('names with hyphen',()=>assert.ok(C.parse('Net profit = Revenue - Costs')));
test('plain text, notes and words are not calculators',()=>{
 assert.strictEqual(C.parse('Improper → mixed: divide numerator by denominator'),null);
 assert.strictEqual(C.parse('Interest = Principal × Rate × Time (เศษส่วนของปี)'),null);
 assert.strictEqual(C.parse('Assets = Liabilities'),null);
});
test('divide by zero gives NaN',()=>assert.ok(Number.isNaN(run('R = A ÷ B',{A:1,B:0}))));
