import {fitNativeCanvas} from './precision-runtime.js';
import {mountSourceTree} from './precision-source-tree.js';
import {playTreeClip} from './precision-tree-motion.js';
import {worldScenes} from './precision-world-data.js';
import {worldClips} from './precision-world-clips.js';

const CONFIG={
 radial:{title:'Quick menu',start:474.5,keys:['radial'],clip:'quickmenu_in',detail:'QuickMenuPanel / QuickMenuCtrl / QuickMenuConst: eight center sectors, independent availability states and release-to-confirm behavior.'},
 team:{title:'Team formation',start:238.5,keys:['team'],clip:'charformation_in',detail:'CharFormationPanel: original overlay geometry. The complete recorded composition includes scene cameras, operator models and perspective floor markers.'},
 map:{title:'Map navigation',start:585.5,keys:['region','map'],clip:'map_in',detail:'RegionMapPanel → MapPanel: separate scene owners, runtime location markers and a selected-place information region.'}
};
const flatten=n=>[n,...n.children.flatMap(flatten)];
const number=n=>Number.isFinite(n)?String(n):'—';

/** Scene-dependent families retain their actual recording instead of an invented
 *  map, radial wheel or character silhouette. Decoded UI remains inspectable. */
export function renderPrecisionWorld(ctx,id,api){
 const config=CONFIG[id];if(!config)return false;
 ctx.html(`<div class="precision-world-recording"><video controls playsinline preload="metadata" poster="./precision-world-assets/${id}-recorded.webp" aria-label="Original ${config.title.toLowerCase()} recording"><source src="./precision-world-assets/${id}-recorded.mp4" type="video/mp4"></video></div><div class="n-inline-buttons precision-surface-tools">${api.mini('Replay recording','world-replay')}<label class="n-checkline">Playback <select data-world-speed aria-label="Reference recording playback speed"><option value="1">1×</option><option value="0.25">¼×</option><option value="0.1">¹⁄₁₀×</option></select></label><output data-world-time></output></div><p class="n-caption">${config.detail}</p><p class="n-caption">Original recording · native yellow · complete scene composition. The former approximate illustration has been removed.</p><details class="precision-world-source"><summary>Inspect decoded source layers and properties</summary><p class="n-caption">Authored prefab layers below are inspected independently. Runtime scene data and 3D camera output remain in the recording above.</p><label class="n-checkline">Owning prefab <select data-world-owner>${config.keys.map(k=>`<option value="${k}">${worldScenes[k].name}</option>`).join('')}</select></label><div class="pfeed-viewport"><div class="pfeed-scene pfeed-native-scene"><div class="pfeed-native-host"></div></div></div><div class="n-inline-buttons">${api.mini('Replay authored entrance','world-source-play')}</div><label class="n-checkline">Source node <select data-world-node aria-label="Decoded source node"></select></label><pre class="precision-world-properties"></pre><p class="n-caption" data-world-clip></p><a href="./evidence-reader.html?document=precision-world-evidence.json" target="_blank" rel="noopener">Download source properties, clip curves and evidence</a></details>`);
 const video=ctx.$('video'),readout=ctx.$('[data-world-time]');
 const clock=()=>{const t=config.start+video.currentTime;readout.textContent=`${Math.floor(t/60)}:${(t%60).toFixed(3).padStart(6,'0')} in original recording`;};
 ctx.on(video,'timeupdate',clock);ctx.on(ctx.$('[data-world-speed]'),'change',e=>{video.playbackRate=Number(e.target.value);});ctx.click('world-replay',()=>{video.currentTime=0;video.play().catch(()=>{});});ctx.own(()=>video.pause());clock();
 let tree,rows=[],motion,initialized=false;
 const host=ctx.$('.pfeed-native-host'),owner=ctx.$('[data-world-owner]'),selector=ctx.$('[data-world-node]');
 const inspect=()=>{const n=rows[Number(selector.value)];if(!n)return;const r=n.rect;ctx.$('.precision-world-properties').textContent=JSON.stringify({path:n.path,rectObject:n.id,gameObject:n.go,activeInPrefab:n.active,anchors:[r.m_AnchorMin,r.m_AnchorMax],pivot:r.m_Pivot,position:r.m_AnchoredPosition,sizeDelta:r.m_SizeDelta,scale:r.m_LocalScale,rotation:r.m_LocalRotation,text:n.text,image:n.image,layout:n.layout,fit:n.fit,states:n.states,activeStates:n.activeStates},null,2);};
 const play=()=>{motion?.stop();if(!tree)return;const preferred=owner.value==='region'?'regionmap_in':config.clip;const binding=worldClips.bindings.find(b=>b.clip===preferred&&b.rootPath===worldScenes[owner.value].path)||worldClips.bindings.find(b=>b.rootPath===worldScenes[owner.value].path&&b.field==='_animationIn');if(!binding){ctx.$('[data-world-clip]').textContent='No root entry wrapper was recovered for this owner.';return;}const clip=worldClips.clips[binding.clip];motion=playTreeClip(ctx,tree,clip,binding.rootPath,{reduced:api.reduced()});ctx.$('[data-world-clip]').textContent=`${binding.clip} · ${number(clip.duration*1000)} ms · ${clip.curves.length} source channels. This is an authored-layer inspection, not a populated game scene.`;};
 const mount=()=>{motion?.stop();tree?.dispose();host.replaceChildren();const data=worldScenes[owner.value];tree=mountSourceTree(ctx,host,data);rows=flatten(data);selector.innerHTML=rows.map((n,i)=>`<option value="${i}">${api.escapeHTML(n.path)}</option>`).join('');inspect();play();};
 ctx.on(ctx.$('details'),'toggle',()=>{if(!initialized&&ctx.$('details').open){initialized=true;fitNativeCanvas(ctx,ctx.$('.pfeed-viewport'),ctx.$('.pfeed-scene'),2400,1500);mount();}});ctx.on(owner,'change',mount);ctx.on(selector,'change',inspect);ctx.click('world-source-play',play);ctx.own(()=>{motion?.stop();tree?.dispose();});
 ctx.status('Complete recorded composition with source properties and authored curves. No invented scene geometry or timing is presented as native.');return true;
}
