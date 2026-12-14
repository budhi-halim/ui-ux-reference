/** One gallery, one indicator API, and the shared source-toggle/motion owners. */
import {LOADING_VARIANTS,LOADING_WAIT_TYPES,loadingVariantsForWait,mountLoadingIndicator} from './loading-indicators.js';
import {sourceToggleMarkup,mountSourceToggle} from './source-toggle.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const STUDIO_VARIANTS=LOADING_VARIANTS;
const variant=id=>STUDIO_VARIANTS.find(item=>item.id===id)||STUDIO_VARIANTS[0];
export const loadingOptionsForWait=loadingVariantsForWait;
export function revealLoadingPreview(feature,{settings,motion='normal'}={}){
 const win=feature.ownerDocument.defaultView,style=settings?win.getComputedStyle(settings):null;
 const sticky=style&&(style.position==='sticky'||style.position==='fixed');
 const inset=sticky?Math.max(0,parseFloat(style.top)||0)+settings.getBoundingClientRect().height:0;
 feature.style.scrollMarginBlockStart=`${Math.ceil(inset)}px`;
 feature.scrollIntoView({block:'start',inline:'nearest',behavior:motion==='reduced'?'instant':'smooth'});
}
export function mountLoadingStudio(host,{preferences=()=>({}),onSelect=()=>{},initial='open-circuit'}={}){
 const doc=host.ownerDocument,win=doc.defaultView,events=new AbortController();
 let selected=variant(initial),active=true,paused=false,disposed=false,mode='stage',waitType='all',selectedController;
 host.classList.add('loading-studio');
 host.innerHTML=`<div class="ls-filter-row"><label class="ls-control"><span>Wait type</span><select data-loading-wait aria-label="Wait type"><option value="all">All wait types</option>${LOADING_WAIT_TYPES.map(type=>`<option value="${esc(type.id)}">${esc(type.name)}</option>`).join('')}</select></label><p class="ls-filter-description" data-loading-filter-description>Choose a task to compare suitable waiting indicators.</p></div><section class="ls-feature" aria-labelledby="ls-selected-title"><div class="ls-feature-stage" data-loading-stage><div data-loading-selected></div></div><div class="ls-feature-info"><p class="micro">GENERAL / WAITING</p><h3 id="ls-selected-title" data-loading-name></h3><p data-loading-description></p><p class="ls-use" data-loading-use></p><div class="ls-format"><span>Preview size</span>${sourceToggleMarkup({label:'Preview size',values:['stage','inline'],labels:['Stage','Inline'],value:'stage',className:'ls-size-toggle'})}</div><div class="ls-actions"><button type="button" class="plain-action" data-loading-pause>Pause motion</button><button type="button" class="plain-action" data-loading-restart>Replay</button><button type="button" class="plain-action" data-loading-copy>Copy usage</button></div><p class="ls-motion-note" role="status" data-loading-motion-note></p><p class="ls-copy-status" role="status" data-loading-copy-status></p><pre class="ls-copy-fallback" data-loading-copy-fallback hidden></pre></div></section><section class="ls-collection" id="loading-general" aria-label="General loading styles"><header><h3 data-loading-collection-title>General indicators</h3><p data-loading-count></p></header><div class="ls-grid">${STUDIO_VARIANTS.map(item=>`<button type="button" class="ls-card" data-loading-choice="${esc(item.id)}" aria-pressed="${item.id===selected.id}" aria-label="Preview ${esc(item.name)}"><span class="ls-card-visual" data-loading-card="${esc(item.id)}"></span><span class="ls-card-copy"><strong>${esc(item.name)}</strong><span>${esc(item.description)}</span></span><span class="ls-card-selected" aria-hidden="true">Selected</span></button>`).join('')}</div></section><p class="ls-footnote">These indicators show that work is continuing. For a task with measurable completion, pair its actual progress with the waiting indicator. <a href="general-loading-options.md">Choose an indicator</a> · <a href="loading-studio-guide.md">Reuse in the ERP</a></p>`;
 const query=selector=>host.querySelector(selector),all=selector=>[...host.querySelectorAll(selector)],on=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal});
 const selectedHost=query('[data-loading-selected]');
 const cardMap=new Map(all('[data-loading-card]').map(card=>[card.dataset.loadingCard,mountLoadingIndicator(card,{preferences,size:'card',label:'',announce:false,signal:events.signal,variant:card.dataset.loadingCard})]));
 const eachController=fn=>{selectedController&&fn(selectedController);cardMap.forEach(fn);};
 const sizeController=mountSourceToggle(query('.ls-size-toggle'),{value:mode,signal:events.signal,onChange:value=>{mode=value;selectedController?.setSize(value);query('[data-loading-stage]').dataset.mode=value;clearCopy();}});
 function clearCopy(){query('[data-loading-copy-status]').textContent='';query('[data-loading-copy-fallback]').hidden=true;}
 function paint(){
  query('[data-loading-name]').textContent=selected.name;
  query('[data-loading-description]').textContent=selected.description;
  query('[data-loading-use]').textContent=selected.use;
  all('[data-loading-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.loadingChoice===selected.id)));
  query('[data-loading-pause]').textContent=paused?'Play motion':'Pause motion';
  query('[data-loading-pause]').setAttribute('aria-pressed',String(paused));
  const reduced=selectedController?.state.motion==='reduced';
  query('[data-loading-pause]').disabled=reduced;query('[data-loading-restart]').disabled=reduced;
  query('[data-loading-motion-note]').textContent=reduced?'Reduced motion · a steady waiting signal.':paused?'Motion paused.':'';
 }
 function select(item){
  selected=item;selectedController?.dispose();selectedHost.replaceChildren();
  selectedController=mountLoadingIndicator(selectedHost,{preferences,variant:item.id,size:mode,label:item.statusLabel,announce:true,signal:events.signal,paused,active});
  paint();clearCopy();
 }
 function filter(value){
  waitType=LOADING_WAIT_TYPES.some(type=>type.id===value)?value:'all';
  const matches=loadingOptionsForWait(waitType),ids=new Set(matches.map(item=>item.id)),type=LOADING_WAIT_TYPES.find(item=>item.id===waitType);
  for(const button of all('[data-loading-choice]')){const visible=ids.has(button.dataset.loadingChoice);button.hidden=!visible;cardMap.get(button.dataset.loadingChoice)?.setVisible(visible);}
  query('[data-loading-filter-description]').textContent=type?.description||'Choose a task to compare suitable waiting indicators.';
  query('[data-loading-collection-title]').textContent=type?`${type.name} indicators`:'General indicators';
  query('[data-loading-count]').textContent=`${matches.length} ${matches.length===1?'option':'options'}`;
  if(!ids.has(selected.id)&&matches.length){select(matches[0]);onSelect(selected.id);}
 }
 function refresh(){if(disposed)return;eachController(controller=>controller.refresh());sizeController.refresh();paint();}
 on(query('[data-loading-wait]'),'change',event=>filter(event.target.value));
 on(host,'click',async event=>{
  const choice=event.target.closest('[data-loading-choice]');
  if(choice&&host.contains(choice)){select(variant(choice.dataset.loadingChoice));onSelect(selected.id);revealLoadingPreview(query('.ls-feature'),{settings:doc.getElementById('preview-settings-host'),motion:selectedController.state.motion});return;}
  if(event.target.closest('[data-loading-pause]')){paused=!paused;eachController(controller=>controller.setPaused(paused));paint();return;}
  if(event.target.closest('[data-loading-restart]')){paused=false;eachController(controller=>{controller.setVariant(controller.state.variant);controller.setPaused(false);});paint();return;}
  if(event.target.closest('[data-loading-copy]')){
   const text=`import { mountLoadingIndicator } from './loading-indicators.js';\n\nconst taskOwner = new AbortController();\nconst indicator = mountLoadingIndicator(host, {\n  variant: ${JSON.stringify(selected.id)},\n  size: ${JSON.stringify(mode)},\n  label: ${JSON.stringify(selected.statusLabel)},\n  preferences: () => ({ motion: 'system' }),\n  signal: taskOwner.signal\n});\n\n// Dispose when the actual task completes or its view closes.\n// taskOwner.abort();`;
   try{await win.navigator.clipboard.writeText(text);if(!disposed)query('[data-loading-copy-status]').textContent='Usage copied.';}
   catch{if(!disposed){query('[data-loading-copy-fallback]').textContent=text;query('[data-loading-copy-fallback]').hidden=false;query('[data-loading-copy-status]').textContent='Select and copy the usage example.';}}
  }
 });
 on(doc,'referencepreferenceschange',refresh);select(selected);filter('all');
 return{setActive(value){active=Boolean(value);eachController(controller=>controller.setActive(active));},refresh,get selected(){return selected.id;},
  dispose(){if(disposed)return;disposed=true;events.abort();eachController(controller=>controller.dispose());sizeController.dispose();host.replaceChildren();host.classList.remove('loading-studio');}
 };
}
