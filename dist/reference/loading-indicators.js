/** General loading vocabulary for the ERP. These are new Sweet Times
 * designs, not reconstructed game artwork. No synthetic progress is implied.
 * CSS motion pauses outside the viewport and on hidden tabs.
 */
import {mountLoadingMotion} from './loading-motion.js';
export {resolveIndicatorMotion,indicatorRunState} from './loading-motion.js';
/** Wait categories describe the task, not an estimated duration or progress. */
export const LOADING_WAIT_TYPES=Object.freeze([
 {id:'brief',name:'Brief action',description:'A short inline wait while an action is being handled.'},
 {id:'save',name:'Save & update',description:'Writing a record or persisting changes.'},
 {id:'search',name:'Search & filter',description:'Looking up records or applying a query.'},
 {id:'sync',name:'Sync & reconcile',description:'Exchanging changes or reconciling records.'},
 {id:'transfer',name:'File & data transfer',description:'Sending or receiving attachments and data.'},
 {id:'import',name:'Import & validate',description:'Reading, checking, or merging incoming records.'},
 {id:'prepare',name:'Prepare & export',description:'Opening a workspace or preparing a report or export.'},
 {id:'compute',name:'Calculate',description:'Calculations, aggregation, or other background processing.'},
 {id:'connect',name:'Connect & retry',description:'Connecting to a service or waiting for a retry.'},
 {id:'queue',name:'Queued work',description:'Waiting for a worker or another prerequisite to become available.'},
].map(item=>Object.freeze(item)));
export const LOADING_VARIANTS=Object.freeze([
 {id:'open-circuit',name:'Open circuit',group:'General',description:'A moving gap and a quiet counterweight.',use:'Compact actions and background tasks.',waitTypes:['brief','save','prepare'],statusLabel:'Working…'},
 {id:'counterflow',name:'Counterflow',group:'General',description:'Two signals cross on independent rails.',use:'Synchronization and data exchange.',waitTypes:['sync','transfer'],statusLabel:'Exchanging records…'},
 {id:'aperture',name:'Aperture',group:'General',description:'Four corners open around a steady center.',use:'Opening a workspace or record.',waitTypes:['prepare'],statusLabel:'Opening workspace…'},
 {id:'assembly',name:'Assembly',group:'General',description:'Separate pieces meet, settle, and release.',use:'Preparation and document generation.',waitTypes:['prepare','import'],statusLabel:'Preparing document…'},
 {id:'relay',name:'Signal relay',group:'General',description:'A quiet signal passes between five terminals.',use:'Checking connections or exchanging records.',waitTypes:['connect','sync'],statusLabel:'Checking connection…'},
 {id:'record-scan',name:'Record scan',group:'General',description:'A fine reading line moves through a framed record.',use:'Search, validation, and document processing.',waitTypes:['search','import'],statusLabel:'Reading records…'},
 {id:'tile-exchange',name:'Tile exchange',group:'General',description:'Three tiles circulate through one open position.',use:'Reorganizing data or preparing a workspace.',waitTypes:['prepare','import'],statusLabel:'Organizing records…'},
 {id:'signal-wave',name:'Signal wave',group:'General',description:'A restrained pulse travels through a bank of narrow bars.',use:'Short computations and background activity.',waitTypes:['compute','brief'],statusLabel:'Calculating…'},
 {id:'page-fan',name:'Page fan',group:'General',description:'Layered sheets open, pause, and gather again.',use:'Preparing reports or collecting attachments.',waitTypes:['prepare','transfer'],statusLabel:'Preparing report…'},
 {id:'balance',name:'Balance',group:'General',description:'Two linked counterweights settle into a measured rhythm.',use:'Reconciliation and balancing records.',waitTypes:['compute','sync'],statusLabel:'Reconciling records…'},
 {id:'quiet-dots',name:'Quiet dots',group:'General',description:'Three small dots lift in a gentle, evenly spaced cadence.',use:'Short inline waits where the surrounding content should stay prominent.',waitTypes:['brief','search','save'],statusLabel:'Please wait…'},
 {id:'write-head',name:'Write head',group:'General',description:'A fine writing head visits three permanent record lines.',use:'Saving or updating a record; the mark does not imply that saving has finished.',waitTypes:['save'],statusLabel:'Saving changes…'},
 {id:'focus-sweep',name:'Focus sweep',group:'General',description:'A narrow scanning line moves inside a fixed search lens.',use:'Record lookup, filtering, and matching.',waitTypes:['search'],statusLabel:'Searching records…'},
 {id:'packet-transfer',name:'Packet transfer',group:'General',description:'Small packets pass through an open transfer gate.',use:'Uploading or downloading files and exchanging data of unknown size.',waitTypes:['transfer'],statusLabel:'Transferring data…'},
 {id:'merge-lanes',name:'Merge lanes',group:'General',description:'Signals from three routes meet on one shared line.',use:'Importing, validating, or combining records from several sources.',waitTypes:['import'],statusLabel:'Processing imported records…'},
 {id:'sync-loop',name:'Sync loop',group:'General',description:'Two signals circulate around a pair of steady record markers.',use:'Bidirectional synchronization without implying a completed round trip.',waitTypes:['sync'],statusLabel:'Synchronizing records…'},
 {id:'queue-tickets',name:'Queue tickets',group:'General',description:'Plain tickets move along a reserved rail at an unhurried pace.',use:'Queued background work; the illustrated tickets are not a job count.',waitTypes:['queue'],statusLabel:'Waiting for a worker…'},
 {id:'connection-ping',name:'Connection ping',group:'General',description:'A quiet signal expands from one endpoint toward another.',use:'Connecting, reconnecting, or waiting to retry a request.',waitTypes:['connect'],statusLabel:'Connecting…'},
 {id:'calculation-grid',name:'Calculation grid',group:'General',description:'Two scanning axes meet inside a stationary matrix.',use:'Totals, aggregation, forecasts, and other calculations.',waitTypes:['compute'],statusLabel:'Calculating results…'},
 {id:'long-rail',name:'Quiet rail',group:'General',description:'A fixed-length signal crosses a thin, open-ended track.',use:'Longer preparation and queued work with an unknown completion time.',waitTypes:['prepare','queue'],statusLabel:'Preparing results…'},
].map(item=>Object.freeze({...item,waitTypes:Object.freeze(item.waitTypes)})));
/** General designs only. Unknown or retired IDs resolve to Open circuit. */
export const loadingVariant=id=>LOADING_VARIANTS.find(item=>item.id===id)||LOADING_VARIANTS[0];
/** Unsupported category values preserve the complete catalogue. */
export const loadingVariantsForWait=id=>LOADING_WAIT_TYPES.some(item=>item.id===id)?LOADING_VARIANTS.filter(item=>item.waitTypes.includes(id)):LOADING_VARIANTS;
const svg=(content,className='',viewBox='0 0 180 120')=>`<svg class="li-art ${className}" viewBox="${viewBox}" aria-hidden="true" focusable="false" fill="none">${content}</svg>`;
export function loadingIndicatorArtwork(id){
 switch(loadingVariant(id).id){
  case 'open-circuit':return svg(`<g transform="translate(90 60)"><circle class="li-orbit-track" r="32"/><g class="li-orbit-outer"><path class="li-orbit-arc" d="M-27.713-16A32 32 0 1 1-27.713 16"/><path class="li-orbit-cap" d="M-34-20L-40-23.464"/></g><g class="li-orbit-inner"><path class="li-orbit-inner-arc" d="M0-21A21 21 0 0 1 18.187 10.5"/><circle cx="-19.735" cy="7.182" r="2.5"/></g><circle class="li-orbit-center" r="2"/></g>`,'li-orbit');
  case 'counterflow':return svg(`<path class="li-rail-track" d="M28 43H152M28 77H152M42 60H138"/><path class="li-rail-stops" d="M28 37V49M152 37V49M28 71V83M152 71V83"/><g class="li-rail-top"><path d="M28 43H64"/><path class="li-rail-tail" d="M18 43H24"/></g><g class="li-rail-bottom"><path d="M116 77H152"/><path class="li-rail-tail" d="M156 77H162"/></g><path class="li-rail-center" d="M81 60H99"/>`,'li-rails');
  case 'aperture':return svg(`<circle class="li-aperture-center" cx="90" cy="60" r="5"/><path class="li-aperture-axis" d="M90 20V37M90 83V100M50 60H67M113 60H130"/><g class="li-aperture-corners"><path class="li-aperture-tl" d="M61 51V31H81"/><path class="li-aperture-tr" d="M99 31H119V51"/><path class="li-aperture-br" d="M119 69V89H99"/><path class="li-aperture-bl" d="M81 89H61V69"/></g>`,'li-aperture');
  case 'assembly':return svg(`<path class="li-assembly-guide" d="M47 83H133M90 23V97"/><g class="li-assembly-left"><path d="M52 66V44H73V55H63V66Z"/></g><g class="li-assembly-center"><path d="M80 44H101V66H90V55H80Z"/></g><g class="li-assembly-right"><path d="M108 44H129V66H118V55H108Z"/></g><path class="li-assembly-rule" d="M53 75H129"/>`,'li-assembly');
  case 'relay':return svg(`<path class="li-relay-track" d="M35 60H145"/>${[42,66,90,114,138].map((x,i)=>`<g class="li-relay-node" style="--li-phase:${i}"><circle class="li-relay-ring" cx="${x}" cy="60" r="7"/><circle class="li-relay-core${i===2?' li-relay-accent':''}" cx="${x}" cy="60" r="3.5"/></g>`).join('')}<path class="li-relay-stops" d="M29 54V66M151 54V66"/>`,'li-relay');
  case 'record-scan':return svg(`<path class="li-scan-frame" d="M61 24H44V96H61M119 24H136V96H119"/><path class="li-scan-rows" d="M57 36H118M57 48H109M57 60H123M57 72H114M57 84H121"/><path class="li-scan-index" d="M49 36H51M49 48H51M49 60H51M49 72H51M49 84H51"/><g class="li-scan-head"><path class="li-scan-beam" d="M54 36H128"/><path class="li-scan-marker" d="M141 32L137 36L141 40"/></g>`,'li-scan');
  case 'tile-exchange':return svg(`<path class="li-tile-frame" d="M56 39V26H69M111 26H124V39M124 85V98H111M69 98H56V85"/><path class="li-tile-slots" d="M60 30H86V56H60ZM94 30H120V56H94ZM60 64H86V90H60ZM94 64H120V90H94Z"/><path class="li-tile li-tile-a" d="M60 30H86V56H60Z"/><path class="li-tile li-tile-b" d="M94 30H120V56H94Z"/><path class="li-tile li-tile-c" d="M94 64H120V90H94Z"/>`,'li-tiles');
  case 'signal-wave':return svg(`<path class="li-wave-axis" d="M44 60H136"/><path class="li-wave-stops" d="M36 48V72M144 48V72"/>${[22,30,42,52,42,30,22].map((h,i)=>`<rect class="li-wave-bar${i===3?' li-wave-accent':''}" x="${52+i*12}" y="${60-h/2}" width="4" height="${h}" style="--li-phase:${i}"/>`).join('')}`,'li-wave');
  case 'page-fan':return svg(`<path class="li-page-ground" d="M46 97H134"/><g class="li-page li-page-back"><path d="M68 32H112V88H68Z"/><path class="li-page-rule" d="M77 47H103M77 55H103M77 63H97"/></g><g class="li-page li-page-middle"><path d="M68 32H112V88H68Z"/><path class="li-page-rule" d="M77 47H103M77 55H103M77 63H97"/></g><g class="li-page li-page-front"><path d="M68 32H112V88H68Z"/><path class="li-page-rule" d="M77 47H103M77 55H103M77 63H97"/><path class="li-page-accent" d="M77 77H91"/></g>`,'li-pages');
  case 'balance':return svg(`<path class="li-balance-stand" d="M90 45V94M74 94H106"/><g class="li-balance-beam"><path class="li-balance-arm" d="M52 46H128"/><g class="li-balance-left"><path class="li-balance-wire" d="M52 46V75"/><path class="li-balance-weight" d="M44 75H60V85H44Z"/></g><g class="li-balance-right"><path class="li-balance-wire" d="M128 46V68"/><path class="li-balance-weight li-balance-accent" d="M118 68H138V82H118Z"/></g></g><circle class="li-balance-pivot" cx="90" cy="46" r="4"/>`,'li-balance');
  case 'quiet-dots':return svg(`${[66,90,114].map((x,i)=>`<circle class="li-quiet-dot${i===1?' li-quiet-accent':''}" cx="${x}" cy="60" r="4.5" style="--li-phase:${i}"/>`).join('')}`,'li-quiet');
  case 'write-head':return svg(`<path class="li-write-frame" d="M55 27H47V94H133V27H125"/><path class="li-write-rows" d="M62 43H116M62 60H116M62 77H106"/><g class="li-write-head"><path class="li-write-tail" d="M61 43H69"/><path class="li-write-caret" d="M71 37V49"/></g><path class="li-write-index" d="M54 43H56M54 60H56M54 77H56"/>`,'li-write');
  case 'focus-sweep':return svg(`<circle class="li-focus-lens" cx="84" cy="53" r="24"/><path class="li-focus-handle" d="M102 71L122 91"/><path class="li-focus-axis" d="M67 53H101"/><path class="li-focus-beam" d="M84 39V67"/>`,'li-focus');
  case 'packet-transfer':return svg(`<path class="li-packet-rail" d="M42 60H138"/><path class="li-packet-gate" d="M47 42H39V78H47M133 42H141V78H133"/>${[0,1,2].map(i=>`<rect class="li-packet${i===1?' li-packet-accent':''}" x="44" y="55" width="8" height="10" style="--li-phase:${i}"/>`).join('')}`,'li-packets');
  case 'merge-lanes':return svg(`<path class="li-merge-track" d="M42 36H68L92 60H140M42 60H140M42 84H68L92 60"/><path class="li-merge-stops" d="M36 32V40M36 56V64M36 80V88M146 54V66"/><circle class="li-merge-node" cx="92" cy="60" r="4"/><circle class="li-merge-packet li-merge-top" cx="42" cy="36" r="3.5"/><circle class="li-merge-packet li-merge-middle" cx="42" cy="60" r="3.5"/><circle class="li-merge-packet li-merge-bottom" cx="42" cy="84" r="3.5"/>`,'li-merge');
  case 'sync-loop':return svg(`<path class="li-sync-track" d="M58 36H122A24 24 0 0 1 122 84H58A24 24 0 0 1 58 36Z"/><path class="li-sync-signal" pathLength="1000" d="M58 36H122A24 24 0 0 1 122 84H58A24 24 0 0 1 58 36Z"/><path class="li-sync-signal li-sync-return" pathLength="1000" d="M58 36H122A24 24 0 0 1 122 84H58A24 24 0 0 1 58 36Z"/><path class="li-sync-link" d="M74 60H106"/><path class="li-sync-record" d="M61 51H74V69H61ZM106 51H119V69H106Z"/>`,'li-sync');
  case 'queue-tickets':return svg(`<path class="li-queue-rail" d="M33 83H147"/><path class="li-queue-stops" d="M33 79V87M147 79V87"/>${[0,1,2].map(i=>`<g class="li-queue-ticket${i===1?' li-queue-accent':''}" style="--li-phase:${i}"><path class="li-queue-paper" d="M0 0H22V30H0Z"/><path class="li-queue-rule" d="M5 8H17M5 14H17M5 22H12"/></g>`).join('')}`,'li-queue');
  case 'connection-ping':return svg(`<path class="li-ping-link" d="M70 60H116"/><circle class="li-ping-source" cx="60" cy="60" r="6"/><circle class="li-ping-target" cx="124" cy="60" r="7"/>${[0,1,2].map(i=>`<path class="li-ping-wave" d="M75 45A21.213203 21.213203 0 0 1 75 75" style="--li-phase:${i}"/>`).join('')}`,'li-ping');
  case 'calculation-grid':return svg(`<path class="li-calc-grid" d="M50 30H130V90H50ZM50 50H130M50 70H130M70 30V90M90 30V90M110 30V90"/><g class="li-calc-x"><path class="li-calc-axis" d="M70 30V90"/></g><g class="li-calc-y"><path class="li-calc-axis li-calc-row" d="M50 40H130"/></g><g class="li-calc-x"><g class="li-calc-y"><circle class="li-calc-intersection" cx="70" cy="40" r="3.5"/></g></g>`,'li-calc');
  case 'long-rail':return svg(`<path class="li-long-track" d="M28 60H152"/><path class="li-long-stops" d="M28 55V65M152 55V65"/><g class="li-long-signal"><path class="li-long-tail" d="M31 60H43"/><path class="li-long-head" d="M47 60H59"/></g>`,'li-long');


 }
}
export function mountLoadingIndicator(host,{variant='open-circuit',preferences=()=>({}),size='stage',label,announce=true,active=true,paused=false,visible=!host?.hidden,signal}={}){
 if(!host?.ownerDocument)throw new TypeError('A loading indicator requires a DOM host.');
 const doc=host.ownerDocument;
 const marker=doc.createElement('span');marker.className='loading-indicator';marker.dataset.size=['stage','inline','card'].includes(size)?size:'stage';marker.dataset.running='false';
 marker.innerHTML='<span class="li-visual"></span><span class="li-label"></span>';
 if(announce){marker.setAttribute('role','status');marker.setAttribute('aria-live','polite');}else marker.setAttribute('aria-hidden','true');
 const visual=marker.querySelector('.li-visual'),labelNode=marker.querySelector('.li-label');let automaticLabel=label===undefined;
 const updateLabel=value=>{labelNode.textContent=String(value??'');labelNode.hidden=!value;};
 updateLabel(automaticLabel?loadingVariant(variant).statusLabel:label);
 host.append(marker);
 let disposed=false;
 const setVariant=next=>{if(disposed)return;const item=loadingVariant(next);variant=item.id;marker.dataset.variant=variant;visual.innerHTML=loadingIndicatorArtwork(variant);if(automaticLabel)updateLabel(item.statusLabel);};
 setVariant(variant);
 const motion=mountLoadingMotion(host,{preferences,signal,active,paused,visible,
  onChange(snapshot){marker.dataset.motion=snapshot.motion;marker.dataset.state=snapshot.state;marker.dataset.running=String(snapshot.running);},
  onDispose(){disposed=true;marker.getAnimations?.({subtree:true}).forEach(animation=>animation.cancel());marker.remove();}
 });
 return{setActive:motion.setActive,setPaused:motion.setPaused,setVisible:motion.setVisible,refresh:motion.refresh,dispose:motion.dispose,
  setSize(value){if(!disposed&&['stage','inline','card'].includes(value))marker.dataset.size=value;},
  setLabel(value){if(disposed)return;automaticLabel=false;updateLabel(value);},setVariant,
  get state(){return{variant,size:marker.dataset.size,...motion.state};}
 };
}
