/* Source components with an ERP lifecycle and responsive reading layout.
 * Original component geometry and curves are imported, never re-entered here.
 * See adapted-integration-evidence.md for the explicit browser adaptations. */
import {openPrecisionConfirmation} from './precision-surfaces.js';
import {sourceActionMarkup} from './native-components.js';
import {mountSourceTree,sourceReducedMotion} from './precision-source-tree.js';
import {levelTemplate,levelClip,levelPager} from './adapted-level-source.js';
import {sourceCurveValue} from './precision-curves.js';

export function createAdaptedSourceOwner({status=()=>{}}={}){
 const abort=new AbortController(),cleanups=new Set(),timers=new Set(),animations=new Set();let disposed=false;
 const ctx={status,dialogs:new Set(),on(node,event,fn,options={}){node?.addEventListener(event,fn,{...options,signal:abort.signal});},own(fn){cleanups.add(fn);return()=>cleanups.delete(fn);},later(fn,ms){const id=setTimeout(()=>{timers.delete(id);if(!disposed)fn();},ms);timers.add(id);return id;},clear(id){clearTimeout(id);timers.delete(id);},animate(node,frames,options){if(disposed||!node?.animate)return null;const a=node.animate(frames,{fill:'both',...options});animations.add(a);a.finished.then(()=>{},()=>animations.delete(a));return a;}};
 return {ctx,dispose(){if(disposed)return;disposed=true;abort.abort();[...cleanups].reverse().forEach(fn=>fn());cleanups.clear();timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());ctx.dialogs.forEach(d=>d.remove());}};
}

/** The full-width CommonPopUp band, its native background and entry/exit tracks.
 * Text/action labels and readable small-viewport layout are ERP adaptations. */
export function openAdaptedConfirmation(owner,{title,description,confirm='Confirm',onConfirm,onCancel}={}){
 const api={action:sourceActionMarkup,mini:()=>'',reduced:sourceReducedMotion};
 const result=openPrecisionConfirmation(owner,api,{context:false,reminder:false,responsive:true,questionText:title,subtitleText:description,onConfirm,onCancel});
 const dialog=result.dialog;dialog.classList.add('a-source-confirmation');dialog.setAttribute('aria-label',title);
 dialog.querySelector('.pc-content')?.setAttribute('aria-label',title);
 dialog.querySelector('.pc-content')?.removeAttribute('role');
 const confirmButton=dialog.querySelector('[data-do="pc-confirm"]');
 if(confirmButton){confirmButton.querySelector('.ef-action-label').textContent=confirm;confirmButton.setAttribute('aria-label',confirm);}
 return result;
}

// The approved ERP directional pair, derived from the official website's
// Pagination grammar. These browser dimensions are not in-game measurements.
export function directionalPair(label='Navigation',previous='Previous',next='Next'){
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return `<div class="ef-directional-track" role="group" aria-label="${esc(label)}"><button class="ef-directional-button" type="button" data-action="previous" data-direction="previous" aria-label="${esc(previous)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button><button class="ef-directional-button" type="button" data-action="next" data-direction="next" aria-label="${esc(next)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button></div>`;
}

const {foldHeight,expandedHeight,pagerSnapDuration}=levelPager;

/** Browser-facing inputs stay valid even when a caller has no workflow stages
 * or a previous selection no longer exists. Source index/canvas data are not
 * altered; the returned null is the explicit empty-workflow state. */
export function normalizeStageIndex(value,count,fallback=0){
 if(!Number.isInteger(count)||count<=0)return null;
 const read=value=>typeof value==='number'?value:typeof value==='string'&&value.trim()?Number(value):NaN;
 const number=read(value),previous=read(fallback);
 const candidate=Number.isFinite(number)?Math.trunc(number):Number.isFinite(previous)?Math.trunc(previous):0;
 return Math.max(0,Math.min(count-1,candidate));
}
export function sourcePagerProgress(elapsedMilliseconds){
 const elapsed=Number(elapsedMilliseconds),time=Number.isNaN(elapsed)?0:elapsed;
 const progress=Math.max(0,Math.min(1,time/(pagerSnapDuration*1000)));
 return Math.sin(progress*Math.PI/2);
}

/** Reuses AdventureRewardPanel LevelCell. Current state and inspected state
 * are independent; changing an inspection never advances the workflow. */
export function mountAdaptedStageRuler(host,{stages=[],current=0,inspected=current,onInspect=()=>{}}={}){
 if(!Array.isArray(stages)||stages.some(label=>typeof label!=='string'||!label.trim()))throw new TypeError('Workflow stages must be an array of meaningful text labels.');
 stages=[...stages];current=normalizeStageIndex(current,stages.length);inspected=normalizeStageIndex(inspected,stages.length,current);
 const owner=createAdaptedSourceOwner(),{ctx}=owner;host.classList.add('a-source-stage-ruler');
 host.setAttribute('role','group');host.setAttribute('aria-label','Inspect workflow stage');
 const rows=[];let animation=0,disposed=false;
 if(!stages.length){const empty=document.createElement('p');empty.className='a-source-stage-empty';empty.textContent='No workflow stages';host.append(empty);}
 for(const [index,label]of stages.entries()){
  const row=document.createElement('button');row.type='button';row.className='a-source-stage-row';row.setAttribute('data-source-control','');
  row.setAttribute('aria-label',`Inspect ${label}`);const visual=document.createElement('span');visual.className='a-source-level-window';visual.setAttribute('aria-hidden','true');
  const scene=document.createElement('span');scene.className='a-source-level-native';visual.append(scene);
  const copy=document.createElement('span');copy.className='a-source-stage-copy';const name=document.createElement('span');name.textContent=label;const state=document.createElement('small');copy.append(name,state);row.append(visual,copy);host.append(row);
  const view=mountSourceTree(ctx,scene,levelTemplate);view.setText('/LevelTxt',index+1);view.setText('/LevelShadowTxt',index+1);
  // The row itself is the keyboard/pointer control. The source tree is artwork.
  view.root.removeAttribute('tabindex');view.root.removeAttribute('role');view.root.style.pointerEvents='none';
  for(const n of scene.querySelectorAll('[tabindex]'))n.removeAttribute('tabindex');
  rows.push({row,scene,visual,state,view,progress:index===inspected?1:0});
  ctx.on(row,'click',()=>set({inspected:index},{notify:true}));
  ctx.on(row,'keydown',event=>{const direction=event.key==='ArrowDown'||event.key==='ArrowRight'?1:event.key==='ArrowUp'||event.key==='ArrowLeft'?-1:0;const target=event.key==='Home'?0:event.key==='End'?rows.length-1:direction?Math.max(0,Math.min(rows.length-1,index+direction)):null;if(target!==null){event.preventDefault();set({inspected:target},{notify:true});rows[target].row.focus({preventScroll:true});}});
 }
 function sample(entry,progress){
  const {view,scene,visual}=entry;const time=progress*levelClip.duration,height=foldHeight+(expandedHeight-foldHeight)*progress;
  scene.style.height=`${height}px`;visual.style.setProperty('--source-level-height',height);
  for(const curve of levelClip.curves){const element=view.find(levelTemplate.path+'/'+curve.path);if(!element)continue;const value=axis=>sourceCurveValue(curve,time,axis),record=view.records.get(element);
   if(curve.attribute==='Scale'){element.style.setProperty('--pt-scale-x',value('x'));element.style.setProperty('--pt-scale-y',value('y'));}
   else if(curve.attribute==='m_SizeDelta.y')element.style.setProperty('--pt-size-y',value());
   else if(curve.attribute==='m_AnchoredPosition.x')element.style.setProperty('--pt-pos-x',value());
   else if(curve.attribute==='m_PreferredWidth'){if(record?.element)record.element.m_PreferredWidth=value();}
   else if(curve.attribute==='m_Color.a'){const image=record?.image&&view.components.get(record.image.id);if(image)image.style.opacity=value();}
  }
  view.refreshLayout();entry.progress=progress;
 }
 function paintState(){rows.forEach((entry,index)=>{entry.row.setAttribute('aria-pressed',String(index===inspected));entry.row.tabIndex=index===inspected?0:-1;if(index===current)entry.row.setAttribute('aria-current','step');else entry.row.removeAttribute('aria-current');entry.state.textContent=index<current?'Completed':index===current?'Current':'Upcoming';entry.view.state(levelTemplate.states[0].id,index<current?'ReachState':'NotReachState');});}
 function draw(animate){
  cancelAnimationFrame(animation);animation=0;paintState();const from=rows.map(r=>r.progress);
  if(!rows.length)return;
  if(!animate||sourceReducedMotion()){rows.forEach((r,i)=>sample(r,i===inspected?1:0));return;}
  const started=performance.now();
  const frame=now=>{if(disposed)return;const p=sourcePagerProgress(now-started);rows.forEach((r,i)=>sample(r,from[i]+((i===inspected?1:0)-from[i])*p));animation=p<1?requestAnimationFrame(frame):0;};animation=requestAnimationFrame(frame);
 }
 function set(values={}, {notify=false}={}){
  if(disposed)return;
  const nextCurrent=values.current===undefined?current:normalizeStageIndex(values.current,stages.length,current);
  const nextInspected=values.inspected===undefined?inspected:normalizeStageIndex(values.inspected,stages.length,inspected);
  const changed=current!==nextCurrent||inspected!==nextInspected;current=nextCurrent;inspected=nextInspected;
  if(changed)draw(true);if(notify&&inspected!==null)onInspect(inspected);
 }
 ctx.on(document,'referencepreferenceschange',()=>draw(false));draw(false);
 return {set,get current(){return current;},get inspected(){return inspected;},dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(animation);owner.dispose();host.replaceChildren();}};
}
