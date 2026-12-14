/** Two visual candidates over the same native checkbox. Endfield uses the
 * existing CommonFilter TagCell indicator; Center Bloom is approved sharp #206.
 * Changing the preference never replaces inputs, clears selections or commits.
 */
import {sourceCheckboxMarkup,installAdaptedChoicePrimitives} from './adapted-choice-primitives.js';
import {sourceActionMarkup} from './native-components.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const CHECKBOX_STYLES=Object.freeze(['endfield','center-bloom']);
const brackets='<path class="cb206__border" d="M9 4H4V20H9"/><path class="cb206__border" d="M15 4H20V20H15"/>';
const staticBrackets='<path class="cb206__static-border" d="M9 4H4V20H9"/><path class="cb206__static-border" d="M15 4H20V20H15"/>';
export function centerBloomArtwork(){
  return `<span class="a-center-bloom-art" aria-hidden="true"><span class="cb206__visual"><svg class="cb206__svg cb206__animated" viewBox="0 0 24 24" focusable="false"><rect class="cb206__fill" x="7" y="7" width="10" height="10"/>${brackets}<path class="cb206__mixed" d="M7 12H17"/></svg><svg class="cb206__svg cb206__endpoint cb206__endpoint--off" viewBox="0 0 24 24" focusable="false">${staticBrackets}</svg><svg class="cb206__svg cb206__endpoint cb206__endpoint--on" viewBox="0 0 24 24" focusable="false"><rect class="cb206__static-fill" x="7" y="7" width="10" height="10"/><g transform="rotate(90 12 12)">${staticBrackets}</g></svg><svg class="cb206__svg cb206__endpoint cb206__endpoint--mixed" viewBox="0 0 24 24" focusable="false"><g transform="rotate(90 12 12)">${staticBrackets}</g><path class="cb206__static-mixed" d="M7 12H17"/></svg></span></span>`;
}
export function checkboxMarkup(options={}){
  const {style,...sourceOptions}=options;
  return sourceCheckboxMarkup(sourceOptions).replace('<label class="','<label'+(CHECKBOX_STYLES.includes(style)?` data-checkbox-preview="${style}"`:'')+' class="');
}
export function installCheckboxComparisonStyling(host,{signal}={}){
  let disposed=false;
  function enhance(){
    if(disposed)return;
    for(const owner of host.querySelectorAll('.a-source-check')){
      if(owner.classList.contains('a-checkbox-comparable'))continue;
      const input=owner.querySelector('input[type="checkbox"]');
      const art=owner.querySelector('.a-source-check-art');if(!input||!art)continue;
      owner.classList.add('a-checkbox-comparable');
      // Decoration is added alongside the existing source artwork. The original
      // input and every attribute, listener and selection state stay untouched.
      const slot=document.createElement('span');slot.className='a-checkbox-art-slot';slot.setAttribute('aria-hidden','true');
      art.before(slot);slot.append(art);slot.insertAdjacentHTML('beforeend',centerBloomArtwork());
    }
  }
  const observer=new MutationObserver(enhance);observer.observe(host,{childList:true,subtree:true});enhance();
  function dispose(){if(disposed)return;disposed=true;observer.disconnect();signal?.removeEventListener('abort',dispose);}
  if(signal?.aborted)dispose();else signal?.addEventListener('abort',dispose,{once:true});
  return{enhance,dispose};
}
export function checkboxGroupState(rows,selected){
  const chosen=new Set(selected),available=rows.filter(row=>!row.disabled),count=available.reduce((sum,row)=>sum+Number(chosen.has(row.id)),0);
  return{checked:available.length>0&&count===available.length,indeterminate:count>0&&count<available.length,selectedCount:count,availableCount:available.length};
}
export function updateCheckboxSelection(rows,selected,id,checked){
  const chosen=new Set(selected),valid=new Map(rows.map(row=>[row.id,row]));
  if(id==='all')for(const row of rows){if(!row.disabled){if(checked)chosen.add(row.id);else chosen.delete(row.id);}}
  else if(valid.has(id)&&!valid.get(id).disabled){if(checked)chosen.add(id);else chosen.delete(id);}
  return rows.filter(row=>chosen.has(row.id)).map(row=>row.id);
}
let sequence=0;
export function mountCheckboxComparison(host,{preferences=()=>({checkbox:'center-bloom'}),onStatus=()=>{}}={}){
  const events=new AbortController(),id=`checkbox-comparison-${++sequence}`;
  const rows=[{id:'soybean',label:'Soybean · dry',detail:'MAT-001'},{id:'culture',label:'Tempe culture',detail:'MAT-002'},{id:'pouch',label:'Food pouch · 65 g',detail:'MAT-003'}];
  let selected=['soybean','culture'];const options={tax:true,reserve:false};
  const option=(style,key,label,checked=false,disabled=false)=>checkboxMarkup({style,label,checked,attributes:`id="${id}-${style}-${key}" data-check-option="${key}"${disabled?' disabled':''}`});
  const rowCheck=(style,key,label)=>checkboxMarkup({style,label,checked:selected.includes(key),attributes:`id="${id}-${style}-${key}" data-check-row="${key}"`});
  const button=(label,action)=>sourceActionMarkup(label,action,'white','confirm').replace('class="n-action"','class="n-action a-native-action"').replace('data-do=','data-checkbox-action=');
  host.innerHTML=`<div class="a-eyebrow">SWEET TIMES / CHECKBOX COMPARISON</div><p class="a-muted">Both columns share the same settings and selection. Change either column to compare the two designs in action.</p><div class="a-checkbox-compare-grid">${CHECKBOX_STYLES.map(style=>`<section class="a-card a-checkbox-panel" data-checkbox-preview="${style}"><header><h3>${style==='endfield'?'Endfield':'Center Bloom'}</h3><p class="a-muted">${style==='endfield'?'Original CommonFilter selection indicator':'Approved sharp-cornered checkbox #206'}</p></header><div class="a-checkbox-example-options"><h4>Document settings</h4>${option(style,'tax','Prices include tax',true)}${option(style,'reserve','Reserve stock on confirmation')}${option(style,'locked','Closed period · read only',true,true)}</div><div class="a-checkbox-example-list"><h4>Choose materials</h4><div class="a-checkbox-select-all">${rowCheck(style,'all','Select all materials')}<span class="a-checkbox-count" data-selected-count></span></div><div role="group" aria-label="${style==='endfield'?'Endfield':'Center Bloom'} material selection">${rows.map(row=>`<div class="a-checkbox-record">${rowCheck(style,row.id,row.label)}<small>${esc(row.detail)}</small></div>`).join('')}</div></div></section>`).join('')}</div><div class="a-actions">${button('Select all','all')}${button('Clear selection','clear')}</div><p class="a-status" role="status" aria-live="polite" data-checkbox-status></p><p class="a-muted">Center Bloom is the default for form choices and bulk selection. Selectable record and tag rows keep the Endfield checkmark. The nearby control lets you compare both styles here; Cushion is reserved for the alternative UI.</p>`;
  const styling=installCheckboxComparisonStyling(host,{signal:events.signal});
  const choices=installAdaptedChoicePrimitives(host,{signal:events.signal});
  const on=(node,event,handler)=>node.addEventListener(event,handler,{signal:events.signal});
  function paint({animate=true,announce=false}={}){
    const group=checkboxGroupState(rows,selected);
    for(const input of host.querySelectorAll('[data-check-option]'))if(input.dataset.checkOption in options)input.checked=options[input.dataset.checkOption];
    for(const input of host.querySelectorAll('[data-check-row]')){
      if(input.dataset.checkRow==='all'){input.checked=group.checked;input.indeterminate=group.indeterminate;}
      else input.checked=selected.includes(input.dataset.checkRow);
    }
    host.querySelectorAll('[data-selected-count]').forEach(node=>node.textContent=`${group.selectedCount} / ${group.availableCount}`);choices.refresh(animate);
    const message=`${group.selectedCount} of ${group.availableCount} materials selected · prices ${options.tax?'include':'exclude'} tax · stock reservation ${options.reserve?'on':'off'}.`;
    host.querySelector('[data-checkbox-status]').textContent=message;if(announce)onStatus(message);
  }
  on(host,'change',event=>{
    const input=event.target;
    if(input.dataset.checkRow)selected=updateCheckboxSelection(rows,selected,input.dataset.checkRow,input.checked);
    else if(input.dataset.checkOption in options)options[input.dataset.checkOption]=input.checked;
    else return;paint({announce:true});
  });
  on(host,'click',event=>{
    const action=event.target.closest('[data-checkbox-action]')?.dataset.checkboxAction;if(!action)return;
    selected=updateCheckboxSelection(rows,selected,'all',action==='all');paint({announce:true});
  });
  paint({animate:false});onStatus(`Checkbox comparison ready. Current adapted preview: ${preferences().checkbox==='center-bloom'?'Center Bloom':'Endfield'}.`);
  return()=>{events.abort();styling.dispose();choices.dispose();host.getAnimations?.({subtree:true}).forEach(a=>a.cancel());host.replaceChildren();};
}
