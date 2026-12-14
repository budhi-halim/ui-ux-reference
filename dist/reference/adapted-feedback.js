/* ERP placement/reading-size adapter over the same native common-toast queue,
   backing, authored curves and lifetimes used by the Native Endfield specimen. */
import {NotificationCenter} from '../demo/notifications-core.js';
import {animateSourceCurve} from './precision-curves.js';
import {COMMON_TOAST_CLIPS} from './adapted-feedback-data.js';
import {resolveVectorAsset} from './vector-registry.js';
export function mountAdaptedToastList(host,{contracts={},motion=()=>document.documentElement.dataset.motion}={}){
 const life=new AbortController(),nodes=new Map(),animations=new Set();
 const center=new NotificationCenter({storage:null,storageKey:'adapted-reference-unused'});center.bindDocumentLifecycle(document);
 const reduced=()=>motion()==='reduced';
 const ctx={animate(node,frames,options){const a=node.animate(frames,options);animations.add(a);a.finished.then(()=>animations.delete(a),()=>animations.delete(a));return a}};
 const stop=node=>node?.getAnimations({subtree:true}).forEach(a=>a.cancel());
 const curve=(clip,path,attribute,kind)=>(contracts.clipContracts?.[clip]||COMMON_TOAST_CLIPS[clip])?.curves.find(c=>c.path===path&&(attribute===undefined||c.attribute===attribute)&&(!kind||c.kind===kind));
 const play=(node,exit)=>{stop(node);if(reduced())return;const clip=exit?'commontoastnew_out':'commontoastnew_in';animateSourceCurve(ctx,node,curve(clip,'',undefined,'m_ScaleCurves'),'transform',v=>`scaleX(${v})`,'x');animateSourceCurve(ctx,node.querySelector('.a-toast-label'),curve(clip,'Label','m_fontColor.a'),'opacity')};
 host.classList.add('a-native-toast-list');host.setAttribute('aria-live','polite');
 const unsubscribe=center.subscribe(state=>{
  const keys=new Set(state.toasts.map(t=>`${t.id}:${t.generation}`));
  for(const[key,item]of nodes)if(!keys.has(key)){stop(item.node);item.node.remove();nodes.delete(key)}
  state.toasts.forEach((toast,index)=>{const key=`${toast.id}:${toast.generation}`;let item=nodes.get(key);if(!item){const node=document.createElement('div');node.className='a-native-toast';const bg=document.createElement('i');bg.className='a-toast-bg';bg.setAttribute('aria-hidden','true');const vector=resolveVectorAsset('./precision-surface-assets/toast-backing.png');if(vector)bg.style.borderImageSource=`url("${vector}")`;const label=document.createElement('span');label.className='a-toast-label';label.textContent=toast.message||toast.text;node.append(bg,label);host.append(node);item={node,phase:toast.phase};nodes.set(key,item);play(node,false)}if(host.children[index]!==item.node)host.insertBefore(item.node,host.children[index]||null);if(item.phase!==toast.phase){item.phase=toast.phase;if(toast.phase==='exiting')play(item.node,true)}for(const a of item.node.getAnimations({subtree:true})){if(state.stats.paused)a.pause();else if(a.playState==='paused')a.play()}});
 });
 host.addEventListener('pointerenter',()=>center.setPaused('reading',true),{signal:life.signal});host.addEventListener('pointerleave',()=>center.setPaused('reading',false),{signal:life.signal});
 document.addEventListener('referencepreferenceschange',()=>{if(reduced())nodes.forEach(item=>stop(item.node))},{signal:life.signal});
 return{emit:(message)=>center.emit({kind:'saved',message}),dispose(){life.abort();unsubscribe();center.destroy();animations.forEach(a=>a.cancel());animations.clear();nodes.clear();host.replaceChildren()}};
}
