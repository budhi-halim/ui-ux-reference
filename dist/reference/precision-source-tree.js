import {sourceCurveFrames,sourceSegmentEasing,sourceCurveValue} from './precision-curves.js';
import {nativeButtonBehaviors} from './precision-button-behavior-data.js';
import {nativeSourceMasks} from './precision-source-mask-data.js';
import {resolveVectorSprite} from './vector-registry.js';
/** Direct translation of native RectTransform/Image/TMP/layout/state data.
 * Source units stay intact; the inspector, rather than these nodes, scales them.
 * Serialization IDs are strings: Unity's signed 64-bit IDs exceed JS precision. */
const svgNS='http://www.w3.org/2000/svg';let treeSerial=0;
const px=n=>`${Number(n)||0}px`;
const unityAccent=c=>c&&c.r>.96&&c.g>.9&&c.b<.08;
let cachedPalette='',cachedAccent={r:1,g:192/255,b:171/255};
function paletteAccent(){const value=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();if(value!==cachedPalette){cachedPalette=value;const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{colorSpace:'srgb'});if(x){x.fillStyle=value||'oklch(87% .085 45)';x.fillRect(0,0,1,1);const p=x.getImageData(0,0,1,1).data;cachedAccent={r:p[0]/255,g:p[1]/255,b:p[2]/255};}}return cachedAccent;}
const colorVector=c=>unityAccent(c)&&document.documentElement.dataset.palette==='peach'?{...paletteAccent(),a:c.a??1}:c;
export function sourceColor(c={r:1,g:1,b:1,a:1}){const v=colorVector(c);return `rgb(${v.r*255} ${v.g*255} ${v.b*255} / ${v.a??1})`;}
const nativeFont=d=>({1110194545:'Endfield Bender',120345677:'Endfield Novecento'})[d.sourceCNFontId]||'Endfield Sans';
const nativeLine=d=>({1110194545:91.52999877929688/81,120345677:84/70})[d.sourceCNFontId]||49/42;
const pathID=p=>String(p?.m_PathID??'0');
const hasRef=p=>p&&pathID(p)!=='0';
const richText=value=>String(value??'').replace(/<\/?(?:color|b|i|size|style|font|material|align|cspace|mspace|line-height|voffset|indent|margin|nobr|noparse|link|u|s|mark)(?:=[^>]*)?>/gi,'').replace(/<br\s*\/?\s*>/gi,'\n');
const hexColor=value=>{const h=value.replace(/^#/,'');return {r:parseInt(h.slice(0,2),16)/255,g:parseInt(h.slice(2,4),16)/255,b:parseInt(h.slice(4,6),16)/255,a:h.length===8?parseInt(h.slice(6,8),16)/255:1};};
function sourceTextContent(el,value){
 const raw=String(value??'');if(!/<color=#[\da-f]{6}(?:[\da-f]{2})?>/i.test(raw)){el.textContent=richText(raw);return;}
 const copy=document.createElement('span');copy.className='pt-source-rich';const stack=[];
 for(const part of raw.split(/(<color=#[\da-f]{6}(?:[\da-f]{2})?>|<\/color>)/gi)){const open=/^<color=(#[\da-f]{6}(?:[\da-f]{2})?)>$/i.exec(part);if(open){stack.push(open[1]);continue;}if(/^<\/color>$/i.test(part)){stack.pop();continue;}const text=richText(part);if(!text)continue;if(stack.length){const span=document.createElement('span');span.dataset.sourceRichColor=stack.at(-1);span.style.color=sourceColor(hexColor(stack.at(-1)));span.textContent=text;copy.append(span);}else copy.append(document.createTextNode(text));}
 el.replaceChildren(copy);
}
// An explicit normal-motion choice takes precedence over the OS preference.
export const sourceReducedMotion=()=>document.documentElement.dataset.motion?document.documentElement.dataset.motion==='reduced':matchMedia('(prefers-reduced-motion: reduce)').matches;

const sourceVariables=['min-x','min-y','max-x','max-y','pivot-x','pivot-y','pos-x','pos-y','size-x','size-y','scale-x','scale-y','rotation'];
for(const name of sourceVariables){try{CSS.registerProperty({name:'--pt-'+name,syntax:'<number>',inherits:false,initialValue:name.startsWith('scale')?'1':'0'});}catch{}}
export function mountSourceTree(ctx,host,data,{text={},skip=()=>false,rootFill=true,onAnimation=()=>{}}={}){
 data=structuredClone(data);
 const serial=++treeSerial,nodes=new Map(),components=new Map(),records=new Map(),paths=new Map(),layouts=[],texts=[],buttons=[],states=new Map(),paintAnimations=new Set(),owned=new Set(),events=new AbortController();let disposed=false,layoutPending=false,releaseOwner;
 const listen=(node,event,fn,options={})=>node?.addEventListener(event,fn,{...options,signal:events.signal});
 const defsSVG=document.createElementNS(svgNS,'svg');defsSVG.classList.add('pt-filter-defs');defsSVG.setAttribute('aria-hidden','true');const defs=document.createElementNS(svgNS,'defs');defsSVG.append(defs);host.append(defsSVG);let paintSerial=0;
 function colorPaint(part,c,fade=0,canvasMultiplier=false){
  if(!part)return;const paint=part._sourcePaint;if(paint){if(canvasMultiplier)paint.canvas=c;else paint.raw=c;}if(part.dataset.unavailable==='true'){part.style.backgroundColor='transparent';return;}if(!paint){part.style.color=sourceColor(c);return;}const raw=colorVector(paint.raw||c),mult=paint.canvas||{r:1,g:1,b:1,a:1},v={r:raw.r*mult.r,g:raw.g*mult.g,b:raw.b*mult.b,a:(raw.a??1)*(mult.a??1)},from=paint.current||v;
  const apply=p=>{paint.current=p;if(paint.matrix)paint.matrix.setAttribute('values',`${p.r} 0 0 0 0  0 ${p.g} 0 0 0  0 0 ${p.b} 0 0  0 0 0 ${p.a??1} 0`);else part.style.backgroundColor=sourceColor(p);};
  if(paint.cancel)paint.cancel();
  if(!fade||sourceReducedMotion()){apply(v);return;}
  const start=performance.now();let frame;
  const cancel=()=>{cancelAnimationFrame(frame);paintAnimations.delete(cancel);};paint.cancel=cancel;paintAnimations.add(cancel);
  const tick=now=>{if(disposed){cancel();return;}const t=Math.min(1,(now-start)/fade),next={};for(const k of ['r','g','b','a'])next[k]=(from[k]??1)+((v[k]??1)-(from[k]??1))*t;apply(next);if(t<1)frame=requestAnimationFrame(tick);else cancel();};frame=requestAnimationFrame(tick);
 }
 function picture(n){
  const d=n.image,el=document.createElement('span');el.className='pt-source-image';el.setAttribute('aria-hidden','true');el.dataset.sourceImage=d.id;el.hidden=d.enabled===0;
  const s=resolveVectorSprite(d.sprite);el._sourceSprite=s;
  if(s){
   const url=new URL(s.file,import.meta.url).href;
   if(d.type===1&&s.border?.some(x=>x)){
    const [l,b,r,t]=s.border,m=(d.pixelsPerUnitMultiplier||1)*(s.ppu||100)/100;
    el.style.borderImage=`url(${JSON.stringify(url)}) ${t} ${r} ${b} ${l} fill / ${t/m}px ${r/m}px ${b/m}px ${l/m}px / 0 stretch`;
   }else{el.style.backgroundImage=`url(${JSON.stringify(url)})`;el.style.backgroundSize=d.type===2?`${s.w*100/(s.ppu||100)/(d.pixelsPerUnitMultiplier||1)}px ${s.h*100/(s.ppu||100)/(d.pixelsPerUnitMultiplier||1)}px`:d.preserveAspect?'contain':'100% 100%';if(d.type===2)el.style.backgroundRepeat='repeat';}
   const filter=document.createElementNS(svgNS,'filter'),matrix=document.createElementNS(svgNS,'feColorMatrix');filter.id=`pt-multiply-${serial}-${++paintSerial}`;filter.setAttribute('color-interpolation-filters','sRGB');matrix.setAttribute('type','matrix');filter.append(matrix);defs.append(filter);el.style.filter=`url(#${filter.id})`;el._sourcePaint={matrix,current:null};
  }else if(d.unavailable||hasRef(d.sourcePointer)||d.pathref||d.material&&hasRef(d.material)){
   el.dataset.sourceUnavailable=d.pathref||'Native material';el._sourcePaint={current:d.tint};
   // Missing path-bound images and native material passes stay absent. The owner
   // may provide a documented recording-derived fallback; no guessed artwork.
   el.dataset.unavailable='true';
  }else el._sourcePaint={current:d.tint};
  colorPaint(el,d.tint);if(el.dataset.unavailable)el.style.backgroundColor='transparent';if(s?.vectorId)el.dataset.sourceVector=s.vectorId;components.set(d.id,el);return el;
 }
 function rectStyle(el,n){
  const r=n.rect,a=r.m_AnchorMin,b=r.m_AnchorMax,p=r.m_Pivot,q=r.m_AnchoredPosition,z=r.m_SizeDelta,rot=r.m_LocalRotation||{z:0,w:1},scale=r.m_LocalScale||{x:1,y:1};
  for(const [key,v]of Object.entries({'min-x':a.x,'min-y':a.y,'max-x':b.x,'max-y':b.y,'pivot-x':p.x,'pivot-y':p.y,'pos-x':q.x,'pos-y':q.y,'size-x':z.x,'size-y':z.y,'scale-x':scale.x,'scale-y':scale.y,rotation:-2*Math.atan2(rot.z,rot.w)*180/Math.PI}))el.style.setProperty('--pt-'+key,v);
  el.style.width='calc((var(--pt-max-x) - var(--pt-min-x)) * 100% + var(--pt-size-x) * 1px)';el.style.height='calc((var(--pt-max-y) - var(--pt-min-y)) * 100% + var(--pt-size-y) * 1px)';
  el.style.left='calc((var(--pt-min-x) + (var(--pt-max-x) - var(--pt-min-x)) * var(--pt-pivot-x)) * 100% + var(--pt-pos-x) * 1px)';el.style.top='calc((1 - var(--pt-min-y) - (var(--pt-max-y) - var(--pt-min-y)) * var(--pt-pivot-y)) * 100% - var(--pt-pos-y) * 1px)';
  el.style.translate='calc(var(--pt-pivot-x) * -100%) calc((var(--pt-pivot-y) - 1) * 100%)';el.style.transformOrigin='calc(var(--pt-pivot-x) * 100%) calc((1 - var(--pt-pivot-y)) * 100%)';el.style.transform='rotate(calc(var(--pt-rotation) * 1deg)) scale(var(--pt-scale-x),var(--pt-scale-y))';
 }
 function textContent(n){
  const d=n.text,el=document.createElement('span');el.className='pt-source-text';el.dataset.sourceText=d.id;el.dataset.tmpStyle=d.m_fontStyle||0;el.dataset.efFontId=d.sourceCNFontId??'';el.style.fontFamily='"'+nativeFont(d)+'", sans-serif';el.hidden=d.enabled===0;
  const explicit=text[d.id]??text[n.id]??text[n.path];sourceTextContent(el,explicit??d.m_text??'');el.style.fontSize=px(d.m_fontSize);el.style.fontWeight='400';el.style.color=sourceColor(d.m_fontColor);
  el.style.lineHeight=String(nativeLine(d)+(d.m_lineSpacing||0)/100);el.style.letterSpacing=px((d.m_characterSpacing||0)*d.m_fontSize/100);
  const margin=d.m_margin||{x:0,y:0,z:0,w:0};
  // TMP permits signed margins. CSS padding cannot be negative: negative
  // values expand the native text region, while positive values inset it.
  el.style.padding=`${Math.max(0,margin.y)}px ${Math.max(0,margin.z)}px ${Math.max(0,margin.w)}px ${Math.max(0,margin.x)}px`;
  if(Object.values(margin).some(v=>v<0)){
   const left=Math.min(0,margin.x),right=Math.min(0,margin.z),top=Math.min(0,margin.y),bottom=Math.min(0,margin.w);
   el.style.left=px(left);el.style.top=px(top);el.style.width=`calc(100% - ${left+right}px)`;el.style.height=`calc(100% - ${top+bottom}px)`;
  }
  el.style.textAlign=({1:'left',2:'center',4:'right',8:'justify',16:'justify'})[d.m_HorizontalAlignment]||'left';el.style.justifyContent=({256:'start',512:'center',1024:'end',2048:'center',4096:'center'})[d.m_VerticalAlignment]||'center';
  el.style.whiteSpace=d.m_enableWordWrapping?'pre-wrap':'pre';el.style.overflow=d.m_overflowMode===0?'visible':'hidden';components.set(d.id,el);texts.push({el,n});return el;
 }
 function build(n,parent,isRoot=false){
  if(skip(n))return null;
  const el=document.createElement('div');el.className='pt-source-node';el.dataset.sourcePath=n.path;el.dataset.sourceRect=n.id;el.dataset.sourceGo=n.go;el.hidden=!n.active;rectStyle(el,n);
  nodes.set(n.id,el);nodes.set(n.go,el);nodes.set(n.path,el);paths.set(n.path,el);records.set(el,n);components.set(n.id,el);components.set(n.go,el);
  if(isRoot&&rootFill){el.style.cssText='position:absolute;inset:0;width:100%;height:100%;translate:none';el.hidden=false;}
  if(n.canvas){el.style.opacity=String(n.canvas.alpha);components.set(n.canvas.id,el);}
  if(n.image)el.append(picture(n));
  if(n.text)el.append(textContent(n));
  if(n.mask)el.style.overflow='hidden';
  const sourceRectId=String(n.sourceRect||n.id).match(/-?\d{10,}/)?.[0],stencil=n.stencilMask||nativeSourceMasks[sourceRectId];
  if(stencil?.enabled&&n.image){
   const graphic=components.get(n.image.id),s=graphic?._sourceSprite;el.dataset.sourceStencilMask=sourceRectId;el.style.overflow='hidden';
   // Unity Mask uses the graphic silhouette as stencil coverage, not its tint
   // alpha as parent opacity. Preserve the exact source slice/corner geometry.
   if(s){const url=new URL(s.file,import.meta.url).href;if(n.image.type===1&&s.border?.some(x=>x)){const [l,b,r,t]=s.border,m=(n.image.pixelsPerUnitMultiplier||1)*(s.ppu||100)/100;el.style.webkitMaskBoxImage=`url(${JSON.stringify(url)}) ${t} ${r} ${b} ${l} fill / ${t/m}px ${r/m}px ${b/m}px ${l/m}px / 0 stretch`;}else{el.style.maskImage=`url(${JSON.stringify(url)})`;el.style.maskSize=n.image.preserveAspect?'contain':'100% 100%';el.style.maskPosition='center';el.style.maskRepeat='no-repeat';}}
   else if(n.image.unavailable)el.dataset.unhandledMaskResource='true';
   if(!stencil.showGraphic&&graphic)graphic.style.visibility='hidden';
  }
  if(n.layout&&n.layout.m_Enabled!==0){el.classList.add('pt-source-layout');layouts.push({el,n});components.set(n.layout.id,el);}
  if(n.element)components.set(n.element.id,el);if(n.fit)components.set(n.fit.id,el);
  for(const st of n.states||[]){states.set(st.id,st);components.set(st.id,el);}for(const st of n.activeStates||[]){states.set(st.id,{...st,activeOnly:true});components.set(st.id,el);}
  if(n.button){buttons.push({el,n});components.set(n.button.id,el);}
  parent.append(el);for(const child of n.children||[])build(child,el);return el;
 }
 const root=build(data,host,true);root.classList.add('pt-source-root');
 // Keep native layout widths through the two-axis pass. Browser CSSOM rounds
 // computed sizes to 1/64px; reading that value back can spuriously wrap a line
 // whose ContentSizeFitter was sized to its exact preferred width.
 let layoutWidths=new WeakMap();
 const layoutWidth=el=>layoutWidths.get(el)??(parseFloat(getComputedStyle(el).width)||0);
 const writeLayoutWidth=(el,value)=>{layoutWidths.set(el,value);el.style.width=px(value);};
 function find(key){return nodes.get(String(key))||components.get(String(key))||[...paths].find(([p])=>p.endsWith(key))?.[1]||null;}
 function findAll(suffix){return [...paths].filter(([p])=>p.endsWith(suffix)).map(([,el])=>el);}
 const measureCanvas=document.createElement('canvas'),measureContext=measureCanvas.getContext('2d');
 function textMeasure(n,width=Infinity,preferredMetrics=false){const d=n.text,part=components.get(d.id),fontSize=preferredMetrics&&d.m_enableAutoSizing?(d.m_fontSizeMax||d.m_fontSize):parseFloat(part?.style.fontSize)||d.m_fontSize,m=d.m_margin||{x:0,y:0,z:0,w:0};measureContext.font=`400 ${fontSize}px "${nativeFont(d)}"`;const spacing=(d.m_characterSpacing||0)*fontSize/100,content=part?.textContent||'',lineWidth=v=>measureContext.measureText(v).width+Math.max(0,v.length-1)*spacing,lines=content.split('\n'),preferred=Math.max(0,...lines.map(lineWidth))+m.x+m.z;let lineCount=lines.length,renderedWidth=preferred-m.x-m.z;const available=Math.max(0,width-m.x-m.z);if(d.m_enableWordWrapping&&Number.isFinite(width)&&available>0){lineCount=0;renderedWidth=0;for(const line of lines){let current='';for(const word of line.split(/(\s+)/)){const next=current+word;if(current&&lineWidth(next)>available){lineCount++;renderedWidth=Math.max(renderedWidth,lineWidth(current));current=word.trimStart();}else current=next;}lineCount++;renderedWidth=Math.max(renderedWidth,lineWidth(current));}}return {width:preferred,renderedWidth:renderedWidth+m.x+m.z,height:lineCount*fontSize*(nativeLine(d)+(d.m_lineSpacing||0)/100)+m.y+m.w};}
 function metrics(n,axis,width=Infinity,control=true){
  if(!control){const fit=axis==='x'?n.fit?.horizontal:n.fit?.vertical;if(fit){const m=metrics(n,axis,width,true),size=fit===1?m.min:m.preferred;return {min:size,preferred:size,flexible:0};}return {min:n.rect.m_SizeDelta[axis],preferred:n.rect.m_SizeDelta[axis],flexible:0};}
  let min=0,preferred=0,flexible=0;
  if(n.image?.sprite){const im=n.image,sp=im.sprite,ppu=(sp.ppu||100)/100;preferred=im.type===1?(axis==='x'?sp.border[0]+sp.border[2]:sp.border[1]+sp.border[3])/ppu:(axis==='x'?sp.w:sp.h)/ppu;}
  if(n.text)preferred=Math.max(preferred,textMeasure(n,width,true)[axis==='x'?'width':'height']);
  if(n.layout?.m_CellSize&&n.layout.m_Enabled!==0){const l=n.layout,p=l.m_Padding||{},count=(n.children||[]).filter(c=>!nodes.get(c.id)?.hidden&&!c.element?.m_IgnoreLayout).length,cols=l.m_Constraint===1?l.m_ConstraintCount:l.m_Constraint===2?Math.ceil(count/l.m_ConstraintCount):Math.max(1,Math.floor(((Number.isFinite(width)?width:Math.ceil(Math.sqrt(count))*l.m_CellSize.x)-(p.m_Left||0)-(p.m_Right||0)+l.m_Spacing.x)/(l.m_CellSize.x+l.m_Spacing.x))),rows=l.m_Constraint===2?l.m_ConstraintCount:Math.ceil(count/Math.max(1,cols)),cells=axis==='x'?cols:rows,padding=axis==='x'?(p.m_Left||0)+(p.m_Right||0):(p.m_Top||0)+(p.m_Bottom||0);min=preferred=padding+cells*l.m_CellSize[axis]+Math.max(0,cells-1)*l.m_Spacing[axis];}
  else if(n.layout&&n.layout.m_Enabled!==0){const l=n.layout,p=l.m_Padding||{},padding=axis==='x'?(p.m_Left||0)+(p.m_Right||0):(p.m_Top||0)+(p.m_Bottom||0),cross=(l.direction==='column')===(axis==='x'),children=(n.children||[]).filter(c=>{const el=nodes.get(c.id);return el&&!el.hidden&&!c.element?.m_IgnoreLayout;}),controlSize=axis==='x'?l.m_ChildControlWidth:l.m_ChildControlHeight,expand=axis==='x'?l.m_ChildForceExpandWidth:l.m_ChildForceExpandHeight;min=padding;preferred=padding;let sumMin=0,sumPreferred=0;
   for(const c of children){const childWidth=axis==='y'?layoutWidth(nodes.get(c.id))||width:width,cm=metrics(c,axis,childWidth,!!controlSize),scale=(axis==='x'?l.m_ChildScaleWidth:l.m_ChildScaleHeight)?c.rect.m_LocalScale[axis]:1;const f=expand?Math.max(1,cm.flexible):cm.flexible;if(cross){min=Math.max(min,cm.min*scale+padding);preferred=Math.max(preferred,cm.preferred*scale+padding);flexible=Math.max(flexible,f);}else{sumMin+=cm.min*scale;sumPreferred+=cm.preferred*scale;flexible+=f;}}
   if(!cross){min+=sumMin+Math.max(0,children.length-1)*(l.m_Spacing||0);preferred+=sumPreferred+Math.max(0,children.length-1)*(l.m_Spacing||0);}preferred=Math.max(min,preferred);
  }
  const e=n.element||{},suffix=axis==='x'?'Width':'Height';if(e['m_Min'+suffix]>=0)min=e['m_Min'+suffix];if(e['m_Preferred'+suffix]>=0)preferred=e['m_Preferred'+suffix];if(e['m_Flexible'+suffix]>=0)flexible=e['m_Flexible'+suffix];return {min,preferred:Math.max(min,preferred),flexible};
 }
 function axisLayout(el,n,axis){
  if(n.layout.m_CellSize){gridLayout(el,n,axis);return;}
  const l=n.layout,p=l.m_Padding||{},horizontal=axis==='x',row=l.direction==='row',cross=row!==horizontal,control=horizontal?l.m_ChildControlWidth:l.m_ChildControlHeight,expand=horizontal?l.m_ChildForceExpandWidth:l.m_ChildForceExpandHeight,scales=horizontal?l.m_ChildScaleWidth:l.m_ChildScaleHeight,size=horizontal?layoutWidth(el):(parseFloat(getComputedStyle(el).height)||0),padStart=horizontal?p.m_Left||0:p.m_Top||0,padEnd=horizontal?p.m_Right||0:p.m_Bottom||0,alignment=horizontal?(l.m_ChildAlignment%3)/2:Math.floor(l.m_ChildAlignment/3)/2;
  let children=(n.children||[]).filter(c=>{const child=nodes.get(c.id);return child&&!child.hidden&&!c.element?.m_IgnoreLayout;});if(l.m_ReverseArrangement)children=children.slice().reverse();
  const values=children.map(c=>{const child=nodes.get(c.id),width=layoutWidth(child)||Infinity,m=metrics(c,axis,width,!!control);return {c,child,...m,flexible:expand?Math.max(1,m.flexible):m.flexible,scale:scales?(c.rect.m_LocalScale?.[axis]??1):1};});
  const spacing=l.m_Spacing||0,totalMin=padStart+padEnd+Math.max(0,values.length-1)*spacing+values.reduce((a,c)=>a+c.min*c.scale,0),totalPreferred=padStart+padEnd+Math.max(0,values.length-1)*spacing+values.reduce((a,c)=>a+c.preferred*c.scale,0),totalFlexible=values.reduce((a,c)=>a+c.flexible,0);let pos=padStart;
  const surplus=size-totalPreferred,flexMultiplier=surplus>0&&totalFlexible>0?surplus/totalFlexible:0,lerp=totalMin!==totalPreferred?Math.max(0,Math.min(1,(size-totalMin)/(totalPreferred-totalMin))):0;if(!cross&&surplus>0&&totalFlexible===0)pos+=surplus*alignment;
  for(const v of values){const {c,child,scale}=v;let allotted,start;if(cross){const inner=size-padStart-padEnd;allotted=Math.max(v.min,Math.min(inner/scale,v.flexible>0?size:v.preferred));start=padStart+(size-padStart-padEnd-allotted*scale)*alignment;}else{allotted=v.min+(v.preferred-v.min)*lerp+v.flexible*flexMultiplier;start=pos;pos+=allotted*scale+spacing;}
   child.style.position='absolute';child.style.translate='none';if(control){if(horizontal)writeLayoutWidth(child,allotted);else child.style.height=px(allotted);}else{const fit=horizontal?c.fit?.horizontal:c.fit?.vertical,nativeSize=fit?(horizontal?layoutWidth(child):parseFloat(getComputedStyle(child).height)||0):c.rect.m_SizeDelta[axis];start+=(allotted-nativeSize)*alignment;}child.style[horizontal?'left':'top']=px(start);
  }
 }
 function gridLayout(el,n,axis){
  const l=n.layout,p=l.m_Padding||{},cell=l.m_CellSize,gap=l.m_Spacing,cs=getComputedStyle(el),width=parseFloat(cs.width)||0,height=parseFloat(cs.height)||0,children=(n.children||[]).filter(c=>!nodes.get(c.id)?.hidden&&!c.element?.m_IgnoreLayout),count=children.length;
  let cols,rows;if(l.m_Constraint===1){cols=Math.max(1,l.m_ConstraintCount);rows=Math.ceil(count/cols);}else if(l.m_Constraint===2){rows=Math.max(1,l.m_ConstraintCount);cols=Math.ceil(count/rows);}else{cols=Math.max(1,Math.floor((width-(p.m_Left||0)-(p.m_Right||0)+gap.x)/(cell.x+gap.x)));rows=Math.max(1,Math.floor((height-(p.m_Top||0)-(p.m_Bottom||0)+gap.y)/(cell.y+gap.y)));if(l.m_StartAxis===0)rows=Math.ceil(count/cols);else cols=Math.ceil(count/rows);}
  const actualCols=Math.min(cols,count),actualRows=Math.min(rows,count),contentW=actualCols*cell.x+Math.max(0,actualCols-1)*gap.x,contentH=actualRows*cell.y+Math.max(0,actualRows-1)*gap.y,left=(p.m_Left||0)+(width-(p.m_Left||0)-(p.m_Right||0)-contentW)*(l.m_ChildAlignment%3)/2,top=(p.m_Top||0)+(height-(p.m_Top||0)-(p.m_Bottom||0)-contentH)*Math.floor(l.m_ChildAlignment/3)/2;
  children.forEach((c,i)=>{const child=nodes.get(c.id);let x=l.m_StartAxis===0?i%cols:Math.floor(i/rows),y=l.m_StartAxis===0?Math.floor(i/cols):i%rows;if(l.m_StartCorner%2)x=actualCols-1-x;if(Math.floor(l.m_StartCorner/2))y=actualRows-1-y;child.style.translate='none';child.style[axis==='x'?'width':'height']=px(cell[axis]);child.style[axis==='x'?'left':'top']=px(axis==='x'?left+x*(cell.x+gap.x):top+y*(cell.y+gap.y));});
 }
 function refreshLayout(){
  if(disposed)return;layoutWidths=new WeakMap();
  // Layout calculation follows the native two-axis pass: width allocation is
  // resolved first, so wrapped TMP preferred heights use their assigned width.
  for(const {el,n}of layouts){el.style.display='block';el.style.padding='0';}
  const all=[...records];
  for(const [el,n]of all.reverse()){if(n.fit?.horizontal){const m=metrics(n,'x');writeLayoutWidth(el,n.fit.horizontal===1?m.min:m.preferred);}}
  for(const [el,n]of records){if(n.layout&&n.layout.m_Enabled!==0)axisLayout(el,n,'x');}
  for(const [el,n]of [...records].reverse()){if(n.fit?.vertical){const m=metrics(n,'y',layoutWidth(el)||Infinity);el.style.height=px(n.fit.vertical===1?m.min:m.preferred);}}
  for(const [el,n]of records){if(n.layout&&n.layout.m_Enabled!==0)axisLayout(el,n,'y');}
  for(const {el,n}of texts){const d=n.text;if(d.m_enableAutoSizing){const parent=el.parentElement,cs=getComputedStyle(parent),width=parseFloat(cs.width)||0,height=parseFloat(cs.height)||Infinity;if(width<=0)continue;const fits=size=>{el.style.fontSize=px(size);const m=textMeasure(n,d.m_enableWordWrapping?width:Infinity);return (d.m_enableWordWrapping?m.renderedWidth:m.width)<=width&&m.height<=height;};let low=d.m_fontSizeMin||d.m_fontSize,high=d.m_fontSizeMax||d.m_fontSize;if(!fits(high)){for(let i=0;i<16;i++){const mid=(low+high)/2;if(fits(mid))low=mid;else high=mid;}el.style.fontSize=px(low);}}}
 }
 function scheduleLayout(){if(layoutPending||disposed)return;layoutPending=true;queueMicrotask(()=>{layoutPending=false;refreshLayout();});}
 function setText(key,value){const el=find(key),part=el?.classList.contains('pt-source-text')?el:el?.querySelector(':scope > .pt-source-text');if(part){sourceTextContent(part,value);scheduleLayout();}return part;}
 function setActive(key,value){const el=find(key);if(el){el.hidden=!value;scheduleLayout();}return el;}
 function replace(key,element){const el=find(key);if(!el)return null;el.replaceChildren(element);el.hidden=false;return el;}
 function state(id,name){
  const st=states.get(String(id));if(!st)return false;const selected=st.states.find(s=>(s.stateName||s.name)===name);if(!selected)return false;if(st.activeOnly){const active=new Set(selected.activeObjects.map(pathID));for(const item of st.states.flatMap(s=>s.activeObjects))setActive(pathID(item),active.has(pathID(item)));return true;}
  for(const d of selected.descriptions){let el;
   switch(d.targetType){
    case 0:setActive(pathID(d.gameObject),!!d.gameObjectIsActive);break;
    case 1:el=find(pathID(d.button));if(el){el.setAttribute('aria-disabled',String(!d.buttonInteractable));el.tabIndex=d.buttonInteractable?0:-1;}break;
    case 2:el=components.get(pathID(d.image));if(el){if(d.imageImpact===2)colorPaint(el,d.imageSetColor);else if(d.imageImpact===0)el.hidden=!d.imageEnabled;}break;
    case 3:el=components.get(pathID(d.text));if(el){if(d.textImpact===0){el._sourceTextTint=d.textColor;el.style.color=sourceColor(d.textColor);}else if(d.textImpact===1){
     // Native TextImpact1 selects a localization key (textId). The supplied
     // binaries do not include its language table; an unresolved key must not
     // erase the owner's recording-verified text with an invented empty value.
     el.dataset.sourceTextId=d.textId||'';const localized=d.textId?text[d.textId]:undefined;
     if(localized!==undefined)setText(pathID(d.text),localized);
     else if(d.textContent!==undefined||d.textString!==undefined)setText(pathID(d.text),d.textContent??d.textString);
     else el.dataset.unresolvedTextId=d.textId||'';
    }}break;
    case 4:el=find(pathID(d.rectTransform));if(el){const n=records.get(el),r=n?.rect;if(r){if(d.rectTransformImpactType===0)r.m_AnchoredPosition={...d.rectTransformPosition};else if(d.rectTransformImpactType===1)r.m_SizeDelta={...d.rectTransformSize};else if(d.rectTransformImpactType===4)r.m_SizeDelta.x=d.rectTransformWidth;else if(d.rectTransformImpactType===5)r.m_SizeDelta.y=d.rectTransformHeight;else if([6,7,8,9].includes(d.rectTransformImpactType)){const k=d.rectTransformImpactType,axis=k<8?'y':'x',max=k===6||k===9,value=k===6?-d.rectTransformTop:k===7?d.rectTransformBottom:k===8?d.rectTransformLeft:-d.rectTransformRight,old=r.m_AnchoredPosition[axis]+r.m_SizeDelta[axis]*(max?1-r.m_Pivot[axis]:-r.m_Pivot[axis]),delta=value-old;r.m_SizeDelta[axis]+=max?delta:-delta;r.m_AnchoredPosition[axis]+=delta*(max?r.m_Pivot[axis]:1-r.m_Pivot[axis]);}else if(d.rectTransformImpactType===10){r.m_AnchorMin={...d.rectTransformAnchorMin};r.m_AnchorMax={...d.rectTransformAnchorMax};}else{el.dataset.unhandledRectImpact=d.rectTransformImpactType;break;}rectStyle(el,n);}}break;
    case 7:onAnimation(d);break;
    case 9:el=find(pathID(d.layoutElement));if(el){const e=records.get(el)?.element,kind=({0:'Preferred',1:'Flexible',2:'Min'})[d.layoutElementImpactType];if(e&&kind){e['m_'+kind+'Width']=d['layoutElement'+kind+'Width'];e['m_'+kind+'Height']=d['layoutElement'+kind+'Height'];}}break;
    case 10:el=find(pathID(d.component));if(el)el.dataset.sourceEnabled=String(!!d.componentIsEnabled);break;
    case 12:el=find(pathID(d.layoutGroup));if(el){const n=records.get(el);if(n?.layout){if(d.layoutGroupImpactType===0)n.layout.m_Spacing=d.layoutGroupSpacing;else if(d.layoutGroupImpactType===1)n.layout.m_Padding=d.layoutGroupPadding;}}break;
    case 14:el=find(pathID(d.gridLayoutGroup));if(el){const l=records.get(el)?.layout;if(l&&d.gridLayoutGroupImpactType===3)l.m_ConstraintCount=d.gridLayoutConstraintCount;else if(l)el.dataset.unhandledGridImpact=d.gridLayoutGroupImpactType;}break;
    default:break;
   }
  }scheduleLayout();return true;
 }
 for(const {el,n}of buttons){
  const d=n.button;el.classList.add('pt-source-button');el.setAttribute('role','button');el.tabIndex=d.interactable?0:-1;el.setAttribute('aria-label',n.name.replace(/([a-z])([A-Z])/g,'$1 $2'));el.setAttribute('aria-disabled',String(!d.interactable));
  // Native UIButton hover targets are independent of Selectable transition3's
  // Animator. In particular, ItemObtainWays enables its gray BG here while its
  // authored clip turns the foreground white. Preserve clone-local paths.
  const sourceButtonId=String(d.sourceId||d.id).match(/-?\d{10,}/)?.[0],hoverBehavior=nativeButtonBehaviors[sourceButtonId];
  if(hoverBehavior){const parts=n.path.split('/');for(const part of hoverBehavior.relativePath.split('/')){if(part==='..')parts.pop();else if(part!=='.')parts.push(part);}const target=find(parts.join('/'));if(target){el.dataset.sourceHoverTarget=target.dataset.sourceGo;listen(el,'pointerenter',()=>{if(el.getAttribute('aria-disabled')!=='true')setActive(target.dataset.sourceRect,true);});const clearHover=()=>setActive(target.dataset.sourceRect,false);listen(el,'pointerleave',clearHover);listen(el,'pointercancel',clearHover);listen(el,'blur',clearHover);const disabledObserver=new MutationObserver(()=>{if(el.getAttribute('aria-disabled')==='true')clearHover();});disabledObserver.observe(el,{attributes:true,attributeFilter:['aria-disabled']});owned.add(()=>disabledObserver.disconnect());}}
  if(d.transition===1){const target=components.get(d.target),colors=d.colors,fade=colors.m_FadeDuration*1000;let hover=false,press=false;const sync=()=>colorPaint(target,el.getAttribute('aria-disabled')==='true'?colors.m_DisabledColor:press?colors.m_PressedColor:hover?colors.m_HighlightedColor:colors.m_NormalColor,fade,true);colorPaint(target,d.interactable?colors.m_NormalColor:colors.m_DisabledColor,0,true);listen(el,'pointerenter',()=>{hover=true;sync();});listen(el,'pointerleave',()=>{hover=false;press=false;sync();});listen(el,'pointerdown',()=>{press=true;sync();});listen(el,'pointerup',()=>{press=false;sync();});listen(el,'pointercancel',()=>{press=false;sync();});listen(el,'blur',()=>{press=false;sync();});const disabledObserver=new MutationObserver(sync);disabledObserver.observe(el,{attributes:true,attributeFilter:['aria-disabled']});owned.add(()=>disabledObserver.disconnect());}
  listen(el,'click',e=>{if(el.getAttribute('aria-disabled')==='true'){e.stopImmediatePropagation();e.preventDefault();}}, {capture:true});listen(el,'keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===el){e.preventDefault();if(el.getAttribute('aria-disabled')!=='true')el.click();}});
 }
 const paletteObserver=new MutationObserver(()=>{for(const part of components.values()){if(part?._sourcePaint?.raw)colorPaint(part,part._sourcePaint.raw);else if(part?.classList?.contains('pt-source-text')){const n=records.get(part.parentElement);if(n?.text)part.style.color=sourceColor(part._sourceTextTint||n.text.m_fontColor);}}for(const span of root.querySelectorAll('[data-source-rich-color]'))span.style.color=sourceColor(hexColor(span.dataset.sourceRichColor));});paletteObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-palette']});
 refreshLayout();document.fonts?.ready.then(()=>{if(!disposed)refreshLayout();});const dispose=()=>{if(disposed)return;disposed=true;events.abort();paletteObserver.disconnect();paintAnimations.forEach(cancel=>cancel());owned.forEach(fn=>fn());owned.clear();defsSVG.remove();releaseOwner?.();};releaseOwner=ctx.own(dispose);
 return {root,nodes,components,records,paths,states,find,findAll,setText,setActive,state,replace,refreshLayout,colorPaint,rectStyle,metrics,dispose,own:fn=>{owned.add(fn);return()=>owned.delete(fn);}};
}

/** Plays only authored channels. Unknown shader/property tracks are reported;
 * their values are never replaced with a guessed browser animation. */
export function playSourceTreeClip(ctx,view,clip,{basePath='',reduced=false,onComplete=()=>{}}={}){
 const animations=[],timers=[],unsupported=[],unbound=[],paintGroups=new Map(),paintCancels=[],rootPath=basePath||view.root.dataset.sourcePath;
 for(const curve of clip?.curves||[]){const m=/^(m_Color|m_fontColor)\.([rgba])$/.exec(curve.attribute);if(!m)continue;const key=curve.path+'|'+m[1];if(!paintGroups.has(key))paintGroups.set(key,{path:curve.path,text:m[1]==='m_fontColor',channels:{}});paintGroups.get(key).channels[m[2]]=curve;}
 for(const [key,g]of paintGroups){if(!['r','g','b'].some(c=>g.channels[c]))paintGroups.delete(key);}
 for(const curve of clip?.curves||[]){const node=view.find(curve.path?rootPath+'/'+curve.path:rootPath);if(!node){unbound.push({path:curve.path,attribute:curve.attribute});continue;}const n=view.records.get(node),attr=curve.attribute,keys=curve.keyframes||[];const colorMatch=/^(m_Color|m_fontColor)\.([rgba])$/.exec(attr);if(colorMatch&&paintGroups.has(curve.path+'|'+colorMatch[1]))continue;if(!keys.length)continue;let target=node,property,map=v=>v;
  const rectMap={'m_AnchoredPosition.x':'pos-x','m_AnchoredPosition.y':'pos-y','m_SizeDelta.x':'size-x','m_SizeDelta.y':'size-y','m_AnchorMin.x':'min-x','m_AnchorMin.y':'min-y','m_AnchorMax.x':'max-x','m_AnchorMax.y':'max-y','m_Pivot.x':'pivot-x','m_Pivot.y':'pivot-y','m_LocalScale.x':'scale-x','m_LocalScale.y':'scale-y'};
  if(rectMap[attr])property='--pt-'+rectMap[attr];
  else if(attr==='m_Alpha')property='opacity';
  else if(attr==='m_Color.a'){target=n?.image&&view.components.get(n.image.id);if(!target)continue;view.colorPaint(target,{...n.image.tint,a:1});property='opacity';}
  else if(attr==='m_fontColor.a'){target=n?.text&&view.components.get(n.text.id);if(!target)continue;target.style.color=sourceColor({...n.text.m_fontColor,a:1});property='opacity';}
  else if(attr==='m_IsActive'){if(reduced){view.setActive(node.dataset.sourceRect,keys.at(-1).value>0);}else{view.setActive(node.dataset.sourceRect,keys[0].value>0);for(const k of keys.slice(1))timers.push(ctx.later(()=>view.setActive(node.dataset.sourceRect,k.value>0),k.time*1000));}continue;}
  else if(attr==='Scale'){
   for(const axis of ['x','y']){const prop='--pt-scale-'+axis,converted=sourceCurveFrames(curve,prop,v=>v,axis);if(reduced||converted.options.duration===0){node.style.setProperty(prop,keys.at(-1).value[axis]);}else animations.push(ctx.animate(node,converted.frames,converted.options));}continue;
  }else if(attr==='Euler'){const converted=sourceCurveFrames(curve,'--pt-rotation',v=>-v,'z');if(reduced||converted.options.duration===0)node.style.setProperty('--pt-rotation',-keys.at(-1).value.z);else animations.push(ctx.animate(node,converted.frames,converted.options));continue;}
  else{unsupported.push({path:curve.path,attribute:attr});continue;}
  const converted=sourceCurveFrames(curve,property,map);if(reduced||converted.options.duration===0){target.style.setProperty(property,String(map(keys.at(-1).value)));}else animations.push(ctx.animate(target,converted.frames,converted.options));
 }
 for(const g of paintGroups.values()){const node=view.find(g.path?rootPath+'/'+g.path:rootPath),n=node&&view.records.get(node),part=n&&(g.text?view.components.get(n.text?.id):view.components.get(n.image?.id));if(!part)continue;const base=g.text?{...n.text.m_fontColor}:{...n.image.tint},duration=Math.max(...Object.values(g.channels).flatMap(c=>c.keyframes.map(k=>k.time))),start=performance.now();let frame,stopped=false;const apply=t=>{const v={...base};for(const [channel,curve]of Object.entries(g.channels))v[channel]=sourceCurveValue(curve,t);if(g.text){part._sourceTextTint=v;part.style.color=sourceColor(v);}else{view.colorPaint(part,v);part.style.opacity='1';}};const tick=now=>{if(stopped)return;const t=Math.min(duration,(now-start)/1000);apply(t);if(t<duration)frame=requestAnimationFrame(tick);};if(reduced||duration===0)apply(duration);else{apply(0);frame=requestAnimationFrame(tick);}paintCancels.push(()=>{stopped=true;cancelAnimationFrame(frame);});}
 if(reduced)onComplete();else timers.push(ctx.later(onComplete,(clip?.duration||0)*1000));
 let release;const cancel=()=>{paintCancels.forEach(fn=>fn());animations.forEach(a=>a?.cancel());timers.forEach(t=>ctx.clear(t));release?.();};release=ctx.own(cancel);return {animations,unsupported,unbound,cancel,duration:reduced?0:(clip?.duration||0)*1000};
}
