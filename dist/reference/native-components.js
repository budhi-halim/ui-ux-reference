/** Source-owned reference dispatch. Large scene families are loaded on demand.
 * No ERP persistence or event bus. Native dimensions belong to precision evidence.
 */
import {openPrecisionConfirmation} from './precision-surfaces.js';
import {sourceToggleMarkup,mountSourceToggle} from './source-toggle.js';
export const clamp=(value,min,max)=>Math.max(min,Math.min(max,Number.isFinite(value)?value:min));
export function previewRecovery(current,selected,amount=40,max=360){return Math.min(max,current+Math.max(0,selected)*amount);}
export function transferStack(state,destination){
 if(destination!=='depot'||!state.carried||state.source<=0)return {...state};
 return {...state,source:0,destination:state.destination+state.source,capacity:state.capacity-1,carried:false};
}
export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph=(n=0)=>'<svg class="n-item-icon" aria-hidden="true" viewBox="0 0 64 64"><path d="'+[
 'M12 16 32 6 52 16 52 46 32 58 12 46ZM12 16 32 28 52 16M32 28V58',
 'M10 42 22 9 40 8 54 42 41 56 23 55ZM22 9 26 40 41 56M26 40 54 42M26 40 40 8',
 'M8 22 30 8 55 20 50 45 29 56 10 44ZM8 22 29 34 55 20M29 34V56M10 44 29 34 50 45',
 'M13 11h38v42H13ZM18 18h28v6H18Zm0 13h28v16H18ZM23 8h18v8H23Z',
 'M9 31 21 10 43 10 55 31 43 54 21 54ZM21 10 21 54M43 10 43 54M9 31H55'
 ][n%5]+'"/></svg>';
const action=(label,id,tone='white',icon='confirm',disabled=false)=>`<button type="button" class="n-action" data-native-capsule data-do="${id}" data-tone="${tone}" data-icon="${icon}"${disabled?' disabled':''}><i class="ef-action-bg ef-sprite-btn-common-normal-bg" aria-hidden="true"></i><i class="ef-action-shadow ef-sprite-btn-common-bg-shadow" aria-hidden="true"></i><i class="ef-action-deco-clip ef-sprite-btn-common-mask" aria-hidden="true"><i class="ef-action-contour" aria-hidden="true"></i></i><i class="ef-action-outline ef-sprite-line-common-btn-bg-outline" aria-hidden="true"></i><span class="ef-action-content"><i class="ef-action-line ef-sprite-deco-btnline" aria-hidden="true"></i><span class="ef-action-label">${escapeHTML(label)}</span></span><i class="n-suffix" aria-hidden="true"></i></button>`;
export const sourceActionMarkup=action;
const mini=(label,id)=>`<button type="button" class="n-mini" data-do="${id}">${escapeHTML(label)}</button>`;
const fixtureNames=['Composite fiber','Ferrium','Carbon block','Protocol record','Quartz','Refined part','Fitting','Crystal'];
const reduced=()=>{const mode=document.documentElement.dataset.motion;return mode==='reduced'||(!['full','normal'].includes(mode)&&matchMedia('(prefers-reduced-motion: reduce)').matches)};


function context(stage,{status=()=>{},contracts={}}={}){
 const ac=new AbortController(),timers=new Set(),animations=new Set(),cleanups=new Set(),dialogs=new Set();
 const ctx={stage,contracts,status,
  $:q=>stage.querySelector(q),$$:q=>[...stage.querySelectorAll(q)],
  html:html=>{stage.innerHTML=html;window.SourceControls?.refresh();},
  on:(node,event,fn,options={})=>node?.addEventListener(event,fn,{...options,signal:ac.signal}),
  click:(id,fn)=>{const node=stage.querySelector(`[data-do="${id}"]`);node?.addEventListener('click',fn,{signal:ac.signal});return node;},
  later:(fn,ms)=>{const id=setTimeout(()=>{timers.delete(id);if(!ac.signal.aborted)fn();},ms);timers.add(id);return id;},
  clear:id=>{clearTimeout(id);timers.delete(id);},
  animate:(node,frames,options)=>{if(!node?.animate)return null;const a=node.animate(frames,{fill:'both',...options});animations.add(a);a.finished.then(()=>animations.delete(a),()=>animations.delete(a));return a;},
  own:fn=>{cleanups.add(fn);return ()=>cleanups.delete(fn);},dialogs,signal:ac.signal,
  dispose:()=>{
   if(ac.signal.aborted)return;
   ac.abort();timers.forEach(clearTimeout);timers.clear();animations.forEach(a=>a.cancel());animations.clear();
   (stage.getAnimations?.({subtree:true})||[]).forEach(a=>a.cancel());
   dialogs.forEach(d=>{(d.getAnimations?.({subtree:true})||[]).forEach(a=>a.cancel());if(d.open)d.close();d.remove();});dialogs.clear();
   [...cleanups].forEach(fn=>{try{fn();}catch(error){console.error('Reference cleanup failed',error);}});cleanups.clear();
   window.SourceControls?.stop();window.SourceControls?.hideTooltip();stage.replaceChildren();
  }
 };return ctx;
}

export function validIntegerQuantity(value,min,max){
 if(typeof value!=='string'&&typeof value!=='number')return null;
 if(typeof value==='string'&&!value.trim())return null;
 const n=typeof value==='number'?value:Number(value);
 return Number.isSafeInteger(n)&&Number.isSafeInteger(min)&&Number.isSafeInteger(max)&&min<=max&&n>=min&&n<=max?n:null;
}

function capsules(ctx){
 ctx.html(`<div class="n-stack"><div class="n-row">${action('Craft','craft','white','confirm')}${action('Purchase','purchase','accent','interactive')}</div><div class="n-row">${action('Cancel','cancel','gray','cancel')}${action('Limit Reached','disabled','white','confirm',true)}</div><p class="n-caption n-center">Hover, press and focus each action. The original suffix masks and all button dimensions remain fixed.</p><div class="n-row"><label class="n-checkline"><input type="checkbox" id="capsule-outline"> Show source node boundaries</label></div></div>`);
 ['craft','purchase','cancel'].forEach(k=>ctx.click(k,()=>ctx.status(`${k[0].toUpperCase()+k.slice(1)} activated locally. Inspect its circular suffix and fixed geometry.`)));
 ctx.on(ctx.$('#capsule-outline'),'change',e=>ctx.$$('.n-suffix').forEach(n=>n.style.outline=e.target.checked?'1px solid #d46b57':''));
}

function toggles(ctx){
 ctx.html(`<div class="n-stack"><p class="n-caption n-center">Dark family · background 200 ms / label 83.333 ms</p><div class="n-row">${sourceToggleMarkup({label:'Dark family toggle',values:['on','off'],labels:['On','Off'],checkedValue:'on'})}</div><p class="n-caption n-center">Light family · incoming label delayed 100 ms</p><div class="n-row">${sourceToggleMarkup({label:'Light family toggle',values:['on','off'],labels:['On','Off'],checkedValue:'on',style:'light'})}</div></div>`);
 ctx.$$('[data-source-toggle]').forEach(host=>{const toggle=mountSourceToggle(host,{signal:ctx.signal,onChange:value=>ctx.status(`${host.dataset.style==='light'?'Light':'Dark'} toggle ${value==='on'?'On':'Off'}; the entire control switches its state.`)});ctx.own(toggle.dispose);});
 ctx.status('Click anywhere on either toggle. Each is one keyboard control; its background and labels retain separate source tracks.');
}



const GROUPS=[
 {ids:['daily-progress'],load:()=>import('./daily-progress.js'),run:(m,ctx)=>m.renderDailyProgressSpecimen(ctx)},
 {ids:['tooltip'],load:()=>import('./precision-hover.js'),run:(m,ctx,id,api)=>m.renderPrecisionHover(ctx,api)},
 {ids:['quantity','compact','endpoints','slider','purchase'],load:()=>import('./precision-controls.js'),run:(m,ctx,id)=>id==='purchase'?m.renderPrecisionPurchase(ctx):m.renderPrecisionControls(ctx,id)},
 {ids:['selection','grid','purchase-grid','typography','inventory','tabs','progression','loading','opening','progress','timeline','achievements','material-foundation'],load:()=>import('./precision-navigation.js'),run:(m,ctx,id,api)=>m.renderPrecisionNavigation(ctx,id,api)},
 {ids:['material','reader','furnishing'],load:()=>import('./precision-information.js'),run:(m,ctx,id,api)=>m.renderPrecisionInformation(ctx,id,api)},
 {ids:['search','document','workbench'],load:()=>import('./precision-workflows.js'),run:(m,ctx,id,api)=>m.renderPrecisionWorkflows(ctx,id,api)},
 {ids:['exchange','rewardchoice','recovery','crate','acquiredresult'],load:()=>import('./precision-transfer.js'),run:(m,ctx,id,api)=>m.renderPrecisionTransfer(ctx,id,api)},
 {ids:['filter'],load:()=>import('./precision-filter.js'),run:(m,ctx,id,api)=>m.renderPrecisionFilter(ctx,api)},
 {ids:['sort'],load:()=>import('./precision-sort.js'),run:(m,ctx,id,api)=>m.renderPrecisionSort(ctx,api)},
 {ids:['confirmation'],load:()=>import('./precision-surfaces.js'),run:(m,ctx,id,api)=>m.renderPrecisionConfirmation(ctx,api)},
 {ids:['toast','system','acquisition'],load:()=>import('./precision-feedback.js'),run:(m,ctx,id,api)=>m.renderPrecisionFeedback(ctx,id,api)},
 {ids:['result','skillresult','hudmail'],load:()=>import('./precision-results.js'),run:(m,ctx,id,api)=>m.renderPrecisionResults(ctx,id,api)},
 {ids:['recordnotice','status','banner','dialogue'],load:()=>import('./precision-feedback-scenes.js'),run:(m,ctx,id,api)=>m.renderPrecisionFeedbackScene(ctx,id,api)},
 {ids:['navigation'],load:()=>import('./motion-specimens.js'),run:(m,ctx,id,api)=>m.renderMotionSpecimen(ctx,id,api)},
 {ids:['radial','map','team'],load:()=>import('./precision-world.js'),run:(m,ctx,id,api)=>m.renderPrecisionWorld(ctx,id,api)}
];
export const SPECIMEN_ROUTES=Object.freeze([...GROUPS.flatMap(g=>g.ids),'capsule','toggle']);
export function mountSpecimen(stage,family,options={}){
 const ctx=context(stage,options),id=typeof family==='string'?family:family.id;
 stage.dataset.surface=family.surface||'dark';
 const api={action,mini,glyph,openSourceConfirmation:options=>openPrecisionConfirmation(ctx,api,options),escapeHTML,clamp,previewRecovery,transferStack,reduced,fixtureNames};
 api.openArtificingResult=fixture=>{
  const origin=[...stage.children].map(node=>[node,node.hidden]);
  origin.forEach(([node])=>{node.hidden=true;});
  const route=document.createElement('div');route.className='precision-route-layer';route.tabIndex=-1;stage.append(route);
  const child=context(route,{contracts:ctx.contracts,status:ctx.status});
  let closed=false;
  const close=()=>{if(closed)return;closed=true;child.dispose();route.remove();origin.forEach(([node,hidden])=>{node.hidden=hidden;});fixture.onBack?.();};
  ctx.own(close);
  route.innerHTML='<p class="n-caption">Loading the source result…</p>';
  import('./precision-results.js').then(module=>{if(ctx.signal.aborted||child.signal.aborted)return;module.renderPrecisionResults(child,'result',{...api,resultFixture:fixture,onResultClose:close});route.focus({preventScroll:true});}).catch(error=>{close();ctx.status('The result could not open; preparation has been preserved.');console.error(error);});
 };
 const fail=error=>{if(ctx.signal.aborted)return;ctx.dispose();stage.innerHTML='<p class="n-caption">This source specimen could not initialize. Its evidence remains available below.</p>';console.error('Reference specimen '+id,error);options.status?.('Specimen initialization failed: '+error.message);};
 try{
  if(id==='capsule')capsules(ctx);
  else if(id==='toggle')toggles(ctx);
  else{
   const group=GROUPS.find(g=>g.ids.includes(id));if(!group)throw new Error('Unknown reference family: '+id);
   stage.setAttribute('aria-busy','true');ctx.html('<p class="n-caption">Loading this component’s source…</p>');
   group.load().then(module=>{if(ctx.signal.aborted)return;stage.removeAttribute('aria-busy');group.run(module,ctx,id,api);options.onMounted?.();},fail).catch(fail);
  }
 }catch(error){fail(error);}
 return ()=>{stage.removeAttribute('aria-busy');ctx.dispose();};
}
