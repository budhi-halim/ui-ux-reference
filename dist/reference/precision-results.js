import {fitNativeCanvas} from './precision-runtime.js';
import {mountSourceTree} from './precision-source-tree.js';
import {playTreeClip} from './precision-tree-motion.js';
import {feedbackScenes} from './precision-feedback-data.js';
import {feedbackClips} from './precision-feedback-clips.js';

const clips=feedbackClips.clips;
const walk=(n,fn)=>{fn(n);for(const c of n.children)walk(c,fn);};
const stop=host=>host.getAnimations({subtree:true}).forEach(a=>a.cancel());
const clipRoot=name=>feedbackClips.bindings.find(b=>b.clip===name)?.rootPath;
function play(ctx,api,tree,name){return playTreeClip(ctx,tree,clips[name],clipRoot(name),{reduced:api.reduced()});}
function setup(ctx,buttons){ctx.html(`<div class="pfeed-viewport"><div class="pfeed-scene pfeed-native-scene"><div class="pfeed-native-host"></div></div></div><div class="n-inline-buttons precision-surface-tools">${buttons}</div><p class="n-caption precision-results-readout" aria-live="polite"></p>`);fitNativeCanvas(ctx,ctx.$('.pfeed-viewport'),ctx.$('.pfeed-scene'),2400,1500);return ctx.$('.pfeed-native-host');}
function activate(tree,path,value){for(const el of tree.findAll(path))el.hidden=!value;}
function fixtures(tree,api){
 for(const n of tree.paths.values()){
  const path=n.dataset.sourcePath;
  if(/\/(?:SelectedBG|CurrentSelected|DisableMark|EmptyBG|RedDot|ImageChar|ImageCharMask)$/.test(path))n.hidden=true;
 }
}
export function renderPrecisionResults(ctx,id,api){
 if(id==='result'){artificing(ctx,api);return true;}
 if(id==='skillresult'){skill(ctx,api);return true;}
 if(id==='hudmail'){hud(ctx,api);return true;}
 return false;
}
function artificing(ctx,api){
 const fixture=api.resultFixture;
 const host=setup(ctx,api.mini(fixture?'Replay recorded result':'Artificing success','success')+(fixture?'':api.mini('Artificing failure','fail'))+`<label class="n-checkline"><input type="checkbox" data-returned${fixture?'':' checked'}>Returned materials</label>`);
 let tree,serial=0,exitTimer,motion;
 const show=success=>{
  serial++;ctx.clear(exitTimer);motion?.stop();stop(host);tree?.dispose();host.replaceChildren();tree=mountSourceTree(ctx,host,feedbackScenes.result);
  tree.state('1204181832052156084',success?'success':'fail');tree.state('2345012596243474100','Keyboard');fixtures(tree,api);
  tree.setText('/SuccessContent/TxtTitle','Artificing Success');tree.setText('/FailContent/TxtTitle','Artificing Failed');
  tree.setText('/TxtEquipName',fixture?.target||'Composite armor');tree.setText('/TxtAttrName',fixture?'Strength':'Defense');tree.setText('/TxtAttrValueBefore',fixture?`+${fixture.before}`:'+40%');tree.setText('/TxtAttrValueAfter',fixture?`+${fixture.after}`:'+44%');
  tree.setText('/EnhanceNumberNode/SuccessText','Artificing progress reset');tree.setText('/FailNode/FailText','Artificing progress');tree.setText('/FailNumberTxt','+1');tree.setText('/TxtTips','Click anywhere to continue');
  tree.setText('/ReturnEquipNode/TitleNode/TitleText','Returned materials');
  tree.setActive('/ReturnEquipNode',ctx.$('[data-returned]').checked);
  activate(tree,'/NameNode',false);activate(tree,'/CountNode',false);activate(tree,'/Scrollbar Vertical',false);tree.setActive('/ObtainTips',false);
  const sourceItem=tree.find('/ReturnEquipNode/RewardsScrollList/ItemBlack');if(sourceItem){sourceItem.hidden=false;sourceItem.setAttribute('aria-label','Returned material fixture');}
  // The owning Lua initializes the equip item, then this complete wrapper clip.
  // Its one-frame heading reanchor is retained; no synthetic upward glide.
  motion=play(ctx,api,tree,'equipenhanceresult_in02');
  const close=tree.find('/Main/BtnClose');if(close){close.setAttribute('aria-label','Dismiss artificing result');ctx.on(close,'click',dismiss);}
  ctx.$('.precision-results-readout').textContent=`${success?'Success':'Failure'} state · ${motion.duration.toFixed(3)}ms native entry · item statistics are fixture data; protected material effects are identified in evidence.`;
 };
 const dismiss=()=>{if(!tree)return;const version=++serial;motion?.stop();stop(host);const leaving=motion=play(ctx,api,tree,'equipenhanceresult_out');exitTimer=ctx.later(()=>{if(version===serial){tree?.dispose();tree=null;motion?.stop();motion=null;host.replaceChildren();api.onResultClose?.();}},leaving.duration);};
 ctx.click('success',()=>show(true));ctx.click('fail',()=>show(false));ctx.on(ctx.$('[data-returned]'),'change',()=>tree?.setActive('/ReturnEquipNode',ctx.$('[data-returned]').checked));
 ctx.on(ctx.stage,'keydown',event=>{if(event.key==='Escape'){event.preventDefault();dismiss();}});
 ctx.status('EquipEnhanceResultPanel: source success/fail controller, original hierarchy and1750ms wrapper. Returned materials are an optional source region.');show(true);
}
function skill(ctx,api){
 const host=setup(ctx,api.mini('Skill rank','skill')+api.mini('Passive talent','passive')+api.mini('Attribute','attribute')+api.mini('Base skill','ship'));
 let tree,serial=0,exitTimer,motion;
 const types={skill:'SkillUpgradeNode',passive:'PassiveSkillNode',attribute:'AttributeNode',ship:'ShipSkillNode'};
 const show=kind=>{
  serial++;ctx.clear(exitTimer);motion?.stop();stop(host);tree?.dispose();host.replaceChildren();tree=mountSourceTree(ctx,host,feedbackScenes.skill);tree.state('-4907481217241890379','Keyboard');fixtures(tree,api);
  for(const name of Object.values(types))tree.setActive('/ContentNode/'+name,name===types[kind]);
  for(const [key,title]of Object.entries({SkillUpgradeNode:'Skill Upgrade',PassiveSkillNode:'Talent Upgrade',AttributeNode:'Attribute Upgrade',ShipSkillNode:'Base Skill Upgrade'}))tree.setText('/'+key+'/TitleText',title);
  tree.setText('/Textclose','Click anywhere to continue');
  const base='/ContentNode/'+types[kind];
  if(kind==='skill'){
   tree.setText(base+'/UpgradeInfo/LevelBefore','6');tree.setText(base+'/UpgradeInfo/LevelCur','7');tree.setText(base+'/UpgradeInfo/LevelDeco','RANK');tree.setText(base+'/UpgradeInfo/LevelDeco2','RANK');
   for(const path of ['/PolygonBefore','/PolygonCur','/SkillNameTxt','/StanceSwitchSkill','/RankNode','/EliteNode'])activate(tree,path,false);
   tree.setText('/Container/SkillName/Name','Combat skill');tree.setText('/Container/Cell/SubDescName','Damage multiplier');tree.setText('/Container/Cell/SubDesc','170%');
   const cell=tree.find('/Container/Cell');if(cell)cell.hidden=false;
  }else{
   tree.setText(base+(kind==='passive'?'/ScrollView/Viewport/MiddleText/Desc/Name':'/MiddleText/Desc/Name'),kind==='passive'?'Passive talent':kind==='attribute'?'Attribute training':'Base skill');
   tree.setText(base+(kind==='passive'?'/ScrollView/Viewport/MiddleText/Desc':'/MiddleText/Desc'),kind==='passive'?'The talent effect becomes available.':kind==='attribute'?'The selected attribute increases.':'The base skill becomes available.');
   tree.setActive(base+'/UpgradeInfo/BeforeNode',false);tree.setActive(base+'/UpgradeInfo/CurNode',true);tree.setText(base+'/UpgradeInfo/CurNode/LevelDeco2','STAGE');tree.setText(base+'/UpgradeInfo/CurNode/ShipSkillPostfixCur','I');
  }
  const close=tree.find('/Main/BtnClose');if(close){close.setAttribute('aria-label','Dismiss skill-upgrade result');ctx.on(close,'click',dismiss);}
  tree.refreshLayout();motion=play(ctx,api,tree,'weaponupgradepopup_in_in');
  ctx.$('.precision-results-readout').textContent=`${types[kind]} · source2250ms entry /166.667ms exit · explanatory skill content, source geometry and type-specific regions.`;
 };
 const dismiss=()=>{if(!tree)return;const version=++serial;motion?.stop();stop(host);const out=motion=play(ctx,api,tree,'weaponupgradepopup_in_out');exitTimer=ctx.later(()=>{if(version===serial){tree?.dispose();tree=null;motion?.stop();motion=null;host.replaceChildren();}},out.duration);};
 ctx.on(ctx.stage,'keydown',event=>{if(event.key==='Escape'){event.preventDefault();dismiss();}});
 for(const kind of Object.keys(types))ctx.click(kind,()=>show(kind));ctx.status('SkillUpgradePopUpCtrl resets the other three regions before showing the requested subtype. Normal rank numbers and elite polygons remain separate source states.');show('skill');
}
function hud(ctx,api){
 const host=setup(ctx,api.mini('New mail','mail')+api.mini('Special message','special')+api.mini('Battle warning','warning')+'<label class="n-checkline"><input type="checkbox" data-hud checked>Main HUD is visible</label>');
 const tree=mountSourceTree(ctx,host,feedbackScenes.hud),entries={
  mail:{path:'/Main/MailToast',in:'mailtoast_in',out:'mailtoast_out',hold:4000,refresh:false},
  special:{path:'/Main/SpecialToast',in:'commontoastnew_in',out:'commontoastnew_out',hold:5000,refresh:true},
  warning:{path:'/Main/BattleWarningToast',in:'highdifficultywarningtoast_in',out:'highdifficultywarningtoast_out',hold:10000,refresh:true}
 };
 tree.setText('/MailToast/Text','New mail received');tree.setText('/SpecialToastText','A new objective is available.');tree.setText('/WarningTxt','High-level enemies in this area.');
 for(const e of Object.values(entries)){tree.setActive(e.path,false);e.visible=false;e.pending=false;e.serial=0;}
 const draw=()=>ctx.$('.precision-results-readout').textContent=Object.entries(entries).map(([k,e])=>`${k}: ${e.pending?'waiting for HUD':e.visible?'visible':'hidden'}`).join(' · ');
 const hide=e=>{if(!e.visible)return;const version=++e.serial;ctx.clear(e.timer);e.motion?.stop();stop(tree.find(e.path));const motion=e.motion=play(ctx,api,tree,e.out);e.timer=ctx.later(()=>{if(version!==e.serial)return;e.visible=false;tree.setActive(e.path,false);draw();},motion.duration);};
 const show=e=>{
  if(!ctx.$('[data-hud]').checked){e.pending=true;draw();return;}
  e.pending=false;const first=!e.visible;e.visible=true;tree.setActive(e.path,true);e.motion?.stop();stop(tree.find(e.path));e.motion=play(ctx,api,tree,e.in);
  // Toast.lua starts the lifetime when ShowToast is called, including entry.
  // Repeated mail replays entry without extending its original lifetime.
  if(first||e.refresh){ctx.clear(e.timer);++e.serial;e.timer=ctx.later(()=>hide(e),e.hold);}
  draw();
 };
 for(const key of Object.keys(entries))ctx.click(key,()=>show(entries[key]));ctx.on(ctx.$('[data-hud]'),'change',()=>{if(ctx.$('[data-hud]').checked)for(const e of Object.values(entries))if(e.pending)show(e);draw();});
 const mail=tree.find('/MailToast/MailButton');if(mail){mail.setAttribute('aria-label','Open mail');ctx.on(mail,'click',()=>{hide(entries.mail);ctx.status('Source mail route callback. Opening mail dismisses its temporary HUD notice; mail content has its own lifetime.');});}
 ctx.status('CommonHudToastPanel + Toast.lua: mail4s without timer refresh, special5s and warning10s with refresh. All wait for the main HUD before first display.');draw();
}
