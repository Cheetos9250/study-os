const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'pages/signin.html'),'utf8');
const script=html.match(/<script>(\/\* Add to Home Screen[\s\S]*?)<\/script>/)[1];
/* the head tags "Add to Home Screen" reads */
function installs(search,hash=''){
 const els={},added=[];
 vm.runInNewContext(script,{document:{querySelector:q=>els[q]=els[q]||{},createElement:()=>({}),head:{appendChild:e=>added.push({...e})}},location:{search,hash},URLSearchParams});
 assert.equal(added.length,1);assert.equal(added[0].rel,'manifest');
 return {name:JSON.parse(fs.readFileSync(path.join(root,added[0].href),'utf8')).name,els};
}
test('no manifest link in the HTML: iPad would read it before the script can choose the app',()=>{
 assert.doesNotMatch(html,/<link[^>]*rel="manifest"/);
 assert.ok(html.indexOf('Add to Home Screen')<html.indexOf('</head>'));
});
test('Add to Home Screen on the sign-in page installs the app you came from',()=>{
 for(const a of [['?next=language-os%2Findex.html'],['?next=vocabloom%2F'],['','#id_token=x&state=language-os%2F%3Flang%3Dzh']]){
  const l=installs(...a);assert.equal(l.name,'Language OS',a.join());
  assert.equal(l.els['meta[name="apple-mobile-web-app-title"]'].content,'Language OS');
  assert.match(l.els['link[rel="apple-touch-icon"]'].href,/^language-os\//);
  for(const e of Object.values(l.els))if(e.href)assert.ok(fs.existsSync(path.join(root,e.href)),e.href);
 }
 for(const a of [[''],['?next=index.html'],['?next=https%3A%2F%2Fevil.example%2Flanguage-os%2F'],['','#error=x&state=index.html']]){
  const s=installs(...a);assert.equal(s.name,'Study OS',a.join());assert.deepEqual(s.els,{});
 }
});
