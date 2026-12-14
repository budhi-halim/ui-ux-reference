/** Responsive ERP embedding. Source factories still own child positions, font,
 * states and repeat behavior. A standalone slider crops the unused purchase-row
 * region and derives its backing from the actual endpoint centers. */
import {mountPrecisionQuantity,mountPrecisionSlider} from './precision-controls.js';

export function mountAdaptedSourceControl(host,kind,options={}){
 const cleanups=new Set();let disposed=false;
 const owner={own(fn){cleanups.add(fn);return()=>cleanups.delete(fn);}};
 host.classList.add('a-source-control');
 const scene=document.createElement('div');scene.className='a-source-control-scene';
 const content=document.createElement('div');scene.append(content);host.replaceChildren(scene);
 const control=(kind==='slider'?mountPrecisionSlider:mountPrecisionQuantity)(owner,content,options);
 control.root.querySelectorAll('button,input').forEach(node=>node.dataset.sourceControl='');
 let [width,height]=control.nativeSize,backing=null;
 if(kind==='slider'){
  backing=document.createElement('span');backing.className='pc-strip-bg';backing.setAttribute('aria-hidden','true');scene.prepend(backing);
  content.className='a-source-slider-content';height=84;scene.style.overflow='hidden';
 }
 const fit=()=>{
  if(disposed)return;
  if(backing){
   // Source108×84 purchase sprite has x1.008/104.989/79.977 bounds.
   // Full circular cap centers are measured once from that sprite. The selector
   // retains its300px rail,66px nodes,3px gaps and88px owning-layout reservation.
   const [minus,plus]=[control.root.querySelector('.pc-minus'),control.root.querySelector('.pc-plus')];
   const center=node=>node.offsetLeft+node.offsetWidth/2+parseFloat(getComputedStyle(node.querySelector('.pc-end-bg')).marginLeft||0);
   const leftCap=1.007893665629775+79.977465774853/2;
   const rightCap=108-(1.007893665629775+104.98897283811475-79.977465774853/2);
   const left=center(minus)-leftCap;
   width=center(plus)-center(minus)+leftCap+rightCap;
   backing.style.left='0';backing.style.width=width+'px';content.style.position='absolute';content.style.left=-left+'px';content.style.top='2px';
  }
  scene.style.width=width+'px';scene.style.height=height+'px';
  // A fixed host width becomes the minimum contribution of an implicit form
  // grid track, even with max-width:100%. Let the owning row determine width;
  // native size is a ceiling, not an intrinsic minimum. Only the scene scales.
  host.style.width='100%';host.style.maxWidth=width+'px';
  const scale=Math.min(1,host.clientWidth/width);scene.style.transform=`scale(${scale})`;host.style.height=height*scale+'px';host.dataset.sourceScale=String(scale);
 };
 const observer=new ResizeObserver(fit);observer.observe(host);if(kind==='slider')control.root.querySelectorAll('.pc-limit').forEach(node=>observer.observe(node));fit();document.fonts?.ready.then(fit);
 return {...control,get value(){return control.value;},dispose(){if(disposed)return;disposed=true;observer.disconnect();[...cleanups].forEach(fn=>fn());cleanups.clear();host.replaceChildren();}};
}
