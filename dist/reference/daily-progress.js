import {dailyProgressData} from './daily-progress-data.js';
import {sourceSegmentEasing} from './precision-curves.js';

export const DAILY_PROGRESS_METRICS = Object.freeze({...dailyProgressData.metrics});
const asset = name => new URL(dailyProgressData.assets[name].file, import.meta.url).href;
const completedGlyph = new URL('./vector-assets/primitives/daily-completion.svg#icon', import.meta.url).href;
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** The source has independent current activation, rewarded activation, and
 * inspected milestone. Keep the three channels separate in ERP workflows too. */
export function dailyMilestoneStates(count, {completed=0, ready=-1, inspected=-1}={}) {
  const done=clamp(Math.trunc(Number(completed)||0),0,count);
  const available=clamp(Math.trunc(Number.isFinite(Number(ready))?Number(ready):-1),-1,count-1);
  const selected=clamp(Math.trunc(Number.isFinite(Number(inspected))?Number(inspected):-1),-1,count-1);
  return Array.from({length:count},(_,index)=>({
    index,state:index<done?'Rewarded':index<=available?'LightUp':'Normal',
    inspected:index===selected
  }));
}

/** Native progress is value/max along its source-owned bar. ERP milestones run
 * between node centers, so numeric progress must project through those centers,
 * not reuse value/max (which would overshoot the current stage). */
export function dailyProgressRatio(values,{mode='adapted',value=0,completed=0}={}){
  const last=values.at(-1);
  const amount=clamp(Number(value)||0,0,last);
  if(mode==='native')return amount/last;
  if(values.length===1)return completed?1:0;
  if(amount<=values[0])return 0;
  if(amount>=last)return 1;
  const next=values.findIndex(threshold=>threshold>amount),previous=next-1;
  return (previous+(amount-values[previous])/(values[next]-values[previous]))/(values.length-1);
}

/** Preserve native keyframe tangents/weights, including the delay before the
 * second ripple. Padding the curve holds its end value through the legacy clip. */
export function dailyProgressCurveFrames(curve, duration=dailyProgressData.clips.loop.duration) {
  const keys=curve.keyframes;
  const map=value=>curve.property==='scale'?`scale(${value.x})`:value;
  const property=curve.property==='scale'?'transform':'opacity';
  const frames=keys.map((key,i)=>({[property]:map(key.value),offset:key.time/duration,
    ...(i<keys.length-1?{easing:sourceSegmentEasing(key,keys[i+1],curve.property==='scale'?'x':undefined)}:{})}));
  if(keys[0].time>0)frames.unshift({[property]:map(keys[0].value),offset:0});
  if(keys.at(-1).time<duration)frames.push({[property]:map(keys.at(-1).value),offset:1});
  return {frames,options:{duration:duration*1000,iterations:Infinity,easing:'linear',fill:'both'}};
}

const image=(name,cls)=>`<img class="${cls}" src="${asset(name)}" alt="" draggable="false">`;
function nodeMarkup(native,index) {
  const base=native
    ? `${image('base','dp-node-base')}<span class="dp-node-inner dp-source-mask" style="--dp-mask:url('${asset('inner')}')"></span><span class="dp-node-available-shadow dp-source-mask" style="--dp-mask:url('${asset('availableShadow')}')"></span>${image('box','dp-node-icon')}${image('completed','dp-node-complete')}`
    : `<svg class="dp-node-base" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle class="dp-node-aperture" cx="50" cy="50" r="28"/><circle class="dp-node-white-ring" cx="50" cy="50" r="40"/><circle class="dp-node-gray-ring" cx="50" cy="50" r="33"/></svg><span class="dp-node-ordinal">${index+1}</span><svg class="dp-node-complete" viewBox="0 0 104 104" aria-hidden="true" focusable="false"><circle class="dp-complete-disc" cx="52" cy="52" r="38"/><use class="dp-complete-glyph" href="${completedGlyph}"/></svg>`;
  const ring=native
    ? `<span class="dp-ripple dp-ripple-one dp-source-mask" data-curve="DecoCircle" style="--dp-mask:url('${asset('ripple')}')"></span><span class="dp-ripple dp-ripple-two dp-source-mask" data-curve="DecoCircle03" style="--dp-mask:url('${asset('ripple')}')"></span><span class="dp-node-inspection dp-source-mask" style="--dp-mask:url('${asset('inspection')}')"></span>`
    : '<span class="dp-ripple dp-ripple-one" data-curve="DecoCircle"><svg viewBox="0 0 137 137" aria-hidden="true" focusable="false"><circle cx="68.5" cy="68.5" r="58"/></svg></span><span class="dp-ripple dp-ripple-two" data-curve="DecoCircle03"><svg viewBox="0 0 137 137" aria-hidden="true" focusable="false"><circle cx="68.5" cy="68.5" r="58"/></svg></span><svg class="dp-node-inspection" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="40"/></svg>';
  return `<span class="dp-node" aria-hidden="true">${base}${ring}</span>`;
}

/**
 * Native mode is a source-derived daily-points specimen. Adapted mode maps its
 * circles, state layering and 300ms fill to a business stage sequence. It never
 * turns inspection into approval; the caller commits workflow state explicitly.
 */
export function mountDailyProgress(host, {
  stages=[], completed=0, ready=-1, inspected=-1, value,
  orientation='horizontal', mode='adapted', preferences, onInspect=()=>{}, onClaim
}={}) {
  if(!host?.ownerDocument)throw new TypeError('Daily progress requires a DOM host.');
  if(!Array.isArray(stages)||!stages.length)throw new TypeError('Daily progress requires at least one stage.');
  const doc=host.ownerDocument,win=doc.defaultView,native=mode==='native';
  const steps=stages.map((stage,index)=>({id:String(stage.id??index),label:String(stage.label??index+1),detail:String(stage.detail??''),value:Number(stage.value??index+1)}));
  if(steps.some((stage,index)=>!Number.isFinite(stage.value)||stage.value<=0||(index&&stage.value<=steps[index-1].value)))throw new TypeError('Milestone values must be positive and ascending.');
  const state={completed,ready,inspected,value,orientation:native?'vertical':orientation};
  const wrapper=doc.createElement('div');wrapper.className='daily-progress';wrapper.dataset.mode=native?'native':'adapted';
  wrapper.style.setProperty('--dp-stage-count',steps.length);
  if(native){
    wrapper.style.setProperty('--dp-native-rail-height',`${DAILY_PROGRESS_METRICS.nativeRailHeight}`);
    wrapper.style.setProperty('--dp-native-content-height',`${DAILY_PROGRESS_METRICS.nativeContentHeight}`);
    wrapper.style.setProperty('--dp-native-track-top',`${DAILY_PROGRESS_METRICS.nativeTrackTop}`);
    wrapper.style.setProperty('--dp-native-track-bottom',`${DAILY_PROGRESS_METRICS.nativeTrackBottom}`);
  }
  wrapper.innerHTML=`<div class="dp-rail"><div class="dp-track" role="progressbar" aria-label="${native?'Daily points':'Workflow progress'}" aria-valuemin="0" aria-valuemax="${steps.at(-1).value}"><span class="dp-fill"></span></div><ol class="dp-stages">${steps.map((stage,index)=>`<li class="dp-stage"><button type="button" class="dp-stage-button" data-daily-stage="${index}" data-source-control>${nodeMarkup(native,index)}<span class="dp-label"><span class="dp-label-main">${escape(stage.label)}</span>${stage.detail&&!native?`<span class="dp-label-detail">${escape(stage.detail)}</span>`:''}</span></button></li>`).join('')}</ol></div>`;
  host.append(wrapper);
  const buttons=[...wrapper.querySelectorAll('[data-daily-stage]')],bar=wrapper.querySelector('.dp-track'),fill=wrapper.querySelector('.dp-fill');
  const media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
  let disposed=false,reduced=false,inView=true,first=true;
  const animations=new Map(),cleanups=[];
  const listen=(target,event,fn)=>{target?.addEventListener(event,fn);cleanups.push(()=>target?.removeEventListener(event,fn));};
  const prefersReduced=()=>{
    const selected=preferences?.(),motion=selected?.effective?.motion??selected?.motion;
    if(motion==='normal'||motion==='full')return false;
    if(motion==='reduced')return true;
    if(motion==='system')return Boolean(media?.matches);
    const explicit=doc.documentElement.dataset.motion;
    return explicit==='normal'||explicit==='full'?false:explicit==='reduced'?true:Boolean(media?.matches);
  };
  function cancel(index){animations.get(index)?.forEach(anim=>anim.cancel());animations.delete(index);}
  function updateAnimations(states){
    for(const entry of states){
      const active=entry.state==='LightUp'&&!reduced;
      if(!active){cancel(entry.index);continue;}
      if(!animations.has(entry.index)){
        const group=[];
        for(const curve of dailyProgressData.clips.loop.curves){
          const node=buttons[entry.index].querySelector(`[data-curve="${curve.path}"]`);
          if(!node)continue;
          const converted=dailyProgressCurveFrames(curve);
          const animation=node.animate?.(converted.frames,converted.options);
          if(animation){animation.pause();group.push(animation);}
        }
        animations.set(entry.index,group);
      }
      for(const animation of animations.get(entry.index)){
        if(inView&&!doc.hidden&&!host.hidden)animation.play();else animation.pause();
      }
    }
  }
  function refresh(){
    if(disposed)return;
    reduced=prefersReduced();wrapper.dataset.motion=reduced?'reduced':'normal';
    wrapper.dataset.orientation=native?'vertical':state.orientation==='vertical'?'vertical':'horizontal';
    const entries=dailyMilestoneStates(steps.length,state);
    const completedCount=entries.filter(x=>x.state==='Rewarded').length;
    const maxReady=entries.findLastIndex(x=>x.state==='LightUp');
    const inferred=maxReady>=0?steps[maxReady].value:completedCount?steps[completedCount-1].value:0;
    const current=clamp(Number.isFinite(Number(state.value))?Number(state.value):inferred,0,steps.at(-1).value);
    const ratio=dailyProgressRatio(steps.map(stage=>stage.value),{mode:native?'native':'adapted',value:current,completed:completedCount});
    bar.setAttribute('aria-valuenow',String(current));
    bar.setAttribute('aria-valuetext',native?`${current} daily points`:`${completedCount} of ${steps.length} stages complete`);
    fill.style.transitionDuration=first||reduced?'0ms':`${DAILY_PROGRESS_METRICS.fillDuration}ms`;
    fill.style.transform=`scale${wrapper.dataset.orientation==='vertical'?'Y':'X'}(${ratio})`;
    for(const entry of entries){
      const button=buttons[entry.index];button.dataset.state=entry.state;
      button.dataset.inspected=String(entry.inspected);
      button.setAttribute('aria-pressed',String(entry.inspected));
      const status=entry.state==='Rewarded'?(native?'collected':'complete'):entry.state==='LightUp'?(native?'available to collect':'current'):'not reached';
      button.setAttribute('aria-label',`${steps[entry.index].label}: ${status}${entry.inspected?', inspected':''}`);
      if(entry.index===maxReady)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
    }
    updateAnimations(entries);first=false;
  }
  function inspect(index){
    if(disposed)return;
    const next=Number.isFinite(Number(index))?clamp(Math.trunc(Number(index)),-1,steps.length-1):-1;
    state.inspected=next;refresh();onInspect(next,next>=0?steps[next]:null,{...state});
  }
  function activate(index){
    const item=dailyMilestoneStates(steps.length,state)[index];
    if(native&&item.state==='LightUp'){
      if(onClaim)onClaim(index,{...state});
      else setState({completed:clamp(Number(state.ready)+1,0,steps.length),inspected:-1});
      return;
    }
    inspect(state.inspected===index?-1:index);
  }
  buttons.forEach((button,index)=>{
    listen(button,'click',()=>activate(index));
    listen(button,'keydown',event=>{
      const vertical=wrapper.dataset.orientation==='vertical';
      let delta=event.key===(vertical?'ArrowDown':'ArrowRight')?1:event.key===(vertical?'ArrowUp':'ArrowLeft')?-1:0;
      if(native&&vertical)delta*=-1;
      if(delta){event.preventDefault();buttons[clamp(index+delta,0,buttons.length-1)].focus();}
      if(event.key==='Home'||event.key==='End'){event.preventDefault();buttons[event.key==='Home'?0:buttons.length-1].focus();}
    });
  });
  function setState(next={}){
    if(disposed)return;
    for(const key of ['completed','ready','inspected','value','orientation'])if(key in next)state[key]=next[key];
    refresh();
  }
  listen(doc,'referencepreferenceschange',refresh);listen(doc,'visibilitychange',refresh);listen(media,'change',refresh);
  const observer=win.IntersectionObserver?new win.IntersectionObserver(entries=>{const entry=entries.find(x=>x.target===host);if(entry){inView=entry.isIntersecting;refresh();}}):null;
  observer?.observe(host);
  const mutation=win.MutationObserver?new win.MutationObserver(refresh):null;mutation?.observe(host,{attributes:true,attributeFilter:['hidden']});
  refresh();
  return {setState,inspect,refresh,get state(){return {...state,reduced,disposed};},
    dispose(){if(disposed)return;disposed=true;for(const index of animations.keys())cancel(index);observer?.disconnect();mutation?.disconnect();cleanups.forEach(fn=>fn());wrapper.remove();}}
}

/** Inspector controls are outside the native component. Point thresholds are
 * deliberately labelled fixtures: the supplied archive has the controller but
 * does not include dailyActivationRewardTable. */
export function renderDailyProgressSpecimen(ctx) {
  const values=[20,40,60,80,100];
  ctx.html('<div class="dp-native-demo"><div class="dp-native-host"></div><div class="dp-native-inspector"><output class="dp-native-readout" aria-live="polite"></output><div class="n-inline-buttons"><button type="button" class="n-mini" data-daily-add>Add 20 points</button><button type="button" class="n-mini" data-daily-claim>Collect available</button><button type="button" class="n-mini" data-daily-reset>Reset</button></div><p class="n-caption">AdventureDailyPanel milestone component: source circular layers, separate inspection ring, Normal / LightUp / Rewarded states, 300 ms fill, and authored ripple curves. The vertical sequence runs from bottom to top. The 20–100 point thresholds are test values; the reward table was not included in the source collection.</p><p class="n-caption" data-daily-inspection>Choose a milestone to inspect. Clicking an available milestone collects every available reward, matching the controller.</p></div></div>');
  let points=60,completed=1;
  const ready=()=>values.findLastIndex(value=>value<=points);
  let view;
  const report=()=>{
    ctx.$('.dp-native-readout').textContent=`${points} points · ${completed?values[completed-1]:0} collected`;
    ctx.$('[data-daily-add]').disabled=points>=values.at(-1);
    ctx.$('[data-daily-claim]').disabled=ready()<completed;
  };
  const collect=()=>{
    completed=Math.max(completed,ready()+1);view.setState({completed,ready:ready(),inspected:-1,value:points});report();
    ctx.status(`Collected available daily rewards through ${completed?values[completed-1]:0} points. Current points remain ${points}.`);
  };
  view=mountDailyProgress(ctx.$('.dp-native-host'),{
    mode:'native',stages:values.map(value=>({id:String(value),label:String(value),value})),completed,ready:ready(),value:points,
    onClaim:collect,onInspect(index){
      ctx.$('[data-daily-inspection]').textContent=index<0?'Inspection closed.':`Inspecting the ${values[index]} point milestone. Current points remain ${points}; collected points remain ${completed?values[completed-1]:0}.`;
      ctx.status(index<0?'Daily milestone inspection closed.':`Inspecting ${values[index]} points without changing progress.`);
    }
  });
  ctx.on(ctx.$('[data-daily-add]'),'click',()=>{points=Math.min(values.at(-1),points+20);view.setState({ready:ready(),value:points});report();ctx.status(`Daily points ${points}. Available milestone rings follow the source loop.`);});
  ctx.on(ctx.$('[data-daily-claim]'),'click',collect);
  ctx.on(ctx.$('[data-daily-reset]'),'click',()=>{points=60;completed=1;view.setState({completed,ready:ready(),value:points,inspected:-1});report();ctx.status('Daily milestone fixture reset: 60 points, 20 collected.');});
  ctx.own(()=>view.dispose());report();ctx.status('Recovered daily-task milestone progress. Source geometry and state logic; threshold numbers are labelled fixture data.');
  return view;
}
