import {filterOptionLayers,paintFilterOption} from './precision-filter-option.js';
/**
 * CommonFilterPanel, reconstructed from the bound prefab, three controllers and
 * five legacy clips. Every design constant is indexed in precision-filter-evidence.json.
 * The inspector scales one 2400 × 1500 scene; it never rearranges the source grid.
 */
const ASSETS='./precision-filter-assets/';
const EASE={smooth:'cubic-bezier(.3333333432674408,0,.6666666567325592,1)',incoming:'cubic-bezier(.3333333432674408,0,0,1)',outgoing:'cubic-bezier(1,0,.6666666567325592,1)'};
export const FILTER_NATIVE_SIZE=Object.freeze({width:2400,height:1500,contentWidth:1750,contentHeight:960});
const GROUPS=[
 {id:'attributes',title:'Attributes',mode:'AND',labels:['Strength','Agility','Intellect','Will','Main Attribute','Secondary Attribute']},
 {id:'stats',title:'Other Stats',mode:'OR',labels:['ATK','HP','Critical Rate','Arts Intensity','Treatment Bonus','Physical DMG Bonus','ULT Efficiency','Basic Attack DMG Bonus','Battle Skill DMG Bonus','Combo Skill DMG Bonus','Ultimate DMG Bonus','DMG vs. Staggered Bonus','Main Attribute','Arts DMG','Cryo & Electric DMG','Final DMG Reduction','Secondary Attribute','All Skill DMG','Heat & Nature DMG']},
 {id:'sets',title:'Set Type',mode:'OR',labels:['Type 50 Yinglung','Swordmancer','Grizzled Edge','MI Security','Tide Surge','Pulser Labs','AIC Heavy','Deep Rampart','AIC Fieldwork','Frontiers','Xiranflow',"Aburrey's Legacy",'Mordvolt Resistant','Æthertech','Hot Work','Eternal Xiranite','AIC Light','Armored MSGR','Roving MSGR','Qingbo','Mordvolt Insulation','Catastrophe','LYNX','Bonekrusha','Non-Set']}
];
const keyFor=tags=>[...tags].sort().join('|');
// These are observed recording states, not a fabricated inventory. Unknown counts
// stay unknown. Exact zero subsets remain zero when another AND group is added.
const RECORDED_COUNTS=new Map([
 [['attributes:0'],84],
 [['attributes:0','attributes:3'],30],
 [['attributes:0','attributes:1','attributes:3'],0],
 [['stats:8'],14],
 [['stats:5','stats:8'],31],
 [['stats:2','stats:5','stats:8'],39],
 [['stats:5'],17],
 [['attributes:2','stats:5'],0]
].map(([tags,count])=>[keyFor(tags),count]));
export function recordedFilterCount(tags){
 if(!tags.size)return null;
 const exact=RECORDED_COUNTS.get(keyFor(tags));if(exact!==undefined)return exact;
 // Only adding AND requirements preserves the recorded zero. Adding a tag to
 // an OR group can admit new results and must not be inferred as zero.
 const mainZero=['attributes:0','attributes:1','attributes:3'].every(t=>tags.has(t));
 const secondZero=tags.has('attributes:2')&&tags.has('stats:5')&&![...tags].some(t=>t.startsWith('stats:')&&t!=='stats:5');
 return mainZero||secondZero?0:undefined;
}
export function filterPasses(item,tags){
 return GROUPS.every(group=>{
  const selected=[...tags].filter(t=>t.startsWith(group.id+':'));
  if(!selected.length)return true;
  const values=new Set(item[group.id]||[]);
  return group.mode==='AND'?selected.every(t=>values.has(t)):selected.some(t=>values.has(t));
 });
}
const asset=name=>new URL(ASSETS+name,import.meta.url).href;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image=(name,cls,style='')=>`<img class="${cls}" src="${asset(name)}" alt="" aria-hidden="true" draggable="false" style="${style}">`;
const slice=(name,cls,slices,widths=slices,style='')=>`<i class="pf-slice ${cls}" aria-hidden="true" style="border-image-source:url('${asset(name)}');border-image-slice:${slices} fill;border-image-width:${String(widths).split(' ').map(n=>n+'px').join(' ')};${style}"></i>`;

/** Inspector-only zoom. zoom=1 means fit, higher multipliers permit native detail inspection. */
export function fitPrecisionFilter(ctx,viewport,space,scene){
 let zoom=1;
 const fit=()=>{const factor=viewport.clientWidth/FILTER_NATIVE_SIZE.width*zoom;scene.style.transform=`scale(${factor})`;space.style.width=FILTER_NATIVE_SIZE.width*factor+'px';space.style.height=FILTER_NATIVE_SIZE.height*factor+'px';scene.dataset.nativeScale=String(factor);viewport.dataset.zoom=String(zoom);};
 const observer=new ResizeObserver(fit);observer.observe(viewport);ctx.own(()=>observer.disconnect());
 ctx.on(viewport,'precision-zoom',e=>{const next=Number(e.detail?.zoom);if(Number.isFinite(next)&&next>0){zoom=next;fit();}});
 fit();return fit;
}

export function renderPrecisionFilter(ctx,api={}){
 const reduced=api.reduced||(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 let committed=new Set(),draft=new Set(),open=false,closing=false,serial=0;
 const activeAnimations=new Set();
 const run=(node,frames,duration,delay=0,easing=EASE.smooth)=>{
  if(!node)return null;
  const a=ctx.animate(node,frames,{duration:reduced()?0:duration,delay:reduced()?0:delay,easing,fill:'both'});
  if(a){activeAnimations.add(a);a.finished.then(()=>activeAnimations.delete(a),()=>activeAnimations.delete(a));}return a;
 };
 const cancelMotion=()=>{activeAnimations.forEach(a=>a.cancel());activeAnimations.clear();ctx.$('.pf-scene')?.getAnimations({subtree:true}).forEach(a=>a.cancel());};
 const groups=GROUPS.map((group,g)=>{
  const rows=Math.ceil(group.labels.length/3),height=76+rows*70+(rows-1)*10;
  return `<section class="pf-group" role="group" aria-labelledby="pf-group-${g}" style="height:${height}px"><div class="pf-group-title"><span id="pf-group-${g}">${esc(group.title)}</span></div><div class="pf-options">${group.labels.map((label,i)=>`<button type="button" class="pf-option" role="checkbox" aria-checked="false" data-filter-tag="${group.id}:${i}" aria-label="${esc(group.title+': '+label)}">${filterOptionLayers(label)}</button>`).join('')}</div></section>`;
 }).join('');
 ctx.html(`<div class="pf-reference"><div class="pf-viewport" aria-label="Interactive CommonFilter specimen"><div class="pf-fit-space"><div class="pf-scene" data-native-width="2400" data-native-height="1500"><svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="pf-save-outline-tint" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".24705882370471954 0 0 0 0 0 .24705882370471954 0 0 0 0 0 .2666666805744171 0 0 0 0 0 1 0"/></filter></defs></svg>${image('recorded-gear-backdrop.webp','pf-recorded-backdrop')}<button type="button" class="pf-mask" data-filter-close aria-label="Close filter without saving" tabindex="-1" hidden></button><div class="pf-content" role="dialog" aria-modal="false" aria-label="Filter" hidden>
 <div class="pf-background">${slice('bg_common_pop_filter.png','pf-panel-art','65')}<div class="pf-bottom-background">${slice('bg_common_05_00_00_05_p2.png','pf-footer-art','9 3 9 8')}<i class="pf-footer-hatch" aria-hidden="true"></i></div><div class="pf-checker-mask">${image('deco_spaceshiproom_bg_r20.png','pf-checker')}</div>${image('deco_filter_bg.png','pf-watermark')}</div>
 <header class="pf-header"><span class="pf-title">FILTER</span><button class="pf-close" data-filter-close type="button" aria-label="Close filter without saving">${[1,2,3,4].map(n=>`<i class="pf-close-arm pf-close-${n}" aria-hidden="true"></i>`).join('')}</button><i class="pf-header-line" aria-hidden="true"></i></header>
 <div class="pf-list"><div class="pf-scroller" tabindex="-1"><div class="pf-groups">${groups}</div></div><div class="pf-scrollbar" role="scrollbar" aria-label="Filter options" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">${slice('common_scroll_bar_bg_p20.png','pf-scroll-track','4 0 3 0')}<div class="pf-scroll-area">${slice('common_scroll_bar_handle_p80.png','pf-scroll-handle','16 0 14 0')}</div></div></div>
 <footer class="pf-footer"><i class="pf-footer-line" aria-hidden="true"></i><div class="pf-result" hidden>${slice('bg_common_r19_p2.png','pf-result-bg','0 24 0 24')}<span>Results</span><span class="pf-result-count"></span></div><button class="pf-reset" type="button" aria-label="Reset filters">${image('btn_common_filter_reset_bg.png','pf-reset-bg')}${image('btn_common_exchange_icon_p2.png','pf-reset-icon')}</button><button class="pf-save" type="button" aria-label="Save filters">${slice('btn_common_bg_shadow.png','pf-save-shadow','0 56 0 56')}${slice('line_common_btn_bg_outline.png','pf-save-outline','0 48 0 48','0 48 0 48',"filter:url('#pf-save-outline-tint')")}${slice('btn_common_normal_bg.png','pf-save-normal','0 57 0 57')}<span class="pf-save-mask">${image('deco_btn_contour_lines.png','pf-save-topography')}</span><span class="pf-save-layout">${slice('deco_btnline.png','pf-save-line','0 12 0 10')}<span class="pf-save-text">Save</span></span>${image('icon_suffix_interactive.png','pf-save-icon')}</button></footer></div></div></div></div><div class="pf-inspector-actions n-inline-buttons"><button type="button" class="n-mini" data-do="pf-open">Replay entry</button><span class="n-caption pf-commit-status">No saved filter</span></div></div>`);
 ctx.stage.classList.add('pf-host');ctx.own(()=>ctx.stage.classList.remove('pf-host'));
 const viewport=ctx.$('.pf-viewport'),scene=ctx.$('.pf-scene'),content=ctx.$('.pf-content'),mask=ctx.$('.pf-mask'),header=ctx.$('.pf-header'),list=ctx.$('.pf-list'),footer=ctx.$('.pf-footer'),bottom=ctx.$('.pf-bottom-background'),watermark=ctx.$('.pf-watermark'),checker=ctx.$('.pf-checker-mask'),scroller=ctx.$('.pf-scroller'),scrollbar=ctx.$('.pf-scrollbar'),handle=ctx.$('.pf-scroll-handle'),result=ctx.$('.pf-result'),count=ctx.$('.pf-result-count'),reopen=ctx.$('[data-do="pf-open"]');
 fitPrecisionFilter(ctx,viewport,ctx.$('.pf-fit-space'),scene);
 const updateScrollbar=()=>{
  const areaHeight=602,total=scroller.scrollHeight,visible=scroller.clientHeight;
  const size=Math.min(1,visible/Math.max(1,total));handle.style.height=areaHeight*size+'px';
  const fraction=scroller.scrollTop/Math.max(1,total-visible);handle.style.top=fraction*(areaHeight-areaHeight*size)+'px';
  scrollbar.setAttribute('aria-valuenow',String(Math.round(fraction*100)));scrollbar.hidden=total<=visible;
 };
 ctx.on(scroller,'scroll',updateScrollbar,{passive:true});
 let dragging=null;
 ctx.on(scrollbar,'pointerdown',e=>{
  if(e.button!==0||!open||closing)return;
  e.preventDefault();const area=ctx.$('.pf-scroll-area').getBoundingClientRect(),rect=handle.getBoundingClientRect();
  dragging={pointerId:e.pointerId,grab:Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))};scrollbar.setPointerCapture(e.pointerId);
  if(e.clientY<rect.top||e.clientY>rect.bottom){dragging.grab=.5;moveScroll(e);}
 });
 function moveScroll(e){if(!dragging||e.pointerId!==dragging.pointerId)return;const area=ctx.$('.pf-scroll-area').getBoundingClientRect(),rect=handle.getBoundingClientRect();const travel=area.height-rect.height;const fraction=Math.max(0,Math.min(1,(e.clientY-area.top-dragging.grab*rect.height)/Math.max(1,travel)));scroller.scrollTop=fraction*(scroller.scrollHeight-scroller.clientHeight);}
 ctx.on(scrollbar,'pointermove',moveScroll);const release=()=>{dragging=null;};ctx.on(scrollbar,'pointerup',release);ctx.on(scrollbar,'pointercancel',release);ctx.on(scrollbar,'lostpointercapture',release);ctx.own(release);
 ctx.on(scrollbar,'keydown',e=>{let delta=0;if(e.key==='ArrowDown')delta=45;if(e.key==='ArrowUp')delta=-45;if(e.key==='PageDown')delta=scroller.clientHeight;if(e.key==='PageUp')delta=-scroller.clientHeight;if(e.key==='Home')delta=-scroller.scrollHeight;if(e.key==='End')delta=scroller.scrollHeight;if(delta){e.preventDefault();scroller.scrollTop+=delta;}});
 // Source vertical wheel sensitivity is 45 native units. Horizontal/Shift-wheel
 // belongs to the browser inspection viewport and must remain available at zoom.
 ctx.on(scroller,'wheel',e=>{if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();const ticks=e.deltaMode===1?e.deltaY:e.deltaY/100;scroller.scrollTop+=ticks*45;},{passive:false});
 const displayCount=animate=>{
  const value=recordedFilterCount(draft),wasHidden=result.hidden;result.hidden=draft.size===0;
  count.textContent=value===undefined?'—':value==null?'':String(value);
  if(!result.hidden&&wasHidden&&animate){run(result,[{transform:'translateX(-20.609901428222656px)'},{transform:'translateX(0)'}],666.6666865348816,0,EASE.incoming);run(result,[{opacity:0},{opacity:1}],666.6666865348816);}
 };
 const syncTile=(button,animate)=>paintFilterOption(button,draft.has(button.dataset.filterTag),{animate,reduced:reduced(),run});
 ctx.$$('[data-filter-tag]').forEach(b=>{
  ctx.on(b,'click',()=>{if(!open||closing)return;const tag=b.dataset.filterTag;draft.has(tag)?draft.delete(tag):draft.add(tag);syncTile(b,true);displayCount(true);const value=recordedFilterCount(draft);ctx.status(value===undefined?'Draft updated. This combination’s inventory count was not present in the supplied recording or source data; no count has been invented.':`Draft updated${draft.size?`; ${value} recorded results`:''}. Save applies the draft; closing discards it.`);});
  ctx.on(b,'keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const bs=[...b.closest('.pf-options').querySelectorAll('button')],i=bs.indexOf(b),n=i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key]);if(bs[n]){bs[n].focus({preventScroll:true});bs[n].scrollIntoView({block:'nearest',inline:'nearest'});}});
 });
 function setOpen(){
  serial++;closing=false;cancelMotion();open=true;draft=new Set(committed);content.hidden=false;mask.hidden=false;content.inert=false;scroller.scrollTop=0;
  ctx.$$('[data-filter-tag]').forEach(b=>syncTile(b,false));displayCount(false);updateScrollbar();reopen.textContent='Replay entry';
  run(content,[{width:'100px'},{width:'1750px'}],200.00000298023224,0,EASE.outgoing);run(content,[{opacity:0},{opacity:1}],83.3333358168602);
  run(mask,[{opacity:0},{opacity:.6980392336845398}],166.6666716337204);
  run(header,[{transform:'translateX(10px)'},{transform:'translateX(0)'}],416.666641831398,166.6666716337204,EASE.incoming);
  run(header,[{opacity:0},{opacity:1}],416.666641831398,166.6666716337204);
  run(footer,[{transform:'translateX(10px)'},{transform:'translateX(0)'}],416.666641831398,166.6666716337204);
  run(footer,[{opacity:0},{opacity:1}],416.666641831398,166.6666716337204);
  run(list,[{transform:'translateX(10px)'},{transform:'translateX(0)'}],166.6666567325592,250,EASE.incoming);run(list,[{opacity:0},{opacity:1}],166.6666567325592,250);
  run(bottom,[{opacity:0},{opacity:1}],383.33331048488617,200.00000298023224);
  run(checker,[{opacity:0},{opacity:1}],166.6666716337204,166.6666716337204);
  run(watermark,[{transform:'translateX(10px)'},{transform:'translateX(0)'}],416.666641831398,166.6666716337204,EASE.incoming);run(watermark,[{opacity:0},{opacity:.05098039284348488}],416.666641831398,166.6666716337204);
  ctx.status('Filter opened. Native source geometry and motion; the gear screen beneath it is a still from the supplied recording.');
 }
 function close(save=false){
  if(!open||closing)return;closing=true;content.inert=true;const generation=++serial;cancelMotion();
  if(save){committed=new Set(draft);ctx.$('.pf-commit-status').textContent=committed.size?`Saved: ${[...committed].map(tag=>{const [g,i]=tag.split(':');return GROUPS.find(x=>x.id===g).labels[Number(i)];}).join(' · ')}`:'No saved filter';}
  run(content,[{width:'1750px'},{width:'100px'}],133.33334028720856,0,EASE.outgoing);run(content,[{opacity:1},{opacity:0}],33.33333879709244,100.00000149011612);
  run(header,[{opacity:1},{opacity:0}],100.00000149011612);run(footer,[{opacity:1},{opacity:0}],100.00000149011612);run(list,[{opacity:1},{opacity:0}],33.33333507180214);run(bottom,[{opacity:1},{opacity:0}],33.33333507180214);
  run(checker,[{opacity:1},{opacity:0}],83.3333358168602);run(watermark,[{opacity:.05098039284348488},{opacity:0}],83.3333358168602);run(mask,[{opacity:.6980392336845398},{opacity:0}],133.33334028720856);
  const finish=()=>{if(generation!==serial)return;open=false;closing=false;content.hidden=true;mask.hidden=true;reopen.textContent='Open filter';reopen.focus({preventScroll:true});ctx.status(save?'Saved the local filter draft.':'Closed without saving; the saved filter is unchanged.');};
  if(reduced())finish();else ctx.later(finish,133.33334028720856);
 }
 ctx.$$('[data-filter-close]').forEach(b=>ctx.on(b,'click',()=>close(false)));
 ctx.on(ctx.$('.pf-reset'),'click',()=>{if(!open||closing)return;draft.clear();ctx.$$('[data-filter-tag]').forEach(b=>syncTile(b,b.getAttribute('aria-checked')==='true'));displayCount(false);ctx.status('Draft cleared. Results are hidden until another tag is selected. Saved tags remain unchanged.');});
 ctx.on(ctx.$('.pf-save'),'click',()=>close(true));ctx.click('pf-open',setOpen);
 ctx.on(scene,'keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();close(false);}});
 ctx.own(()=>{serial++;cancelMotion();});
 setOpen();
 document.fonts?.ready.then(()=>{if(!ctx.signal?.aborted)updateScrollbar();});
 return true;
}
