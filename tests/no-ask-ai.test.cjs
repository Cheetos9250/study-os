const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
test('Ask AI entry points are hidden (owner does not use the tutor)',()=>{
 assert.match(fs.readFileSync('assets/study-bento.css','utf8'),/a\[href\^="tutor\.html"\],a\[href\*="\/tutor\.html"\],#jdAsk,\.aib\{display:none!important\}/);
 assert.match(fs.readFileSync('vocabloom/index.html','utf8'),/\[data-action="ai-word"\],\[data-action="ai-quiz"\],\.wn-ai-opt\{display:none!important\}/);});
