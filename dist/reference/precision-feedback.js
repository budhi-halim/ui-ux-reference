import {NotificationCenter} from '../demo/notifications-core.js';
import {fitNativeCanvas} from './precision-runtime.js';
import {animateSourceCurve,animateOutSine} from './precision-curves.js';

const element=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const curve=(ctx,clip,path,attribute,kind)=>ctx.contracts.clipContracts?.[clip]?.curves.find(c=>c.path===path&&(attribute===undefined||c.attribute===attribute)&&(!kind||c.kind===kind));
const stop=node=>(node?.getAnimations?.({subtree:true})||[]).forEach(a=>a.cancel());

function scene(ctx,tools,body=''){
 ctx.html(`<div class="pfeed-viewport"><div class="pfeed-scene">${body}</div></div><div class="n-inline-buttons precision-surface-tools">${tools}</div><p class="pfeed-readout n-caption" aria-live="polite"></p>`);
 fitNativeCanvas(ctx,ctx.$('.pfeed-viewport'),ctx.$('.pfeed-scene'),2400,1500);
}

export function renderPrecisionFeedback(ctx,id,api){
 if(id==='toast'){commonToast(ctx,api);return true;}
 if(id==='system'){systemToast(ctx,api);return true;}
 if(id==='acquisition'){acquisition(ctx,api);return true;}
 return false;
}

function commonToast(ctx,api){
 scene(ctx,api.mini('Single warning','single')+api.mini('Queue seven','burst')+api.mini('Repeat same text','duplicate'),'<div class="pfeed-toast-list" aria-live="polite"></div>');
 const list=ctx.$('.pfeed-toast-list'),readout=ctx.$('.pfeed-readout'),nodes=new Map();let sequence=0;
 const center=new NotificationCenter({storage:null,storageKey:'reference-unused'});center.bindDocumentLifecycle(document);ctx.own(()=>center.destroy());
 const play=(node,exiting)=>{
  stop(node);if(api.reduced())return;
  const clip=exiting?'commontoastnew_out':'commontoastnew_in';
  animateSourceCurve(ctx,node,curve(ctx,clip,'',undefined,'m_ScaleCurves'),'transform',v=>`scaleX(${v})`,'x');
  animateSourceCurve(ctx,node.querySelector('.pfeed-toast-label'),curve(ctx,clip,'Label','m_fontColor.a'),'opacity');
 };
 const unsubscribe=center.subscribe(state=>{
  const keys=new Set(state.toasts.map(t=>`${t.id}:${t.generation}`));
  for(const [key,entry]of nodes)if(!keys.has(key)){stop(entry.node);entry.node.remove();nodes.delete(key);}
  state.toasts.forEach((toast,index)=>{
   const key=`${toast.id}:${toast.generation}`;let entry=nodes.get(key);
   if(!entry){
    const node=element('div','pfeed-toast'),background=element('i','pfeed-toast-bg'),label=element('span','pfeed-toast-label',toast.message||toast.text);background.setAttribute('aria-hidden','true');node.append(background,label);list.append(node);entry={node,phase:toast.phase};nodes.set(key,entry);play(node,false);
   }
   if(list.children[index]!==entry.node)list.insertBefore(entry.node,list.children[index]||null);
   if(entry.phase!==toast.phase){entry.phase=toast.phase;if(toast.phase==='exiting')play(entry.node,true);}
   for(const a of entry.node.getAnimations({subtree:true})){if(state.stats.paused)a.pause();else if(a.playState==='paused')a.play();}
  });
  readout.textContent=`${state.toasts.length} visible / ${state.stats.pending} waiting / ${state.stats.visibleDuplicates} duplicate refreshes`;
 });ctx.own(unsubscribe);
 const emit=message=>center.emit({kind:'info',message});
 ctx.click('single',()=>emit('Insufficient materials'));
 ctx.click('duplicate',()=>emit('Insufficient materials'));
 ctx.click('burst',()=>{for(let i=0;i<7;i++)emit(`Reference notice ${++sequence}`);});
 ctx.status('CommonToastPanel: original backing,26-unit Medium text,78/86-unit side padding,30-unit queue gap. Source curves and FIFO/duplicate rules are retained.');
}

function systemToast(ctx,api){
 scene(ctx,api.mini('Show system notice','system'));
 const field=ctx.$('.pfeed-scene');let timer=null,node=null;
 const show=()=>{
  ctx.clear(timer);stop(node);node?.remove();node=element('div','pfeed-system-x');
  node.innerHTML='<div class="pfeed-system-y"><i class="pfeed-system-bg" aria-hidden="true"></i><i class="pfeed-system-frame" aria-hidden="true"></i><div class="pfeed-system-content"><div class="pfeed-system-left" aria-hidden="true"><i class="pfeed-system-icon"></i><i class="pfeed-system-dot pfeed-system-dot-top"></i><i class="pfeed-system-rule"></i><i class="pfeed-system-dot pfeed-system-dot-bottom"></i></div><span class="pfeed-system-label">System information updated</span></div></div>';
  field.append(node);
  const label=node.querySelector('.pfeed-system-label');
  const fit=()=>{let size=30;label.style.fontSize=size+'px';while(size>22&&label.scrollWidth>label.clientWidth){size=Math.max(22,size-.25);label.style.fontSize=size+'px';}};fit();document.fonts.ready.then(()=>{if(node?.isConnected)fit();});
  if(!api.reduced()){
   const rootCurve=curve(ctx,'systemtoast_in','',undefined,'m_ScaleCurves');
   animateSourceCurve(ctx,node,rootCurve,'transform',v=>`scaleX(${v})`,'x');
   animateSourceCurve(ctx,node.firstElementChild,rootCurve,'transform',v=>`scaleY(${v})`,'y');
   animateSourceCurve(ctx,node.querySelector('.pfeed-system-left'),curve(ctx,'systemtoast_in','ContentNode/LeftNode','m_Alpha'),'opacity');
   animateSourceCurve(ctx,node.querySelector('.pfeed-system-label'),curve(ctx,'systemtoast_in','ContentNode/SystemToastText','m_fontColor.a'),'opacity');
   animateSourceCurve(ctx,node.querySelector('.pfeed-system-bg'),curve(ctx,'systemtoast_in','Bg','m_Color.a'),'opacity');
  }
  timer=ctx.later(()=>{stop(node);node?.remove();node=null;},3000);
  ctx.$('.pfeed-readout').textContent='3,000 ms source lifecycle · incoming message refreshes the current cycle';
 };
 ctx.click('system',show);ctx.own(()=>stop(node));show();
 ctx.status('SystemToast:600-unit root,134-unit minimum height, original icon/backing/frame and separate X/Y,content-alpha and backing-pulse tracks.');
}

function acquisition(ctx,api){
 scene(ctx,api.mini('Acquire one','one')+api.mini('Acquire six','six')+api.mini('Repeat material','same'),'<section class="pfeed-acquired" hidden><h3 class="pfeed-acquired-heading"><span>Acquired</span><i aria-hidden="true"></i></h3><div class="pfeed-acquired-mask"><div class="pfeed-acquired-rows" aria-live="polite"></div></div></section>');
 const group=ctx.$('.pfeed-acquired'),list=ctx.$('.pfeed-acquired-rows'),readout=ctx.$('.pfeed-readout');
 const pending=[],visible=[];let sequence=0,lastAdmission=-Infinity,admitTimer=null,emptyTimer=null,outTimer=null,exiting=false,scrolling=null;
 const labels=['Composite fiber','Ferrium','Carbon block','Protocol record','Quartz','Refined part'];
 const refresh=()=>readout.textContent=`${visible.length} visible / ${pending.length} waiting · neutral material fixtures`;
 const heading=(out=false)=>{
  if(api.reduced())return;
  const clip=out?'common_toast_panel_out':'common_toast_panel_in',line=group.querySelector('h3 i'),label=group.querySelector('h3 span');
  // The older clip targets RewardsTitleNode/Line, which is absent from this
  // owning prefab. The visible line is under Text; do not play dormant tracks.
  animateSourceCurve(ctx,label,curve(ctx,clip,'RewardsTitleNode/Text','m_fontColor.a'),'opacity');
 };
 const maybeEmpty=()=>{
  if(visible.length||pending.length||exiting||group.hidden||emptyTimer!==null)return;
  emptyTimer=ctx.later(()=>{emptyTimer=null;if(visible.length||pending.length)return;exiting=true;heading(true);outTimer=ctx.later(()=>{group.hidden=true;exiting=false;stop(group);pump();},api.reduced()?0:216.66666865348816);},500);
 };
 const expire=record=>{
  const index=visible.indexOf(record);if(index<0)return;visible.splice(index,1);
  // The native List calls ScrollToIndex; it does not scale the row to zero.
  // Its serialized tween duration is200ms and its row pitch is45+2units.
  // DOTween enum3 is OutSine; verified against its primary Ease.cs source.
  scrolling?.finish?.();scrolling?.cancel?.();record.node.remove();
  if(!api.reduced()&&list.children.length)scrolling=animateOutSine(ctx,list,47,0,200.00000298023224,value=>{list.style.transform=`translateY(${value}px)`;});
  refresh();pump();maybeEmpty();
 };
 const pump=()=>{
  if(exiting||visible.length>=5||!pending.length){maybeEmpty();return;}
  if(admitTimer!==null)return;
  const wait=Math.max(0,lastAdmission+100-performance.now());
  if(wait>0){admitTimer=ctx.later(()=>{admitTimer=null;pump();},wait);return;}
  ctx.clear(emptyTimer);emptyTimer=null;
  if(group.hidden){group.hidden=false;heading(false);}
  const fixture=pending.shift(),row=element('div','pfeed-acquired-row');
  row.innerHTML=`<div class="pfeed-acquired-animation"><div class="pfeed-acquired-icon">${api.glyph(fixture.same?0:fixture.index)}</div><div class="pfeed-acquired-copy"><i class="pfeed-acquired-bg" aria-hidden="true"></i><i class="pfeed-acquired-rarity" aria-hidden="true"></i><span>${api.escapeHTML(fixture.same?labels[0]:labels[fixture.index%labels.length])}</span><span>×${fixture.same?3:fixture.index+1}</span><i class="pfeed-acquired-destination" aria-hidden="true"></i></div></div>`;
  list.append(row);const record={node:row};visible.push(record);lastAdmission=performance.now();
  if(!api.reduced()){
   const moving=row.firstElementChild;
   animateSourceCurve(ctx,moving,curve(ctx,'common_item_toast_in','Animation','m_AnchoredPosition.x'),'left',v=>`${v}px`);
   animateSourceCurve(ctx,moving,curve(ctx,'common_item_toast_in','Animation','m_Alpha'),'opacity');
  }
  ctx.later(()=>expire(record),2500);refresh();pump();
 };
 const add=(same=false)=>{pending.push({same,index:sequence++});pump();};
 ctx.click('one',()=>add());ctx.click('six',()=>{for(let i=0;i<6;i++)add();});ctx.click('same',()=>add(true));refresh();
 ctx.status('Acquired feed: native45-unit rows with2-unit gaps,52-unit icons,24-unit labels, original backing/destination assets and independent title/row entry. Rarity and item artwork are labeled fixtures.');
}
