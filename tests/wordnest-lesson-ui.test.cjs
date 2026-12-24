const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('a choice is graded only when Check is pressed, and recorded once',()=>{
 const s=read('language-os/wordnest-zh-games.js');
 const pick=s.slice(s.indexOf("if(a==='zg-pick')"),s.indexOf("if(a==='zg-check')"));
 const check=s.slice(s.indexOf("if(a==='zg-check')"),s.indexOf("if(a==='zg-next')"));
 assert.doesNotMatch(pick,/record\(/);
 assert.equal((check.match(/record\(/g)||[]).length,1);
 assert.match(check,/G\.answer!==null\|\|G\.sel===null/);
});

test('the lesson look is loaded last and only touches lessons and games',()=>{
 assert.match(read('language-os/index.html'),/wordnest-bento\.css\?v=\d+">\s*<link rel="stylesheet" href="\.\/wordnest-duo\.css\?v=\d+"/);
 const css=read('language-os/wordnest-duo.css');
 for(const line of css.split('\n').filter(l=>/^body[ .:]/.test(l)))assert.match(line,/wn-zh|zg-/,line);
});
