const test=require('node:test'),assert=require('node:assert/strict');
const {rows}=require('../data/cards.json');
test('rebound keeps its verb and noun cards, each with its own id (#40)',()=>{
 const r=rows.filter(x=>x.Front==='rebound');
 assert.deepEqual(r.map(x=>x.Back.split(' | ')[1]).sort(),['n','v']);
 assert.equal(new Set(r.map(x=>x.page_id)).size,2);
});
