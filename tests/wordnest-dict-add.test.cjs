const test=require('node:test'),assert=require('node:assert');
const {firstExample,newWord}=require('../language-os/wordnest-dict.js');

test('firstExample picks the first example and respects the form limit',()=>{
 assert.equal(firstExample({meanings:[{defs:[{text:'a',example:''}]},{defs:[{text:'b',example:'Use it.'}]}]}),'Use it.');
 assert.equal(firstExample({meanings:[{defs:[{text:'a',example:'x'.repeat(300)}]}]}).length,220);
 assert.equal(firstExample(null),'');
});

test('newWord offers only English words that are not in the list',()=>{
 const words=[{en:'Revenue'}];
 assert.equal(newWord(' Sustainable ',words),'sustainable');
 assert.equal(newWord('revenue',words),'');
 assert.equal(newWord('รายได้',words),'');
 assert.equal(newWord('a',words),'');
});
