/** Compiled native UIButton Animator channels; no replacement easing values. */
import {sourceColor,sourceReducedMotion} from './precision-source-tree.js';

function apply(view,root,key,value,unsupported){
 const path=root+(key.path?'/'+key.path:''),el=view.find(path),n=el&&view.records.get(el);
 if(!n){unsupported.add(path+' | '+key.attr+' (unbound)');return;}
 if(key.attr==='m_IsActive'){view.setActive(n.id,!!value);return;}
 if(key.attr==='m_Alpha'){el.style.opacity=String(value);return;}
 const color=/^(m_Color|m_fontColor)\.([rgba])$/.exec(key.attr);
 if(color){const image=color[1]==='m_Color',part=view.find(image?n.image?.id:n.text?.id);if(!part)return;const base=image?(part._sourcePaint?.raw||n.image.tint):(part._sourceTextTint||n.text.m_fontColor),next={...base,[color[2]]:value};if(image)view.colorPaint(part,next);else{part._sourceTextTint=next;part.style.color=sourceColor(next);}return;}
 const rect={'m_AnchoredPosition.x':'pos-x','m_AnchoredPosition.y':'pos-y','m_SizeDelta.x':'size-x','m_SizeDelta.y':'size-y','m_Pivot.x':'pivot-x','m_Pivot.y':'pivot-y','m_AnchorMin.x':'min-x','m_AnchorMin.y':'min-y','m_AnchorMax.x':'max-x','m_AnchorMax.y':'max-y','m_LocalScale.x':'scale-x','m_LocalScale.y':'scale-y','localEulerAnglesRaw.z':'rotation'};
 if(rect[key.attr]){el.style.setProperty('--pt-'+rect[key.attr],key.attr==='localEulerAnglesRaw.z'?-value:value);return;}
 unsupported.add(path+' | '+key.attr);
}
function tracks(clip){
 const map=new Map();for(const frame of [...clip.frames||[],...clip.dense||[]])for(const key of frame.keys){const id=key.path+'|'+key.attr;if(!map.has(id))map.set(id,[]);map.get(id).push({...key,time:frame.time});}
 return [...map.values()].map(keys=>keys.sort((a,b)=>a.time-b.time));
}
function value(keys,t){
 if(t<=keys[0].time)return keys[0].value;let key=keys[0],next;
 for(let i=1;i<keys.length;i++){if(keys[i].time>t){next=keys[i];break;}key=keys[i];}
 if(!next)return key.value;const dt=t-key.time,c=key.coefficients;
 return c?((c[0]*dt+c[1])*dt+c[2])*dt+c[3]:key.value+(next.value-key.value)*dt/(next.time-key.time);
}
export function bindSourceButtonController(ctx,view,path,controller){
 const el=view.find(path);if(!el)return null;const clips=new Map(controller.clips.map(clip=>[clip.name,{clip,tracks:tracks(clip)}]));
 let frame=0,serial=0,hover=false,down=false,disposed=false;const unsupported=new Set();
 const cancel=()=>{serial++;cancelAnimationFrame(frame);};
 const state=name=>{cancel();const found=clips.get(name);if(!found)return;const {clip,tracks}=found,token=serial,start=performance.now();el.dataset.sourceButtonState=name;
  const sample=t=>{for(const key of clip.constants||[])apply(view,path,key,key.value,unsupported);for(const keys of tracks)apply(view,path,keys[0],value(keys,t),unsupported);};
  if(sourceReducedMotion()||!tracks.length){sample(clip.duration);return;}sample(0);
  const tick=now=>{if(disposed||token!==serial||!el.isConnected)return;const t=Math.min(clip.duration,(now-start)/1000);sample(t);if(t<clip.duration)frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
 };
 const sync=()=>state(el.getAttribute('aria-disabled')==='true'?'Disabled':down?'Pressed':hover?'Highlighted':'Normal');
 ctx.on(el,'pointerenter',()=>{hover=true;sync();});ctx.on(el,'pointerleave',()=>{hover=false;down=false;sync();});ctx.on(el,'pointerdown',event=>{if(event.button!==0)return;down=true;sync();});ctx.on(el,'pointerup',()=>{down=false;sync();});ctx.on(el,'pointercancel',()=>{down=false;hover=false;sync();});ctx.on(el,'blur',()=>{down=false;sync();});
 const observer=new MutationObserver(sync);observer.observe(el,{attributes:true,attributeFilter:['aria-disabled']});
 let release;const dispose=()=>{if(disposed)return;disposed=true;cancel();observer.disconnect();release?.();};release=ctx.own(dispose);view.own?.(dispose);sync();return {state,cancel,dispose,unsupported};
}
