/** CommonToggle geometry and authored on/off tracks, reused by browser controls.
 * The fixed artwork plane is separate from the native button hit area.
 * Source: precision-foundations-evidence.json / toggle. The native On/Off owner
 * has overlapping layout cells; longer ERP labels expand travel from their
 * measured bounds rather than inheriting that overlap. One semantic switch.
 */
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function fitToggleFont(labels,measure,{minimum=18,maximum=26,width=76}={}){
  const longest=Math.max(0,...labels.map(text=>Number(measure(String(text),maximum))||0));
  return Math.max(minimum,Math.min(maximum,longest?maximum*width/longest:maximum));
}
export function toggleLayout(labels,measure){
  const fontSize=fitToggleFont(labels,measure);
  const textWidth=Math.max(0,...labels.map(text=>Number(measure(String(text),fontSize))||0));
  const labelWidth=Math.max(76,textWidth),selectedWidth=112+labelWidth-76;
  // SelectedBG and text share their centers. The opposite label must begin
  // outside the selected rectangle, including the widest text in either state.
  const travel=Math.max(79,Math.ceil((selectedWidth+textWidth)/2));
  return {fontSize,textWidth,labelWidth,selectedWidth,travel,width:selectedWidth+travel-8,labelCellWidth:selectedWidth-12};
}
export function sourceToggleMarkup({label='Choice',values=['on','off'],labels=['On','Off'],value=values[0],style='dark',className='',ariaLabels=labels,checkedValue=values[1],disabled=false}={}){
  if(values.length!==2||labels.length!==2||new Set(values).size!==2)throw new TypeError('A source toggle requires two distinct values and two labels.');
  const index=Math.max(0,values.indexOf(value));
  return `<button type="button" class="n-native-toggle source-toggle ${esc(className)}" data-native-toggle data-source-toggle data-source-control data-style="${style==='light'?'light':'dark'}" data-value="${index?'off':'on'}" data-toggle-value="${esc(values[index])}" data-toggle-checked-value="${esc(checkedValue)}" role="switch" aria-checked="${values[index]===checkedValue}" aria-label="${esc(label)}" aria-description="${esc(ariaLabels[index]??labels[index])}"${disabled?' disabled aria-disabled="true"':''}><span class="source-toggle-art" aria-hidden="true"><i class="ef-toggle-track ef-sprite-toggle-track" aria-hidden="true"></i><i class="n-toggle-bg" aria-hidden="true"><i class="ef-toggle-fill ef-sprite-toggle-selected"></i><i class="ef-toggle-ring ef-sprite-toggle-selected-ring"></i><i class="ef-toggle-deco"></i></i><i class="ef-toggle-hover ef-sprite-toggle-selected" aria-hidden="true"></i>${values.map((v,i)=>`<span class="source-toggle-option" data-source-value="${esc(v)}" data-source-label="${esc(ariaLabels[i]??labels[i])}" data-selected="${i===index}" aria-hidden="true"><span class="ef-toggle-label">${esc(labels[i])}</span></span>`).join('')}</span></button>`;
}
export function mountSourceToggle(host,{value=host.dataset.toggleValue,onChange=()=>{},signal}={}){
  const events=new AbortController(),options=[...host.querySelectorAll('[data-source-value]')];
  if(options.length!==2)throw new TypeError('Expected sourceToggleMarkup with two choices.');
  let disposed=false,frame=0;
  const canvas=document.createElement('canvas'),measure=canvas.getContext('2d');
  function refresh(){
    if(disposed||!measure)return;
    const style=getComputedStyle(options[0]);
    const layout=toggleLayout(options.map(n=>n.textContent),(text,fontSize)=>{measure.font=`${style.fontWeight} ${fontSize}px ${style.fontFamily}`;return measure.measureText(text).width;});
    for(const [key,value] of Object.entries({font:layout.fontSize,width:layout.width,travel:layout.travel,'selected-width':layout.selectedWidth,'label-width':layout.labelWidth,'cell-width':layout.labelCellWidth}))host.style.setProperty(`--source-toggle-${key}`,String(value));
  }
  function setValue(next,{notify=false}={}){
    if(disposed)return;
    const i=options.findIndex(option=>option.dataset.sourceValue===String(next));
    if(i<0)return;
    value=options[i].dataset.sourceValue;host.dataset.toggleValue=value;host.dataset.value=i?'off':'on';
    host.setAttribute('aria-checked',String(value===host.dataset.toggleCheckedValue));
    host.setAttribute('aria-description',options[i].dataset.sourceLabel||options[i].textContent);
    options.forEach((option,j)=>{option.dataset.selected=String(i===j);});
    if(notify)onChange(value);
  }
  const on=(type,fn)=>host.addEventListener(type,fn,{signal:events.signal});
  const disabled=()=>host.disabled||host.getAttribute('aria-disabled')==='true';
  on('click',()=>{if(disabled())return;const i=options.findIndex(option=>option.dataset.sourceValue===String(value));setValue(options[i===0?1:0].dataset.sourceValue,{notify:true});});
  // Space and Enter use the browser's one native button activation. Directional
  // keys are deterministic without creating two tab stops or duplicate clicks.
  on('keydown',event=>{
    if(disabled()||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const index=['ArrowLeft','Home'].includes(event.key)?0:1;
    event.preventDefault();setValue(options[index].dataset.sourceValue,{notify:true});
  });
  host.dataset.toggleInitializing='true';setValue(value);refresh();
  frame=requestAnimationFrame(()=>{delete host.dataset.toggleInitializing;});
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;observer?.observe(host);
  document.fonts?.ready.then(()=>{if(!disposed)refresh();});
  function dispose(){if(disposed)return;disposed=true;events.abort();observer?.disconnect();cancelAnimationFrame(frame);signal?.removeEventListener('abort',dispose);}
  if(signal?.aborted)dispose();else signal?.addEventListener('abort',dispose,{once:true});
  return{getValue:()=>value,setValue,refresh,dispose};
}
