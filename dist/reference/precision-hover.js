import {fitNativeCanvas} from './precision-runtime.js';
import {mountSourceTree} from './precision-source-tree.js';
import {playTreeClip} from './precision-tree-motion.js';
import {hoverScenes} from './precision-hover-data.js';
import {hoverClips} from './precision-hover-clips.js';

const ROOT='CommonHoverTipPanel/Main/TipContent';
const ITEM_DWELL_MS=0.30000001192092896*1000;
const CURSOR_OFFSET_X=40;
let itemHoverSerial=0;
/** UIUtils.updateTipsPositionWithScreenRect, RightTop branch. Coordinates use
 * the native canvas with a top-left origin. Clamping applies to TipContent,
 * exactly as Lua; the original backing's transparent/shadow extent is separate. */
export function sourceHoverRightTop(target,size,canvas,padding={}){
 const left=padding.left||0,top=padding.top||0,right=padding.right||0,bottom=padding.bottom||0;
 const available={width:canvas.width-left-right,height:canvas.height-top-bottom};
 const xMax=target.x+target.width-left,yMin=target.y-top;
 const halfW=size.width/2,halfH=size.height/2;
 const desiredX=available.width-xMax>=size.width?xMax+halfW:available.width-halfW;
 const desiredY=available.height-yMin>=size.height?yMin+halfH:available.height-halfH;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 return {x:clamp(desiredX,halfW,available.width-halfW)+left,y:clamp(desiredY,halfH,available.height-halfH)+top};
}

/** Reuse the actual owner for item hover callers. Supplied item names/types are
 * explicit fixtures; this helper does not invent the missing item tables. */
export function mountPrecisionItemHover(ctx,scene,api,targets){
 const host=document.createElement('div');host.className='precision-hover-native-host';scene.append(host);
 const tree=mountSourceTree(ctx,host,hoverScenes.hover),tip=tree.find(ROOT),blur=tree.find(ROOT+'/Blur');
 blur.hidden=true;blur.dataset.sourceMaterialUnavailable='M_fx_common_blur_01 scene-sampling pass';
 tip.id='precision-item-hover-'+(++itemHoverSerial);tip.setAttribute('role','tooltip');
 tree.setActive(ROOT,false);tree.setActive(ROOT+'/LiquidInfo',false);let pending,leaving,motion,current=null,disposed=false,pointer={x:0,y:0};
 const point=event=>{const r=scene.getBoundingClientRect(),scale=r.width/scene.offsetWidth;pointer={x:(event.clientX-r.left)/scale,y:(event.clientY-r.top)/scale};};
 const position=()=>{if(!current||tip.hidden||disposed)return;const cs=getComputedStyle(tip),p=sourceHoverRightTop({x:pointer.x+CURSOR_OFFSET_X,y:pointer.y,width:0,height:0},{width:parseFloat(cs.width),height:parseFloat(cs.height)},{width:scene.offsetWidth,height:scene.offsetHeight});tip.style.setProperty('--pt-pos-x',p.x-scene.offsetWidth/2);tip.style.setProperty('--pt-pos-y',scene.offsetHeight/2-p.y);};
 const hide=(immediate=false)=>{ctx.clear(pending);ctx.clear(leaving);current?.element.removeAttribute('aria-describedby');current=null;motion?.stop();if(immediate||api.reduced()){tree.setActive(ROOT,false);return;}motion=playTreeClip(ctx,tree,hoverClips.out,ROOT,{reduced:false});leaving=ctx.later(()=>tree.setActive(ROOT,false),motion.duration);};
 const show=target=>{if(disposed||!target.element.isConnected)return;ctx.clear(leaving);motion?.stop();current=target;tree.setText(ROOT+'/MainText',target.name);tree.setText(ROOT+'/SubText',target.type||'');tree.setActive(ROOT+'/SubText',!!target.type);tree.setActive(ROOT+'/BG/RarityLine',!!target.rarityColor);if(target.rarityColor){const line=tree.find(ROOT+'/BG/RarityLine'),n=tree.records.get(line);tree.colorPaint(tree.find(n.image.id),target.rarityColor);}tree.setActive(ROOT,true);tree.refreshLayout();position();target.element.setAttribute('aria-describedby',tip.id);motion=playTreeClip(ctx,tree,hoverClips.in,ROOT,{reduced:api.reduced()});};
 for(const target of targets){ctx.on(target.element,'pointerenter',event=>{if(event.pointerType==='touch')return;hide(true);point(event);pending=ctx.later(()=>show(target),ITEM_DWELL_MS);});ctx.on(target.element,'pointermove',event=>{if(event.pointerType==='touch')return;point(event);position();});ctx.on(target.element,'pointerleave',()=>hide());ctx.on(target.element,'pointercancel',()=>hide(true));ctx.on(target.element,'click',()=>hide(true));}
 ctx.on(document,'visibilitychange',()=>{if(document.hidden)hide(true);});
 const dispose=()=>{if(disposed)return;hide(true);disposed=true;tree.dispose();host.remove();};ctx.own(dispose);return {tree,hide,dispose};
}

export function renderPrecisionHover(ctx,api){
 ctx.html(`<div class="precision-hover-viewport"><div class="precision-hover-scene" tabindex="0" role="button" aria-label="Hover inspection canvas; Enter or tap pins the source tooltip" aria-describedby="precision-hover-help"><div class="precision-hover-native-host"></div></div></div><div class="n-inline-buttons precision-surface-tools">${api.mini('Pin tooltip','hover-pin')}${api.mini('Hide tooltip','hover-hide')}${api.mini('Invalidate owner','hover-invalidate')}${api.mini('Restore owner','hover-restore')}</div><div class="precision-hover-fixtures"><label>Main text <input data-hover-main value="Common hover tip"></label><label>Secondary text <input data-hover-sub value="Caller-provided secondary text"></label><label class="n-checkline"><input type="checkbox" data-hover-rarity>Inspect serialized rarity line</label><label class="n-checkline"><input type="checkbox" data-hover-liquid>Inspect liquid / gas row</label></div><p class="n-caption" id="precision-hover-help">The canvas is an inspection surface, not a recreated item launcher. Pointer hover waits 300 ms and follows the cursor. Enter, tap, or Pin tooltip opens an explicit keyboard / touch inspection; the original game skips touch hover. Optional text is fixture content. The serialized white rarity line is shown only when requested; runtime rarity colors come from the unavailable rarity table.</p><p class="n-caption precision-hover-readout" aria-live="polite"></p>`);
 const viewport=ctx.$('.precision-hover-viewport'),scene=ctx.$('.precision-hover-scene'),host=ctx.$('.precision-hover-native-host');
 const fit=fitNativeCanvas(ctx,viewport,scene,2400,1500);
 const tree=mountSourceTree(ctx,host,hoverScenes.hover),tip=tree.find(ROOT),readout=ctx.$('.precision-hover-readout');
 // This Image is a native scene-sampling shader pass, not a white panel.
 // Its material has BlurMode=2 and Intensity=1, but supplies no pixel radius.
 // Keep the source node and geometry inspectable without inventing a blur.
 const blur=tree.find(ROOT+'/Blur');blur.hidden=true;blur.dataset.sourceMaterialUnavailable='M_fx_common_blur_01 scene-sampling pass';
 const tipId='precision-native-hover-tip';tip.id=tipId;tip.setAttribute('role','tooltip');
 let pending,leaving,motion,shown=false,pinned=false,valid=true,disposed=false,pointer={x:1200,y:750};
 const state=()=>{readout.textContent=`${!valid?'Owner invalid · hidden immediately':shown?(pinned?'Pinned inspection':'Pointer tooltip'):'Hidden'} · source minimum width 314 · native 30 / 24 typography · 333.333 ms alpha clips · native blur shader unavailable.`;};
 const cancelMotion=()=>{motion?.stop();motion=null;};
 const clearDelay=()=>{ctx.clear(pending);pending=undefined;};
 const localPoint=event=>{const r=scene.getBoundingClientRect();return{x:(event.clientX-r.left)/fit.scale,y:(event.clientY-r.top)/fit.scale};};
 const position=()=>{
  if(tip.hidden||disposed)return;
  const measured=getComputedStyle(tip),size={width:parseFloat(measured.width),height:parseFloat(measured.height)};
  const target=pinned?{x:scene.offsetWidth/2,y:scene.offsetHeight/2,width:0,height:0}:{x:pointer.x+CURSOR_OFFSET_X,y:pointer.y,width:0,height:0};
  const p=sourceHoverRightTop(target,size,{width:scene.offsetWidth,height:scene.offsetHeight});
  tip.style.setProperty('--pt-pos-x',p.x-scene.offsetWidth/2);
  tip.style.setProperty('--pt-pos-y',scene.offsetHeight/2-p.y);
 };
 const updateContent=()=>{
  tree.setText(ROOT+'/MainText',ctx.$('[data-hover-main]').value);
  const sub=ctx.$('[data-hover-sub]').value;
  tree.setText(ROOT+'/SubText',sub);tree.setActive(ROOT+'/SubText',sub.length>0);
  tree.setActive(ROOT+'/BG/RarityLine',ctx.$('[data-hover-rarity]').checked);
  tree.setActive(ROOT+'/LiquidInfo',ctx.$('[data-hover-liquid]').checked);
  tree.setText(ROOT+'/LiquidInfo/LiquidInfoTxt','Liquid / gas contents');
  tree.refreshLayout();position();
 };
 const show=pin=>{
  clearDelay();ctx.clear(leaving);if(!valid||disposed)return;
  pinned=pin;shown=true;tree.setActive(ROOT,true);updateContent();cancelMotion();
  motion=playTreeClip(ctx,tree,hoverClips.in,ROOT,{reduced:api.reduced()});
  scene.setAttribute('aria-describedby',`precision-hover-help ${tipId}`);scene.dataset.hoverVisible='true';state();
 };
 const hide=(immediate=false)=>{
  clearDelay();ctx.clear(leaving);
  if(!shown&&!immediate)return;
  shown=false;scene.removeAttribute('data-hover-visible');scene.setAttribute('aria-describedby','precision-hover-help');cancelMotion();
  const done=()=>{pinned=false;tree.setActive(ROOT,false);cancelMotion();state();};
  if(immediate||api.reduced())done();else{motion=playTreeClip(ctx,tree,hoverClips.out,ROOT,{reduced:false});leaving=ctx.later(done,motion.duration);state();}
 };
 const enter=event=>{
  if(event.pointerType==='touch'||!valid||pinned)return;
  pointer=localPoint(event);clearDelay();pending=ctx.later(()=>show(false),ITEM_DWELL_MS);
 };
 ctx.on(scene,'pointerenter',enter);
 ctx.on(window,'pointermove',event=>{if(event.pointerType!=='touch'&&!pinned){pointer=localPoint(event);position();}});
 ctx.on(scene,'pointerleave',()=>{if(!pinned)hide();});
 ctx.on(scene,'click',event=>{if(event.pointerType==='touch'||event.detail===0)show(true);});
 ctx.on(scene,'keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show(true);}else if(event.key==='Escape'){event.preventDefault();hide();}});
 ctx.on(scene,'blur',()=>{if(pinned)hide();});
 ctx.click('hover-pin',()=>show(true));ctx.click('hover-hide',()=>hide());
 ctx.click('hover-invalidate',()=>{valid=false;hide(true);scene.setAttribute('aria-disabled','true');state();});
 ctx.click('hover-restore',()=>{valid=true;scene.removeAttribute('aria-disabled');state();});
 for(const selector of ['[data-hover-main]','[data-hover-sub]','[data-hover-rarity]','[data-hover-liquid]'])ctx.on(ctx.$(selector),'input',updateContent);
 ctx.on(document,'visibilitychange',()=>{if(document.hidden)hide(true);});
 const resize=new ResizeObserver(()=>{if(shown)position();});resize.observe(tip);
 ctx.own(()=>{disposed=true;clearDelay();ctx.clear(leaving);cancelMotion();resize.disconnect();});
 document.fonts.ready.then(()=>{if(!disposed){tree.refreshLayout();position();}});
 tree.setActive(ROOT,false);updateContent();state();
 ctx.status('CommonHoverTipPanel: original source hierarchy, five original sprites, source content sizing and RightTop placement. Native alpha clips are replayed; the unrecovered scene-blur shader is explicitly omitted.');
 // An explicit initial inspection lets the native component be reviewed on
 // phones without fabricating the game's skipped touch-hover behavior.
 show(true);
 return {tree,show,hide};
}
