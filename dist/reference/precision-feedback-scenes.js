import {animateOutSine} from './precision-curves.js';
import {fitNativeCanvas} from './precision-runtime.js';
import {mountSourceTree} from './precision-source-tree.js';
import {playTreeClip} from './precision-tree-motion.js';
import {feedbackScenes} from './precision-feedback-data.js';
import {feedbackClips} from './precision-feedback-clips.js';
const clips=feedbackClips.clips;
const resetMotion=node=>(node.getAnimations?.({subtree:true})||[]).forEach(a=>a.cancel());
const all=(data,fn)=>{fn(data);data.children.forEach(c=>all(c,fn));};
const subtree=(data,suffix)=>{let match;all(data,n=>{if(n.path.endsWith(suffix))match=n;});return match;};
function setup(ctx,api,tools){ctx.html(`<div class="pfeed-viewport"><div class="pfeed-scene pfeed-native-scene"><div class="pfeed-native-host"></div></div></div><div class="n-inline-buttons precision-surface-tools">${tools}</div><p class="pfeed-readout n-caption" aria-live="polite"></p>`);fitNativeCanvas(ctx,ctx.$('.pfeed-viewport'),ctx.$('.pfeed-scene'),2400,1500);return ctx.$('.pfeed-native-host');}
function play(ctx,api,tree,name,path){return playTreeClip(ctx,tree,clips[name],path,{reduced:api.reduced()});}
function fixtureIcon(tree,path,api,index=0){const node=tree.find(path);if(!node)return;const image=node.querySelector(':scope > .pt-source-image');if(image){image.style.backgroundColor='transparent';image.style.filter='none';image.innerHTML=api.glyph(index);image.classList.add('pfeed-fixture-art');}}

export function renderPrecisionFeedbackScene(ctx,id,api){
 if(id==='recordnotice'){record(ctx,api);return true;}
 if(id==='banner'){banner(ctx,api);return true;}
 if(id==='status'){mission(ctx,api);return true;}
 if(id==='dialogue'){dialogue(ctx,api);return true;}
 return false;
}
function record(ctx,api){
 const host=setup(ctx,api,api.mini('Queue new record','record')+api.mini('Queue new item','item')+api.mini('Queue three records','three'));
 const tree=mountSourceTree(ctx,host,feedbackScenes.record),root='CommonNewToastPanel/NewItemNode';
 const queue=[];let current=null,count=0,timer=null,motion=null;
 tree.setActive(root,false);
 const draw=()=>ctx.$('.pfeed-readout').textContent=`${current?1:0} playing / ${queue.length} waiting · source4,000ms subtype lifecycle; neutral item artwork`;
 const finish=()=>{ctx.clear(timer);timer=null;motion?.stop();motion=null;resetMotion(host);tree.setActive(root,false);current=null;pump();};
 const pump=()=>{
  if(current||!queue.length){draw();return;}current=queue.shift();tree.setActive(root,true);
  const normal=current.kind==='item';for(const name of ['NormalNode','StoryNode','InvestNode','DomainNode','MusicNode'])tree.setActive(root+'/'+name,name===(normal?'NormalNode':'StoryNode'));
  const path=root+'/'+(normal?'NormalNode':'StoryNode');
  tree.setText(path+'/DecoNode/NameTxt',normal?'Composite fiber':`Protocol record ${String(current.n).padStart(2,'0')}`);
  tree.setText(path+'/DecoNode/DecTxt',normal?'A material used for assembly.':'New information acquired');tree.setText(root+'/NormalNode/Button/New/Text','NEW');
  if(normal)fixtureIcon(tree,path+'/Item/ItemIcon/Icon',api,0);
  // The item clip's KeyHint finishes revealing at .75s; the record clip's
  // final title flicker ends at .36666667461395264s. Both are authored keys.
  motion=playTreeClip(ctx,tree,clips[normal?'new_item_tips':'new_item_tips01'],normal?root:path,{reduced:api.reduced(),staticTime:normal ? .75 : .36666667461395264});
  timer=ctx.later(finish,motion.duration);draw();
 };
 const add=kind=>{queue.push({kind,n:++count});pump();};ctx.click('record',()=>add('record'));ctx.click('item',()=>add('item'));ctx.click('three',()=>{for(let i=0;i<3;i++)add('record');});
 for(const path of [root+'/NormalNode/Button',root+'/StoryNode/Button'])ctx.on(tree.find(path),'click',()=>{ctx.status('The source opens the corresponding item/record route and releases this queue slot. The destination is a reference callback.');finish();});
 ctx.status('CommonNewToastPanel: original subtype layers, native26/20-unit typography and complete authored4-second reveal/hold/retract clip. No invented hold or exit timer.');draw();
}
function banner(ctx,api){
 const host=setup(ctx,api,api.mini('Dungeon start','start')+api.mini('World challenge start','worldStart')+api.mini('Stage complete','finish')+'<label class="n-checkline"><input type="checkbox" data-banner-hold>Hold completed entry for inspection</label>'+api.mini('Dismiss banner','dismiss'));let active=null,serial=0,timers=[],motion=null;
 const remove=()=>{motion?.stop();motion=null;active?.dispose();active=null;host.replaceChildren();};
 const show=kind=>{
  const version=++serial;timers.forEach(id=>ctx.clear(id));timers=[];resetMotion(host);remove();
  const data=feedbackScenes[kind];active=mountSourceTree(ctx,host,data);active.setText('/TitleTxt',kind==='start'?'Hazardous Material Institute':kind==='worldStart'?'World challenge':'OPERATION COMPLETE');active.setText('/DescTxt',kind==='start'?'Defeat all enemies':'');
  for(const suffix of ['/NewRecordNode','/PassTimeTxtNode'])active.setActive(suffix,false);
  active._kind=kind;
  const inName=kind==='start'?'toast_instancesstart_in':kind==='worldStart'?'toast_taskstarttoast_in':'toast_taskfinishtoast_in',outName=kind==='start'?'toast_instancesstart_out':kind==='worldStart'?'toast_taskstarttoast_out':'toast_taskfinishtoast_out';
  const entering=motion=play(ctx,api,active,inName,data.path);
  timers.push(ctx.later(()=>{if(version!==serial||ctx.$('[data-banner-hold]').checked)return;motion?.stop();resetMotion(host);const leaving=motion=play(ctx,api,active,outName,data.path);timers.push(ctx.later(()=>{if(version===serial)remove();},leaving.duration));},entering.duration));
  ctx.$('.pfeed-readout').textContent=`${inName}: ${entering.duration.toFixed(3)}ms · then ${outName}: ${(clips[outName].duration*1000).toFixed(3)}ms`;
 };
 ctx.click('start',()=>show('start'));ctx.click('worldStart',()=>show('worldStart'));ctx.click('finish',()=>show('finish'));ctx.click('dismiss',()=>{if(!active)return;const version=++serial;timers.forEach(id=>ctx.clear(id));motion?.stop();resetMotion(host);const name=active._kind==='start'?'toast_instancesstart_out':active._kind==='worldStart'?'toast_taskstarttoast_out':'toast_taskfinishtoast_out';motion=play(ctx,api,active,name,feedbackScenes[active._kind].path);timers=[ctx.later(()=>{if(version===serial)remove();},motion.duration)];});ctx.status('CommonTaskTrackToastCtrl plays the full incoming clip, then its outgoing clip. Original48-unit title,26-unit description, sprite layers, pivots and independent rule/emblem tracks are preserved.');
}
function mission(ctx,api){
 const host=setup(ctx,api,api.mini('Advance objective','advance')+api.mini('Reset objective','reset')+api.mini('Replay entrance','replay'));
 const tree=mountSourceTree(ctx,host,feedbackScenes.mission),root=feedbackScenes.mission.path;let value=0,motion=null;
 for(const suffix of ['/ExtraGoalRoot','/FailReasonRoot','/BtnNode','/BtnFold','/ArrowBottomNode','/ScrollbarNode','/ScheduleNode','/DistanceNode'])for(const node of tree.findAll(suffix))node.hidden=true;
 const cell=root+'/Main/Panel/ScrollView/ContentNode/Content/GoalRoot/MainGoalRoot/MainGoalCell';
 tree.state('-2045844112474302593','normal');tree.state('-2045844112474302593','statenormal');
 tree.setText(cell+'/Default/TxtNode/GoalTxt','Defeat all enemies');
 for(const suffix of ['/TitleDefault/AnimationNode/Content/TitleText','/TitleFinish/AnimationNode/Content/TitleText'])tree.setText(suffix,'Hazardous Material Institute');
 const draw=()=>{
  tree.setActive('/TitleDefault',value<5);tree.setActive('/TitleFinish',value===5);tree.setActive('/TitleFail',false);tree.setActive('/MainGoalCell',true);
  tree.setText(cell+'/Default/TxtNode/ProgressTxt',`${value}/5`);tree.state('-2045844112474302593',value===5?'statesucc':'statenormal');
  tree.refreshLayout();
  // CommonTaskTrackHudCtrl._AdaptWidth temporarily measures every title;
  // UIUtils.commonAdaptHudTrackV2 then fits the PC panel to title + objectives.
  const panel=tree.find('/Main/Panel'),head=tree.find('/TitleNode'),body=tree.find('/ContentNode/Content');
  const titles=['TitleDefault','TitleFinish','TitleFail'].map(name=>tree.find('/'+name+'/AnimationNode/Content'));
  const measured=[body,...titles].filter(Boolean).map(el=>tree.metrics(tree.records.get(el),'x').preferred);
  const width=Math.max(250,Math.min(700,Math.max(...measured)));
  for(const el of [panel,body,...titles].filter(Boolean)){const data=tree.records.get(el);data.rect.m_SizeDelta.x=width;if(data.fit)data.fit.horizontal=0;tree.rectStyle(el,data);}
  tree.refreshLayout();
  const height=tree.metrics(tree.records.get(head),'y',width).preferred+tree.metrics(tree.records.get(body),'y',width).preferred;
  const panelData=tree.records.get(panel);panelData.rect.m_SizeDelta.y=height;tree.rectStyle(panel,panelData);tree.refreshLayout();
  ctx.$('.pfeed-readout').textContent='Persistent task context · no toast expiry · recorded objective0–5';
 };
 const replay=()=>{motion?.stop();resetMotion(host);motion=play(ctx,api,tree,'commontasktrackhud_in',root);};
 ctx.click('advance',()=>{value=Math.min(5,value+1);draw();});ctx.click('reset',()=>{value=0;draw();});ctx.click('replay',replay);draw();replay();document.fonts.ready.then(()=>{if(!ctx.signal.aborted)draw();});
 ctx.status('The recorded challenge HUD belongs to CommonTaskTrackHudPanel. Its anchored title, source goal-state layers,26-unit objective/progress text and416.667ms regional entrance replace the generic mission card.');
}
function dialogue(ctx,api){
 const host=setup(ctx,api,api.mini('Append dialogue','line')+api.mini('Finish current speech','finish')+api.mini('Clear context','clear'));
 const tree=mountSourceTree(ctx,host,feedbackScenes.dialogue,{skip:n=>n.name==='cell'}),root=feedbackScenes.dialogue.path,content=tree.find('/Content'),mask=tree.find('/Mask');
 tree.state('2026904707841113820','PC');const template=subtree(feedbackScenes.dialogue,'/cell'),rows=[];let count=0;
 let scrolling=null;const waiting=[];
 const cacheWaiting=()=>{waiting.splice(0).forEach(r=>{r.motion?.stop();r.tree.dispose();r.host.remove();});content.style.transform='';scrolling=null;update();};
 const scrollWaiting=()=>{const from=scrolling?.value||0;scrolling?.cancel();const total=waiting.reduce((sum,r)=>sum+r.host.offsetHeight,0);scrolling=animateOutSine(ctx,content,from,total,api.reduced()?0:200,value=>{content.style.transform=`translateY(${-value}px)`;},cacheWaiting);};
 const texts=['The route is clear. Continue when ready.','I will keep watch here.','We have reached the objective.'];
 const update=()=>ctx.$('.pfeed-readout').textContent=`${rows.length} active message${rows.length===1?'':'s'} · voice completion is an explicit fixture event`;
 const remove=()=>{const row=rows.shift();if(!row)return;row.motion?.stop();if(rows.length){waiting.push(row);scrollWaiting();}else{row.motion=play(ctx,api,row.tree,'aibark_out',template.path);ctx.later(()=>{row.motion?.stop();row.tree.dispose();row.host.remove();update();},row.motion.duration);}};
 const append=()=>{
  const holder=document.createElement('div');holder.className='pfeed-bark-cell';content.append(holder);
  const cell=mountSourceTree(ctx,holder,{...structuredClone(template),active:true});cell.setText('/Text',texts[count++%texts.length]);
  const text=cell.find('/Text'),part=text.querySelector('.pt-source-text');part.style.height='auto';part.style.minHeight='0';part.style.position='relative';
  const preferred=Math.min(92,part.scrollHeight||26*49/42);text.style.height=preferred+'px';holder.style.height=(preferred+12+3)+'px';
  const motion=play(ctx,api,cell,'aibark_in',template.path);rows.push({host:holder,tree:cell,motion});
  // AIBarkCtrl removes older rows only when native content exceeds mask height.
  while(rows.length>1&&content.scrollHeight-waiting.reduce((sum,r)=>sum+r.host.offsetHeight,0)>mask.clientHeight){waiting.push(rows.shift());}
  if(waiting.length)scrollWaiting();
  update();
 };
 ctx.click('line',append);ctx.click('finish',remove);ctx.click('clear',()=>{scrolling?.cancel();cacheWaiting();rows.splice(0).forEach(r=>{r.motion?.stop();resetMotion(r.host);r.tree.dispose();r.host.remove();});update();});update();
 ctx.status('AIBarkPanel PC state: actual522-unit message template,26-unit text,92-unit text-height cap, source padding and500ms/416.667ms tracks. Voice-driven lifetime is triggered explicitly; portrait/conversation references remain separately cataloged.');
}
