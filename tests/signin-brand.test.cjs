const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','pages/signin.html'),'utf8');
const script=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
function open(search){
 const els={img:{src:'assets/icon-192.png'},h1:{textContent:'Study OS'}},doc={title:'Sign in — Study OS',getElementById:()=>({}),querySelector:q=>q==='.logo img'?els.img:els.h1};
 vm.runInNewContext(script,{window:{StudyCloud:{signedIn:()=>false}},document:doc,location:{search,hash:'',origin:'',pathname:'/pages/signin.html'},URLSearchParams,sessionStorage:{getItem:()=>null,removeItem(){}},history:{replaceState(){}}});
 return [els.h1.textContent,els.img.src,doc.title];
}
test('sign-in shows Language OS when you come from Language OS',()=>{
 for(const next of ['language-os/?lang=zh','language-os/index.html','vocabloom/'])
  assert.deepEqual(open('?next='+encodeURIComponent(next)),['Language OS','language-os/icon-192.png','Sign in — Language OS'],next);
});
test('sign-in stays Study OS for every other page',()=>{
 for(const search of ['','?next=index.html','?next=study%2Fpractice.html','?next=https%3A%2F%2Fevil.example%2Flanguage-os%2F'])
  assert.equal(open(search)[0],'Study OS',search);
});
