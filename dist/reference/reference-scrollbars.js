/** Browser-only scroll owners used by every reference tab.
 * Source-native ScrollRects have their own sprites, masks and input bindings;
 * they are intentionally not selected here. Reuse the approved ERP rail rather
 * than styling all descendants of a native scene.
 */
import {mountReservedScrollbar} from './reserved-scrollbar.js';

const VERTICAL_SURFACES=[
  '.precision-viewport', '.pf-viewport', '.precision-world-properties',
  '.precision-type-scale', '.ps-content', '.ef-icon-copy-fallback',
  '.adapted-stage textarea', '.a-source-confirmation', '.precision-confirm-overlay'
].join(',');
const HORIZONTAL_SURFACES='.reference-tabs';

export function installReferenceScrollbars(doc=document){
  const lifetime=new AbortController(),rails=new Map(),painted=new Set();
  const media=window.matchMedia('(min-width:721px)');
  const documentRail=mountReservedScrollbar(doc.scrollingElement||doc.documentElement,{signal:lifetime.signal});
  let frame=0,disposed=false;

  function sync(){
    frame=0;if(disposed)return;
    const selector=VERTICAL_SURFACES+','+(media.matches?'.family-browser':'.family-list');
    const wanted=new Set(doc.querySelectorAll(selector));
    for(const [node,rail] of rails){
      if(!wanted.has(node)){rail.dispose();rails.delete(node);}
    }
    for(const node of wanted){
      // Tables, dropdowns and icon comparisons already mount their own owner.
      // A later registry scan must not mount a second rail on the same element.
      if(!rails.has(node)&&!node.classList.contains('rs-scroller'))rails.set(node,mountReservedScrollbar(node,{signal:lifetime.signal}));
    }
    for(const node of [...painted]){
      if(!node.isConnected){node.classList.remove('rs-scroll-surface');painted.delete(node);}
    }
    for(const node of doc.querySelectorAll(HORIZONTAL_SURFACES)){
      if(!node.classList.contains('rs-scroll-surface')){node.classList.add('rs-scroll-surface');painted.add(node);}
    }
    documentRail.refresh();rails.forEach(rail=>rail.refresh());
  }
  const refresh=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(sync);};
  const content=new MutationObserver(refresh);
  // Structure determines ownership. ResizeObserver on each owner handles
  // visibility and size, while details/dialog toggles are handled below.
  // Observing every class/hidden mutation in animated native scenes would
  // unnecessarily rescan the document on their animation state changes.
  content.observe(doc.body,{subtree:true,childList:true});
  media.addEventListener('change',refresh,{signal:lifetime.signal});
  doc.addEventListener('toggle',refresh,{capture:true,signal:lifetime.signal});
  doc.addEventListener('load',refresh,{capture:true,signal:lifetime.signal});
  window.addEventListener('scroll',refresh,{passive:true,signal:lifetime.signal});
  window.addEventListener('referencepreferenceschange',refresh,{signal:lifetime.signal});
  sync();
  const dispose=()=>{
    if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);
    content.disconnect();lifetime.abort();documentRail.dispose();
    rails.forEach(rail=>rail.dispose());rails.clear();
    painted.forEach(node=>node.classList.remove('rs-scroll-surface'));painted.clear();
  };
  return{refresh,dispose};
}
