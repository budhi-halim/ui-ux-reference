/** Instantiated ShopPanel and EquipTechPanel SortNode implementations.
 * Source geometry is indexed in precision-sort-evidence.json. ERP record labels
 * and uniform fitting are explicit adaptations; control states stay source owned. */
import {resolveVectorAsset} from './vector-registry.js';
import {PopupBoundary} from './adapted-popup-boundary.js';
import {mountReservedScrollbar} from './reserved-scrollbar.js';
import {SORT_MENU_SOURCE, sortMenuMetrics, placeSortMenu, compactSortLayout} from './sort-menu-geometry.js';
const asset=n=>resolveVectorAsset(new URL('./precision-sort-assets/'+n,import.meta.url).href);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(n,c)=>`<img src="${asset(n)}" class="${c}" alt="" aria-hidden="true" draggable="false">`;
const slice=(n,c,s,w=s)=>`<i class="ps-slice ${c}" aria-hidden="true" style="border-image-source:url('${asset(n)}');border-image-slice:${s} fill;border-image-width:${String(w).split(' ').map(v=>v+'px').join(' ')}"></i>`;
// Solid SVG and authored shadow share native slice geometry; no blur fit.
const capsuleSlice=(side,c,s)=>`<i class="ps-slice ps-source-capsule ${c}" data-capsule-side="${side}" aria-hidden="true" style="border-image-slice:${s} fill;border-image-width:${s.split(' ').map(v=>v+'px').join(' ')}"></i>`;
export const SOURCE_SORT_OPTIONS=Object.freeze([{value:'quality',label:'Quality',keys:['rarity','sortId','id']},{value:'price',label:'Price',keys:['price','sortId','id']},{value:'default',label:'Default',keys:['sortId','id']}]);
const DURATION=133.00000131130219;
const VIDEO_ALPHA_EASE='cubic-bezier(.3333333333333333,.6666666666666666,.6666666666666666,1)';
export const SORT_NATIVE_SIZE=Object.freeze({width:610,height:346.5});
export const SORT_GEOMETRY=Object.freeze({shop:Object.freeze({width:560,caption:318,arrow:16,maxMenu:300}),gear:Object.freeze({width:840+2/3,caption:268,arrow:22,maxMenu:250})});
const systemReduced=()=>{const setting=document.documentElement.dataset.motion;return setting?setting==='reduced':matchMedia('(prefers-reduced-motion: reduce)').matches;};

/** Mounted, scoped source control. No ERP data store or notification ownership.
 * options: {value,label}[]; onChange receives {value,ascending}. Gear geometry is
 * derived from active854/620/495 source column layout on the2400 native canvas. */
export function mountPrecisionSort(ctx,host,{variant='gear',options=SOURCE_SORT_OPTIONS,value=options.at(-1)?.value,ascending=false,onChange=()=>{},fit=true,compact=true,reduced=systemReduced,openInitially=false}={}){
 if(!options.length)throw new TypeError('Sort requires at least one criterion.');
 const geometry=SORT_GEOMETRY[variant]||SORT_GEOMETRY.gear;
 const list=options.map(option=>({...option,value:String(option.value),label:String(option.label??option.name??option.value)}));
 let criterion=Math.max(0,list.findIndex(option=>option.value===String(value))),open=false,generation=0,motion=null,zoom=1,lastDirectionClick=-Infinity,disposed=false;
 const ac=new AbortController(),on=(node,event,handler)=>node?.addEventListener(event,handler,{signal:ac.signal});
 let optionHeight=Math.min(geometry.maxMenu,list.length*66+(list.length-1)*8),resolvedWidth=geometry.width;
 const menuHeight=sortMenuMetrics(optionHeight).height;
 const nativeWidth=geometry.width+(compact?0:50),nativeHeight=compact?63:menuHeight+27.5;
 host.innerHTML=`<div class="ps-mount${compact?' ps-compact':''}" data-sort-owner="${variant==='shop'?'ShopPanel':'EquipTechPanel'}"><div class="ps-fit-space"><div class="ps-native" style="width:${nativeWidth}px;height:${nativeHeight}px"><div class="ps-control${compact?' ps-adapted-compact':''}" style="left:${compact?0:25}px;top:${compact?0:nativeHeight-63}px;width:${geometry.width}px"><div class="ps-menu" role="menu" aria-label="Sort by" hidden style="width:${geometry.width-8}px;height:${menuHeight}px"><i class="ps-slice ps-menu-background ef-sort-menu-background" aria-hidden="true" style="border-image-slice:45 fill;border-image-width:45px"></i><div class="ps-menu-viewport" style="width:${geometry.width-8}px;height:${optionHeight}px"><div class="ps-options">${list.map((option,index)=>`<button type="button" role="menuitemradio" aria-checked="${index===criterion}" data-sort-index="${index}" data-source-control class="ps-option" style="width:${geometry.width-10}px"><i class="ps-option-light" aria-hidden="true"></i><i class="ps-option-rule" aria-hidden="true"></i><i class="ps-selected-background" aria-hidden="true"></i><i class="ps-selected-marker" aria-hidden="true"></i><span class="ps-option-label">${esc(option.label)}</span>${img('icon_common_select_03.png','ps-option-check')}</button>`).join('')}</div></div></div><button type="button" class="ps-criterion" aria-haspopup="menu" aria-expanded="false" style="width:${geometry.width-156}px" data-source-control>${capsuleSlice('left','ps-criterion-background','0 1 0 31')}<span class="ps-caption" style="width:${geometry.caption}px"></span>${img('ui_main_menu_arrow.png','ps-arrow')}</button><button type="button" class="ps-direction" data-source-control>${capsuleSlice('right','ps-direction-background','0 31 0 1')}${slice('bg_common_basemap.png','ps-divider','1')}<span class="ps-direction-label"></span>${img('icon_order01.png','ps-direction-icon')}</button></div></div></div></div>`;
 let portal=null,plane=null,stopBoundaryWatch=null,scrollbar=null;
 const root=host.firstElementChild,$=s=>root.querySelector(s)||portal?.querySelector(s),native=$('.ps-native'),space=$('.ps-fit-space'),control=$('.ps-control'),menu=$('.ps-menu'),viewport=$('.ps-menu-viewport'),criterionButton=$('.ps-criterion'),directionButton=$('.ps-direction'),buttons=[...root.querySelectorAll('[data-sort-index]')];
 // Move the same live capsule + List hierarchy into the top layer. Leaving its
 // original fit-space in place preserves layout; the capsule naturally occludes
 // the active padded BG exactly as the source hierarchy does.
 if(compact){
  portal=document.createElement('div');portal.className='ps-floating-menu';portal.popover='manual';portal.hidden=true;
  plane=document.createElement('div');plane.className='ps-native ps-floating-canvas';portal.append(plane);
  (criterionButton.closest('dialog[open]')||document.body).append(portal);
  scrollbar=mountReservedScrollbar(viewport,{host:menu,signal:ac.signal,idle:'hidden'});
 }
 const returnControl=()=>{
  if(!compact||control.parentElement===native)return;
  const active=document.activeElement,restore=control.contains(active);
  native.append(control);control.style.left='0';control.style.top='0';
  if(restore)active.focus({preventScroll:true});
 };
 const applyCompactWidth=layout=>{
  resolvedWidth=layout.width;
  control.classList.toggle('ps-responsive-options',resolvedWidth<geometry.width);
  control.style.width=resolvedWidth+'px';criterionButton.style.width=layout.criterionWidth+'px';
  $('.ps-caption').style.width=layout.captionWidth+'px';
  menu.style.width=(resolvedWidth-2*SORT_MENU_SOURCE.listInset)+'px';
  viewport.style.width=(resolvedWidth-2*SORT_MENU_SOURCE.listInset)+'px';
  native.style.width=resolvedWidth+'px';
 };
 const fitScrollRail=scale=>{
  if(!(scale>0))return;
  viewport.style.setProperty('--rs-track',12/scale+'px');viewport.style.setProperty('--rs-inset',3/scale+'px');viewport.style.setProperty('--rs-edge',5/scale+'px');viewport.style.setProperty('--rs-margin',2/scale+'px');viewport.style.setProperty('--rs-minimum',32/scale+'px');
 };
 const measureCompactOptions=()=>{
  // This List is absolute and does not affect the layout slot. Measure native
  // CSS units while hidden so wrapping can enlarge rows without page shifts.
  const wasHidden=menu.hidden,visibility=menu.style.visibility;
  if(wasHidden){menu.style.visibility='hidden';menu.hidden=false;}
  optionHeight=Math.min(geometry.maxMenu,$('.ps-options').scrollHeight);
  if(wasHidden){menu.hidden=true;menu.style.visibility=visibility;}
 };
 const fitFloating=()=>{
  if(!compact||!open||disposed)return;
  if(!criterionButton.isConnected){toggle(false);return;}
  const anchor=space.getBoundingClientRect(),bounds=PopupBoundary.measure(space);
  if(bounds.width<2||bounds.height<2||anchor.width<1||anchor.height<1){toggle(false);return;}
  const scale=Number(native.dataset.nativeScale)||1;
  if(resolvedWidth*scale>bounds.width+.5){fitControl();return;}
  const placement=placeSortMenu(bounds,anchor,resolvedWidth,scale,optionHeight,document.documentElement.dataset.popupDirection||'auto');
  const direction=placement.direction;
  portal.dataset.direction=direction;portal.dataset.requestedDirection=placement.requestedDirection;portal.dataset.sheet=String(placement.sheet);
  portal.style.left=placement.left+'px';portal.style.top=placement.top+'px';portal.style.width=placement.width+'px';portal.style.height=placement.height+'px';
  plane.style.width=resolvedWidth+'px';plane.style.height=placement.menuHeight+'px';plane.style.transform=`scale(${scale})`;
  control.style.left='0';control.style.top=placement.controlTop+'px';
  menu.style.left=SORT_MENU_SOURCE.listInset+'px';menu.style.height=placement.menuHeight+'px';
  menu.style.top=direction==='below'?'0':'auto';menu.style.bottom=direction==='above'?'0':'auto';
  viewport.style.top=placement.viewportTop+'px';viewport.style.height=placement.viewportHeight+'px';
  const background=$('.ps-menu-background');
  background.style.top=placement.backgroundTop+'px';background.style.height=`calc(100% + ${placement.backgroundExtraHeight}px)`;
  // Keep the approved scrollbar's physical12px drag rail usable after fitting.
  fitScrollRail(scale);
  control.dataset.menuBelow=String(direction==='below');scrollbar.refresh();
 };
 $('.ps-arrow').style.width=geometry.arrow+'px';
 const fitControl=()=>{
  if(disposed)return;
  let scale;
  if(compact){
   const available=Math.min(host.clientWidth,PopupBoundary.measure(host).width);
   const layout=compactSortLayout(fit?available:geometry.width,geometry,fit?zoom:1,fit?44:63);
   scale=layout.scale;applyCompactWidth(layout);fitScrollRail(scale);measureCompactOptions();
  }else scale=fit?Math.min(1,host.clientWidth/nativeWidth)*zoom:1;
  native.style.transform=`scale(${scale})`;space.style.width=(compact?resolvedWidth:nativeWidth)*scale+'px';space.style.height=nativeHeight*scale+'px';native.dataset.nativeScale=String(scale);fitFloating();
 };
 const observer=new ResizeObserver(fitControl);observer.observe(host);on(host,'precision-zoom',event=>{const next=Number(event.detail?.zoom);if(Number.isFinite(next)&&next>0){zoom=next;fitControl();}});fitControl();
 document.fonts?.ready.then(()=>{if(!disposed)fitControl();});
 const sync=(notify=true)=>{buttons.forEach((button,index)=>button.setAttribute('aria-checked',String(index===criterion)));$('.ps-caption').textContent=list[criterion].label;criterionButton.setAttribute('aria-label','Sort by '+list[criterion].label);criterionButton.title=list[criterion].label;$('.ps-direction-label').textContent=ascending?'ASC':'DESC';$('.ps-direction-icon').style.transform=ascending?'scaleY(-1)':'scaleY(1)';directionButton.setAttribute('aria-label',`${ascending?'Ascending':'Descending'} sort; activate for ${ascending?'descending':'ascending'}`);if(notify)onChange({value:list[criterion].value,ascending,option:list[criterion]});};
 const toggle=(next,focusChoice=false)=>{
  if(disposed)return;if(open===next&&!motion){if(next&&focusChoice){buttons[criterion].focus({preventScroll:true});PopupBoundary.reveal(viewport,buttons[criterion]);}return;}if(next)document.dispatchEvent(new CustomEvent('reference:popup-open',{detail:{owner:menu}}));const id=++generation;motion?.cancel();open=next;criterionButton.setAttribute('aria-expanded',String(open));control.dataset.open=String(open);root.dataset.open=String(open);menu.inert=!open;menu.hidden=false;
  if(compact&&open){const active=document.activeElement,restore=control.contains(active);portal.hidden=false;if(portal.showPopover&&!portal.matches(':popover-open'))portal.showPopover();plane.append(control);fitFloating();if(restore)active.focus({preventScroll:true});if(!stopBoundaryWatch)stopBoundaryWatch=PopupBoundary.watch(space,fitFloating);}
  if(open)PopupBoundary.reveal(viewport,buttons[criterion]);
  const finish=()=>{if(disposed||id!==generation)return;motion=null;menu.hidden=!open;if(!open&&portal){stopBoundaryWatch?.();stopBoundaryWatch=null;returnControl();if(portal.matches(':popover-open'))portal.hidePopover();portal.hidden=true;}if(open&&focusChoice){buttons[criterion].focus({preventScroll:true});PopupBoundary.reveal(viewport,buttons[criterion]);}};
  if(reduced()){menu.style.opacity=open?'1':'0';finish();return;}
  const frames=[{opacity:open?0:1},{opacity:open?1:0}],timing={duration:DURATION,easing:VIDEO_ALPHA_EASE,fill:'both'};
  motion=ctx?.animate?ctx.animate(menu,frames,timing):menu.animate(frames,timing);if(motion?.finished)motion.finished.then(finish,()=>{});else{menu.style.opacity=open?'1':'0';finish();}
 };
 on(criterionButton,'click',()=>toggle(!open));
 on(directionButton,'click',()=>{const now=performance.now();if(now-lastDirectionClick<100.00000149011612)return;lastDirectionClick=now;ascending=!ascending;sync();});
 buttons.forEach((button,index)=>on(button,'click',()=>{criterion=index;sync();toggle(false);criterionButton.focus({preventScroll:true});}));
 on(criterionButton,'keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();toggle(true,true);}});
 on(menu,'keydown',event=>{const index=buttons.indexOf(document.activeElement);if(event.key==='Escape'){event.preventDefault();toggle(false);criterionButton.focus({preventScroll:true});}else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,index+(event.key==='ArrowDown'?1:-1)));buttons[next].focus({preventScroll:true});PopupBoundary.reveal(viewport,buttons[next]);}});
 on(document,'pointerdown',event=>{if(open&&!control.contains(event.target)&&!portal?.contains(event.target))toggle(false);});on(control,'keydown',event=>{if(event.key==='Escape'&&open){event.preventDefault();toggle(false);criterionButton.focus({preventScroll:true});}});
 on(document,'reference:popup-open',event=>{if(event.detail?.owner!==menu)toggle(false);});
 on(document,'referencepreferenceschange',()=>{if(open&&compact)fitFloating();});
 on(window,'blur',()=>{if(open)toggle(false);});
 on(document,'visibilitychange',()=>{if(document.hidden&&open)toggle(false);});
 on(document,'focusin',event=>{if(open&&!control.contains(event.target)&&!menu.contains(event.target))toggle(false);});
 const dispose=()=>{if(disposed)return;disposed=true;generation++;motion?.cancel();stopBoundaryWatch?.();ac.abort();observer.disconnect();returnControl();if(portal?.matches(':popover-open'))portal.hidePopover();portal?.remove();};ctx?.own?.(dispose);sync(false);if(openInitially)toggle(true);
 return {root,nativeSize:[nativeWidth,nativeHeight],get value(){return list[criterion].value;},get ascending(){return ascending;},open:()=>toggle(true),close:()=>toggle(false),replay(){generation++;motion?.cancel();motion=null;open=false;menu.hidden=true;toggle(true);},set(next){const index=list.findIndex(option=>option.value===String(next.value));if(index>=0)criterion=index;if(typeof next.ascending==='boolean')ascending=next.ascending;sync();},dispose};
}

export function renderPrecisionSort(ctx,api={}){
 ctx.html('<div class="ps-reference"><div class="ps-viewport pf-viewport" aria-label="Shop sort control specimen"></div><div class="ps-inspector n-inline-buttons"><button type="button" class="n-mini" data-do="ps-replay">Replay menu</button><output class="n-caption ps-state">Default · descending</output></div></div>');
 ctx.stage.classList.add('ps-host');ctx.own(()=>ctx.stage.classList.remove('ps-host'));
 const report=({option,ascending})=>{ctx.$('.ps-state').textContent=`${option.label} · ${ascending?'ascending':'descending'}`;ctx.status(`Sort option: ${option.label}; ${ascending?'ascending':'descending'}. Source sort keys: ${option.keys.join(', ')}. Criterion and direction change independently.`);};
 const control=mountPrecisionSort(ctx,ctx.$('.ps-viewport'),{variant:'shop',compact:false,openInitially:true,reduced:api.reduced||systemReduced,onChange:report});ctx.click('ps-replay',control.replay);return true;
}
