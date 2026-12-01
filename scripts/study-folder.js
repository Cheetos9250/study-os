/* Pages in pages/, study/ and subjects/ start with <base href="../">, so every link, script, picture and data
   file resolves from the site root exactly as before the move (owner, 1 Dec 2026).
   A base would also send an in-page "#part" link to the home page, so those links are handled here. */
(function(){
 'use strict';
 document.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var a=e.target&&e.target.closest?e.target.closest('a[href^="#"]'):null;
  if(!a||(a.target&&a.target!=='_self'))return;
  e.preventDefault();
  location.hash=a.getAttribute('href').slice(1);
 });
})();
