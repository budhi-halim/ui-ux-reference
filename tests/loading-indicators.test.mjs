import test from 'node:test';
import assert from 'node:assert/strict';
import {LOADING_VARIANTS,LOADING_WAIT_TYPES,loadingVariantsForWait,loadingVariant,loadingIndicatorArtwork,resolveIndicatorMotion,indicatorRunState,mountLoadingIndicator} from '../dist/reference/loading-indicators.js';
import {mountLoadingMotion} from '../dist/reference/loading-motion.js';
import {revealLoadingPreview} from '../dist/reference/loading-studio.js';

test('explicit preview navigation measures the current sticky toolbar and respects reduced motion',()=>{
 const calls=[],settings={getBoundingClientRect:()=>({height:187.25})};
 const feature={style:{},ownerDocument:{defaultView:{getComputedStyle:()=>({position:'sticky',top:'6px'})}},scrollIntoView:options=>calls.push(options)};
 revealLoadingPreview(feature,{settings});
 assert.equal(feature.style.scrollMarginBlockStart,'194px');
 assert.deepEqual(calls.pop(),{block:'start',inline:'nearest',behavior:'smooth'});
 revealLoadingPreview(feature,{motion:'reduced'});
 assert.equal(feature.style.scrollMarginBlockStart,'0px');
 assert.equal(calls.pop().behavior,'instant');
});

test('loader motion respects explicit settings and never animates when paused, inactive or hidden',()=>{
 assert.equal(resolveIndicatorMotion({motion:'normal'},true,'reduced'),'normal');
 assert.equal(resolveIndicatorMotion({motion:'system'},true,'normal'),'reduced');
 assert.equal(resolveIndicatorMotion({},false,'reduced'),'reduced');
 assert.equal(indicatorRunState({}),'running');
 for(const condition of [{active:false},{visible:false},{inView:false},{documentHidden:true}])assert.equal(indicatorRunState(condition),'hidden');
 assert.equal(indicatorRunState({paused:true}),'paused');
 assert.equal(indicatorRunState({paused:true,motion:'reduced'}),'reduced');
});

test('general candidates remain distinct and retired brand IDs cannot render rejected artwork',()=>{
 assert.equal(new Set(LOADING_VARIANTS.map(v=>v.id)).size,LOADING_VARIANTS.length);
 const art=LOADING_VARIANTS.map(v=>loadingIndicatorArtwork(v.id));assert.equal(new Set(art).size,LOADING_VARIANTS.length);
 assert.ok(LOADING_VARIANTS.every(v=>v.group==='General'));
 const fallback=loadingIndicatorArtwork('open-circuit');
 for(const id of ['invalid','mascot-walk','st-trail','culture-bloom','packing-line']){
  assert.equal(loadingVariant(id),LOADING_VARIANTS[0]);
  assert.equal(loadingIndicatorArtwork(id),fallback);
 }
});

class Element extends EventTarget{
 constructor(doc){super();this.ownerDocument=doc;this.dataset={};this.hidden=false;this.attributes=new Map();this.children=[];this.className='';this.textContent='';this._html='';}
 set innerHTML(value){this._html=value;if(value.includes('class="li-visual"')){this.visual=new Element(this.ownerDocument);this.label=new Element(this.ownerDocument);}}
 get innerHTML(){return this._html;}
 querySelector(selector){return selector==='.li-visual'?this.visual:selector==='.li-label'?this.label:null;}
 setAttribute(k,v){this.attributes.set(k,String(v));}
 append(child){child.parent=this;this.children.push(child);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
 getAnimations(){return[];}
}
function environment(){
 const doc=new EventTarget();doc.visibilityState='visible';doc.documentElement={dataset:{motion:'full'}};
 const media=new EventTarget();media.matches=false;
 const observations=[];
 class Intersection{constructor(fn){this.fn=fn;this.disconnected=false;observations.push(this);}observe(target){this.target=target;}disconnect(){this.disconnected=true;}emit(visible){this.fn([{target:this.target,isIntersecting:visible}]);}}
 class Mutation{constructor(){}observe(){}disconnect(){}}
 doc.defaultView={matchMedia:()=>media,IntersectionObserver:Intersection,MutationObserver:Mutation};doc.createElement=()=>new Element(doc);
 return{doc,host:new Element(doc),media,observations};
}
test('mounted indicator pauses offscreen/background, responds to reduced motion and cleans up without a JavaScript frame loop',()=>{
 const{doc,host,media,observations}=environment();let preference={motion:'system'};
 const indicator=mountLoadingIndicator(host,{variant:'counterflow',preferences:()=>preference,label:'Preparing'});
 assert.equal(indicator.state.state,'hidden');assert.equal(host.children.length,1);
 observations[0].emit(true);assert.equal(indicator.state.state,'running');
 indicator.setPaused(true);assert.equal(indicator.state.state,'paused');
 indicator.setPaused(false);doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));assert.equal(indicator.state.state,'hidden');
 doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));assert.equal(indicator.state.state,'running');
 media.matches=true;media.dispatchEvent(new Event('change'));assert.equal(indicator.state.state,'reduced');
 preference={motion:'normal'};doc.dispatchEvent(new Event('referencepreferenceschange'));assert.equal(indicator.state.state,'running');
 indicator.setActive(false);assert.equal(indicator.state.state,'hidden');indicator.setActive(true);
 indicator.setVisible(false);assert.equal(host.hidden,true);assert.equal(indicator.state.state,'hidden');indicator.setVisible(true);
 indicator.setSize('inline');assert.equal(indicator.state.size,'inline');indicator.setSize('invalid');assert.equal(indicator.state.size,'inline');
 indicator.setVariant('record-scan');assert.equal(indicator.state.variant,'record-scan');
 indicator.setLabel('Preparing report');assert.equal(host.children[0].label.textContent,'Preparing report');
 indicator.dispose();assert.equal(host.children.length,0);assert.equal(observations[0].disconnected,true);assert.equal(indicator.state.disposed,true);
 doc.dispatchEvent(new Event('referencepreferenceschange'));indicator.setVariant('aperture');assert.equal(indicator.state.variant,'record-scan');
});
test('aborted owners never leave a live loader or lifecycle observer behind',()=>{
 const{host,observations}=environment(),owner=new AbortController();
 owner.abort();const indicator=mountLoadingIndicator(host,{signal:owner.signal});
 assert.equal(indicator.state.disposed,true);assert.equal(host.children.length,0);assert.equal(observations[0].disconnected,true);
});

test('new renderers can consume the same motion owner without depending on indicator markup',()=>{
 const{doc,host,media,observations}=environment(),abort=new AbortController(),changes=[],disposals=[];
 const motion=mountLoadingMotion(host,{signal:abort.signal,preferences:()=>({motion:'system'}),onChange:state=>changes.push(state),onDispose:state=>disposals.push(state)});
 assert.equal(host.children.length,0,'The shared policy does not create artwork or accessibility markup');
 assert.equal(motion.state.state,'hidden');observations[0].emit(true);
 assert.equal(changes.at(-1).running,true);
 motion.setPaused(true);assert.equal(changes.at(-1).state,'paused');
 media.matches=true;media.dispatchEvent(new Event('change'));assert.equal(changes.at(-1).state,'reduced');
 motion.setVisible(false);assert.equal(host.hidden,true);assert.equal(changes.at(-1).state,'hidden');
 const calls=changes.length;abort.abort();
 assert.equal(disposals.length,1);assert.equal(disposals[0].disposed,true);assert.equal(disposals[0].running,false);
 doc.dispatchEvent(new Event('referencepreferenceschange'));media.dispatchEvent(new Event('change'));motion.refresh();
 motion.setVisible(true);motion.setActive(false);motion.setPaused(false);motion.dispose();
 assert.equal(changes.length,calls);assert.equal(disposals.length,1);assert.equal(host.hidden,true);
 assert.equal(observations[0].disconnected,true);
});
test('changing general artwork retains one motion owner and preserves the selected pause state',()=>{
 const{host,observations}=environment(),indicator=mountLoadingIndicator(host,{variant:'open-circuit'});
 observations[0].emit(true);indicator.setPaused(true);
 for(const candidate of LOADING_VARIANTS.filter(item=>item.group==='General')){
  indicator.setVariant(candidate.id);
  assert.equal(indicator.state.variant,candidate.id);assert.equal(indicator.state.state,'paused');
  assert.equal(host.children.length,1);assert.equal(observations.length,1);
  assert.ok(host.children[0].visual.innerHTML.startsWith('<svg '));
 }
 indicator.dispose();assert.equal(host.children.length,0);assert.equal(observations[0].disconnected,true);
});


test('wait categories expose only applicable designs and preserve a usable complete fallback',()=>{
 const categories=new Set(LOADING_WAIT_TYPES.map(item=>item.id));
 assert.equal(categories.size,LOADING_WAIT_TYPES.length);
 for(const item of LOADING_VARIANTS){
  assert.ok(item.waitTypes.length>0,`${item.id} needs a use case`);
  assert.ok(item.waitTypes.every(id=>categories.has(id)),`${item.id} names an unknown use case`);
  assert.ok(item.statusLabel.length>0);
 }
 for(const {id} of LOADING_WAIT_TYPES){
  const matches=loadingVariantsForWait(id);
  assert.ok(matches.length>0,`${id} must have a usable loading design`);
  assert.ok(matches.every(item=>item.waitTypes.includes(id)));
  assert.equal(new Set(matches).size,matches.length);
 }
 for(const id of ['all','unknown',undefined,null])assert.equal(loadingVariantsForWait(id),LOADING_VARIANTS);
});

test('automatic task announcements follow artwork changes without replacing explicit task text',()=>{
 const {host}=environment();
 const indicator=mountLoadingIndicator(host,{variant:'write-head'});
 assert.equal(host.children[0].label.textContent,loadingVariant('write-head').statusLabel);
 assert.equal(host.children[0].attributes.get('role'),'status');
 assert.equal(host.children[0].attributes.get('aria-live'),'polite');
 indicator.setVariant('focus-sweep');
 assert.equal(host.children[0].label.textContent,loadingVariant('focus-sweep').statusLabel);
 indicator.setLabel('Looking up supplier invoices…');
 indicator.setVariant('quiet-dots');
 assert.equal(host.children[0].label.textContent,'Looking up supplier invoices…');
 indicator.dispose();
 const decorative=mountLoadingIndicator(host,{variant:'connection-ping',label:'',announce:false});
 assert.equal(host.children[0].label.hidden,true);
 assert.equal(host.children[0].attributes.get('aria-hidden'),'true');
 decorative.setVariant('queue-tickets');
 assert.equal(host.children[0].label.textContent,'');
 assert.equal(host.children[0].label.hidden,true);
 decorative.dispose();
});
