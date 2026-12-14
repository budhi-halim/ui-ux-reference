/** Approved ERP scrollbar behavior, isolated for the reference library.
 * Native scrolling owns wheel, touch, keyboard and thumb dragging. A decorative
 * full-height thumb occupies the reserved rail for idle:'line' owners. Single
 * section dropdowns use idle:'hidden': native auto overflow releases the whole
 * gutter when content fits, while the popup keeps its separately owned width.
 * Rail/ink dimensions come from demo/scrollbars.css and search-controls.css.
 */
export function reservedScrollbarState(clientHeight,scrollHeight,scrollTop=0){
  const visible=Math.max(0,Number(clientHeight)||0),extent=Math.max(visible,Number(scrollHeight)||0);
  return {scrollable:extent>visible+1,visible,extent,position:Math.max(0,Math.min(Number(scrollTop)||0,extent-visible))};
}

// End policy applies to the idle full-height line only. Moving thumbs always
// retain the approved track and thumb padding, independently of this choice.
export function resolveScrollbarEnds(override,preference='flush'){
  return ['inset','flush'].includes(override)?override:preference==='inset'?'inset':'flush';
}
function normalizeEndsOverride(value){
  if(value==null||value==='inherit')return undefined;
  if(!['inset','flush'].includes(value))throw new TypeError('Scrollbar ends must be inset, flush or inherit.');
  return value;
}

export function mountReservedScrollbar(scroller,{host,signal,ends,idle}={}){
  if(!scroller)throw new TypeError('A scroll owner is required.');
  const initialEnds=normalizeEndsOverride(ends);
  if(idle!==undefined&&!(['line','hidden'].includes(idle)))throw new TypeError('Idle scrollbar must be line or hidden.');
  const doc=scroller.ownerDocument||document;
  const documentOwner=scroller===doc.scrollingElement||scroller===doc.documentElement;
  host=host||(documentOwner?doc.body:scroller.parentElement);
  if(!host)throw new TypeError('A containing host is required.');
  const lifetime=new AbortController(),originalPosition=host.style.position;
  const positioned=!documentOwner&&getComputedStyle(host).position==='static';
  if(positioned)host.style.position='relative';
  const hadClass=scroller.classList.contains('rs-scroller');
  scroller.classList.add('rs-scroller');
  const originalEnds=scroller.dataset.scrollbarEnds,originalIdle=scroller.dataset.scrollbarIdle;
  let ownsEnds=false,writtenEnds,ownsIdle=false,writtenIdle;
  const idlePresentation=()=>scroller.dataset.scrollbarIdle==='hidden'?'hidden':'line';
  const effectiveEnds=()=>resolveScrollbarEnds(scroller.dataset.scrollbarEnds,doc.documentElement?.dataset.scrollbarEnds);
  // The document gutter is outside the page's paintable scrollport. Its
  // inactive line is painted by the shared scrollbar track rule instead of a
  // fixed DOM overlay, which would either be clipped or cover page content.
  const thumb=documentOwner?null:doc.createElement('span');
  if(thumb){thumb.className='rs-full-thumb';thumb.setAttribute('aria-hidden','true');host.append(thumb);}
  let disposed=false,frame=0,observedChild=null;
  const measure=()=>{
    frame=0;if(disposed)return;
    const state=reservedScrollbarState(scroller.clientHeight,scroller.scrollHeight,scroller.scrollTop);
    scroller.dataset.scrollable=String(state.scrollable);
    const stateEnds=state.scrollable?'inset':effectiveEnds();
    scroller.dataset.scrollbarStateEnds=stateEnds;
    if(thumb){
      const shown=scroller.getClientRects().length&&state.visible>0;
      const hidden=!shown||state.scrollable||idlePresentation()==='hidden';
      if(thumb.hidden!==hidden)thumb.hidden=hidden;
      if(shown){
        const parent=host.getBoundingClientRect(),rect=scroller.getBoundingClientRect();
        const sx=host.offsetWidth?parent.width/host.offsetWidth:1,sy=host.offsetHeight?parent.height/host.offsetHeight:1;
        const css=getComputedStyle(scroller),rail=parseFloat(css.getPropertyValue('--rs-track'))||12;
        const inset=parseFloat(css.getPropertyValue('--rs-inset'))||3;
        const marginValue=parseFloat(css.getPropertyValue('--rs-margin'));
        const margin=Number.isFinite(marginValue)?Math.max(0,marginValue):2;
        // The selected idle line is flush. A code-only inset override remains
        // available; scrollable owners always keep approved 2px + 3px ends.
        const edge=stateEnds==='flush'?0:margin+inset;
        const localLeft=(rect.left-parent.left)/sx-host.clientLeft+host.scrollLeft;
        const localTop=(rect.top-parent.top)/sy-host.clientTop+host.scrollTop;
        const rtl=css.direction==='rtl';
        // Line-mode owners reserve the native rail even when idle. Hidden-mode
        // owners use auto overflow and have no gutter while fitting; this
        // decorative fallback stays hidden for them. Native scrolling owns input.
        thumb.style.left=(localLeft+(rtl?inset:scroller.offsetWidth-rail+inset))+'px';
        thumb.style.top=(localTop+scroller.clientTop+edge)+'px';
        thumb.style.width=Math.max(0,rail-inset*2)+'px';
        thumb.style.height=Math.max(0,scroller.clientHeight-edge*2)+'px';
        thumb.style.backgroundColor=css.getPropertyValue('--rs-thumb').trim()||'#707070';
      }
    }
    const child=documentOwner?doc.body:scroller.firstElementChild;
    if(child!==observedChild){if(observedChild)resize.unobserve(observedChild);observedChild=child;if(child)resize.observe(child);}
  };
  const refresh=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(measure);};
  const resize=new ResizeObserver(refresh);resize.observe(scroller);resize.observe(host);
  const content=new MutationObserver(refresh);content.observe(documentOwner?doc.body:scroller,{subtree:true,childList:true,characterData:true});
  const modes=new MutationObserver(refresh);
  modes.observe(scroller,{attributes:true,attributeFilter:['data-scrollbar-ends','data-scrollbar-idle']});
  if(doc.documentElement&&doc.documentElement!==scroller)modes.observe(doc.documentElement,{attributes:true,attributeFilter:['data-scrollbar-ends']});
  (documentOwner?doc:scroller).addEventListener('scroll',refresh,{passive:true,signal:lifetime.signal});
  window.addEventListener('referencepreferenceschange',refresh,{signal:lifetime.signal});
  window.addEventListener('resize',refresh,{signal:lifetime.signal});
  doc.fonts?.ready.then(refresh);
  const setEnds=value=>{
    if(disposed)return effectiveEnds();
    writtenEnds=normalizeEndsOverride(value);ownsEnds=true;
    if(writtenEnds===undefined)delete scroller.dataset.scrollbarEnds;else scroller.dataset.scrollbarEnds=writtenEnds;
    refresh();return effectiveEnds();
  };
  const setIdle=value=>{
    if(!['line','hidden'].includes(value))throw new TypeError('Idle scrollbar must be line or hidden.');
    if(disposed)return idlePresentation();
    writtenIdle=value;ownsIdle=true;scroller.dataset.scrollbarIdle=value;refresh();return value;
  };
  const dispose=()=>{if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);signal?.removeEventListener('abort',dispose);lifetime.abort();resize.disconnect();content.disconnect();modes.disconnect();thumb?.remove();if(!hadClass)scroller.classList.remove('rs-scroller');delete scroller.dataset.scrollable;delete scroller.dataset.scrollbarStateEnds;if(ownsEnds&&scroller.dataset.scrollbarEnds===writtenEnds){if(originalEnds===undefined)delete scroller.dataset.scrollbarEnds;else scroller.dataset.scrollbarEnds=originalEnds;}if(ownsIdle&&scroller.dataset.scrollbarIdle===writtenIdle){if(originalIdle===undefined)delete scroller.dataset.scrollbarIdle;else scroller.dataset.scrollbarIdle=originalIdle;}if(positioned&&host.style.position==='relative')host.style.position=originalPosition;};
  signal?.addEventListener('abort',dispose,{once:true});
  if(signal?.aborted)dispose();else{if(ends!==undefined)setEnds(initialEnds);if(idle!==undefined)setIdle(idle);refresh();}
  return {refresh,setEnds,setIdle,get ends(){return effectiveEnds();},get idle(){return idlePresentation();},dispose};
}
