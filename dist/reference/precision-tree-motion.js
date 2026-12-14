/** Native clip evaluation for source-tree specimens. Unknown/dormant paths are
 * reported, never rebound to an element that merely looks similar. */
import {sourceCurveValue} from './precision-curves.js';
import {sourceColor} from './precision-source-tree.js';

export function playTreeClip(ctx,tree,clip,rootPath,{reduced=false,iterations=1,staticTime=null}={}){
 const groups=new Map(),unbound=[],unsupported=[],animations=[],paintTracks=[];let paintFrame=0,stopped=false;
 for(const curve of clip?.curves||[]){
  const path=rootPath+(curve.path?'/'+curve.path:'');
  const node=tree.paths.get(path);
  if(!node){unbound.push({path,attribute:curve.attribute||curve.kind});continue;}
  const attribute=curve.attribute||curve.kind;
  if(!/^(m_(Alpha|IsActive|AnchoredPosition\.[xy]|SizeDelta\.[xy]|Pivot\.[xy]|AnchorMin\.[xy]|AnchorMax\.[xy]|LocalScale\.[xy]|LocalPosition\.[xy]|Color\.[rgba]|fontColor\.[rgba])|localEulerAnglesRaw\.z|m_(Scale|Position|Euler|Rotation)Curves)$/.test(attribute)){unsupported.push({path,attribute});continue;}
  if(!groups.has(node))groups.set(node,[]);groups.get(node).push(curve);
 }
 const duration=clip?.duration??0,rate=clip?.sampleRate||60;
 // Complete reveal/hold/retract clips end invisible. Their owners can request
 // an authored hold time for reduced motion without changing the lifecycle.
 const reducedTime=Math.max(0,Math.min(duration,staticTime??duration));
 const times=new Set([0,duration,reducedTime]);
 for(let f=0;f<=Math.ceil(duration*rate);f++)times.add(Math.min(duration,f/rate));
 for(const c of clip?.curves||[])for(let i=0;i<c.keyframes.length;i++){
  const k=c.keyframes[i];times.add(k.time);
  const previous=c.keyframes[i-1];
  // Preserve constant/discrete keys. A preceding near-identical timestamp
  // prevents WAAPI from turning a source step into a one-frame linear fade.
  const nonfinite=v=>typeof v==='string'&&/Infinity/.test(v)||typeof v==='number'&&!Number.isFinite(v)||v&&typeof v==='object'&&Object.values(v).some(nonfinite);
  if(previous&&(nonfinite(previous.outSlope)||nonfinite(k.inSlope)))times.add(Math.max(previous.time,k.time-Number.EPSILON*Math.max(1,k.time)*8));
 }
 const sorted=[...times].filter(t=>t>=0&&t<=duration).sort((a,b)=>a-b);
 for(const [node,curves]of groups){
  const data=tree.records.get(node),rect=data.rect;
  const byAttr=new Map(curves.map(c=>[c.attribute||c.kind,c]));
  const has=key=>byAttr.has(key);
  const val=(key,time,fallback,axis)=>has(key)?sourceCurveValue(byAttr.get(key),time,axis):fallback;
  const rectTrack=curves.some(c=>/m_(AnchoredPosition|SizeDelta|Pivot|AnchorMin|AnchorMax|LocalScale|LocalPosition)|localEulerAnglesRaw/.test(c.attribute||'')||['m_ScaleCurves','m_PositionCurves','m_EulerCurves','m_RotationCurves'].includes(c.kind));
  const image=tree.components.get(data.image?.id),text=tree.components.get(data.text?.id);
  const imageColor=curves.some(c=>c.attribute?.startsWith('m_Color.'));
  const imageRGB=curves.some(c=>/^m_Color\.[rgb]$/.test(c.attribute||''));
  const textColor=curves.some(c=>c.attribute?.startsWith('m_fontColor.'));
  const nodeFrames=[],imageFrames=[],textFrames=[];
  if(imageColor&&image&&!imageRGB)tree.colorPaint(image,{...data.image.tint,a:1});
  if(imageRGB&&image){
   const apply=time=>{const c={};for(const channel of ['r','g','b','a'])c[channel]=val('m_Color.'+channel,time,data.image.tint[channel]);tree.colorPaint(image,c);image.style.opacity='1';};
   paintTracks.push(apply);
  }
  if(has('m_IsActive'))node.hidden=false;
  for(const t of sorted){
   const offset=duration?t/duration:1,nf={offset},imf={offset},tf={offset};
   if(has('m_Alpha'))nf.opacity=val('m_Alpha',t,data.canvas?.alpha??1);
   if(has('m_IsActive'))nf.visibility=val('m_IsActive',t,1)>.5?'visible':'hidden';
   if(rectTrack){
    const a=rect.m_AnchorMin,b=rect.m_AnchorMax,p=rect.m_Pivot,q=rect.m_AnchoredPosition,s=rect.m_SizeDelta;
    const ax=val('m_AnchorMin.x',t,a.x),ay=val('m_AnchorMin.y',t,a.y),bx=val('m_AnchorMax.x',t,b.x),by=val('m_AnchorMax.y',t,b.y);
    const px=val('m_Pivot.x',t,p.x),py=val('m_Pivot.y',t,p.y),qx=val('m_AnchoredPosition.x',t,q.x),qy=val('m_AnchoredPosition.y',t,q.y);
    nf.width=`calc(${(bx-ax)*100}% + ${val('m_SizeDelta.x',t,s.x)}px)`;
    nf.height=`calc(${(by-ay)*100}% + ${val('m_SizeDelta.y',t,s.y)}px)`;
    nf.left=`calc(${(ax+(bx-ax)*px)*100}% + ${qx}px)`;
    nf.top=`calc(${(1-ay-(by-ay)*py)*100}% - ${qy}px)`;
    if(has('m_PositionCurves')||has('m_LocalPosition.x')||has('m_LocalPosition.y')){
     const parent=tree.records.get(node.parentElement)?.rect,parentPivot=parent?.m_Pivot||{x:.5,y:.5},local=rect.m_LocalPosition||{x:0,y:0};
     const lx=val('m_PositionCurves',t,val('m_LocalPosition.x',t,local.x),'x'),ly=val('m_PositionCurves',t,val('m_LocalPosition.y',t,local.y),'y');
     nf.left=`calc(${parentPivot.x*100}% + ${lx}px)`;nf.top=`calc(${(1-parentPivot.y)*100}% - ${ly}px)`;
    }
    nf.translate=`${-px*100}% ${-(1-py)*100}%`;
    nf.transformOrigin=`${px*100}% ${(1-py)*100}%`;
    const scale=rect.m_LocalScale||{x:1,y:1},rotation=rect.m_LocalRotation||{z:0,w:1};
    const sx=val('m_ScaleCurves',t,val('m_LocalScale.x',t,scale.x),'x'),sy=val('m_ScaleCurves',t,val('m_LocalScale.y',t,scale.y),'y');
    const quaternionAngle=has('m_RotationCurves')?2*Math.atan2(val('m_RotationCurves',t,rotation.z,'z'),val('m_RotationCurves',t,rotation.w,'w'))*180/Math.PI:2*Math.atan2(rotation.z,rotation.w)*180/Math.PI;
    const angle=val('m_EulerCurves',t,val('localEulerAnglesRaw.z',t,quaternionAngle),'z');
    nf.transform=`rotate(${-angle}deg) scale(${sx},${sy})`;
   }
   if(imageColor&&image&&!imageRGB)imf.opacity=val('m_Color.a',t,data.image.tint.a);
   if(textColor&&text){const base=data.text.m_fontColor,c={};for(const ch of ['r','g','b','a'])c[ch]=val('m_fontColor.'+ch,t,base[ch]);tf.color=sourceColor(c);}
   nodeFrames.push(nf);imageFrames.push(imf);textFrames.push(tf);
  }
  for(const [target,frames]of [[node,nodeFrames],[image,imageFrames],[text,textFrames]]){
   if(!target||Object.keys(frames[0]).length===1)continue;
   if(reduced){const sample=frames[sorted.indexOf(reducedTime)];for(const [p,v]of Object.entries(sample))if(p!=='offset')target.style[p]=v;continue;}
   const animation=ctx.animate(target,frames,{duration:duration*1000,easing:'linear',iterations,fill:'both'});if(animation)animations.push(animation);
  }
 }
 // The invisible clock is a WAAPI animation so scrubbing, pause and playback
 // speed apply to native Image RGB curves as well as RectTransform channels.
 let clock=null;
 if(paintTracks.length&&!reduced){clock=ctx.animate(tree.root,[{'--precision-clock':'0'},{'--precision-clock':'1'}],{duration:duration*1000,easing:'linear',iterations,fill:'both'});if(clock)animations.push(clock);}
 const paintAt=ms=>{const t=iterations===Infinity&&duration?ms/1000%duration:Math.max(0,Math.min(duration,ms/1000));paintTracks.forEach(apply=>apply(t));};
 const tick=()=>{if(stopped||!clock)return;paintAt(Number(clock.currentTime)||0);if(clock.playState==='running'||clock.pending)paintFrame=requestAnimationFrame(tick);};
 if(reduced)paintAt(reducedTime*1000);else if(clock){paintAt(0);paintFrame=requestAnimationFrame(tick);}
 let release;const stop=()=>{stopped=true;cancelAnimationFrame(paintFrame);animations.forEach(a=>a.cancel());release?.();};release=ctx.own(stop);
 return {duration:duration*1000,animations,unbound,unsupported,stop,
  seek:ms=>{animations.forEach(a=>a.currentTime=ms);paintAt(ms);},
  pause:()=>{animations.forEach(a=>a.pause());cancelAnimationFrame(paintFrame);},
  play:()=>{stopped=false;animations.forEach(a=>a.play());if(clock)paintFrame=requestAnimationFrame(tick);},
  finish:()=>{animations.forEach(a=>a.finish());paintAt(duration*1000);}
 };
}
