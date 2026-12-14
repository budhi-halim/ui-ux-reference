/* Native component renderers. Measurements, glyph outlines and state artwork
   are linked in precision-navigation-evidence.json and foundations evidence.
   The surrounding specimen controls are inspection tools, not game chrome. */
import {renderNativeNavigation} from './precision-navigation-native.js';
import {fitNativeCanvas} from './precision-runtime.js';
import {animateSourceCurve,sourceCurveValue} from './precision-curves.js';
import {NAVIGATION_DATA as SOURCE} from './precision-navigation-data.js';
import {navigationRevisionData as REVISION} from './precision-navigation-revision-data.js';
import {resolveVectorAsset} from './vector-registry.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url = file => resolveVectorAsset(new URL(file,import.meta.url).href);
const cssRect=(r,x=0,y=0)=>`left:${r[0]-x}px;top:${r[1]-y}px;width:${r[2]}px;height:${r[3]}px;`;
function graphic(row,{x=0,y=0,stretch=false,className=''}={}) {
 const c=row.color,b=row.border;let paint='';
 if(row.file){
  if(row.spriteType===1&&b&&Object.values(b).some(v=>v>0))paint=`border-image:url('${url(row.file)}') ${b.w} ${b.z} ${b.y} ${b.x} fill / ${b.w}px ${b.z}px ${b.y}px ${b.x}px / 0 stretch;`;
  else paint=`background-image:url('${url(row.file)}');background-size:100% 100%;`;
  paint+=`opacity:${c.a};`;
 }else paint=`background:rgb(${c.r*255} ${c.g*255} ${c.b*255} / ${c.a});`;
 const size=stretch&&row.rect[2]>1800?`width:calc(100% + ${row.rect[2]-1872}px);`:'';
 return `<i class="pn-source-graphic ${className}" data-source-object="${row.id}" aria-hidden="true" style="${cssRect(row.rect,x,y)}${size}${paint}"></i>`;
}
function sourceMotion(ctx,node,clip,path,attribute,property,map,axis){
 const curve=SOURCE.motion[clip]?.curves.find(c=>c.path===path&&c.attribute===attribute);
 return animateSourceCurve(ctx,node,curve,property,map,axis);
}

function inventorySlot(api,index,{name='Item',count='',empty=false,flower=false,source=false}={}) {
 const bg=SOURCE.slotGraphics.find(x=>x.path.endsWith('/NormalBG'));
 return `<button type="button" class="pn-slot" data-slot="${index}"${source?' data-do="pn-pickup"':''}${flower?' data-flower="true"':''} data-empty="${empty}" aria-label="${empty?'Empty slot':esc(name)+', '+esc(count)+' owned'}"${empty?' disabled':''}>${graphic({...bg,rect:[0,0,120,120]})}<span class="pn-slot-art" aria-hidden="true">${empty?'':api.glyph(flower?1:index)}</span><span class="pn-slot-count">${empty?'':esc(count)}</span><i class="pn-slot-rarity" aria-hidden="true"></i><i class="pn-slot-carry-shade" aria-hidden="true"></i><i class="pn-slot-hover ef-sprite-item-hover-light" aria-hidden="true"></i></button>`;
}

function inventory(ctx,api) {
 let data={source:27,destination:76,capacity:24,carried:false},animations=[];
 const observed=[116,36,37,7,82,7,209,12,57,16,35,48,82,76,38,9,35,'6.95K','7.12K',10,87,8,11,25,15,30,133,69,119,14,22,12];
 const background=SOURCE.inventoryGraphics.filter(r=>r.active&&r.path.startsWith('InventoryPanel/BG/FullBG/BGNode/')&&!r.path.endsWith('/SmallBlurScene'));
 const icons=SOURCE.inventoryGraphics.filter(r=>r.active&&!r.path.startsWith('InventoryPanel/BG/')&&!r.path.includes('CloseButton'));
 const frame=SOURCE.inventoryExtraGraphics.filter(r=>r.path.includes('/Decos/'));
 const banner=SOURCE.inventoryExtraGraphics.find(r=>r.path.endsWith('/DepotContent/DropMask/Bg'));
 const extra=SOURCE.inventoryExtraGraphics.filter(r=>(r.path.endsWith('/QuickStash/ConfirmBtn')||r.path.endsWith('/QuickStash/ConfirmBtn/Icon')||r.path.endsWith('/ManualCraftBtn/BG/Bg')||r.path.endsWith('/ManualCraftBtn/BG/Line')));
 const close=SOURCE.inventoryGraphics.find(r=>r.path.endsWith('/CloseButton/Btn'));
 ctx.html(`<div class="pn-reference"><div class="pn-inventory-viewport"><div class="pn-inventory-native"><div class="pn-inventory-background"><div class="pn-inventory-blur"></div>${background.map(r=>graphic(r,{x:263,y:293,stretch:true})).join('')}</div><div class="pn-inventory-content"><div class="pn-inventory-depot" data-place="depot"><div class="pn-inventory-title pn-depot-title">Wuling Depot</div><div class="pn-inventory-depot-grid" aria-label="Depot items">${observed.map((n,i)=>inventorySlot(api,i,{name:i===13?'Flowers':'Depot item',count:n,flower:i===13})).join('')}</div><div class="pn-depot-target" hidden>${frame.map(r=>graphic(r,{className:r.path.split('/').at(-1)})).join('')}<div class="pn-depot-banner" style="${cssRect(banner.rect)}">${graphic({...banner,rect:[0,0,banner.rect[2],banner.rect[3]]})}<span>Drag to place in Depot</span></div></div><div class="pn-inventory-sort" aria-label="Default descending sort"><span>Default</span><img src="${url('precision-sort-assets/ui_main_menu_arrow.png')}" alt=""><i></i><span>DESC</span><img src="${url('precision-sort-assets/icon_order01.png')}" alt=""></div></div><div class="pn-inventory-bag"><div class="pn-inventory-title pn-bag-title">Backpack</div><div class="pn-inventory-capacity"><span>Capacity</span><span id="pn-capacity">24/40</span></div><div class="pn-inventory-bag-grid" aria-label="Backpack slots">${Array.from({length:40},(_,i)=>inventorySlot(api,i,{name:i===0?'Flowers':'Backpack item',count:[27,6,8,11,8][i]??'',source:i===0,flower:i===0,empty:i>4})).join('')}</div></div>${icons.map(r=>graphic(r)).join('')}${extra.map(r=>graphic(r)).join('')}<span class="pn-crafting-label">Crafting</span><button type="button" class="pn-quick-stash" data-do="pn-quick-stash">Quick Stash</button><button type="button" class="pn-inventory-close" data-do="pn-close" aria-label="Close inventory">${graphic({...close,rect:[17,17,44,44]})}</button></div><div class="pn-carried" data-source-owner="ItemForDragging" aria-hidden="true" hidden>${api.glyph(1)}<span>27</span></div></div></div><div class="n-inline-buttons">${api.mini('Pick up flowers','pn-pickup-accessible')}${api.mini('Place in Depot','pn-place-accessible')}${api.mini('Cancel pickup','pn-cancel')}${api.mini('Replay entry','pn-replay')}${api.mini('Reset transfer','pn-reset')}</div><p class="n-caption">InventoryPanel source geometry and sprites, including its distinct 120-unit inventory slots. Background, backpack and depot run their original separate curves. Select the flower stack, then select the depot; dragging and keyboard controls are also available. The carried ItemForDragging keeps the recorded artwork footprint under the same fit transform. Depot target entry, repeating border and matching-stack cue follow their source owners. The scene is a recording frame; item illustrations are inspection content.</p></div>`);
 const viewport=ctx.$('.pn-inventory-viewport'),scene=ctx.$('.pn-inventory-native'),fit=fitNativeCanvas(ctx,viewport,scene,2400,1500);
 const source=ctx.$('[data-do="pn-pickup"]'),destination=ctx.$('.pn-inventory-depot [data-flower]'),depot=ctx.$('.pn-inventory-depot-grid'),content=ctx.$('.pn-inventory-content'),depotRegion=ctx.$('.pn-inventory-depot'),bg=ctx.$('.pn-inventory-background'),carried=ctx.$('.pn-carried');
 const stop=()=>{animations.forEach(a=>a?.cancel());animations=[];};
 const replay=()=>{
  stop();scene.hidden=false;
  if(api.reduced())return;
  animations.push(sourceMotion(ctx,bg,'inventory_in','BG/FullBG/BGNode','m_SizeDelta.x','width',v=>`${v}px`),sourceMotion(ctx,bg,'inventory_in','BG/FullBG/BGNode','m_Alpha','opacity'),sourceMotion(ctx,content,'inventory_in','Content','m_Alpha','opacity'),sourceMotion(ctx,depotRegion,'inventory_in','Content/DepotNode','m_Alpha','opacity'));
  ctx.status('Source inventory entry: right-anchored background width 0–200 ms, content 166.667–333.333 ms, depot 500–666.667 ms.');
 };
 const target=ctx.$('.pn-depot-target'),bannerGroup=ctx.$('.pn-depot-banner'),bannerText=bannerGroup.querySelector('span');
 const cue=document.createElement('i');cue.className='pn-matching-stack';cue.setAttribute('aria-hidden','true');cue.style.backgroundImage=`url("${url(REVISION.matchingStack.sprite.file)}")`;cue.hidden=true;destination.append(cue);
 let targetFrame=0,targetStart=0,gesture=null,suppressClick=false;
 const clipCurve=(name,path,attribute)=>REVISION.clips[name].curves.find(c=>c.path===path&&c.attribute===attribute);
 const dropClip=REVISION.clips.itembagcontent_drophint_in,borderClip=REVISION.clips.depotcontent_deco_loop;
 function targetPaint(elapsed){
  const entry=api.reduced()?dropClip.duration:elapsed;
  bannerGroup.style.transform=`scaleX(${sourceCurveValue(clipCurve(dropClip.name,'Bg','Scale'),entry,'x')})`;
  bannerGroup.style.opacity=sourceCurveValue(clipCurve(dropClip.name,'Bg','m_Alpha'),entry);
  bannerText.style.opacity=sourceCurveValue(clipCurve(dropClip.name,'Bg/Text','m_fontColor.a'),entry);
  // Color-alpha curves replace the serialized Image alpha, as in Unity.
  for(const name of ['DecoLine03','DecoLine02']){
   const el=target.querySelector('.'+name),t=api.reduced()?0:elapsed%borderClip.duration;
   el.style.opacity=sourceCurveValue(clipCurve(borderClip.name,name,'m_Color.a'),t);
   const scale=sourceCurveValue(clipCurve(borderClip.name,name,'Scale'),t,'x');el.style.transform=`scale(${scale})`;
  }
 }
 const stopTarget=()=>{cancelAnimationFrame(targetFrame);targetFrame=0;};
 const startTarget=()=>{stopTarget();targetStart=performance.now();targetPaint(0);if(api.reduced())return;const tick=now=>{if(!data.carried||ctx.signal?.aborted)return;targetPaint((now-targetStart)/1000);targetFrame=requestAnimationFrame(tick);};targetFrame=requestAnimationFrame(tick);};
 const sync=()=>{
  source.querySelector('.pn-slot-count').textContent=data.source||'';source.dataset.empty=String(!data.source);source.disabled=!data.source;source.dataset.carried=String(data.carried);source.setAttribute('aria-pressed',String(data.carried));source.setAttribute('aria-label',data.source?`Flowers, ${data.source} owned`:'Empty slot');
  destination.querySelector('.pn-slot-count').textContent=data.destination;destination.setAttribute('aria-label',`Flowers, ${data.destination} owned`);ctx.$('#pn-capacity').textContent=`${data.capacity}/40`;
  target.hidden=!data.carried;cue.hidden=!data.carried;
  const buttonAlpha=data.carried?.699999988079071:1;ctx.$('.pn-inventory-sort').style.opacity=buttonAlpha;ctx.$('.pn-quick-stash').style.opacity=buttonAlpha;for(const row of [...icons,...extra].filter(r=>r.path.includes('/ItemBagButtons/')||r.path.includes('/DepotContent/BottomNode/'))){const e=ctx.$(`[data-source-object="${row.id}"]`);if(e)e.style.opacity=row.color.a*buttonAlpha;}
  if(!data.carried){carried.hidden=true;stopTarget();}
  ctx.$('[data-do="pn-place-accessible"]').disabled=!data.carried;ctx.$('[data-do="pn-cancel"]').disabled=!data.carried;ctx.$('[data-do="pn-pickup-accessible"]').disabled=!data.source;
 };
 const carryAt=e=>{const r=scene.getBoundingClientRect(),[w,h]=REVISION.drag.size,[px,py]=REVISION.drag.pivot;carried.style.left=`${(e.clientX-r.left)/fit.scale-w*px}px`;carried.style.top=`${(e.clientY-r.top)/fit.scale-h*(1-py)}px`;carried.hidden=false;};
 const pickup=()=>{if(!data.source||data.carried)return;stop();data.carried=true;sync();startTarget();ctx.status('27 flowers picked up. Source quantity and 24/40 capacity remain unchanged until a valid drop.');};
 const place=()=>{if(!data.carried)return;data=api.transferStack(data,'depot');sync();ctx.status('Transfer committed: 76 + 27 = 103 flowers; backpack capacity 24/40 → 23/40. The source slot remains empty.');};
 const cancel=()=>{data.carried=false;sync();ctx.status('Pickup canceled. No quantities or capacity changed.');};
 ctx.click('pn-pickup',()=>{if(suppressClick){suppressClick=false;return;}pickup();});ctx.click('pn-pickup-accessible',pickup);ctx.click('pn-place-accessible',place);ctx.click('pn-cancel',cancel);ctx.click('pn-replay',replay);ctx.click('pn-reset',()=>{data={source:27,destination:76,capacity:24,carried:false};sync();replay();});ctx.click('pn-quick-stash',()=>{if(data.source){pickup();place();}});
 ctx.click('pn-close',()=>{stop();scene.hidden=true;data.carried=false;sync();ctx.status('Inventory closed. Replay entry reopens the same local state.');});
 ctx.on(depot,'click',()=>{if(data.carried)place();});
 // One native-unit ghost replaces the browser drag snapshot. A browser snapshot
 // ignores the inspection transform and previously caused a second, enlarged item.
 ctx.on(source,'dragstart',e=>e.preventDefault());
 ctx.on(source,'pointerdown',e=>{if(e.button!==0||!data.source)return;suppressClick=false;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};source.setPointerCapture(e.pointerId);});
 ctx.on(source,'pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;if(e.clientX!==gesture.x||e.clientY!==gesture.y){gesture.dragged=true;pickup();carryAt(e);}});
 ctx.on(source,'pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dragged=gesture.dragged;gesture=null;if(source.hasPointerCapture(e.pointerId))source.releasePointerCapture(e.pointerId);if(!dragged)return;suppressClick=true;const b=depot.getBoundingClientRect();if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)place();else cancel();});
 ctx.on(source,'pointercancel',()=>{gesture=null;suppressClick=true;cancel();});
 ctx.on(scene,'pointermove',e=>{if(data.carried)carryAt(e);});
 ctx.on(scene,'pointerleave',()=>{if(!gesture)carried.hidden=true;});
 ctx.on(ctx.stage,'keydown',e=>{if(e.key==='Escape'&&data.carried){e.preventDefault();cancel();}});
 ctx.own(stopTarget);
 ctx.own(stop);sync();replay();
}

/** ItemBigWithToggle. The caller supplies owner-specific artwork/rarity/content.
 * The default icon is deliberately empty: a made-up icon is not native artwork.
 * `attributes` is internal trusted markup for the owning renderer's handlers.
 */
export function nativeItem({name='Item',count='',index=0,selected=false,disabled=false,art='',newBadge=false,attributes='',rarity=null}={}) {
  return `<button type="button" class="n-item" data-native-item data-item-index="${index}" aria-label="${esc(name)}${count!==''?`, ${esc(count)} owned`:''}" aria-pressed="${Boolean(selected)}"${disabled?' disabled':''}${rarity?` style="--rarity:${esc(rarity)}"`:''} ${attributes}>
    <i class="ef-item-normal" aria-hidden="true"></i>
    <i class="ef-item-selected" aria-hidden="true"><i class="ef-item-selection-fill ef-sprite-item-selected-bg"></i><i class="ef-item-frame ef-art-item-selected-frame"></i></i>
    <i class="ef-item-hover-fill ef-sprite-item-hover-light" aria-hidden="true"></i><i class="ef-item-hover-line ef-sprite-item-hover-line" aria-hidden="true"></i>
    ${art?`<span class="ef-native-item-art" aria-hidden="true">${art}</span>`:'<i class="ef-native-item-empty" aria-hidden="true"></i>'}
    <strong>${esc(name)}</strong><span class="n-item-count">${esc(count)}</span>
    <i class="ef-item-rarity ef-sprite-item-rarity-line" aria-hidden="true"></i>
    ${newBadge?'<span class="ef-item-new" aria-hidden="true"><i class="ef-item-new-bg"></i><span>NEW</span></span>':''}
  </button>`;
}

function itemSelection(ctx, id, api) {
  const isGrid=id==='grid', isShop=id==='purchase-grid';
  const names=api.fixtureNames || ['Iron','Carbon','Ferrium','Protocol record'];
  const total=isGrid?18:isShop?3:4;
  let selected=0;
  const art=i=>api.glyph(i);
  const cards=Array.from({length:total},(_,i)=>`<div class="precision-item-sample">${nativeItem({name:names[i%names.length],count:isGrid?'':isShop?(i+1)*150:[12,76,3,1][i],index:i,selected:i===0,disabled:!isGrid&&!isShop&&i===3,art:art(i),newBadge:!isGrid&&i===0})}<span class="precision-item-sample-name">${esc(names[i%names.length])}</span></div>`).join('');
  ctx.html(`<div class="precision-item-library"><p class="n-fixture-note">ITEMBIGWITHTOGGLE / SOURCE COMPONENT</p><div class="precision-item-gallery" role="group" aria-label="Item state specimens">${cards}</div><div class="n-selection-detail"><span class="n-caption">Selected</span><strong id="precision-selected-name">${esc(names[0])}</strong></div><p class="n-caption">Original 180 × 180 component, source frame and paper artwork, proportional count glyphs, separate hover and selection tracks. Item illustrations and names are inspection content. The labels below the cards belong to this library; the native name node is inactive.</p></div>`);
  ctx.$$('[data-native-item]').forEach((button,i)=>ctx.on(button,'click',()=>{
    selected=i;
    ctx.$$('[data-native-item]').forEach((other,j)=>other.setAttribute('aria-pressed',String(j===selected)));
    button.querySelector('.ef-item-new')?.remove();
    ctx.$('#precision-selected-name').textContent=names[selected%names.length];
    ctx.status(`${names[selected%names.length]} selected. Hover is independent; the NEW marker clears only on selection.`);
  }));
}

function typography(ctx) {
  ctx.html(`<div class="precision-type-library"><p class="n-fixture-note">RECOVERED FONT FILES / SOURCE ROLE MAP</p><section class="precision-type-sample"><h3>Default English interface</h3><p class="precision-type-body">Equipment preparation — select a material and continue.</p><p class="precision-type-digits">0123456789 / 27 + 76 = 103</p><p class="n-caption">DefaultFont_EN_Static and EN_Dynamic both reference the embedded HarmonyOS Sans SC Medium. The Unity text component uses weight 400 with this actual Medium face. Its proportional digit widths are preserved.</p></section><section class="precision-type-sample"><h3>Source size specimens</h3><div class="precision-type-scale">${[[18,'Weapon skill metadata'],[26,'Filter option'],[30,'Action label / item count'],[36,'Filter heading'],[48,'Quantity value']].map(([size,label])=>`<div><span class="n-caption">${size} native units</span><p style="font-size:${size}px;line-height:${size*49/42}px">${label}</p></div>`).join('')}</div><p class="n-caption">EN_Static: point size 42, line height 49, ascent 39, descent −10, baseline 0. The browser face uses those same ascent/descent metrics.</p></section><section class="precision-type-sample"><h3>Explicit alternative font roles</h3><p class="precision-type-max" data-ef-font-id="120345677">MAX</p><p class="n-caption">Novecento Bold is explicitly bound to the weapon-skill MaxText role (18 native units). It is not used as a universal heading font.</p><p class="precision-type-bender" data-ef-font-id="1110194545">BENDER / 0123456789</p><p class="n-caption">Bender Bold is recovered from the source and can be inspected here. None of the 579 audited text components assigned it as the default interface face.</p></section><p class="n-caption">The font outlines are original. Unity TMP SDF bold dilation is a separate rasterization operation; this library does not replace it with an invented CSS weight.</p></div>`);
  ctx.status('Displaying actual recovered font outlines and source role assignments.');
}

export function renderPrecisionNavigation(ctx,id,api) {
  if(renderNativeNavigation(ctx,id,api))return true;
  if(['selection','grid','purchase-grid'].includes(id)){itemSelection(ctx,id,api);return true;}
  if(id==='typography'){typography(ctx);return true;}
  if(id==='inventory'){inventory(ctx,api);return true;}
  return false;
}
