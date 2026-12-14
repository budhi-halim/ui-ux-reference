import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {dailyMilestoneStates,dailyProgressRatio,dailyProgressCurveFrames,mountDailyProgress,DAILY_PROGRESS_METRICS} from '../dist/reference/daily-progress.js';
import {dailyProgressData} from '../dist/reference/daily-progress-data.js';

test('daily milestones are bound to the recovered daily-task prefab/controller and original untrimmed sprites',()=>{
  const root=new URL('../dist/reference/',import.meta.url);
  const evidence=JSON.parse(readFileSync(new URL('daily-progress-evidence.json',root)));
  const prefab=gunzipSync(readFileSync(new URL('evidence/source/daily_progress/prefab.json.gz',root)));
  const lua=gunzipSync(readFileSync(new URL('evidence/source/daily_progress/AdventureDailyCtrl.lua.gz',root)));
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha(prefab),evidence.decodedPrefabSha256);
  assert.equal(sha(lua),evidence.decodedControllerSha256);
  assert.equal(evidence.prefab.target_id,7165);
  assert.match(lua.toString(),/progressBarImg:DOFillAmount\(percent, 0\.3\)/);
  assert.deepEqual(DAILY_PROGRESS_METRICS,dailyProgressData.metrics);
  const owners=JSON.parse(prefab);const find=id=>owners.find(owner=>owner.path_id===id).data;
  assert.equal(find(-8493538747642936869).m_SizeDelta.y,DAILY_PROGRESS_METRICS.cellHeight);
  assert.equal(find(6968186438243189211).m_SizeDelta.x,DAILY_PROGRESS_METRICS.hit);
  assert.equal(find(-4794047523873685029).m_fontSize,DAILY_PROGRESS_METRICS.font);
  assert.equal(DAILY_PROGRESS_METRICS.nativeRailHeight,794-33-132);
  for(const [name,asset]of Object.entries(dailyProgressData.assets)){
    const bytes=readFileSync(new URL(asset.file,root));
    assert.equal(sha(bytes),evidence.sprites[name].pngSha256);
    assert.equal(bytes.readUInt32BE(16),evidence.sprites[name].rect.width);
    assert.equal(bytes.readUInt32BE(20),evidence.sprites[name].rect.height);
  }
  assert.equal(dailyProgressData.assets.box.width,102,'the 92px trimmed Sprite.image must not replace the 102px source owner');
});

test('current, completed and inspection states stay independent',()=>{
  const state={completed:1,ready:2,inspected:4};
  const result=dailyMilestoneStates(5,state);
  assert.deepEqual(result.map(node=>node.state),['Rewarded','LightUp','LightUp','Normal','Normal']);
  assert.deepEqual(result.filter(node=>node.inspected).map(node=>node.index),[4]);
  assert.deepEqual(state,{completed:1,ready:2,inspected:4});
  assert.deepEqual(dailyMilestoneStates(3,{completed:9,ready:-4}).map(node=>node.state),['Rewarded','Rewarded','Rewarded']);
});

test('ERP fill reaches the current node exactly; source daily bar retains value/max',()=>{
  const stages=[1,2,3,4];
  assert.equal(dailyProgressRatio(stages,{value:1}),0);
  assert.equal(dailyProgressRatio(stages,{value:2}),1/3);
  assert.equal(dailyProgressRatio(stages,{value:3}),2/3);
  assert.equal(dailyProgressRatio(stages,{value:4,completed:4}),1);
  assert.equal(dailyProgressRatio([20,40,60,80,100],{value:40}),.25);
  assert.equal(dailyProgressRatio([20,40,60,80,100],{value:40,mode:'native'}),.4);
  assert.equal(dailyProgressRatio([10,20,100],{value:60}),.75);
  assert.equal(dailyProgressRatio([1],{value:1,completed:0}),0);
  assert.equal(dailyProgressRatio([1],{value:1,completed:1}),1);
});

test('ripple animation keeps authored delay, tangent curves and full legacy duration',()=>{
  const clip=dailyProgressData.clips.loop;
  assert.equal(clip.duration,1.3833333253860474);
  const source=clip.curves.find(curve=>curve.path==='DecoCircle03'&&curve.property==='m_Color.a');
  const {frames,options}=dailyProgressCurveFrames(source);
  assert.equal(options.duration,clip.duration*1000);
  assert.equal(frames[0].offset,0);assert.equal(frames[0].opacity,0);
  assert.equal(frames[1].offset,.25/clip.duration);
  assert.equal(frames[2].opacity,.5);
  assert.equal(frames.at(-1).offset,1);assert.equal(frames.at(-1).opacity,0);
  assert.match(frames[1].easing,/^cubic-bezier\(/);
});

class Events{
  listeners=new Map();
  addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(fn);}
  removeEventListener(name,fn){this.listeners.get(name)?.delete(fn);}
  emit(name,event={}){for(const fn of this.listeners.get(name)||[])fn(event);}
}
function fixture(count){
  const doc=new Events(),media=new Events();media.matches=false;doc.hidden=false;
  const allAnimations=[],observers=[];
  const style=()=>({setProperty(name,value){this[name]=value;}});
  const animated=()=>({animate(){const anim={playState:'paused',play(){this.playState='running';},pause(){this.playState='paused';},cancel(){this.playState='idle';this.cancelled=true;}};allAnimations.push(anim);return anim;}});
  const buttons=Array.from({length:count},()=>Object.assign(new Events(),{
    dataset:{},attributes:{},setAttribute(name,value){this.attributes[name]=value;},removeAttribute(name){delete this.attributes[name];},
    querySelector(){return animated();},focus(){this.focused=true;}
  }));
  const bar={attributes:{},setAttribute(name,value){this.attributes[name]=value;}},fill={style:style()};
  const wrapper={dataset:{},style:style(),querySelectorAll:()=>buttons,querySelector:selector=>selector==='.dp-track'?bar:fill,remove(){this.removed=true;}};
  class Observer{constructor(fn){this.callback=fn;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  doc.defaultView={matchMedia:()=>media,IntersectionObserver:Observer,MutationObserver:Observer};
  doc.documentElement={dataset:{motion:'normal'}};doc.createElement=()=>wrapper;
  const host={ownerDocument:doc,hidden:false,append(){}};
  return{doc,host,wrapper,buttons,fill,bar,allAnimations,observers};
}

test('ERP inspection does not approve; lifecycle pauses, reduces and disposes native loops',()=>{
  const f=fixture(4),inspections=[];let motion='normal';
  const view=mountDailyProgress(f.host,{stages:['Draft','Budget','Approval','Released'].map(label=>({label})),completed:1,ready:1,preferences:()=>({motion}),onInspect:index=>inspections.push(index)});
  assert.equal(f.fill.style.transform,`scaleX(${1/3})`);
  f.buttons[1].emit('click');assert.equal(view.state.completed,1);assert.equal(view.state.ready,1);assert.equal(view.state.inspected,1);
  f.buttons[3].emit('click');assert.equal(view.state.completed,1);assert.equal(view.state.inspected,3);
  f.buttons[3].emit('click');assert.equal(view.state.inspected,-1);assert.deepEqual(inspections,[1,3,-1]);
  f.doc.hidden=true;f.doc.emit('visibilitychange');assert.ok(f.allAnimations.every(animation=>animation.playState==='paused'));
  f.doc.hidden=false;motion='reduced';f.doc.emit('referencepreferenceschange');assert.ok(f.allAnimations.every(animation=>animation.cancelled));
  view.setState({completed:2,ready:2});assert.equal(f.fill.style.transform,`scaleX(${2/3})`);assert.equal(f.fill.style.transitionDuration,'0ms');
  view.dispose();assert.equal(f.wrapper.removed,true);assert.ok(f.observers.every(observer=>observer.disconnected));
  assert.equal([...f.doc.listeners.values()].reduce((sum,set)=>sum+set.size,0),0);
});

test('native available milestone collects all reached rewards, while future inspection preserves points',()=>{
  const f=fixture(5);const values=[20,40,60,80,100];
  const view=mountDailyProgress(f.host,{mode:'native',stages:values.map(value=>({label:String(value),value})),completed:1,ready:2,value:60});
  assert.equal(f.fill.style.transform,'scaleY(0.6)');
  f.buttons[4].emit('click');assert.equal(view.state.inspected,4);assert.equal(view.state.completed,1);assert.equal(view.state.value,60);
  f.buttons[1].emit('click');assert.equal(view.state.completed,3);assert.equal(view.state.value,60);assert.equal(view.state.inspected,-1);
  view.dispose();
});
