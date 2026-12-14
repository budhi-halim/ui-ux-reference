import {fitNativeCanvas,nativeEasing,sourceSprite} from './precision-runtime.js';
import {confirmationBackground} from './precision-confirmation-data.js';

const asset=name=>`./precision-surface-assets/${name}.png`;

function nativeRect(node,{responsive=false}={}) {
 const el=document.createElement('div');el.className='precision-native-node';el.dataset.sourceObject=node.rectId;el.dataset.sourcePath=node.path;
 const r=node.rect,a=r.m_AnchorMin,b=r.m_AnchorMax,p=r.m_Pivot,s=r.m_SizeDelta,q=r.m_AnchoredPosition;
 const length=value=>responsive?`(${value} * var(--confirmation-art-unit))`:`${value}px`;
 el.style.width=`calc(${(b.x-a.x)*100}% + ${length(s.x)})`;
 el.style.height=`calc(${(b.y-a.y)*100}% + ${length(s.y)})`;
 el.style.left=`calc(${a.x*100}% + ${length(q.x-s.x*p.x)})`;
 el.style.top=`calc(${(1-b.y)*100}% + ${length(-q.y-s.y*(1-p.y))})`;
 el.style.transformOrigin=`${p.x*100}% ${(1-p.y)*100}%`;
 const scale=r.m_LocalScale,rotation=node.rotation;
 const z=rotation?-2*Math.atan2(rotation.z,rotation.w)*180/Math.PI:0;
 if(scale.x!==1||scale.y!==1||z)el.style.transform=`rotate(${z}deg) scale(${scale.x},${scale.y})`;
 if(node.image){
  const im=node.image,c=im.color;
  if(im.file){
   const sprite=sourceSprite('./'+im.file,{border:im.type===1?[im.border.x,im.border.y,im.border.z,im.border.w]:undefined,opacity:c.a});
   sprite.style.inset='0';sprite.style.width='100%';sprite.style.height='100%';
   // Slice samples stay in original image pixels. Only their rendered border
   // widths follow the same unit as every descendant rect in this adaptation.
   if(responsive&&im.type===1)sprite.style.borderImageWidth=[im.border.w,im.border.z,im.border.y,im.border.x].map(v=>`calc(${v} * var(--confirmation-art-unit))`).join(' ');
   // All confirmation decoration texture tints are white except the arrow.
   if(c.r!==1||c.g!==1||c.b!==1){sprite.style.background='currentColor';sprite.style.mask=`url("./${im.file}") center/100% 100%`;sprite.style.borderImage='none';sprite.style.color=`rgb(${c.r*255} ${c.g*255} ${c.b*255})`;if(c.r===1&&c.g===1)sprite.classList.add('precision-accent-deco');}
   el.append(sprite);
  }else{el.style.background=`rgb(${c.r*255} ${c.g*255} ${c.b*255} / ${c.a})`;if(c.r===1&&c.g===1)el.classList.add('precision-accent-deco');}
 }
 (node.children||[]).forEach(child=>el.append(nativeRect(child,{responsive})));
 return el;
}

// Responsive copy keeps its own readable dimensions. Source decorations retain
// their viewport-fit unit; the source action backings follow their actual owner
// buttons when a narrow viewport needs two rows. The native branch is unchanged.
function responsiveConfirmationGeometry(ctx,{bg,copy,actions}){
 const nodes=node=>[node,...(node.children||[]).flatMap(nodes)];
 const sourceNodes=nodes(confirmationBackground),buttons=[...actions.querySelectorAll('.n-action')],backings=[];
 for(const [i,button]of buttons.entries()){
  const source=sourceNodes.find(node=>node.path.endsWith(`/ConfirmNode${i+1}`));if(!source)continue;
  const backing=bg.querySelector(`[data-source-object="${source.rectId}"]`);if(!backing)continue;
  const size=source.rect.m_SizeDelta;backing.classList.add('pc-action-backing');
  backing.style.setProperty('--confirmation-art-unit','var(--confirmation-action-unit)');
  backing.style.width=`calc(${size.x} * var(--confirmation-action-unit))`;
  backing.style.height=`calc(${size.y} * var(--confirmation-action-unit))`;
  backing.style.translate='-50% -50%';backings.push({button,backing,size});
 }
 let disposed=false;
 const refresh=()=>{
  if(disposed)return;const height=copy.getBoundingClientRect().height;if(height<=0)return;
  const content=copy.parentElement.getBoundingClientRect(),unit=content.width/2400;
  copy.parentElement.style.setProperty('--confirmation-art-unit',`${unit}px`);
  bg.style.height=`calc(${height}px + ${confirmationBackground.rect.m_SizeDelta.y} * var(--confirmation-art-unit))`;
  // Ignore the action plane's entry translation when locating its finished
  // button anchors. Backings stay in BG, retaining BG's own admission track.
  let dx=0,dy=0;try{const matrix=new DOMMatrixReadOnly(getComputedStyle(actions).transform);dx=matrix.m41;dy=matrix.m42;}catch{}
  const backgroundBottom=height+(confirmationBackground.rect.m_SizeDelta.y/2-confirmationBackground.rect.m_AnchoredPosition.y)*unit;
  for(const {button,backing,size}of backings){
   const rect=button.getBoundingClientRect(),actionUnit=rect.height/99;
   const x=rect.left+rect.width/2-content.left-dx-content.width/2;
   const y=rect.top+rect.height/2-content.top-dy+(size.y-99)/2*actionUnit-backgroundBottom;
   backing.style.left=`calc(50% + ${x}px)`;backing.style.top=`calc(100% + ${y}px)`;
  }
 };
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;resize?.observe(copy);resize?.observe(actions);
 ctx.on(window,'resize',refresh,{passive:true});
 ctx.own(()=>{disposed=true;resize?.disconnect();});refresh();return refresh;
}

export function mountPrecisionConfirmation(owner,host,api,{context=true,onConfirm=()=>{},onCancel=()=>{},questionText,subtitleText,reminder:showReminder=true,responsive=false}={}) {
 const ctx={...owner,html:html=>{host.innerHTML=html;},$:q=>host.querySelector(q),$$:q=>[...host.querySelectorAll(q)],click:(id,fn)=>{const node=host.querySelector(`[data-do="${id}"]`);owner.on(node,'click',fn);return node;}};
 ctx.html(`<div class="pc-viewport"><div class="pc-scene"><img class="pc-context" src="./precision-surface-assets/confirmation-context.webp" alt=""><div class="pc-mask" aria-hidden="true"></div><section class="pc-content" role="dialog" aria-label="Protocol Space confirmation"><div class="pc-copy"><h3>Insufficient Sanity for claiming deep dive rewards. Enter the Protocol Space anyway?</h3><p>Sanity items and Origeometry can be used to restore Sanity for claiming items.</p><label class="pc-reminder"><input type="checkbox" aria-label="Don't remind again for today"><span class="pc-checkbox" aria-hidden="true"><i class="pc-checkbox-fill"></i><i class="pc-checkbox-rim"></i><i class="pc-checkbox-check"></i></span><span>Don't remind again for today</span></label></div><div class="pc-actions">${api.action('Cancel','pc-cancel','gray','cancel')}${api.action('Confirm','pc-confirm','accent','interactive')}</div></section></div></div><div class="n-inline-buttons precision-surface-tools">${api.mini('Replay entrance','pc-replay')}${api.mini('Dismiss','pc-dismiss')}</div>`);
 const viewport=ctx.$('.pc-viewport'),scene=ctx.$('.pc-scene'),content=ctx.$('.pc-content'),mask=ctx.$('.pc-mask');
 if(responsive){host.classList.add('a-source-confirmation');content.removeAttribute('role');}
 if(!context)ctx.$('.pc-context').remove();if(questionText)ctx.$('.pc-copy h3').textContent=questionText;if(subtitleText!==undefined)ctx.$('.pc-copy p').textContent=subtitleText;if(!showReminder)ctx.$('.pc-reminder').hidden=true;
 const bg=nativeRect(confirmationBackground,{responsive});bg.classList.add('pc-background');content.prepend(bg);
 const copy=ctx.$('.pc-copy'),actions=ctx.$('.pc-actions'),question=copy.querySelector('h3'),subtitle=copy.querySelector('p'),reminder=copy.querySelector('label');
 const refreshResponsive=responsive?responsiveConfirmationGeometry(ctx,{bg,copy,actions}):()=>{};
 if(!responsive)fitNativeCanvas(ctx,viewport,scene,2400,1500);
 let active=true,closing=false,serial=0,timer=null;
 const clear=()=>{serial++;ctx.clear(timer);timer=null;(scene.getAnimations?.({subtree:true})||[]).forEach(a=>a.cancel());};
 const enter=()=>{
  clear();[bg,mask,copy,actions,question,subtitle,reminder].forEach(n=>{n.style.opacity='';n.style.transform='';});active=true;closing=false;content.hidden=false;content.inert=false;mask.hidden=false;
  scene.dataset.open='true';
  refreshResponsive();
  if(!api.reduced()){
   ctx.animate(bg,[{width:responsive?`${480/2400*100}%`:'480px'},{width:responsive?`${2827.999969482422/2400*100}%`:'2827.999969482422px'}],{duration:200,easing:nativeEasing.width});
   ctx.animate(bg,[{opacity:0},{opacity:1}],{duration:200,easing:nativeEasing.alpha});
   ctx.animate(mask,[{opacity:0},{opacity:1}],{duration:166.666667,easing:nativeEasing.alpha});
   ctx.animate(actions,[{transform:responsive?'translateX(calc(10 * var(--confirmation-unit)))':'translateX(10px)',opacity:0},{transform:'translateX(0)',opacity:1}],{delay:200,duration:216.666657,easing:nativeEasing.position});
   [question,subtitle].forEach(node=>ctx.animate(node,[{opacity:0,offset:0},{opacity:1,offset:1/3},{opacity:0,offset:2/3},{opacity:1,offset:1}],{delay:233.333333,duration:50,easing:nativeEasing.alpha}));
   ctx.animate(reminder,[{opacity:0},{opacity:1}],{delay:200,duration:216.666657,easing:nativeEasing.alpha});
  }
  ctx.status('CommonPopUp source: 390-unit content, original 9-slice background and checkbox, 27-unit action gap; independent entry tracks.');
 };
 const exit=(reason,after=onCancel)=>{
  if(!active||closing)return;closing=true;active=false;
  const snapshots=new Map([bg,mask,copy,actions,question,subtitle,reminder].map(n=>[n,{opacity:getComputedStyle(n).opacity,transform:getComputedStyle(n).transform}]));
  clear();snapshots.forEach((state,node)=>{node.style.opacity=state.opacity;node.style.transform=state.transform;});content.inert=true;
  const token=serial;
  const done=()=>{if(token!==serial)return;content.hidden=true;mask.hidden=true;closing=false;scene.dataset.open='false';after();};
  if(api.reduced())done();
  else{
   ctx.animate(copy,[{opacity:snapshots.get(copy).opacity},{opacity:0}],{duration:166.666667,easing:nativeEasing.alpha});
   ctx.animate(actions,[{opacity:snapshots.get(actions).opacity},{opacity:0}],{duration:33.333333,easing:nativeEasing.alpha});
   ctx.animate(subtitle,[{opacity:snapshots.get(subtitle).opacity},{opacity:0}],{duration:33.333333,easing:nativeEasing.alpha});
   ctx.animate(bg,[{opacity:snapshots.get(bg).opacity},{opacity:0}],{duration:166.666667,easing:nativeEasing.alpha});
   ctx.animate(mask,[{opacity:snapshots.get(mask).opacity},{opacity:0}],{duration:166.666667,easing:nativeEasing.alpha});
   timer=ctx.later(done,166.666667);
  }
  ctx.status(reason);
 };
 ctx.click('pc-cancel',()=>exit('Canceled. The local reminder choice is retained only in this specimen.'));
 ctx.click('pc-confirm',()=>exit('Confirmed the local specimen. No ERP transaction or notification was created.',onConfirm));
 ctx.click('pc-dismiss',()=>exit('Confirmation dismissed. Replay restores the source entrance.'));
 ctx.click('pc-replay',enter);
 ctx.on(scene,'keydown',event=>{if(event.key==='Escape'){event.preventDefault();exit('Dismissed with Escape.');}});
 ctx.own(clear);enter();
 return {enter,exit,scene,refresh:refreshResponsive,dispose:clear};
}


export function renderPrecisionConfirmation(ctx,api){
 ctx.html('<div class="precision-confirmation-mount"></div>');
 mountPrecisionConfirmation(ctx,ctx.$('.precision-confirmation-mount'),api);return true;
}

/** Child reference dialog. Parent specimen state and ERP state remain untouched. */
export function openPrecisionConfirmation(ctx,api,options={}){
 const previous=document.activeElement,dialog=document.createElement('dialog');dialog.className='precision-confirm-overlay';dialog.setAttribute('aria-label','Confirm reference action');
 document.body.append(dialog);ctx.dialogs?.add(dialog);
 const events=new AbortController(),cleanups=new Set(),timers=new Set(),animations=new Set();let closed=false,releaseOwner,mounted;
 const child={...ctx,
  on(node,event,fn,eventOptions={}){node?.addEventListener(event,fn,{...eventOptions,signal:events.signal});},
  own(fn){cleanups.add(fn);return()=>cleanups.delete(fn);},
  later(fn,ms){const id=setTimeout(()=>{timers.delete(id);if(!closed)fn();},ms);timers.add(id);return id;},
  clear(id){clearTimeout(id);timers.delete(id);},
  animate(node,frames,animationOptions){if(!node?.animate)return null;const a=node.animate(frames,{fill:'both',...animationOptions});animations.add(a);a.finished.then(()=>{},()=>{});return a;}
 };
 const close=()=>{
  if(closed)return;closed=true;events.abort();mounted?.dispose();
  [...cleanups].reverse().forEach(fn=>fn());cleanups.clear();timers.forEach(clearTimeout);timers.clear();animations.forEach(a=>a.cancel());animations.clear();
  if(dialog.open)dialog.close();dialog.remove();ctx.dialogs?.delete(dialog);releaseOwner?.();previous?.isConnected&&previous.focus({preventScroll:true});
 };
 mounted=mountPrecisionConfirmation(child,dialog,api,{...options,context:false,onConfirm:()=>{close();options.onConfirm?.();},onCancel:()=>{close();options.onCancel?.();}});
 child.on(dialog,'cancel',e=>{e.preventDefault();mounted.exit('Confirmation canceled.');});
 releaseOwner=ctx.own(close);dialog.showModal();mounted.refresh();mounted.enter();dialog.querySelector('[data-do="pc-cancel"]')?.focus({preventScroll:true});
 return {close,dialog};
}
