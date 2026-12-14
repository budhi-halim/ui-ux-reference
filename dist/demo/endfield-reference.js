/* Navigation integration only. The reference is a separate document with
   in-memory fixtures; neither side exchanges ERP state or notifications. */
(function(){
 'use strict';
 const frame=document.getElementById('endfield-reference-frame');
 if(!frame)return;
 function sync(){
  const active=window.TerminalRouter?.current==='/endfield';
  if(active&&!frame.getAttribute('src'))frame.src=frame.dataset.src;
  frame.inert=!active;
  frame.contentWindow?.postMessage({type:'endfield-reference:active',active},location.origin);
 }
 window.addEventListener('terminal:route',sync);
 frame.addEventListener('load',sync);
 sync();
})();
