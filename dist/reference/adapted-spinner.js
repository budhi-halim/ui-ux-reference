/* General ERP busy indicator. The open-ring geometry is an explicit business
   adaptation; it is not the Endfield originium sprite. The 54-unit owner and
   linear one-second rotation come from the recovered loading family. */
export const ADAPTED_SPINNER = Object.freeze({size:54, duration:1000});

export function adaptedSpinnerMarkup() {
  return '<svg class="a-theme-spinner" viewBox="0 0 54 54" aria-hidden="true" focusable="false"><circle class="a-theme-spinner-track" cx="27" cy="27" r="22"/><path class="a-theme-spinner-arc" d="M27 5A22 22 0 1 1 5 27"/></svg>';
}

/** Same lifecycle contract as source-loading; no raster, timers or fake progress. */
export function mountAdaptedSpinner(host, {preferences, paused=false, visible=!host.hidden, fill=false}={}) {
  if (!host?.ownerDocument) throw new TypeError('Spinner requires a DOM host.');
  const doc=host.ownerDocument, win=doc.defaultView, media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const wrapper=doc.createElement('span');wrapper.className='a-theme-spinner-owner'+(fill?' a-theme-spinner-fill':'');
  wrapper.innerHTML=adaptedSpinnerMarkup();host.append(wrapper);host.hidden=!visible;
  const graphic=wrapper.firstElementChild;
  const animation=graphic.animate?.([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:ADAPTED_SPINNER.duration,iterations:Infinity,easing:'linear'});
  animation?.pause();
  let disposed=false,inView=true,reduced=false,running=false;
  const cleanups=[];
  const listen=(target,event,fn)=>{target?.addEventListener(event,fn);cleanups.push(()=>target?.removeEventListener(event,fn));};
  function prefersReduced(){
    const chosen=preferences?.(),setting=chosen?.effective?.motion??chosen?.motion;
    if(setting==='normal'||setting==='full')return false;
    if(setting==='reduced')return true;
    if(setting==='system')return Boolean(media?.matches);
    const explicit=doc.documentElement.dataset.motion;
    return explicit==='normal'||explicit==='full'?false:explicit==='reduced'?true:Boolean(media?.matches);
  }
  function refresh(){
    if(disposed)return;
    reduced=prefersReduced();
    const shown=visible&&!host.hidden&&inView&&doc.visibilityState!=='hidden';
    const next=shown&&!paused&&!reduced;
    if(animation){
      if(reduced)animation.currentTime=0;
      if(next&&!running)animation.play();
      if(!next&&running)animation.pause();
    }
    running=next;
    wrapper.dataset.state=!shown?'hidden':reduced?'reduced':paused?'paused':'running';
  }
  listen(doc,'referencepreferenceschange',refresh);listen(doc,'visibilitychange',refresh);listen(media,'change',refresh);
  const intersection=win.IntersectionObserver?new win.IntersectionObserver(entries=>{const entry=entries.find(x=>x.target===host);if(entry){inView=entry.isIntersecting;refresh();}}):null;
  intersection?.observe(host);
  const mutation=win.MutationObserver?new win.MutationObserver(refresh):null;
  mutation?.observe(host,{attributes:true,attributeFilter:['hidden']});
  refresh();
  return {ready:Promise.resolve(true),refresh,
    setVisible(value){visible=Boolean(value);host.hidden=!visible;refresh();},
    setPaused(value){paused=Boolean(value);refresh();},
    reset(){if(animation)animation.currentTime=0;refresh();},
    get state(){return {ready:true,failed:false,paused,visible,reduced,running,disposed};},
    dispose(){if(disposed)return;disposed=true;running=false;animation?.cancel();intersection?.disconnect();mutation?.disconnect();cleanups.forEach(fn=>fn());wrapper.remove();}
  };
}
