/* Browser inspection utilities. These fit source-canvas units without changing
   the component's measurements. Zoom is an inspector preference, not game UI. */
export function fitNativeCanvas(ctx, viewport, scene, width, height) {
  const space = document.createElement('div');
  space.className = 'precision-fit-space';
  scene.before(space); space.append(scene);
  viewport.classList.add('precision-viewport');
  scene.classList.add('precision-native-scene');
  scene.dataset.nativeWidth = width; scene.dataset.nativeHeight = height;
  scene.style.width = width + 'px'; scene.style.height = height + 'px';
  let zoom = Number(document.documentElement.dataset.precisionZoom || 1), previousWidth = 0;
  const fit = () => {
    const available = viewport.clientWidth;
    if (!available) return;
    const scale = available / width * zoom;
    scene.style.transform = `scale(${scale})`;
    scene.style.setProperty('--native-scale', scale);
    space.style.width = width * scale + 'px';
    space.style.height = height * scale + 'px';
    viewport.style.setProperty('--native-fit-height', height * available / width + 'px');
    if (previousWidth !== available) previousWidth = available;
  };
  const resize = new ResizeObserver(fit); resize.observe(viewport);
  ctx.on(viewport, 'precision-zoom', event => {
    zoom = Math.max(1, Number(event.detail?.zoom) || 1); fit();
  });
  ctx.own(() => resize.disconnect()); fit();
  return {fit, get scale(){return viewport.clientWidth / width * zoom;}};
}

export const nativeEasing = {
  alpha:'cubic-bezier(.3333333333,0,.6666666667,1)',
  position:'cubic-bezier(.3333333333,0,0,1)',
  width:'cubic-bezier(1,0,.6666666667,1)'
};

export function sourceSprite(file, {width,height,border,tint,opacity=1,className=''}={}) {
  const el=document.createElement('span'); el.className='precision-sprite '+className;
  el.setAttribute('aria-hidden','true');
  if(width!==undefined)el.style.width=width+'px';
  if(height!==undefined)el.style.height=height+'px';
  if(border){
    const [left,bottom,right,top]=border;
    el.style.borderImage=`url(${JSON.stringify(file)}) ${top} ${right} ${bottom} ${left} fill / ${top}px ${right}px ${bottom}px ${left}px / 0 stretch`;
  }else{el.style.backgroundImage=`url(${JSON.stringify(file)})`;el.style.backgroundSize='100% 100%';}
  if(tint){el.style.backgroundColor=tint;el.style.mask=`url(${JSON.stringify(file)}) 0 0/100% 100%`;el.style.backgroundImage='none';}
  el.style.opacity=String(opacity);return el;
}
