/** Convert authored Unity key tangents and weights to equivalent WAAPI segments.
 * This module does not select a visual duration or easing preset. */
const componentValue=(value,axis)=>axis&&typeof value==='object'?value[axis]:value;
export function sourceSegmentEasing(a,b,axis){
 const av=componentValue(a.value,axis),bv=componentValue(b.value,axis);
 const out=componentValue(a.outSlope,axis),incoming=componentValue(b.inSlope,axis);
 if(!Number.isFinite(Number(out))||!Number.isFinite(Number(incoming)))return 'steps(1,end)';
 if(av===bv)return 'linear';
 const dt=b.time-a.time;
 const ow=(a.weightedMode&2)?componentValue(a.outWeight,axis):1/3;
 const iw=(b.weightedMode&1)?componentValue(b.inWeight,axis):1/3;
 const x1=ow??1/3,x2=1-(iw??1/3);
 const y1=Number(out||0)*dt*x1/(bv-av),y2=1-Number(incoming||0)*dt*(1-x2)/(bv-av);
 return `cubic-bezier(${x1},${y1},${x2},${y2})`;
}
export function sourceCurveFrames(curve,property,map=value=>value,axis){
 const keys=curve?.keyframes||[];if(!keys.length)return null;
 const first=keys[0].time,last=keys.at(-1).time,span=last-first;
 return {frames:keys.map((k,i)=>({[property]:map(componentValue(k.value,axis)),offset:span?(k.time-first)/span:1,...(i<keys.length-1?{easing:sourceSegmentEasing(k,keys[i+1],axis)}:{})})),options:{delay:first*1000,duration:span*1000,easing:'linear',fill:'both'}};
}
export function animateSourceCurve(ctx,node,curve,property,map,axis){
 const converted=sourceCurveFrames(curve,property,map,axis);if(!converted||!node)return null;
 return ctx.animate(node,converted.frames,converted.options);
}

/** Evaluate an authored weighted Hermite segment. The inversion tolerance is a
 * numerical solver detail; all times, values, tangents and weights are native. */
export function sourceCurveValue(curve,time,axis){
 const keys=curve?.keyframes||[];if(!keys.length)return undefined;
 const cv=k=>componentValue(k.value,axis);
 if(time<=keys[0].time)return cv(keys[0]);if(time>=keys.at(-1).time)return cv(keys.at(-1));
 let i=0;while(i+1<keys.length&&keys[i+1].time<=time)i++;
 const a=keys[i],b=keys[i+1],av=cv(a),bv=cv(b),dt=b.time-a.time;
 const os=Number(componentValue(a.outSlope,axis)),ins=Number(componentValue(b.inSlope,axis));
 if(!Number.isFinite(os)||!Number.isFinite(ins))return av;
 const ow=(a.weightedMode&2)?componentValue(a.outWeight,axis):1/3;
 const iw=(b.weightedMode&1)?componentValue(b.inWeight,axis):1/3;
 const x1=ow??1/3,x2=1-(iw??1/3),target=(time-a.time)/dt;
 const bezier=(t,p0,p1,p2,p3)=>{const u=1-t;return u*u*u*p0+3*u*u*t*p1+3*u*t*t*p2+t*t*t*p3;};
 let lo=0,hi=1;for(let j=0;j<32;j++){const mid=(lo+hi)/2;if(bezier(mid,0,x1,x2,1)<target)lo=mid;else hi=mid;}
 return bezier((lo+hi)/2,av,av+os*dt*x1,bv-ins*dt*(1-x2),bv);
}
/** DG.Tweening.Ease.OutSine (enum 3), verified against the upstream Ease.cs
 * and EaseManager.cs. Runtime interpolation is the source sine formula rather
 * than a guessed cubic-bezier. Duration and displacement belong to each owner. */
export function animateOutSine(ctx,node,from,to,duration,apply,onComplete=()=>{}){
 let frame=0,stopped=false,current=from,start;
 const finish=()=>{if(stopped)return;stopped=true;cancelAnimationFrame(frame);current=to;apply(to);onComplete();};
 const tick=now=>{if(stopped||ctx.signal?.aborted||!node.isConnected)return;if(start===undefined)start=now;const t=Math.min(1,(now-start)/duration);current=from+(to-from)*Math.sin(t*Math.PI/2);apply(current);if(t<1)frame=requestAnimationFrame(tick);else{stopped=true;onComplete();}};
 const cancel=()=>{stopped=true;cancelAnimationFrame(frame);};
 ctx.own(cancel);if(duration<=0)finish();else{apply(from);frame=requestAnimationFrame(tick);}
 return {finish,cancel,get value(){return current;}};
}
