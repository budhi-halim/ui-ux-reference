/** Original prefab geometry and original wrapper clips. Inspector controls
 * are deliberately outside the native canvas. */
import {fitNativeCanvas} from './precision-runtime.js';
import {mountSourceTree} from './precision-source-tree.js';
import {playTreeClip} from './precision-tree-motion.js';
import {motionScenes} from './precision-motion-data.js';
import {motionClips} from './precision-motion-clips.js';
import {feedbackScenes} from './precision-feedback-data.js';
import {feedbackClips} from './precision-feedback-clips.js';

export function renderMotionSpecimen(ctx,id,api){
 if(id!=='navigation')return false;
 const choices=[
  ['purchase','Purchase entrance','shopdetail_in',motionScenes,motionClips],
  ['purchase-out','Purchase exit','shopdetail_out',motionScenes,motionClips,'purchase'],
  ['confirmation','Confirmation entrance','commonpopuo_in',motionScenes,motionClips],
  ['confirmation-out','Confirmation exit','commonpopuo_out',motionScenes,motionClips,'confirmation'],
  ['result','Artificing reanchor','equipenhanceresult_in02',feedbackScenes,feedbackClips],
  ['skill','Skill acknowledgment','weaponupgradepopup_in_in',feedbackScenes,feedbackClips],
  ['start','Dungeon announcement','toast_instancesstart_in',feedbackScenes,feedbackClips],
  ['worldStart','World challenge announcement','toast_taskstarttoast_in',feedbackScenes,feedbackClips],
  ['finish','Stage completion','toast_taskfinishtoast_in',feedbackScenes,feedbackClips]
 ];
 ctx.html(`<div class="n-motion-controls"><label>Authored clip <select id="motion-track">${choices.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label><label>Playback speed <select id="motion-speed"><option value="1">1×</option><option value=".25">¼×</option><option value=".1">¹⁄₁₀×</option></select></label>${api.mini('Play','play')}${api.mini('Pause','pause')}</div><div class="pfeed-viewport"><div class="pfeed-scene pfeed-native-scene"><div class="pfeed-native-host" aria-hidden="true" inert></div></div></div><div class="n-motion-range"><input id="motion-scrub" type="range" min="0" step="0.001" aria-label="Animation time in milliseconds"><output id="motion-time"></output></div><p class="n-motion-label" id="motion-clip"></p>`);
 fitNativeCanvas(ctx,ctx.$('.pfeed-viewport'),ctx.$('.pfeed-scene'),2400,1500);
 const host=ctx.$('.pfeed-native-host'),range=ctx.$('#motion-scrub'),output=ctx.$('#motion-time');let tree,motion,frame=0,duration=0;
 const stop=()=>{cancelAnimationFrame(frame);frame=0;};
 const set=ms=>{const t=Math.max(0,Math.min(duration,ms));motion?.seek(t);range.value=String(t);output.textContent=t.toFixed(3)+' ms';};
 const configure=(kind,tree)=>{
  if(kind==='purchase'){
   tree.state('2243750234591269642','normal');tree.state('3428591759771964170','normal');
   tree.setText('/CommonTitle/TitleTxt','Purchase');tree.setText('/TitleTextLine01','/');tree.setText('/TitleTextLine02','/');
   tree.setText('/Info/TitleLayout/Title/NameTxt','Yazhen Syringe [C]');tree.setText('/Info/TitleLayout/Title/SubTitleTxt','Tactical');tree.setText('/OwnNumber/NumberText','Owned');tree.setText('/OwnNumber/OwnNumberTxt','0');
   tree.setText('/Common/Number/NumeberText','Purchase qty.');tree.setText('/Common/Number/NumeberTxt','1');tree.setText('/Common/Cost/CostText','Total cost');tree.setText('/Common/Cost/Layout/CostTotalTxt','50');
   tree.setText('/NumberSelector/MinText','1');tree.setText('/NumberSelector/MaxText','5');tree.setText('/BtnCommonYellow/Root/ContentLayout/Text','Purchase');
   for(const suffix of ['/SoldOut','/GiftFeatureTagsNode','/CharAnimNode','/InnPriceNode','/AmountNumNode','/MoneyCellGroup','/StorageWayToggle','/CostHint','/CollectionTagNode','/InnTagNode'])for(const e of tree.findAll(suffix))e.hidden=true;
  }else if(kind==='confirmation'){
   for(const suffix of ['/WarningNode','/SecondWarningNode','/ReminderNode','/ItemScrollList','/CostItemRootNode','/TextInput','/WorldUpgradeNode','/RestartNode','/EquipNode','/WeaponNode','/SetNode','/StaminaNode'])for(const e of tree.findAll(suffix))e.hidden=true;
   tree.setText('/ContentText','Insufficient Sanity for claiming deep dive rewards. Enter the Protocol Space anyway?');tree.setText('/SubText','Sanity items and Origeometry can be used to restore Sanity for claiming items.');tree.setText('/Toggle/ToggleText',"Don't remind again for today");tree.setText('/CancelButton/Root/ContentLayout/Text','Cancel');tree.setText('/ConfirmButton/Root/ContentLayout/Text','Confirm');
  }else if(kind==='result'){
   tree.state('1204181832052156084','success');tree.setText('/SuccessContent/TxtTitle','ARTIFICING SUCCESS');tree.setText('/TxtEquipName','Composite armor');tree.setText('/TxtAttrName','Defense');tree.setText('/TxtAttrValueBefore','+40%');tree.setText('/TxtAttrValueAfter','+44%');tree.setText('/TxtTips','Click anywhere to continue');tree.setActive('/ReturnEquipNode',false);tree.setActive('/EnhanceNumberNode',false);
  }else if(kind==='skill'){
   for(const name of ['PassiveSkillNode','AttributeNode','ShipSkillNode'])tree.setActive('/ContentNode/'+name,false);tree.setActive('/ContentNode/SkillUpgradeNode',true);tree.setText('/SkillUpgradeNode/TitleText','SKILL UPGRADED');tree.setText('/LevelBefore','6');tree.setText('/LevelCur','7');tree.setText('/Textclose','Click anywhere to continue');
  }else{
   tree.setText('/TitleTxt',kind==='start'?'Hazardous Material Institute':kind==='worldStart'?'World challenge':'OPERATION COMPLETE');tree.setText('/DescTxt',kind==='start'?'Defeat all enemies':'');tree.setActive('/NewRecordNode',false);tree.setActive('/PassTimeTxtNode',false);
  }
  tree.refreshLayout();
 };
 const build=()=>{
  stop();motion?.stop();tree?.dispose?.();host.replaceChildren();
  const [key,label,name,scenes,evidence,sourceKey]=choices.find(row=>row[0]===ctx.$('#motion-track').value),kind=sourceKey||key,data=scenes[kind],clip=evidence.clips[name];
  tree=mountSourceTree(ctx,host,data);configure(kind,tree);
  motion=playTreeClip(ctx,tree,clip,evidence.bindings.find(b=>b.clip===name).rootPath);motion.pause();duration=motion.duration;range.max=String(duration);set(duration);
  ctx.$('#motion-clip').textContent=`${name} · ${clip.sampleRate} authored samples/s · ${clip.curves.length} source channels · ${motion.unbound.length} dormant or excluded bindings; ${motion.unsupported.length} unsupported material channels. Native canvas2400×1500; inspection scale does not change distances.`;
  ctx.status('Scrub the original curves and actual source layers. The interactive family applies its full runtime data; this inspector exposes geometry and time. Unavailable material passes remain absent.');
 };
 const play=()=>{stop();if(api.reduced()){set(duration);ctx.status('Reduced motion is active. The time slider can inspect individual source frames.');return;}const start=performance.now(),speed=Number(ctx.$('#motion-speed').value);set(0);const tick=now=>{const time=(now-start)*speed;set(time);if(time<duration)frame=requestAnimationFrame(tick);else frame=0;};frame=requestAnimationFrame(tick);};
 ctx.on(ctx.$('#motion-track'),'change',build);ctx.on(ctx.$('#motion-speed'),'change',stop);ctx.on(range,'input',()=>{stop();set(Number(range.value));});ctx.click('play',play);ctx.click('pause',stop);ctx.own(()=>{stop();motion?.stop();tree?.dispose?.();});build();return true;
}
