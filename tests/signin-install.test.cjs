const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'pages/signin.html'),'utf8');
const script=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
/* the head tags "Add to Home Screen" reads, after the page script ran */
function installs(search){
 const els={},doc={title:'',getElementById:()=>({}),querySelector:q=>els[q]=els[q]||{}};
 vm.runInNewContext(script,{window:{StudyCloud:{signedIn:()=>false}},document:doc,location:{search,hash:'',origin:'',pathname:'/pages/signin.html'},URLSearchParams,sessionStorage:{getItem:()=>null,removeItem(){}},history:{replaceState(){}}});
 return {icon:els['link[rel="apple-touch-icon"]'],manifest:els['link[rel="manifest"]'],name:els['meta[name="apple-mobile-web-app-title"]'],els};
}
test('Add to Home Screen on the sign-in page installs the app you came from',()=>{
 const l=installs('?next=language-os%2Findex.html');
 assert.equal(l.name.content,'Language OS');
 for(const [q,e] of Object.entries(l.els))if(e.href)assert.ok(fs.existsSync(path.join(root,e.href)),e.href);
 assert.equal(JSON.parse(fs.readFileSync(path.join(root,l.manifest.href),'utf8')).name,'Language OS');
 assert.match(l.icon.href,/^language-os\//);
 const s=installs('?next=index.html');
 assert.equal(s.icon,undefined);assert.equal(s.manifest,undefined);
});
