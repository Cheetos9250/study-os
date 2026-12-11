const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const rows={};for(const f of fs.readdirSync(path.join(__dirname,'..','data','acc-questions')).filter(x=>/^c\d+\.json$/.test(x)))for(const l of fs.readFileSync(path.join(__dirname,'..','data','acc-questions',f),'utf8').split('\n')){try{const r=JSON.parse(l.replace(/,\s*$/,''));if(r&&r.id)rows[r.id]=r;}catch{}}
test('13 Dec 2026: three repeats are hidden, the older question of each pair stays',()=>{
 for(const id of ['gd-186','gd-250','gd-237'])assert.strictEqual(rows[id].hide,true,id);
 for(const id of ['ps-179','ps-238','x9-2'])assert.ok(!rows[id].hide,'kept '+id);
});
