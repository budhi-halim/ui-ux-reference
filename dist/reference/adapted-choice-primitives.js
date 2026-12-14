/** ERP semantics around shared CommonFilter option/indicator geometry.
 * Theme roles, fluid width/wrapped labels and mixed checkbox state are explicit
 * browser adaptations; source layers and on/off animation tracks remain shared. */
import {filterOptionLayers,filterIndicatorLayers,paintFilterOption,FILTER_OPTION_EASE} from './precision-filter-option.js';
import {resolveVectorAsset} from './vector-registry.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const masks={asMasks:true,resolve:resolveVectorAsset};
const minus=()=>resolveVectorAsset(new URL('./precision-controls-assets/quantity-minus.png',import.meta.url).href);
export function sourceOptionMarkup(label,{checked=false,kind='checkbox',attributes=''}={}){
 return `<button type="button" class="a-source-option" role="${kind==='radio'?'radio':'checkbox'}" aria-checked="${!!checked}" data-source-option ${attributes}>${filterOptionLayers(label,masks)}</button>`;
}
export function sourceCheckboxMarkup({label='',name='',checked=false,compact=false,attributes=''}={}){
 return `<label class="a-source-check${compact?' a-source-check-compact':''}"><input type="checkbox" ${name?`name="${esc(name)}"`:''} ${checked?'checked':''} ${attributes}><span class="a-source-check-art" aria-hidden="true">${filterIndicatorLayers(masks)}<i class="a-source-mixed" style="--source-choice-sprite:url('${esc(minus())}')"></i></span>${label?`<span class="a-source-check-label">${esc(label)}</span>`:''}</label>`;
}
const reduced=()=>document.documentElement.dataset.motion?document.documentElement.dataset.motion==='reduced':matchMedia('(prefers-reduced-motion: reduce)').matches;
export function installAdaptedChoicePrimitives(host,{signal}={}){
 const events=new AbortController(),previous=new WeakMap(),animations=new Set();let disposed=false;
 const on=(node,event,fn,options={})=>node.addEventListener(event,fn,{...options,signal:events.signal});
 const run=(node,frames,duration,delay=0,easing=FILTER_OPTION_EASE.smooth)=>{
  if(!node||reduced())return null;const a=node.animate(frames,{duration,delay,easing,fill:'both'});animations.add(a);
  a.finished.then(()=>{animations.delete(a);a.cancel();},()=>animations.delete(a));return a;
 };
 const refresh=(animate=true)=>{
  if(disposed)return;
  for(const button of host.querySelectorAll('[data-source-option]')){
   const checked=button.getAttribute('aria-checked')==='true',prior=previous.get(button);previous.set(button,checked);
   if(prior!==checked||!animate)paintFilterOption(button,checked,{animate:animate&&prior!==undefined,reduced:reduced(),run,syncAria:false,colors:{normal:'var(--choice-normal-ink)',selected:'var(--choice-selected-ink)'}});
  }
  for(const input of host.querySelectorAll('.a-source-check input[type="checkbox"]')){
   const current=input.indeterminate?'mixed':input.checked?'checked':'unchecked',prior=previous.get(input),owner=input.closest('.a-source-check');previous.set(input,current);
   if(prior!==current||!animate){
    paintFilterOption(owner,current==='checked',{animate:animate&&prior!==undefined,reduced:reduced(),run,syncAria:false});
    const mixed=owner.querySelector('.a-source-mixed');mixed.getAnimations().forEach(a=>a.cancel());
    if(animate&&prior!==undefined&&current!==prior)run(mixed,[{opacity:prior==='mixed'?1:0},{opacity:current==='mixed'?1:0}],current==='mixed'?100.00000149011612:83.3333358168602,current==='mixed'?66.66667014360428:0);
   }
  }
  for(const group of host.querySelectorAll('[role="radiogroup"]')){
   const radios=[...group.querySelectorAll('[data-source-option][role="radio"]')].filter(n=>!n.disabled),active=radios.find(n=>n.getAttribute('aria-checked')==='true')||radios[0];
   radios.forEach(n=>n.tabIndex=n===active?0:-1);
  }
 };
 on(host,'change',()=>refresh());
 on(host,'keydown',event=>{
  const button=event.target.closest('[data-source-option][role="radio"]'),group=button?.closest('[role="radiogroup"]');
  if(!group||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  const radios=[...group.querySelectorAll('[data-source-option][role="radio"]')].filter(n=>!n.disabled),index=radios.indexOf(button);
  const next=event.key==='Home'?0:event.key==='End'?radios.length-1:(index+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1)+radios.length)%radios.length;
  event.preventDefault();radios[next]?.focus({preventScroll:true});radios[next]?.click();
 });
 const observer=new MutationObserver(()=>refresh());observer.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-checked','disabled']});
 on(document,'referencepreferenceschange',()=>{animations.forEach(a=>a.cancel());animations.clear();refresh(false);});
 const dispose=()=>{if(disposed)return;disposed=true;events.abort();observer.disconnect();animations.forEach(a=>a.cancel());animations.clear();signal?.removeEventListener('abort',dispose);};
 if(signal?.aborted){dispose();return{refresh,dispose};}signal?.addEventListener('abort',dispose,{once:true});refresh(false);return{refresh,dispose};
}
