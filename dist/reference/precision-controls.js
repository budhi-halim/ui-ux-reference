/** Endfield NumberSelector + ShopDetailPanel. All scene measurements are native
 * source units; precision-controls-evidence.json records their owning objects.
 * Presentation scale and fixture data are deliberately separate from geometry. */
import {fitNativeCanvas,nativeEasing} from './precision-runtime.js';
import {quantityCapsuleMarkup,quantityCapsuleGeometry} from './capsule-geometry.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=()=>{const mode=document.documentElement.dataset.motion;return mode?mode==='reduced':matchMedia('(prefers-reduced-motion: reduce)').matches;};
const bound=(n,min,max)=>Math.max(min,Math.min(max,n));

export function sourceQuantityProfile(repeat){
 if(repeat<=0)return {interval:0,amount:1,snap:false};
 if(repeat<=3)return {interval:500,amount:10,snap:true};
 if(repeat<=6)return {interval:500,amount:100,snap:false};
 if(repeat<=9)return {interval:500,amount:500,snap:false};
 return {interval:repeat<=12?500:250,amount:1000,snap:false};
}
/** Exact integer path is also used by ERP counts without a business maximum.
 * BigInt is a browser data adaptation; source repeat amounts/timing stay intact. */
export function sourceQuantityAdvance(value,direction,repeat,min,max){
 if(![1,-1].includes(direction))return value;
 const exact=typeof value==='bigint'||typeof min==='bigint'||typeof max==='bigint'||max===null;
 if(exact){
  const integer=n=>typeof n==='bigint'?n:Number.isSafeInteger(n)?BigInt(n):null;
  const v=integer(value),lo=integer(min),hi=max===null?null:integer(max);
  if(v===null||lo===null||(max!==null&&hi===null)||(hi!==null&&lo>hi))return value;
  const p=sourceQuantityProfile(repeat),amount=BigInt(p.amount),dir=BigInt(direction);
  // BigInt division truncates toward zero. These helpers preserve source floor/ceil
  // semantics on negative integer domains too.
  const floor=(n,d)=>n/d-(n<0n&&n%d!==0n?1n:0n);
  const ceil=(n,d)=>n/d+(n>0n&&n%d!==0n?1n:0n);
  let next=p.snap?(direction>0?floor(v,amount)+1n:ceil(v,amount)-1n)*amount:v+dir*amount;
  if(next<lo)next=lo;if(hi!==null&&next>hi)next=hi;
  return typeof value==='bigint'||max===null?next:Number(next);
 }
 if(!Number.isSafeInteger(value)||!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||min>max)return value;
 const p=sourceQuantityProfile(repeat);
 const next=p.snap?(direction>0?Math.floor(value/p.amount)+1:Math.ceil(value/p.amount)-1)*p.amount:value+direction*p.amount;
 return bound(next,min,max);
}
function lifecycle(ctx){
 const ac=new AbortController();let disposed=false;const timers=new Set();let removeOwner=()=>{};
 const api={signal:ac.signal,on:(n,e,f,o={})=>n?.addEventListener(e,f,{...o,signal:ac.signal}),later:(f,t)=>{const id=setTimeout(()=>{timers.delete(id);if(!disposed)f();},t);timers.add(id);return id;},clear:id=>{clearTimeout(id);timers.delete(id);},get disposed(){return disposed;},dispose(){if(disposed)return;disposed=true;ac.abort();timers.forEach(clearTimeout);timers.clear();removeOwner();}};
 removeOwner=ctx.own(api.dispose);return api;
}
function bindRepeater(life,button,direction,get,set,min,max){
 let hold=null,timer=null,suppress=false;
 const stop=()=>{const old=hold;hold=null;life.clear(timer);timer=null;button.classList.remove('is-held');if(old?.pointer!=null&&button.hasPointerCapture?.(old.pointer)){try{button.releasePointerCapture(old.pointer);}catch{}}};
 const step=repeat=>{const next=sourceQuantityAdvance(get(),direction,repeat,min,max);if(next===get()){stop();return false;}set(next);if(button.disabled)stop();return true;};
 const tick=()=>{if(!hold||life.disposed||!button.isConnected||document.hidden||button.disabled||button.closest('[hidden],[inert]')){stop();return;}const p=hold;timer=life.later(()=>{if(hold!==p)return;step(p.repeat);if(hold){p.repeat++;tick();}},sourceQuantityProfile(p.repeat).interval);};
 const start=(pointer,key)=>{stop();if(button.disabled)return;hold={pointer,key,repeat:1};button.classList.add('is-held');if(pointer!=null){try{button.setPointerCapture(pointer);}catch{}}step(0);if(hold)tick();};
 life.on(button,'pointerdown',e=>{if(e.button!==0||e.isPrimary===false||button.disabled)return;e.preventDefault();suppress=true;button.focus({preventScroll:true});start(e.pointerId,null);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])life.on(button,type,()=>{stop();life.later(()=>suppress=false,0);});
 life.on(button,'keydown',e=>{if(![' ','Enter'].includes(e.key))return;e.preventDefault();if(e.repeat||button.disabled)return;suppress=true;start(null,e.key);});
 life.on(button,'keyup',e=>{if(![' ','Enter'].includes(e.key))return;e.preventDefault();stop();life.later(()=>suppress=false,0);});
 life.on(button,'blur',()=>{stop();suppress=false;});
 life.on(button,'click',e=>{if(e.detail===0&&!suppress&&!button.disabled)step(0);});
 life.on(window,'blur',stop);life.on(document,'visibilitychange',stop);life.on(life.signal,'abort',stop);
 return stop;
}
const endpoint=(kind,label)=>`<button type="button" class="pc-end pc-${kind}" aria-label="${esc(label)}"><span class="pc-end-bg" aria-hidden="true"></span><span class="pc-glyph pc-glyph-${kind}" aria-hidden="true"></span></button>`;

/** Exact connected variants. Host does not get resized; optional fit wraps the
 * native control in an inspector viewport. Editable value is a web adaptation. */
export function mountPrecisionQuantity(ctx,host,{variant='gear',min=1,max=99999,value=1,onChange=()=>{},onInvalid=()=>{},fit=false,label='Quantity'}={}){
 const sizes={gear:[400,105],compact:[322,80],endpoints:[450,96],exchange:[827,80]};const size=sizes[variant]||sizes.gear;
 const exact=typeof value==='bigint'||typeof min==='bigint'||typeof max==='bigint'||max===null;
 const parse=n=>{if(typeof n==='number'&&!Number.isSafeInteger(n))return null;const raw=String(n??'').trim();if(!/^-?\d+$/.test(raw))return null;try{const v=BigInt(raw);return exact?v:(v>=BigInt(Number.MIN_SAFE_INTEGER)&&v<=BigInt(Number.MAX_SAFE_INTEGER)?Number(v):null);}catch{return null;}};
 const lo=parse(min),hi=max===null?null:parse(max);
 if(lo===null||(max!==null&&hi===null)||(hi!==null&&lo>hi))throw new TypeError('Quantity bounds must be whole integers.');
 const clamp=n=>n<lo?lo:hi!==null&&n>hi?hi:n;
 const initial=parse(value);if(initial===null)throw new TypeError('Quantity value must be a whole integer.');
 const endpoints=['endpoints','exchange'].includes(variant);
 host.innerHTML=`<div class="pc-quantity pc-quantity-${esc(variant)}" role="group" aria-label="${esc(label)}">${endpoints?endpoint('min','Minimum '+label):''}<span class="pc-quantity-bg pc-concentric-track" aria-hidden="true">${quantityCapsuleMarkup(variant)}</span>${endpoint('minus','Decrease '+label)}<input class="pc-quantity-input" type="text" role="spinbutton" inputmode="numeric" aria-label="${esc(label)}" aria-valuemin="${lo}"${hi===null?'':` aria-valuemax="${hi}"`} value="${esc(initial)}" data-source-control data-ef-tmp-style="1">${endpoint('plus','Increase '+label)}${endpoints&&hi!==null?endpoint('max','Maximum '+label):''}</div>`;
 const root=host.firstElementChild,input=root.querySelector('input'),minus=root.querySelector('.pc-minus'),plus=root.querySelector('.pc-plus'),first=root.querySelector('.pc-min'),last=root.querySelector('.pc-max');
 // The browser's selected-text line box is66 source units, while some owning
 // tracks are shorter. Clip paint to the actual visible capsule diameter, not
 // font ascent/descent, which varies with OS rasterization and display scale.
 const selectionInset=Math.max(0,(66-quantityCapsuleGeometry(variant).radius*2)/2);
 input.style.clipPath=`inset(${selectionInset}px 0)`;
 const life=lifecycle(ctx);let current=clamp(initial),valid=true;
 const textMeasure=document.createElement('canvas').getContext('2d');
 const fitDigits=()=>{if(!textMeasure)return;textMeasure.font="400 48px "+getComputedStyle(input).fontFamily;const width=textMeasure.measureText(input.value||'0').width;input.style.fontSize=Math.min(48,48*180/Math.max(180,width))+'px';input.style.webkitTextStrokeWidth=(1.819948059*Math.min(1,180/Math.max(180,width)))+'px';};
 const sync=()=>{fitDigits();minus.disabled=!valid||current<=lo;plus.disabled=!valid||(hi!==null&&current>=hi);if(first)first.disabled=minus.disabled;if(last)last.disabled=plus.disabled;input.setAttribute('aria-valuenow',String(current));};
 const set=n=>{const parsed=parse(n);if(life.disposed||parsed===null)return;current=clamp(parsed);valid=true;input.value=String(current);input.removeAttribute('aria-invalid');input.setCustomValidity('');sync();onChange(current);};
 life.on(input,'input',()=>{const n=parse(input.value);valid=n!==null&&n>=lo&&(hi===null||n<=hi);if(!valid){input.setAttribute('aria-invalid','true');input.setCustomValidity(hi===null?'Enter a whole quantity at or above '+lo+'.':'Enter a whole quantity from '+lo+' to '+hi+'.');sync();onInvalid(input.value);return;}current=n;input.removeAttribute('aria-invalid');input.setCustomValidity('');sync();onChange(current);});
 life.on(input,'keydown',e=>{if(e.key==='Home'||(e.key==='End'&&hi!==null)){e.preventDefault();set(e.key==='Home'?lo:hi);}else if(['ArrowUp','ArrowDown'].includes(e.key)&&valid){e.preventDefault();set(sourceQuantityAdvance(current,e.key==='ArrowUp'?1:-1,0,lo,hi));}});
 bindRepeater(life,minus,-1,()=>current,set,lo,hi);bindRepeater(life,plus,1,()=>current,set,lo,hi);
 life.on(first,'click',()=>set(lo));life.on(last,'click',()=>set(hi));
 if(fit)fitNativeCanvas(ctx,host,root,...size);set(current);document.fonts?.ready.then(()=>{if(!life.disposed)fitDigits();});
 return {root,input,nativeSize:size,get value(){return valid?current:null;},set,dispose:life.dispose};
}

/** ShopDetailPanel/Common/NumberSelector:66px endpoint nodes,300×66 slider,
 * exact47px track,51×50 handle. It uses the SAME NumberSelector repeat gears. */
export function mountPrecisionSlider(ctx,host,{min=1,max=5,value=1,onChange=()=>{},label='Purchase quantity',formatValue=String,ariaValue=(n,max)=>`${n} of ${max}`}={}){
 host.innerHTML=`<div class="pc-shop-selector" role="group" aria-label="${esc(label)}">${endpoint('minus','Decrease '+label)}<span class="pc-limit pc-limit-min">${esc(formatValue(min))}</span><div class="pc-slider"><span class="pc-slider-bg" aria-hidden="true"></span><span class="pc-slider-fill" aria-hidden="true"></span><span class="pc-slider-handle" aria-hidden="true"></span><input type="range" aria-label="${esc(label)}" min="${min}" max="${max}" step="1" value="${value}"></div><span class="pc-limit pc-limit-max">${esc(formatValue(max))}</span>${endpoint('plus','Increase '+label)}</div>`;
 const root=host.firstElementChild,range=root.querySelector('input'),rail=root.querySelector('.pc-slider'),minus=root.querySelector('.pc-minus'),plus=root.querySelector('.pc-plus');
 const life=lifecycle(ctx);let current=bound(value,min,max),pointer=null;
 const set=n=>{if(life.disposed||!Number.isFinite(n))return;current=bound(Math.round(n),min,max);const f=max===min?0:(current-min)/(max-min);root.style.setProperty('--pc-fraction',f);range.value=String(current);range.setAttribute('aria-valuetext',ariaValue(current,max));minus.disabled=current<=min;plus.disabled=current>=max;root.hidden=max===min;onChange(current);};
 const point=e=>{const b=rail.getBoundingClientRect();const x=(e.clientX-b.left)*300/b.width;set(min+bound((x-23.199996948242188)/251,0,1)*(max-min));};
 life.on(range,'pointerdown',e=>{if(e.button!==0||e.isPrimary===false||max===min)return;e.preventDefault();pointer=e.pointerId;range.focus({preventScroll:true});range.setPointerCapture?.(pointer);root.classList.add('is-sliding');point(e);});
 life.on(range,'pointermove',e=>{if(e.pointerId===pointer)point(e);});
 const stop=()=>{pointer=null;root.classList.remove('is-sliding');};
 for(const e of ['pointerup','pointercancel','lostpointercapture','blur'])life.on(range,e,stop);
 life.on(range,'input',()=>set(Number(range.value)));life.on(window,'blur',stop);life.on(document,'visibilitychange',stop);
 bindRepeater(life,minus,-1,()=>current,set,min,max);bindRepeater(life,plus,1,()=>current,set,min,max);set(current);
 return {root,range,nativeSize:[604.7000122070312,80],get value(){return current;},set,dispose:life.dispose};
}

export function mountPrecisionPurchaseStrip(ctx,host,{min=1,max=5,value=1,price=50,onChange=()=>{},fit=false}={}){
 host.innerHTML='<div class="pc-purchase-strip"><span class="pc-strip-bg" aria-hidden="true"></span><pre class="pc-strip-deco" aria-hidden="true">///  /////////.\n//////////////  ///  ///////\n/////////</pre><div class="pc-strip-number"><span class="pc-strip-label">Purchase<br>QTY</span><output class="pc-strip-value"></output></div><div class="pc-strip-selector"></div><div class="pc-strip-cost"><span class="pc-cost-divider" aria-hidden="true"></span><span>Total Cost</span><span class="pc-total-layout"><span class="pc-currency pc-currency-dark" aria-hidden="true"></span><output class="pc-strip-total"></output></span></div></div>';
 const root=host.firstElementChild,count=root.querySelector('.pc-strip-value'),total=root.querySelector('.pc-strip-total');
 const slider=mountPrecisionSlider(ctx,root.querySelector('.pc-strip-selector'),{min,max,value,onChange:n=>{count.textContent=n;total.textContent=(n*price).toLocaleString('en-US');onChange(n);}});
 if(fit)fitNativeCanvas(ctx,host,root,1600,84);
 return {root,get value(){return slider.value;},set:slider.set,dispose:slider.dispose};
}

export function renderPrecisionControls(ctx,id){
 if(!['quantity','compact','endpoints','slider'].includes(id))return false;
 const title={quantity:'Craft quantity',compact:'Component quantity',endpoints:'Use crate',slider:'Purchase quantity'}[id];
 ctx.html(`<div class="pc-specimen"><div class="pc-control-viewport"></div><div class="pc-inspector-state" role="status"></div></div>`);
 const host=ctx.$('.pc-control-viewport'),state=ctx.$('.pc-inspector-state');
 const onChange=n=>{state.textContent=id==='slider'?`Selected ${n} · Total cost ${n*50}`:`${title} · ${n}`;ctx.status(state.textContent);};
 if(id==='slider'){
  let strip;const draw=max=>{strip?.dispose();host.replaceChildren();strip=mountPrecisionPurchaseStrip(ctx,host,{max,fit:true,onChange});};draw(5);
  const toggle=document.createElement('label');toggle.className='n-checkline';toggle.innerHTML='<input type="checkbox"> Stock is fixed at one';ctx.stage.querySelector('.pc-specimen').append(toggle);ctx.on(toggle.querySelector('input'),'change',e=>draw(e.target.checked?1:5));
 }else mountPrecisionQuantity(ctx,host,{variant:{quantity:'gear',compact:'compact',endpoints:'endpoints'}[id],min:id==='compact'?0:1,max:id==='compact'?20:id==='endpoints'?100:99999,value:id==='compact'?0:1,fit:true,label:title,onChange,onInvalid:()=>{state.textContent='Enter a whole value within the selector bounds.';}});
 return true;
}

function capsule(){return '<button type="button" class="n-action pc-purchase-confirm" data-native-capsule data-tone="accent" data-icon="interactive" style="--ef-unit:1px;--ef-action-width:401"><i class="ef-action-bg ef-sprite-btn-common-normal-bg" aria-hidden="true"></i><i class="ef-action-shadow ef-sprite-btn-common-bg-shadow" aria-hidden="true"></i><i class="ef-action-deco-clip ef-sprite-btn-common-mask" aria-hidden="true"><i class="ef-action-contour"></i></i><i class="ef-action-outline ef-sprite-line-common-btn-bg-outline" aria-hidden="true"></i><span class="ef-action-content"><i class="ef-action-line ef-sprite-deco-btnline" aria-hidden="true"></i><span class="ef-action-label">Purchase</span></span><i class="n-suffix" aria-hidden="true"></i></button>';}
const close='<button type="button" class="pc-purchase-close" aria-label="Close purchase"><i></i><i></i><i></i><i></i></button>';

/** Source-native Purchase scene. Embedded fixture; caller can provide a dialog
 * host without changing geometry. Scene remains2400×1500 at every viewport. */
export function mountPrecisionPurchase(ctx,host,{stock=5,price=50,owned=0,onClose=()=>{},onPurchase=()=>{},fit=true}={}){
 host.innerHTML=`<div class="pc-purchase-scene" role="group" aria-label="Purchase item reference"><div class="pc-purchase-dim"></div><div class="pc-purchase-white"><div class="pc-purchase-footer-bg"></div></div><div class="pc-purchase-bgdeco"></div><header class="pc-purchase-header"><div class="pc-purchase-title"><span class="pc-shop-icon" aria-hidden="true"></span><span class="pc-title-slashes" aria-hidden="true">//</span><span>Purchase</span></div>${close}<div class="pc-header-line"></div></header><div class="pc-purchase-center"><div class="pc-item"><span class="pc-item-corner pc-item-corner-one"></span><span class="pc-item-corner pc-item-corner-two"></span><span class="pc-item-ring"></span><span class="pc-item-art" aria-label="Yazhen Syringe C — supplied recording artwork"></span><span class="pc-item-square"></span><span class="pc-item-square-two"></span></div><div class="pc-item-info"><div class="pc-item-title"><div class="pc-item-name"><i></i><span>Yazhen Syringe [C]</span><small>Tactical</small></div><div class="pc-owned"><span>Owned</span><i></i><output>${owned}</output></div></div><div class="pc-stock"><span>Stock</span><i></i><output>${stock}</output></div><div class="pc-unit-price"><span>Price</span><span class="pc-currency pc-currency-light" aria-hidden="true"></span><output>${price}</output></div><div class="pc-info-rule"></div><div class="pc-item-description"><p>Use this tactical to restore the operator's HP.</p><p>Can only be administered via subcutaneous injection.</p></div></div><span class="pc-purchase-watermark" aria-hidden="true"></span><div class="pc-full-strip"></div></div><footer class="pc-purchase-footer">${capsule()}</footer></div>`;
 const scene=host.firstElementChild,life=lifecycle(ctx),q=s=>scene.querySelector(s);let bought=false;
 const strip=mountPrecisionPurchaseStrip(ctx,q('.pc-full-strip'),{max:stock,price,onChange:n=>ctx.status(`Purchase quantity ${n}; total cost ${n*price}.`)});
 const animations=new Set();const animate=(node,frames,options)=>{const a=ctx.animate(node,frames,{fill:'both',...options});if(a)animations.add(a);return a;};
 const clear=()=>{animations.forEach(a=>a.cancel());animations.clear();};
 const enter=()=>{clear();scene.hidden=false;bought=false;q('.pc-purchase-confirm').disabled=false;if(reduced())return;
  animate(q('.pc-purchase-white'),[{width:'40px'},{width:'1754px'}],{duration:200.00000298,easing:nativeEasing.width});
  animate(q('.pc-purchase-white'),[{opacity:0},{opacity:1}],{duration:83.333335817,easing:nativeEasing.alpha});
  animate(q('.pc-purchase-dim'),[{opacity:0},{opacity:1}],{duration:166.666671634,easing:nativeEasing.alpha});
  for(const n of [q('.pc-purchase-header'),q('.pc-purchase-center'),q('.pc-purchase-footer'),q('.pc-purchase-bgdeco')])animate(n,[{opacity:0},{opacity:1}],{duration:166.666671633,delay:166.666671634,easing:nativeEasing.alpha});
  animate(q('.pc-purchase-center'),[{transform:'translateX(10px)'},{transform:'translateX(0)'}],{duration:249.999985099,delay:166.666671634,easing:nativeEasing.position});
  animate(q('.pc-item-corner-one'),[{transform:'translate(50px,50px)'},{transform:'translate(0,0)'}],{duration:416.666656733,easing:nativeEasing.position});
  animate(q('.pc-item-corner-two'),[{translate:'-49.5px -50px'},{translate:'0 0'}],{duration:416.666656733,easing:nativeEasing.position});
  animate(q('.pc-item-ring'),[{opacity:0},{opacity:1}],{duration:416.666656733,easing:nativeEasing.alpha});
  animate(q('.pc-item-square'),[{opacity:0,offset:0},{opacity:.501960814,offset:1/3},{opacity:0,offset:2/3},{opacity:.501960814,offset:1}],{duration:99.99999404,delay:250,easing:nativeEasing.alpha});
  animate(q('.pc-item-square-two'),[{opacity:0,offset:0},{opacity:.501960814,offset:1/3},{opacity:0,offset:2/3},{opacity:.501960814,offset:1}],{duration:100.00000894,delay:166.666671634,easing:nativeEasing.alpha});
 };
 const leave=()=>{clear();if(reduced()){scene.hidden=true;onClose();return;}for(const n of [q('.pc-purchase-header'),q('.pc-purchase-center'),q('.pc-purchase-footer'),q('.pc-purchase-bgdeco')])animate(n,[{opacity:1},{opacity:0}],{duration:33.3333350718,easing:nativeEasing.alpha});animate(q('.pc-purchase-white'),[{width:'1754px'},{width:'40px'}],{duration:133.333340287,easing:nativeEasing.width});animate(q('.pc-purchase-white'),[{opacity:1},{opacity:0}],{duration:33.3333387971,delay:100.00000149,easing:nativeEasing.alpha});animate(q('.pc-purchase-dim'),[{opacity:1},{opacity:0}],{duration:133.333340287,easing:nativeEasing.alpha});life.later(()=>{scene.hidden=true;onClose();},133.333340287);};
 life.on(q('.pc-purchase-close'),'click',leave);life.on(q('.pc-purchase-confirm'),'click',()=>{if(bought)return;bought=true;onPurchase({quantity:strip.value,total:strip.value*price});ctx.status(`Purchased ${strip.value} fixture units for ${strip.value*price}.`);leave();});
 life.on(scene,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();leave();}});
 if(fit)fitNativeCanvas(ctx,host,scene,2400,1500);
 ctx.own(clear);enter();return {scene,strip,enter,close:leave,dispose(){clear();strip.dispose();life.dispose();}};
}
export function renderPrecisionPurchase(ctx){
 ctx.html('<div class="pc-purchase-viewport"></div><div class="pc-purchase-inspector"><button type="button" class="n-mini" data-do="pc-purchase-replay">Replay purchase entry</button></div>');
 const purchase=mountPrecisionPurchase(ctx,ctx.$('.pc-purchase-viewport'));ctx.click('pc-purchase-replay',purchase.enter);return true;
}
