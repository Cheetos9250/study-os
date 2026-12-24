"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../scripts/study-formula-calc.js');
test('a hyphen inside a word is not a minus: CPI gives 120, not -8000',()=>{
 const line=require('../data/formulas.json').courses.eco.items.find(i=>i.title==='CPI').formula.split('\n')[0],p=C.parse(line);
 assert.equal(p.vars.length,2);
 assert.equal(C.evaluate(p,{[p.vars[0]]:120,[p.vars[1]]:100}),120);
});
test('a spaced hyphen still subtracts',()=>{const p=C.parse('Profit = Net sales - Total cost');assert.equal(C.evaluate(p,{'Net sales':9,'Total cost':4}),5);});
