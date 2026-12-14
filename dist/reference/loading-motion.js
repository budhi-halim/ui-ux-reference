/** Shared ownership and motion policy for all loading renderers. Artwork and
 * animations remain the caller's responsibility; this module never runs a frame
 * loop, writes progress, or owns an application's busy/status text. */
export function resolveIndicatorMotion(preferences={},systemReduced=false,rootMotion){
 const requested=preferences?.effective?.motion??preferences?.motion;
 if(requested==='reduced')return'reduced';
 if(requested==='normal'||requested==='full')return'normal';
 if(requested==='system')return systemReduced?'reduced':'normal';
 if(rootMotion==='reduced')return'reduced';
 if(rootMotion==='full'||rootMotion==='normal')return'normal';
 return systemReduced?'reduced':'normal';
}
export function indicatorRunState({active=true,visible=true,inView=true,documentHidden=false,paused=false,motion='normal'}={}){
 if(!active||!visible||!inView||documentHidden)return'hidden';
 if(motion==='reduced')return'reduced';
 return paused?'paused':'running';
}
export function mountLoadingMotion(host,{preferences=()=>({}),signal,onChange=()=>{},onDispose=()=>{},active=true,paused=false,visible=!host?.hidden}={}){
 if(!host?.ownerDocument)throw new TypeError('Loading motion requires a DOM host.');
 const doc=host.ownerDocument,win=doc.defaultView,root=doc.documentElement,media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 let disposed=false,inView=!win.IntersectionObserver,state='hidden',motion='normal',intersection,attributes;
 const cleanups=[];
 const snapshot=()=>({state,motion,running:state==='running'&&!disposed,active,visible,paused,inView,disposed});
 const on=(target,event,handler)=>{target?.addEventListener(event,handler);cleanups.push(()=>target?.removeEventListener(event,handler));};
 function refresh(){
  if(disposed)return;
  motion=resolveIndicatorMotion(typeof preferences==='function'?preferences():preferences,Boolean(media?.matches),root.dataset.motion);
  state=indicatorRunState({active,visible:visible&&!host.hidden,inView,documentHidden:doc.visibilityState==='hidden',paused,motion});
  onChange(snapshot());
 }
 function dispose(){
  if(disposed)return;
  disposed=true;intersection?.disconnect();attributes?.disconnect();cleanups.forEach(fn=>fn());signal?.removeEventListener('abort',dispose);onDispose(snapshot());
 }
 on(doc,'referencepreferenceschange',refresh);on(doc,'visibilitychange',refresh);on(media,'change',refresh);
 if(win.IntersectionObserver){intersection=new win.IntersectionObserver(entries=>{const entry=entries.find(item=>item.target===host);if(entry){inView=entry.isIntersecting;refresh();}});intersection.observe(host);}
 if(win.MutationObserver){attributes=new win.MutationObserver(refresh);attributes.observe(host,{attributes:true,attributeFilter:['hidden']});attributes.observe(root,{attributes:true,attributeFilter:['data-motion']});}
 if(signal?.aborted)dispose();else{signal?.addEventListener('abort',dispose,{once:true});refresh();}
 return{
  setActive(value){if(disposed)return;active=Boolean(value);refresh();},
  setPaused(value){if(disposed)return;paused=Boolean(value);refresh();},
  setVisible(value){if(disposed)return;visible=Boolean(value);host.hidden=!visible;refresh();},
  refresh,dispose,get state(){return snapshot();}
 };
}
