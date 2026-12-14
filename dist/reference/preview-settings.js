/* Browser/ERP preview controls. Semantic preferences are not game settings.
   Pure exports remain importable by Node; browser work starts only on install. */
import {sourceToggleMarkup,mountSourceToggle} from './source-toggle.js';
export const SETTING_OPTIONS=Object.freeze({
  theme:['system','light','dark'],motion:['system','normal','reduced'],range:['auto','hdr','sdr'],gamut:['auto','p3','srgb'],
  renderer:['auto','css'],contrast:['system','standard','high'],transparency:['system','normal','reduced'],
  density:['comfortable','compact','touch'],text:['100','125','150','200'],texture:['on','off'],glow:['on','off'],
  focus:['keyboard','always','off'],locale:['id-ID','en-US'],currency:['IDR','USD'],accent:['peach','pink'],checkbox:['center-bloom','endfield'],
  dropdown:['context','native','approved'],popupDirection:['auto','down','up'],shadow:['on','off']
});
export const DEFAULT_SETTINGS=Object.freeze(Object.fromEntries(Object.entries(SETTING_OPTIONS).map(([key,values])=>[key,values[0]])));
export function normalizeSettings(input={}){
  return Object.fromEntries(Object.entries(SETTING_OPTIONS).map(([key,values])=>[key,values.includes(String(input[key]))?String(input[key]):DEFAULT_SETTINGS[key]]));
}
export function resolveSettings(input={},capabilities={}){
  const p=normalizeSettings(input),c=capabilities;
  return {...p,theme:p.theme==='system'?(c.dark?'dark':'light'):p.theme,
    motion:p.motion==='system'?(c.reduced?'reduced':'normal'):p.motion,
    contrast:c.forcedColors?'forced':p.contrast==='system'?(c.highContrast?'high':'standard'):p.contrast,
    transparency:p.transparency==='system'?(c.reducedTransparency?'reduced':'normal'):p.transparency,
    range:p.range!=='sdr'&&c.hdr&&p.renderer!=='css'&&!c.forcedColors?'hdr-requested':'sdr',
    gamut:p.gamut!=='srgb'&&c.p3&&!c.forcedColors?'p3':'srgb'};
}
export function settingsFromURL(url){
  const params=new URL(url,'https://reference.invalid/').searchParams,result={};
  for(const key of Object.keys(DEFAULT_SETTINGS))if(params.has(`p_${key}`))result[key]=params.get(`p_${key}`);
  return result;
}
export function settingsURL(url,settings){
  const out=new URL(url,'https://reference.invalid/');out.searchParams.delete('embed');
  // Retired comparison settings must not override code-owned component policy.
  for(const key of ['dropdownSearch','dropdownSearchThreshold','scrollbarEnds'])out.searchParams.delete(`p_${key}`);
  for(const [key,value] of Object.entries(normalizeSettings(settings)))out.searchParams.set(`p_${key}`,value);
  return out.href;
}
export function coreCombination(index){
  const value=((Math.trunc(Number(index)||0)%8)+8)%8;
  return{theme:value&4?'dark':'light',motion:value&2?'reduced':'normal',range:value&1?'sdr':'hdr'};
}
export function normalizePreviewContext(input={}){
  const context=Object.fromEntries(['checkboxes','dropdown','shadow','hdr'].map(key=>[key,input[key]===true]));
  // Existing dropdown callers expose both controls; a source-only menu can now
  // expose placement without promising an unsupported style alternative.
  context.popupDirection=input.popupDirection===undefined?context.dropdown:input.popupDirection===true;
  return context;
}
export function previewSettingApplies(key,context={}){
  if(!Object.hasOwn(SETTING_OPTIONS,key))return false;
  const c=normalizePreviewContext(context);
  if(key==='checkbox')return c.checkboxes;
  if(key==='dropdown')return c.dropdown;
  if(key==='popupDirection')return c.popupDirection;
  if(key==='shadow')return c.shadow;
  if(['range','gamut','renderer','glow'].includes(key))return c.hdr;
  return true;
}
/** Requested range is deliberately absent: only a submitted visible surface
 * can establish that a canvas output path is currently being presented. */
export function previewOutputSummary(status,{renderer='auto',hdrContext=true}={}){
  if(renderer==='css'||!hdrContext)return'HTML / CSS';
  if(!status)return'Checking graphics output…';
  const output=status.mode==='hdr-webgpu'?'HDR':status.mode==='sdr-webgpu'?'SDR':null;
  if(!output)return'HTML / CSS';
  const presentation=output==='HDR'?'hdr-surfaces':'sdr-surfaces';
  if(status.presentation===presentation&&status.renderedRegions>0)return`${output} canvas active`;
  return`${output} ready · HTML/CSS visible`;
}
const LABELS={theme:'Appearance',motion:'Motion',range:'Dynamic range',gamut:'Color gamut',renderer:'Renderer',contrast:'Contrast',transparency:'Transparency',density:'Density',text:'Text size',texture:'Texture',glow:'Glow',focus:'Focus indicator',locale:'Number format',currency:'Currency',accent:'Brand accent',checkbox:'Checkbox style',dropdown:'Dropdown style',popupDirection:'Menu direction',shadow:'Shadows'};
const NAMES={system:'Follow system',auto:'Automatic',normal:'Normal',reduced:'Reduced',hdr:'HDR requested',sdr:'SDR',p3:'Display P3 requested',srgb:'sRGB',css:'HTML / CSS',standard:'Standard',high:'High',comfortable:'Comfortable',compact:'Compact',touch:'Touch',keyboard:'Keyboard only',always:'Always visible',off:'Off',on:'On','id-ID':'Indonesia · 1.234,56','en-US':'English · 1,234.56',IDR:'IDR · Rp',USD:'USD · $',peach:'Peach',pink:'Pink',endfield:'Endfield','center-bloom':'Center Bloom',context:'By context',native:'Endfield',approved:'ERP',down:'Below',up:'Above'};
const label=v=>NAMES[v]||(/^\d+$/.test(v)?`${v}%`:v[0].toUpperCase()+v.slice(1));
const KEY='endfield.reference.preferences.v4';
export function readSavedPreviewSettings(storage){
  // A damaged current entry should not discard a valid previous preference set.
  for(const version of [4,3,2]){
    try{
      const raw=storage?.getItem(`endfield.reference.preferences.v${version}`);
      if(!raw)continue;
      const saved=JSON.parse(raw);
      if(!saved||Array.isArray(saved)||typeof saved!=='object')continue;
      return version===4?saved:{checkbox:'center-bloom',...saved,dropdown:'context'};
    }catch{}
  }
  return {};
}
const QUICK=Object.freeze([
  {key:'theme',values:['light','dark'],labels:['Light','Dark']},
  {key:'motion',values:['normal','reduced'],labels:['Normal','Reduced']},
  {key:'range',values:['sdr','hdr'],labels:['SDR','HDR']},
  {key:'checkbox',values:['endfield','center-bloom'],labels:['Endfield','Bloom'],ariaLabels:['Endfield checkboxes','Sharp Center Bloom checkboxes']},
  {key:'shadow',values:['off','on'],labels:['Off','On']}
]);
export function installPreviewSettings(host,{onChange=()=>{}}={}){
  const root=document.documentElement,events=new AbortController();
  const queries={dark:'(prefers-color-scheme: dark)',reduced:'(prefers-reduced-motion: reduce)',hdr:'(dynamic-range: high)',p3:'(color-gamut: p3)',forcedColors:'(forced-colors: active)',highContrast:'(prefers-contrast: more)',reducedTransparency:'(prefers-reduced-transparency: reduce)'};
  const media=Object.fromEntries(Object.entries(queries).map(([key,query])=>[key,matchMedia(query)]));
  const capability=()=>Object.fromEntries(Object.entries(media).map(([key,q])=>[key,q.matches]));
  let saved={};try{saved=readSavedPreviewSettings(localStorage);}catch{}
  let prefs=normalizeSettings({...saved,...settingsFromURL(location.href)}),resolved,layer=null,hdrStatus=null,destroyed=false,context=normalizePreviewContext();
  const controllers=new Map();
  host.classList.add('preview-settings-host');
  host.innerHTML=`<div class="preview-settings"><div class="ps-quick" aria-label="Live preview controls" data-dropdown-context="capsule">${QUICK.map(({key,values,labels,ariaLabels})=>`<div class="ps-quick-group" data-quick-key="${key}"><span class="ps-quick-label">${LABELS[key]}</span>${sourceToggleMarkup({label:LABELS[key],values,labels,value:values[0],ariaLabels,className:'ps-quick-toggle'})}<small class="ps-quick-detail" data-quick-detail="${key}"></small></div>`).join('')}<label class="ps-quick-group" data-quick-key="dropdown"><span class="ps-quick-label">Dropdown style</span><select data-preview-setting="dropdown" aria-label="Dropdown style">${SETTING_OPTIONS.dropdown.map(v=>`<option value="${v}">${label(v)}</option>`).join('')}</select><small class="ps-quick-detail" data-quick-detail="dropdown"></small></label><label class="ps-quick-group ps-direction-group" data-quick-key="popupDirection"><span class="ps-quick-label">Menu direction</span><select data-preview-setting="popupDirection" aria-label="Menu direction">${SETTING_OPTIONS.popupDirection.map(v=>`<option value="${v}">${label(v)}</option>`).join('')}</select><small class="ps-quick-detail">Automatic uses available space</small></label></div><div class="ps-bottom"><span class="ps-live-output" role="status"></span><details class="ps-more"><summary>More settings</summary><div class="ps-content" data-dropdown-context="form"><p class="ps-scope">Preview controls change this reference. Native specimens keep their source geometry; ERP-adapted controls use the selected theme. Form and bulk checkboxes default to Center Bloom; selectable record rows retain Endfield checkmarks. Dropdowns use ERP styling beside sharp fields and Endfield styling when standalone or grouped with capsules. Style overrides are for comparison.</p><div class="ps-grid">${Object.entries(SETTING_OPTIONS).map(([key,values])=>`<label data-setting-field="${key}"><span>${LABELS[key]}</span><select data-preview-setting="${key}" aria-label="${LABELS[key]}">${values.map(v=>`<option value="${v}">${label(v)}</option>`).join('')}</select></label>`).join('')}</div><div class="ps-output" aria-live="polite"></div><div class="ps-actions"><button type="button" data-ps="copy">Copy combination link</button><button type="button" data-ps="export">Export settings</button><button type="button" data-ps="next">Next core combination</button><button type="button" data-ps="reset">Follow system defaults</button><span class="ps-feedback" role="status"></span></div><p class="ps-note">Display experiments can cycle light/dark × normal/reduced × HDR/SDR requests. Ordinary UI colors use HTML/CSS. Gamut, rendering and every other setting remain independent. HDR and P3 require browser and display support. Physical display luminance is not measured.</p></div></details></div></div>`;
  const more=host.querySelector('.ps-more');
  function quickValue(key){
    if(key==='range')return prefs.range==='auto'?(resolved.range==='hdr-requested'?'hdr':'sdr'):prefs.range;
    return ['theme','motion'].includes(key)?resolved[key]:prefs[key];
  }
  function syncControls(){
    for(const [key,controller] of controllers)controller.setValue(quickValue(key));
    host.querySelectorAll('[data-preview-setting]').forEach(control=>{
      const key=control.dataset.previewSetting;
      control.value=prefs[key];
    });
    host.querySelector('[data-quick-detail="theme"]').textContent=prefs.theme==='system'?'Following system':'';
    host.querySelector('[data-quick-detail="motion"]').textContent=prefs.motion==='system'?'Following system':'';
    host.querySelector('[data-quick-detail="range"]').textContent=prefs.range==='auto'?'Automatic output':'';
    host.querySelector('[data-quick-detail="checkbox"]').textContent=prefs.checkbox==='center-bloom'?'Sharp Center Bloom':'CommonFilter indicator';
    host.querySelector('[data-quick-detail="dropdown"]').textContent=prefs.dropdown==='context'?'ERP beside fields · Endfield standalone':prefs.dropdown==='native'?'Endfield comparison override':'ERP comparison override';
    host.querySelector('[data-quick-detail="shadow"]').textContent=prefs.shadow==='on'?'Source shadow enabled':'Shadow removed';
    host.querySelectorAll('[data-quick-key]').forEach(group=>{group.hidden=!previewSettingApplies(group.dataset.quickKey,context);});
    host.querySelectorAll('[data-setting-field]').forEach(field=>{field.hidden=!previewSettingApplies(field.dataset.settingField,context);});
    host.querySelector('.ps-live-output').hidden=!context.hdr;
    host.querySelector('.ps-output').hidden=!context.hdr;
    host.querySelector('.ps-note').hidden=!context.hdr;
    host.querySelector('[data-ps="next"]').textContent=context.hdr?'Next core combination':'Next appearance / motion';
  }
  function renderStatus(){
    if(destroyed||!resolved)return;
    const c=capability(),s=hdrStatus;
    const output=prefs.renderer==='css'?'HTML / CSS':s?.label||'Checking graphics output…';
    const gamut=s?.colorSpace||(resolved.gamut==='p3'?'Display P3 CSS':'sRGB CSS');
    const summary=previewOutputSummary(s,{renderer:prefs.renderer,hdrContext:context.hdr});
    host.querySelector('.ps-live-output').textContent=summary;
    const outputNode=host.querySelector('.ps-output');outputNode.replaceChildren();
    for(const [name,value] of [['Requested',`${label(prefs.range)} · ${label(prefs.gamut)}`],['Effective output',`${output} · ${gamut}`],['Browser reports',`HDR ${c.hdr?'yes':'no'} · P3 ${c.p3?'yes':'no'}`],['Active behavior',`${label(resolved.theme)} · ${label(resolved.motion)} · ${label(resolved.contrast)} contrast`]]){
      const div=document.createElement('div'),small=document.createElement('span'),strong=document.createElement('strong');small.textContent=name;strong.textContent=value;div.append(small,strong);outputNode.append(div);
    }
    const note=document.createElement('p');note.textContent=prefs.renderer==='css'?'HTML/CSS rendering selected.':s?.reason||'Inspecting the available rendering path.';outputNode.append(note);syncControls();
  }
  function apply({notify=true}={}){
    resolved=resolveSettings(prefs,capability());
    root.dataset.theme=resolved.theme;root.dataset.motionPreference=prefs.motion;root.dataset.motion=resolved.motion==='reduced'?'reduced':'full';root.dataset.cb206Motion=resolved.motion==='reduced'?'reduced':'full';
    for(const key of ['contrast','transparency','density','texture','glow','focus','locale','currency','accent','checkbox','dropdown','popupDirection','shadow'])root.dataset[key]=resolved[key];
    root.dataset.checkboxStyle=resolved.checkbox;
    root.dataset.gamut=resolved.gamut;root.dataset.renderer=prefs.renderer;root.style.setProperty('--adapted-scale',String(Number(prefs.text)/100));
    layer?.setOutputPreferences({range:prefs.range,gamut:prefs.gamut});
    // Glow is decoration. It must not silently disable an independent HDR request.
    layer?.setGlowEnabled(prefs.glow==='on');layer?.setEnabled(context.hdr&&prefs.renderer!=='css');renderStatus();
    try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}
    if(notify){onChange({...prefs},{...resolved});document.dispatchEvent(new CustomEvent('referencepreferenceschange',{bubbles:true,detail:{requested:{...prefs},effective:{...resolved}}}));}
  }
  function set(patch){prefs=normalizeSettings({...prefs,...patch});apply();}
  function snapshot(){return{schemaVersion:4,requested:{...prefs},effective:{...resolved},context:{...context},capabilities:capability(),output:hdrStatus,link:settingsURL(location.href,prefs)};}
  function feedback(message){host.querySelector('.ps-feedback').textContent=message;}
  const on=(node,event,handler)=>node.addEventListener(event,handler,{signal:events.signal});
  for(const {key} of QUICK){const toggle=host.querySelector(`[data-quick-key="${key}"] [data-source-toggle]`);controllers.set(key,mountSourceToggle(toggle,{onChange:value=>set({[key]:value}),signal:events.signal}));}
  function updateControl(event){
    const control=event.target,key=control.dataset.previewSetting;if(!key)return;
    control.removeAttribute('aria-invalid');set({[key]:control.value});
  }
  on(host,'change',updateControl);
  on(host,'click',async event=>{
    const action=event.target.closest('[data-ps]')?.dataset.ps;if(!action)return;
    if(action==='reset'){prefs={...DEFAULT_SETTINGS};apply();feedback('Default preferences restored.');}
    if(action==='next'){
      if(context.hdr){const index=(resolved.theme==='dark'?4:0)+(resolved.motion==='reduced'?2:0)+(prefs.range==='sdr'?1:0),next=(index+1)%8;set(coreCombination(next));feedback(`Core combination ${next+1} of 8.`);}
      else{const index=(resolved.theme==='dark'?2:0)+(resolved.motion==='reduced'?1:0),next=(index+1)%4;set({theme:next&2?'dark':'light',motion:next&1?'reduced':'normal'});feedback(`Appearance and motion combination ${next+1} of 4.`);}
    }
    if(action==='copy'){
      const url=settingsURL(location.href,prefs);
      try{await navigator.clipboard.writeText(url);if(!destroyed)feedback('Combination link copied.');}
      catch{if(destroyed)return;const a=document.createElement('a');a.href=url;a.textContent='Open this exact combination';host.querySelector('.ps-feedback').replaceChildren(a);}
    }
    if(action==='export'){
      const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='endfield-demo-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback('Settings and effective capabilities exported.');
    }
  });
  function closeMore({restoreFocus=false}={}){if(!more.open)return;more.open=false;if(restoreFocus)more.querySelector('summary').focus({preventScroll:true});}
  on(document,'pointerdown',event=>{if(more.open&&!host.contains(event.target)&&!event.target.closest?.('[data-preview-settings-popup]'))closeMore();});
  on(host,'keydown',event=>{if(event.key==='Escape'&&more.open&&!host.querySelector('[aria-expanded="true"]')){event.preventDefault();closeMore({restoreFocus:true});}});
  const systemChange=()=>apply();Object.values(media).forEach(q=>q.addEventListener?.('change',systemChange));apply({notify:false});
  import('../demo/hdr-renderer.js').then(async({HDRLayer})=>{
    if(destroyed)return;layer=new HDRLayer({root:document,onStatus:status=>{hdrStatus=status;renderStatus();}});layer.previewMode=prefs.range;layer.gamutMode=prefs.gamut;layer.enabled=context.hdr&&prefs.renderer!=='css';layer.glowEnabled=prefs.glow==='on';await layer.initialize();if(destroyed)layer.destroy();
  }).catch(()=>{hdrStatus={label:'HTML / CSS',mode:'html-css',reason:'The graphics module is unavailable; HTML and CSS remain active.'};renderStatus();});
  return{get:()=>({...prefs}),effective:()=>({...resolved}),set,snapshot,closeMore,
    setContext(next={}){context=normalizePreviewContext(next);apply({notify:false});controllers.forEach(c=>c.refresh());return{...context};},
    refresh(){controllers.forEach(c=>c.refresh());layer?.refresh();renderStatus();},
    destroy(){if(destroyed)return;destroyed=true;events.abort();layer?.destroy();controllers.forEach(c=>c.dispose());Object.values(media).forEach(q=>q.removeEventListener?.('change',systemChange));}
  };
}
