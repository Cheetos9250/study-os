const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
/* the flashcard page of Language OS, run without a browser: only its HTML functions are used */
function cards(){
 const js=read('language-os/study-integration.js').replace(/\nuInstall\(\);\s*$/,'\n')+'\nthis.api={USTATE,uTabsHTML,uCardHTML,uCountHTML,uFrom,uBack};';
 const c={console,localStorage:{getItem:()=>null,setItem(){}},document:{addEventListener(){}},h:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
 vm.runInNewContext(js,c);return c.api;
}
const deck=(key,quiz=[],sum=[])=>({key,markKey:key+'-v1',cats:[['a','Lesson 1']],cards:[['a','front','**back** | adj | Example: x','Lesson 1','m1']],quiz,sum});

test('the rating buttons come right after the card, with nothing in between',()=>{
 const A=cards();A.USTATE.flip=true;
 const html=A.uCardHTML(deck('zh'));
 const card=html.indexOf('class="u-face"'),rate=html.indexOf('class="u-rate"'),rest=html.slice(rate);
 assert.ok(card>=0&&rate>card);
 assert.match(html.slice(card,rate),/<\/button><\/div><div $/);
 assert.equal((rest.match(/data-action="u-rate"/g)||[]).length,4);
 for(const later of ['u-meta','u-foot','data-action="u-mode"','data-action="u-limit"'])assert.ok(html.indexOf(later)>rate,later);
 A.USTATE.flip=false;assert.doesNotMatch(A.uCardHTML(deck('zh')),/u-rate/);
 // what the other scripts add goes below the ratings, never between them and the card
 for(const f of ['wordnest-plus.js','wordnest-zh-dict.js'])assert.match(read('language-os/'+f),/querySelector\('\.u-rate'\)\.insertAdjacentHTML\('afterend'/,f);
 assert.doesNotMatch(read('language-os/wordnest-plus.js')+read('language-os/wordnest-zh-dict.js'),/flip\.insertAdjacentHTML/);
});

test('a tab without quizzes or summaries is not shown; with them it is',()=>{
 const A=cards();
 assert.equal(A.uTabsHTML(deck('zh')),'');
 const full=A.uTabsHTML(deck('acc',[['a','Q',['x','y'],0,'']],[{cat:'a',h:'S',rows:[]}]));
 assert.match(full,/Quizzes \(1\)/);assert.match(full,/Summaries \(1\)/);
});

test('the source line: a web address shows as its site, a repeated chapter name once',()=>{
 const A=cards();
 assert.equal(A.uFrom('News','https://www.example.com/issues/latest (Art, 2026-11-08)'),'News · example.com (Art, 2026-11-08)');
 assert.equal(A.uFrom('Lesson 1','Lesson 1'),'Lesson 1');assert.equal(A.uFrom('Lesson 1',''),'Lesson 1');
 assert.equal(A.uBack('meaning | adj | Example: x'),'meaning\nadj\nExample: x');
});

test('Learn lists only topics that have words; Words has one frame in both languages',()=>{
 const html=read('language-os/index.html'),topics=new Function('CATEGORIES','allWords',html.match(/function topics\(\)\{.*\}/)[0]+'return topics();');
 assert.deepEqual(topics([{id:'a'},{id:'b'}],()=>[{category:'a'}]),[{id:'a',words:1}]);
 assert.deepEqual(topics([{id:'a'}],()=>[{category:'personal'}]),[{id:'personal',name:'My words',words:1}]);
 assert.equal((html.match(/topics\(\)\.(reverse\(\)\.)?map/g)||[]).length,2);assert.match(read('language-os/wordnest-path.js'),/topics\(\)/);
 assert.match(html,/function libraryHTML\(\)\{return heading\('Words',''/);
 assert.match(read('language-os/wordnest-zh-dict.js'),/heading\('Words',''\)/);
 // one main button per screen: adding a word is a quiet button
 assert.doesNotMatch(html,/btn-primary" data-action="open-add"/);assert.doesNotMatch(read('language-os/wordnest-dict.js'),/btn-primary" data-action="dict-add"/);
});

test('Chinese Learn has one list for chapters and topics',()=>{
 const js=read('language-os/wordnest-zh-games.js');
 assert.match(js,/id="zgCat"/);assert.match(js,/optgroup label="Chapters"/);assert.match(js,/optgroup label="Topics"/);
 assert.match(js,/e\.target\.id==='zgCat'\)\{G\.cat=e\.target\.value;paint\(\)/);
 assert.doesNotMatch(js,/data-action="zg-cat"/);
});
