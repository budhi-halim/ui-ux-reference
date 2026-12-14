/** Information surfaces reconstructed from the owning native prefabs and Lua.
 * Source rects, assets, text styles, states and curves remain in separate data.
 * Only fixture content and the outer recording context come from the video. */
import {mountSourceTree,sourceColor,sourceReducedMotion} from './precision-source-tree.js';
import {fitNativeCanvas} from './precision-runtime.js';
import {informationScenes} from './precision-information-data.js';
import {informationMotion,informationControllers} from './precision-information-motion.js';
const clone=v=>structuredClone(v),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const reduced=sourceReducedMotion;
const walk=function*(n){yield n;for(const c of n.children||[])yield*walk(c);};
const nodeAt=(data,key)=>[...walk(data)].find(n=>n.id===String(key)||n.go===String(key)||n.path===key||n.path.endsWith(key)||n.text?.id===String(key)||n.image?.id===String(key));
const off=(data,...paths)=>{for(const p of paths){const n=nodeAt(data,p);if(n)n.active=false;}};
const on=(data,...paths)=>{for(const p of paths){const n=nodeAt(data,p);if(n)n.active=true;}};
const texts=(data,values)=>{for(const n of walk(data))if(n.text){const v=values[n.text.id]??values[n.text._textId];if(v!==undefined)n.text.m_text=v;}};
const asset=file=>new URL(`./precision-information-assets/${file}`,import.meta.url).href;
const readerText=["Exploration Level reflects the Endministrator's exploration of the world.\nExploration Level increases as the Endministrator progresses through the Main Mission. After reaching Exploration Level 3, the next level up will also require the completion of a trial.\nExploration Level affects: operator level caps; enemy levels in various areas; availability and daily refreshes of rare gatherables and rare minerals; Energy Alluvium statuses; Protocol Spaces; and RE-Crisis stages.","After reaching Exploration Level 2, you can manually lower Exploration Level.\nAfter lowering Exploration Level, you must wait 24 hours to lower it again.\nLowering the Exploration Level will also limit operator level cap. However, operators whose levels already exceed the level cap will not be affected.\nAfter lowering the Exploration Level, you can restore it at any time. However, you must wait 24 hours to lower it again."];
const materialText={name:'Tachyon Screening Lattice',type:'Rare Progression Material',desc:'A rare material for operator promotion, weapon tuning, and operator skill mastery.',deco:'An ion trap that might be leveraging its innate Æther properties. The lattice ignores temporal factors and is capable of detecting and screening naturally occurring tachyon beams in realspace. Since the people of Talos-II are still incapable of activating and firing tachyons, the lattice is thus essential for any experiments involving random outcome solidification.',routes:['Advanced Progression Selection Crate','Protocol Space: Hazardous Material Management Room','Crisis Calamity: Marble Aggelomoirai (Deep Dive)','Acquisition Center: AIC Quota Exchange']};

// Native weighted Unity Hermite keys become cubic Bézier segments. The weights
// parameterize time; using only a canned CSS easing would discard those data.
function valueAt(keys,time){
 if(!keys?.length)return 0;if(time<=keys[0].time)return keys[0].value;const last=keys.at(-1);if(time>=last.time)return last.value;
 let a=keys[0],b=last;for(let i=1;i<keys.length;i++)if(keys[i].time>=time){a=keys[i-1];b=keys[i];break;}
 if(!Number.isFinite(Number(a.outSlope))||!Number.isFinite(Number(b.inSlope)))return a.value;
 const duration=b.time-a.time,x=(time-a.time)/duration,w1=(a.weightedMode&2)?a.outWeight:1/3,w2=(b.weightedMode&1)?b.inWeight:1/3;
 const x1=w1,x2=1-w2,y1=a.value+Number(a.outSlope)*duration*w1,y2=b.value-Number(b.inSlope)*duration*w2;
 const bez=(u,p0,p1,p2,p3)=>(1-u)**3*p0+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*p3;
 let lo=0,hi=1,u=x;for(let i=0;i<28;i++){u=(lo+hi)/2;if(bez(u,0,x1,x2,1)<x)lo=u;else hi=u;}
 return bez(u,a.value,y1,y2,b.value);
}
function sourceProperty(tree,path,attr,value){
 const el=tree.find(path);if(!el)return;const n=tree.records.get(el);if(!n)return;
 if(attr==='m_Alpha'){el.style.opacity=String(value);return;}
 if(attr==='m_IsActive'){el.hidden=!value;return;}
 const dot=attr.lastIndexOf('.'),key=attr.slice(0,dot),axis=attr.slice(dot+1);
 if(['m_AnchoredPosition','m_SizeDelta','m_Pivot','m_AnchorMin','m_AnchorMax','m_LocalScale'].includes(key)){
  n.rect[key][axis]=value;tree.rectStyle(el,n);return;
 }
 if(key==='m_Color'&&n.image){const target=tree.find(n.image.id),color={...(target?._sourcePaint?.current||n.image.tint),[axis]:value};tree.colorPaint(target,color);return;}
 if(key==='m_fontColor'&&n.text){n.text.m_fontColor[axis]=value;const t=tree.find(n.text.id);if(t)t.style.color=sourceColor(n.text.m_fontColor);return;}
 if(attr==='scale'&&n.image){el.style.setProperty('--pi-source-image-blur-scale',value);if(el.classList.contains('pi-recorded-material-icon'))el.style.filter=value?`blur(${value/3.5*7.291666666666667}px)`:'none';}
}
function clipPlayer(ctx,tree,key){
 const rootName=informationScenes[key].path;let frame=0,serial=0;
 const cancel=()=>{serial++;cancelAnimationFrame(frame);};ctx.own(cancel);
 const sample=(clip,time,prefix=rootName)=>{for(const c of clip?.curves||[])sourceProperty(tree,`${prefix}${c.path?'/'+c.path:''}`,c.attribute,valueAt(c.curve.m_Curve,time));};
 const play=(name,done)=>{cancel();const clip=informationMotion[key][name];if(!clip){done?.();return;}const duration=Math.max(0,...clip.curves.flatMap(c=>c.curve.m_Curve.map(k=>k.time)));if(reduced()){sample(clip,duration);done?.();return;}const current=serial,start=performance.now();sample(clip,0);const tick=now=>{if(current!==serial)return;const t=Math.min(duration,(now-start)/1000);sample(clip,t);if(t<duration)frame=requestAnimationFrame(tick);else done?.();};frame=requestAnimationFrame(tick);};
 return {play,cancel,sample};
}
function bindControllers(ctx,tree,key){
 const cancels=[],controllers=(informationControllers[key]||[]).flatMap(ctrl=>key==='material'&&ctrl.path.includes('/ObtainCell/')?materialText.routes.map((_,i)=>({...ctrl,path:ctrl.path.replace('/ObtainCell/','/ObtainCell'+i+'/')})):[ctrl]);
 for(const ctrl of controllers){
  if(key==='reader'&&ctrl.path.endsWith('/ConfirmBtn')&&ctrl.id!=='-5134658537234352715')continue;
  const el=tree.find(ctrl.path);if(!el)continue;let raf=0,current=0,hover=false,down=false;
  const apply=(clip,time)=>{
   for(const k of clip.constants||[])sourceProperty(tree,ctrl.path+(k.path?'/'+k.path:''),k.attr,k.value);
   const all=[...(clip.frames||[]),...(clip.dense||[])].sort((a,b)=>a.time-b.time);const props=new Map();
   for(const f of all){if(f.time>time)break;for(const k of f.keys)props.set(k.path+'|'+k.attr,{...k,time:f.time});}
   for(const k of props.values()){const dt=Math.max(0,time-k.time),c=k.coefficients;const val=c?((c[0]*dt+c[1])*dt+c[2])*dt+c[3]:k.value;sourceProperty(tree,ctrl.path+(k.path?'/'+k.path:''),k.attr,val);}
  };
  const state=name=>{cancelAnimationFrame(raf);current++;const clip=ctrl.clips.find(c=>c.name===name);if(!clip)return;const serial=current,start=performance.now();if(reduced()||!(clip.frames?.length||clip.dense?.length)){apply(clip,clip.duration);return;}apply(clip,0);const tick=now=>{if(serial!==current)return;const t=Math.min(clip.duration,(now-start)/1000);apply(clip,t);if(t<clip.duration)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);};
  const sync=()=>state(el.getAttribute('aria-disabled')==='true'?'Disabled':down?'Pressed':hover?'Highlighted':'Normal');
  ctx.on(el,'pointerenter',()=>{hover=true;sync();});ctx.on(el,'pointerleave',()=>{hover=false;down=false;sync();});ctx.on(el,'pointerdown',()=>{down=true;sync();});ctx.on(el,'pointerup',()=>{down=false;sync();});ctx.on(el,'pointercancel',()=>{down=false;sync();});ctx.on(el,'blur',()=>{down=false;sync();});state('Normal');cancels.push(()=>cancelAnimationFrame(raf));
 }
 ctx.own(()=>cancels.forEach(f=>f()));
}
function shell(ctx,key){
 ctx.html(`<section class="pi-reference pi-${key}"><div class="pi-viewport"><div class="pi-native pi-${key}-native"><div class="pi-recording" aria-hidden="true"></div><div class="pi-tree-host"></div></div></div><div class="pi-inspector"><button type="button" class="n-mini" data-do="pi-replay">Replay entry</button><span class="pi-state" role="status"></span></div></section>`);
 const native=ctx.$('.pi-native');fitNativeCanvas(ctx,ctx.$('.pi-viewport'),native,2400,1500);const backdrop=ctx.$('.pi-recording');backdrop.style.backgroundImage=`url(${JSON.stringify(asset(key+'-backdrop.webp'))})`;
 const status=text=>{ctx.$('.pi-state').textContent=text;ctx.status(text);};return{native,host:ctx.$('.pi-tree-host'),status};
}
function click(ctx,tree,key,fn,label){const el=tree.find(key);if(!el)return;el.setAttribute('role','button');el.tabIndex=0;if(label)el.setAttribute('aria-label',label);ctx.on(el,'click',fn);if(!el.classList.contains('pt-source-button'))ctx.on(el,'keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();fn(e);}});}
function nativeScroll(ctx,tree,viewportPath,contentPath,{scrollbarPath,onScroll=()=>{}}={}){
 const nativeViewport=tree.find(viewportPath),content=tree.find(contentPath);if(!nativeViewport||!content)return;
 // ScrollRect moves only its designated content. Overlay siblings such as the
 // owned count remain attached to the unchanged native viewport.
 const viewport=document.createElement('div');viewport.className='pi-scroll';viewport.tabIndex=0;viewport.setAttribute('aria-label','Scrollable information');nativeViewport.prepend(viewport);
 const carrier=document.createElement('div');carrier.className='pi-scroll-carrier';viewport.append(carrier);carrier.append(content);
 const sync=()=>{const h=parseFloat(getComputedStyle(content).height)||0;carrier.style.height=Math.max(viewport.clientHeight,h)+'px';content.style.top='0';content.style.left='0';content.style.translate='none';content.style.width='100%';onScroll(viewport.scrollTop);if(scrollbarPath){const bar=tree.find(scrollbarPath),handle=bar?.querySelector('[data-source-path$="/Handle"]');if(bar&&handle){const area=handle.parentElement,r=Math.min(1,viewport.clientHeight/(h||1)),track=area.clientHeight;handle.style.height=track*r+'px';handle.style.top=(track-track*r)*(viewport.scrollTop/Math.max(1,h-viewport.clientHeight))+'px';handle.style.translate='-50% 0';}}};
 ctx.on(viewport,'scroll',sync,{passive:true});const obs=new ResizeObserver(sync);obs.observe(content);obs.observe(viewport);ctx.own(()=>obs.disconnect());ctx.later(sync,0);return{viewport,content,sync,reset(){viewport.scrollTop=0;sync();}};
}

export function renderPrecisionReader(ctx,api={}){
 const data=clone(informationScenes.reader);off(data,'/UpgradeBtn','/GotoBtn');texts(data,{ui_worldlevel_name:'Exploration Level',ui_worldlevel_adjust_confirm:'Adjust Exploration Level','-7049560138682880961':readerText[0],'1006686422628674623':readerText[1]});
 const stage=shell(ctx,'reader'),tree=mountSourceTree(ctx,stage.host,data);bindControllers(ctx,tree,'reader');const motion=clipPlayer(ctx,tree,'reader');
 const scroll=nativeScroll(ctx,tree,'/MainNode/ScrollList','/ScrollList/Content',{scrollbarPath:'/MainNode/ScrollbarVertical'});
 let closed=false,adjusted=7;
 const close=()=>{if(closed)return;closed=true;motion.play('_animationOut',()=>{tree.root.hidden=true;stage.status('Closed Exploration Level.');});};
 const enter=()=>{closed=false;tree.root.hidden=false;scroll?.reset();motion.play('_animationIn');stage.status(`Exploration Level ${adjusted}; help retains its own scrolling body.`);};
 click(ctx,tree,'/BgMaskNode/BgNode/CloseBtn',close,'Close Exploration Level help');click(ctx,tree,'WorldLevelTipsPopupPanel/Bg',close,'Close Exploration Level help');
 click(ctx,tree,'8061016572905565247',()=>{stage.status('Adjust Exploration Level opens the native level adjustment child; closing the child returns to this help.');if(api.openExplorationLevel){api.openExplorationLevel({level:adjusted,onChange:n=>adjusted=n,onBack:()=>{tree.root.hidden=false;}});return;}stage.status('Native route requested: WorldLevelPopup, current level '+adjusted+'. Its circular selector is documented separately; this specimen remains the observed help surface.');},'Adjust Exploration Level');
 ctx.on(stage.native,'keydown',e=>{if(e.key==='Escape'&&!tree.root.hidden){e.preventDefault();close();}});ctx.click('pi-replay',enter);enter();return true;
}

export function renderPrecisionFurnishing(ctx,api={}){
 const data=clone(informationScenes.furnishing);off(data,'/EarlyAccessNode','/CenterNode/EnvironmentConvert','/DelSocialButton','/ForbiddenMoveButton','/ForbiddenDelButton','/LeftButtonDecoLine2','/ShareButton','/TitleNode/RightButton','/PowerNode','/PowerNodeNotNeedPower','/StateNode');
 texts(data,{'606224383913159343':'CHUBBY LUNG BOLLARD',ui_fac_common_move:'Move',ui_fac_common_delete:'Stash',ui_fac_decoration_machine_panel_describe:'Item Description','9010102865766247087':'"According to our inventory, these are pieces of public art made to custom specifications..."\n"Are you sure we didn\'t just nick them from the streets of Wuling?"',ui_fac_decoration_machine_panel_limit:'Limit of Ornamentals in This Area',ui_fac_common_backslash:'/', '4323916861360564911':'5','-8477243038663251281':'10'});
 const machineIcon=nodeAt(data,'/TitleNodeBar/IconNode/MachineIcon');machineIcon.image.sprite={file:'precision-information-assets/icon_port_decorate_1.png',object:'8166383350367652273',cab:'CAB-38e1fc5018a6d7ce45ab79a9b3bbd591',w:72,h:72,border:[0,0,0,0],name:'icon_port_decorate_1'};
 const recordedDecorations={'deco_decorate_1':[920,716],'deco_decorate_11':[824,56],'deco_decorate_12':[56,704],'deco_common_logo_bg':[304,264]};for(const n of walk(data)){const name=n.image?.pathref?.split('/').pop()?.replace(/\.png$/,'');if(recordedDecorations[name]){const [w,h]=recordedDecorations[name];n.image.sprite={file:'precision-information-assets/'+name+'-recorded.png',w,h,border:[0,0,0,0],name:name+' (recording-derived)'};n.image.recordingFallback=true;}}
 const stage=shell(ctx,'furnishing'),tree=mountSourceTree(ctx,stage.host,data);tree.state('71124074548357807','Other');bindControllers(ctx,tree,'furnishing');const motion=clipPlayer(ctx,tree,'furnishing');
 const blur=tree.find('/BGNode/BlurBlurScene')||tree.find('/BGNode/BlurScene');if(blur){blur.replaceChildren();blur.classList.add('pi-furnishing-blur');}
 let closed=false,stashed=false;const leave=(action)=>{if(closed)return;closed=true;motion.play('_animationOut',()=>{tree.root.hidden=true;if(action==='stash'){stashed=true;stage.status('Stashed Chubby Lung Bollard. The source closes the panel before removing the building.');api.onFurnishingStash?.({name:'Chubby Lung Bollard'});}else if(action==='move'){stage.status('Entered building placement for Chubby Lung Bollard.');api.onFurnishingMove?.({name:'Chubby Lung Bollard'});}else stage.status('Closed furnishing information.');});};
 const enter=()=>{closed=false;stashed=false;tree.root.hidden=false;motion.play('_animationIn');stage.status('Chubby Lung Bollard · 5 / 10 ornamentals in this area.');};
 click(ctx,tree,'/TitleNode/RightNode/CloseButton',()=>leave('close'),'Close furnishing information');click(ctx,tree,'/Buttons/MoveButton',()=>leave('move'),'Move Chubby Lung Bollard');click(ctx,tree,'/Buttons/DelButton',()=>leave('stash'),'Stash Chubby Lung Bollard');click(ctx,tree,'/TitleNode/RightNode/WikiButton',()=>{stage.status(api.openDatabase?'Requested the Chubby Lung Bollard database route; the furnishing origin is preserved.':'The Chubby Lung Bollard database destination is not reconstructed here. Furnishing remains open.');api.openDatabase?.({name:'Chubby Lung Bollard',onBack:()=>{tree.root.hidden=false;}});if(api.openDatabase)tree.root.hidden=true;},'View Chubby Lung Bollard database entry');ctx.on(stage.native,'keydown',e=>{if(e.key==='Escape'&&!closed){e.preventDefault();leave('close');}});ctx.click('pi-replay',enter);enter();return true;
}

function materialFixture(){
 const data=clone(informationScenes.material);for(const owner of walk(data))for(const controller of owner.objectStates||[]){const all=controller.states.flatMap(st=>st.activeObjects.map(p=>p.m_PathID));off(data,...all);const selected=controller.states.find(st=>st.name==='default');if(selected)on(data,...selected.activeObjects.map(p=>p.m_PathID));}off(data,'/CantPenetrateBtn','/BottomButtons','/BasicInfoOutsideNode','/EmptyNode','/DomainTagNode','/BottomBasicInfo','/LeftBasicInfo','/DebugIDButton','/TipWeaponLevelNode','/WeaponAttributeNode','/WeaponSkillNode','/EquipCountNode','/EquippedNode','/AllDepotInfoNode','/AllOwnInfoNode','/BagInfoNode','/DepotInfoNode','/DebugAddButton','/ItemObtainWays/EmptyNode','/ItemObtainWays/LockNode','/ItemObtainWays/HigherLvObtainWay');
 on(data,'/FloatBottomInfo/CountNode','/CountNode/ValuableInfoNode');
 const detail=nodeAt(data,'/DetailContent');for(const n of detail.children)n.active=['ItemDescNode','ItemObtainWays','CountSpace'].includes(n.name);
 const icon=nodeAt(data,'/BasicInfoNode/Icon');for(const n of icon.children)n.active=n.name==='Icon';
 const content=nodeAt(data,'ItemTipsPanel/Main/Content');content.rect.m_AnchoredPosition={x:446.91666666666674,y:-46.45833333333337};content.rect.m_Pivot={x:.5,y:.5};
 const scroll=nodeAt(data,'/Content/DetailScroll');scroll.element.m_PreferredHeight=590;
 texts(data,{'6746842208386531588':materialText.name,'5009144618291740932':materialText.type,'-2851968834626338556':materialText.desc,'-6490390503696121596':materialText.deco,ui_common_valuable_depot_obtain_method:'Source',ui_common_item_tips_own:'Owned','-623814335248416508':'3'});
 const rarity=nodeAt(data,'/BasicInfoNode/Rarity/RarityLine');rarity.image.tint={r:224/255,g:174/255,b:16/255,a:1};
 const routes=nodeAt(data,'/ItemObtainWays/ObtainCellNode'),sample=routes.children.find(n=>n.name==='ObtainCell');
 const rename=(n,index)=>{n.id+='-route'+index;n.go+='-route'+index;n.path=n.path.replace('/ObtainCell/','/ObtainCell'+index+'/').replace(/\/ObtainCell$/,'/ObtainCell'+index);if(n.image)n.image.id+='-route'+index;if(n.text)n.text.id+='-route'+index;if(n.canvas)n.canvas.id+='-route'+index;if(n.layout)n.layout.id+='-route'+index;if(n.element)n.element.id+='-route'+index;if(n.button)n.button.id+='-route'+index;for(const c of n.children)rename(c,index);};
 routes.children=materialText.routes.map((label,index)=>{const n=clone(sample);rename(n,index);n.active=true;off(n,'/CraftCell','/EarlyAccessNode');on(n,'/NormalNode');for(const c of walk(n))if(c.text&&c.name==='NameTxt')c.text.m_text=label;const icon=nodeAt(n,'/NormalNode/AnimationNode/NormalNode/Icon');const art=[['trd','5774217208203242536'],['dungeon','2721179053680865334'],['dungeon','2721179053680865334'],['payshop','8702412141040600685']][index];icon.image.sprite={file:'precision-information-assets/icon_tips_'+art[0]+'.png',object:art[1],cab:'CAB-60a8543d7a3f4380d2ed7d42464263fe',w:120,h:120,border:[0,0,0,0],name:'icon_tips_'+art[0]};return n;});
 return data;
}
export function renderPrecisionMaterial(ctx,api={}){
 const data=materialFixture(),stage=shell(ctx,'material'),tree=mountSourceTree(ctx,stage.host,data);const motion=clipPlayer(ctx,tree,'material');bindControllers(ctx,tree,'material');
 const icon=tree.find('/BasicInfoNode/Icon/Icon');if(icon){icon.replaceChildren();icon.classList.add('pi-recorded-material-icon');}
 const blur=tree.find('/Mask/WindowBlurUI');if(blur){blur.replaceChildren();blur.classList.add('pi-material-blur');}
 // The owning prefab's original icon_tips_wiki2 is available after resolving
 // only this sprite's texture dependencies; keep it and its native controller.
 const viewport=tree.find('/Content/DetailScroll'),content=tree.find('/DetailScroll/DetailContent'),footer=tree.find('/DetailScroll/FloatBottomInfo');const clip=informationMotion.material.item_tips_scroll;
 const scrolling=nativeScroll(ctx,tree,'/Content/DetailScroll','/DetailScroll/DetailContent',{onScroll:y=>{motion.sample(clip,clamp(y/33)*.5833333134651184,'ItemTipsPanel/Main/Content');}});
 // FloatBottomInfo is a viewport overlay in native ScrollRect, not scroll content.
 if(footer&&viewport){viewport.append(footer);footer.classList.add('pi-fixed-owned');}
 let closed=false;const close=()=>{if(closed)return;closed=true;motion.play('_animationOut',()=>{tree.root.hidden=true;stage.status('Closed material information; ability context is retained.');});};const enter=()=>{closed=false;tree.root.hidden=false;scrolling?.reset();motion.play('_animationIn');stage.status('Tachyon Screening Lattice · Owned 3. Scroll to its acquisition routes.');};
 click(ctx,tree,'ItemTipsPanel/Main/MaskBtn',close,'Close material information');click(ctx,tree,'/BasicInfoNode/WikiBtn',()=>{stage.status(api.openDatabase?'Requested the Tachyon Screening Lattice database route.':'The Tachyon Screening Lattice database destination is not reconstructed here. Material information remains open.');api.openDatabase?.({name:materialText.name,onBack:enter});},'View Tachyon Screening Lattice database entry');
 materialText.routes.forEach((label,index)=>{const path=`/ObtainCell${index}/NormalNode`;click(ctx,tree,path,()=>{const onBack=()=>{tree.root.hidden=false;closed=false;stage.status('Returned to the selected material and ability context.');};stage.status(`Source route: ${label}.`);if(api.openMaterialSource){tree.root.hidden=true;api.openMaterialSource({index,label,item:materialText.name,owned:3,onBack});}},label);});
 ctx.on(stage.native,'keydown',e=>{if(e.key==='Escape'&&!closed){e.preventDefault();close();}});ctx.click('pi-replay',enter);enter();return true;
}
export function renderPrecisionInformation(ctx,id,api={}){if(id==='reader')return renderPrecisionReader(ctx,api);if(id==='furnishing')return renderPrecisionFurnishing(ctx,api);if(id==='material')return renderPrecisionMaterial(ctx,api);return false;}
