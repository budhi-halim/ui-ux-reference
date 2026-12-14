/** Mechanical browser translations for source-owned workflow scenes. */
import {mountSourceTree,playSourceTreeClip,sourceColor,sourceReducedMotion} from './precision-source-tree.js';
import {fitNativeCanvas} from './precision-runtime.js';
import {workflowMotion,workflowControllers} from './precision-workflows-motion.js';
export {mountSourceTree,sourceColor};
export const clone=v=>structuredClone(v);
export const reduced=sourceReducedMotion;
export function* walk(n){yield n;for(const c of n.children||[])yield*walk(c);}
export const at=(d,key)=>[...walk(d)].find(n=>n.id===String(key)||n.go===String(key)||n.path===key||n.path.endsWith(key)||n.text?.id===String(key)||n.image?.id===String(key));
export const off=(d,...keys)=>{for(const k of keys){const n=at(d,k);if(n)n.active=false;}};
export const on=(d,...keys)=>{for(const k of keys){const n=at(d,k);if(n)n.active=true;}};
export function texts(d,values){for(const n of walk(d))if(n.text){const v=values[n.text.id]??values[n.text._textId];if(v!==undefined)n.text.m_text=v;}}
export function cloneCell(sample,suffix){
 const n=clone(sample),ids=new Map(),oldRoot=n.path,newRoot=oldRoot+suffix;
 for(const x of walk(n)){x.prototypePath=x.prototypePath||x.path;x.sourceRect=x.id;x.sourceGameObject=x.go;for(const k of ['id','go'])ids.set(x[k],x[k]+suffix);for(const k of ['image','text','canvas','layout','element','fit','button','animator','config','grid','scroll'])if(x[k]?.id)ids.set(x[k].id,x[k].id+suffix);for(const arr of ['states','objectStates','animations'])for(const s of x[arr]||[])if(s.id)ids.set(s.id,s.id+suffix);}
 const remap=v=>{if(Array.isArray(v)){v.forEach(remap);return;}if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if((k==='id'||k==='go'||k==='m_PathID'||k==='target')&&ids.has(String(x)))v[k]=ids.get(String(x));else remap(x);}};
 remap(n);for(const x of walk(n))x.path=newRoot+x.path.slice(oldRoot.length);return n;
}
export function objectStateData(data,id,state){const c=[...walk(data)].flatMap(n=>n.objectStates||[]).find(c=>c.id===String(id));if(!c)return;const all=new Set(c.states.flatMap(s=>s.activeObjects.map(p=>p.m_PathID))),active=new Set(c.states.find(s=>s.name===state)?.activeObjects.map(p=>p.m_PathID)||[]);for(const n of walk(data))if(all.has(n.go))n.active=active.has(n.go);}
export function objectState(view,id,state){const c=[...view.records.values()].flatMap(n=>n.objectStates||[]).find(c=>c.id===String(id));if(!c)return;const all=new Set(c.states.flatMap(s=>s.activeObjects.map(p=>p.m_PathID))),active=new Set(c.states.find(s=>s.name===state)?.activeObjects.map(p=>p.m_PathID)||[]);for(const go of all)view.setActive(go,active.has(go));}
export function shell(ctx,key){
 ctx.html(`<section class="pw-reference pw-${key}"><div class="pw-viewport"><div class="pw-native"><div class="pw-context" aria-hidden="true"></div><div class="pw-host"></div></div></div><div class="pw-inspector"><button class="n-mini" type="button" data-do="pw-replay">Replay entry</button><span class="pw-state" role="status"></span></div></section>`);
 const native=ctx.$('.pw-native');fitNativeCanvas(ctx,ctx.$('.pw-viewport'),native,2400,1500);return {native,host:ctx.$('.pw-host'),context:ctx.$('.pw-context'),status(text){ctx.$('.pw-state').textContent=text;ctx.status(text);}};
}
export function bindClick(ctx,view,key,fn,label){const el=view.find(key);if(!el)return;el.tabIndex=0;el.setAttribute('role','button');if(label)el.setAttribute('aria-label',label);ctx.on(el,'click',e=>{if(el.getAttribute('aria-disabled')!=='true')fn(e);});if(!el.classList.contains('pt-source-button'))ctx.on(el,'keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(el.getAttribute('aria-disabled')!=='true')fn(e);}});return el;}
export function sourceScroll(ctx,view,viewportKey,contentKey,scrollbarKey){
 const vp=view.find(viewportKey),content=view.find(contentKey);if(!vp||!content)return;
 const scroll=document.createElement('div'),carrier=document.createElement('div');scroll.className='pw-scroll';carrier.className='pw-scroll-carrier';scroll.tabIndex=0;scroll.setAttribute('aria-label','Scrollable native content');vp.prepend(scroll);scroll.append(carrier);carrier.append(content);
 const sync=()=>{const h=parseFloat(getComputedStyle(content).height)||0;carrier.style.height=Math.max(scroll.clientHeight,h)+'px';Object.assign(content.style,{top:'0px',left:'0px',translate:'none',width:'100%'});if(scrollbarKey){const bar=view.find(scrollbarKey),handle=bar?.querySelector('[data-source-path$="/Handle"]');if(handle){const track=handle.parentElement.clientHeight,ratio=Math.min(1,scroll.clientHeight/(h||1));handle.style.height=track*ratio+'px';handle.style.top=(track-track*ratio)*scroll.scrollTop/Math.max(1,h-scroll.clientHeight)+'px';handle.style.translate='-50% 0';}}};
 ctx.on(scroll,'scroll',sync,{passive:true});const ro=new ResizeObserver(sync);ro.observe(scroll);ro.observe(content);const release=ctx.own(()=>ro.disconnect());view.own(()=>{ro.disconnect();release();});ctx.later(sync,0);return {scroll,content,sync,reset(){scroll.scrollTop=0;sync();},reveal(el){const r=el.getBoundingClientRect(),v=scroll.getBoundingClientRect(),scale=v.width/scroll.clientWidth;if(r.top<v.top)scroll.scrollTop+=(r.top-v.top)/scale;else if(r.bottom>v.bottom)scroll.scrollTop+=(r.bottom-v.bottom)/scale;sync();}};
}
export function motionPlayer(ctx,view,key){
 const running=new Map(),clips=workflowMotion[key]||{};
 const play=(name,{basePath,onComplete=()=>{},final=false}={})=>{const clip=clips[name];if(!clip){onComplete();return null;}const root=basePath||view.root.dataset.sourcePath,token=root+'|'+name;running.get(token)?.cancel();const c={duration:Math.max(0,...clip.curves.flatMap(c=>c.curve.m_Curve.map(k=>k.time))),curves:clip.curves.map(c=>({...c,keyframes:c.curve.m_Curve}))};const result=playSourceTreeClip(ctx,view,c,{basePath:root,reduced:final||reduced(),onComplete});running.set(token,result);return result;};
 const cancel=()=>{for(const a of running.values())a?.cancel();running.clear();};const release=ctx.own(cancel);view.own(()=>{cancel();release();});return {play,cancel,byID(id,options){const name=Object.keys(clips).find(k=>clips[k].id===String(id));if(name)return play(name,options);},clips};
}
function applyProperty(view,path,attribute,value){
 const el=view.find(path),n=el&&view.records.get(el);if(!el||!n)return;
 if(attribute==='m_Alpha'){el.style.opacity=value;return;}if(attribute==='m_IsActive'){el.hidden=!value;return;}
 const point=attribute.lastIndexOf('.'),key=attribute.slice(0,point),axis=attribute.slice(point+1);
 if(['m_AnchoredPosition','m_SizeDelta','m_Pivot','m_AnchorMin','m_AnchorMax','m_LocalScale'].includes(key)){n.rect[key][axis]=value;view.rectStyle(el,n);return;}
 if(key==='m_Color'&&n.image){const image=view.find(n.image.id);view.colorPaint(image,{...(image?._sourcePaint?.raw||n.image.tint),[axis]:value});return;}
 if(key==='m_fontColor'&&n.text){const text=view.find(n.text.id);text.style.color=sourceColor({...n.text.m_fontColor,[axis]:value});}
}
export function bindControllers(ctx,view,key){
 const controls=[];
 for(const ctrl of workflowControllers[key]||[]){
  const roots=[...view.records].filter(([el,n])=>n.path===ctrl.path||n.prototypePath===ctrl.path);
  for(const [el,node]of roots){let frame=0,serial=0,hover=false,down=false;
   const apply=(clip,time)=>{const path=p=>node.path+(p?'/'+p:'');for(const k of clip.constants||[])applyProperty(view,path(k.path),k.attr,k.value);const properties=new Map();for(const f of [...(clip.frames||[]),...(clip.dense||[])].sort((a,b)=>a.time-b.time)){if(f.time>time)break;for(const k of f.keys)properties.set(k.path+'|'+k.attr,{...k,time:f.time});}for(const k of properties.values()){const dt=Math.max(0,time-k.time),c=k.coefficients,v=c?((c[0]*dt+c[1])*dt+c[2])*dt+c[3]:k.value;applyProperty(view,path(k.path),k.attr,v);}};
   const state=name=>{cancelAnimationFrame(frame);const clip=ctrl.clips.find(c=>c.name===name);if(!clip)return;const s=++serial,start=performance.now();if(reduced()||!(clip.frames?.length||clip.dense?.length)){apply(clip,clip.duration);return;}apply(clip,0);const tick=now=>{if(serial!==s)return;const t=Math.min(clip.duration,(now-start)/1000);apply(clip,t);if(t<clip.duration)frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);};
   const sync=()=>state(el.getAttribute('aria-disabled')==='true'?'Disabled':down?'Pressed':hover?'Highlighted':'Normal');ctx.on(el,'pointerenter',()=>{hover=true;sync();});ctx.on(el,'pointerleave',()=>{hover=false;down=false;sync();});ctx.on(el,'pointerdown',()=>{down=true;sync();});ctx.on(el,'pointerup',()=>{down=false;sync();});ctx.on(el,'pointercancel',()=>{down=false;sync();});state('Normal');controls.push(()=>cancelAnimationFrame(frame));
  }
 }
 const cancel=()=>controls.forEach(f=>f()),release=ctx.own(cancel);view.own(()=>{cancel();release();});
}
export function setRecordedImage(node,file,width,height){if(!node?.image)return;node.image.sprite={file:'precision-workflows-assets/'+file,w:width,h:height,border:[0,0,0,0],ppu:100,name:'recorded runtime artwork'};node.image.unavailable=false;node.image.tint={r:1,g:1,b:1,a:1};node.image.recordingFallback=true;}
export function nativeInput(ctx,view,nodeKey,label,placeholder=''){
 const node=view.find(nodeKey),data=node&&view.records.get(node);if(!node||!data?.input)return;
 const field=data.input,text=view.find(field.m_TextComponent.m_PathID),area=view.find(field.m_TextViewport.m_PathID);if(!area||!text)return;
 const input=document.createElement('input'),cs=getComputedStyle(text);input.type='text';input.className='pw-native-input';input.setAttribute('aria-label',label);input.placeholder=placeholder;input.spellcheck=false;input.autocomplete='off';input.style.fontFamily=cs.fontFamily;input.style.fontSize=cs.fontSize;input.style.fontWeight=cs.fontWeight;input.style.color=cs.color;input.style.caretColor=sourceColor(field.m_CaretColor);if(field.m_CharacterLimit)input.maxLength=field.m_CharacterLimit;area.replaceChildren(input);
 let before='';ctx.on(input,'focus',()=>{before=input.value;if(field.m_OnFocusSelectAll)input.select();});ctx.on(input,'keydown',e=>{if(e.key==='Escape'&&field.m_RestoreOriginalTextOnEscape){input.value=before;input.dispatchEvent(new Event('input'));input.blur();e.stopPropagation();}});return input;
}
