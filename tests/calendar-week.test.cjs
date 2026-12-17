const test=require('node:test'),assert=require('node:assert');
const h=require('fs').readFileSync(require('path').join(__dirname,'..','pages','calendar.html'),'utf8');
test('Calendar has Week and Month views; the week view writes nothing',()=>{
 assert.match(h,/data-view="week"/);assert.match(h,/data-view="month"/);
 const w=h.slice(h.indexOf('function renderWk'),h.indexOf('function render(){'));
 assert.ok(w.length>500);assert.doesNotMatch(w,/setItem|save\(/);
});
