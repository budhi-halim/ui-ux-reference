/** CommonFilter TagCell layers and state tracks. Original values are indexed in
 * precision-filter-evidence.json. Native and adapted callers share this code. */
export const FILTER_OPTION_GEOMETRY=Object.freeze({width:504,height:70,inset:2,labelLeft:27.25,labelTop:11.5,labelWidth:400,labelHeight:50,fontSize:26,circleRight:31.5,circleTop:20.5,circleSize:29,checkInset:1.25,checkSize:26.5,borderSlice:11});
export const FILTER_OPTION_EASE=Object.freeze({smooth:'cubic-bezier(.3333333432674408,0,.6666666567325592,1)',incoming:'cubic-bezier(.3333333432674408,0,0,1)',outgoing:'cubic-bezier(1,0,.6666666567325592,1)'});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=name=>new URL('./precision-filter-assets/'+name,import.meta.url).href;
function picture(name,cls,{asMasks=false,resolve=url=>url}={}){const url=resolve(asset(name));return asMasks?`<i class="${cls}" style="--source-choice-sprite:url('${esc(url)}')" aria-hidden="true"></i>`:`<img class="${cls}" src="${esc(url)}" alt="" aria-hidden="true" draggable="false">`;}
export function filterIndicatorLayers(options={}){return picture('circle_common_p10.png','pf-empty-circle',options)+picture('btn_common_confirm_icon.png','pf-check-circle',options);}
export function filterOptionLayers(label,options={}){
 const url=(options.resolve||((url)=>url))(asset('line_common_s5_p2.png'));
 const frame=options.asMasks?`<i class="pf-option-frame" aria-hidden="true" style="--source-choice-sprite:url('${esc(url)}')"></i>`:`<i class="pf-slice pf-option-frame" aria-hidden="true" style="border-image-source:url('${esc(url)}');border-image-slice:11 fill;border-image-width:11px;"></i>`;
 return `${frame}<i class="pf-selected" aria-hidden="true"></i><i class="pf-hover" aria-hidden="true"></i><span class="pf-option-name">${esc(label)}</span><span class="pf-state-circle" aria-hidden="true">${filterIndicatorLayers(options)}</span>`;
}
export function paintFilterOption(button,on,{animate=false,reduced=false,run,syncAria=true,colors={normal:'rgb(167 167 167)',selected:'rgb(31.7547136545 31.7547136545 31.7547136545)'}}={}){
 const selected=button.querySelector('.pf-selected'),text=button.querySelector('.pf-option-name'),check=button.querySelector('.pf-check-circle');
 for(const node of [selected,text,check])node?.getAnimations().forEach(a=>a.cancel());
 if(syncAria&&button.getAttribute('aria-checked')!==String(on))button.setAttribute('aria-checked',String(on));
 if(!animate||reduced||!run)return;
 run(selected,[{transform:`scaleX(${on?0:1})`},{transform:`scaleX(${on?1:0})`}],166.6666716337204,0,on?FILTER_OPTION_EASE.incoming:FILTER_OPTION_EASE.outgoing);
 run(text,[{color:on?colors.normal:colors.selected},{color:on?colors.selected:colors.normal}],83.3333358168602,on?0:83.3333358168602);
 run(check,[{opacity:on?0:1},{opacity:on?1:0}],on?100.00000149011612:83.3333358168602,on?66.66667014360428:0);
}
