import test from 'node:test';
import assert from 'node:assert/strict';
import {mountAdaptedSpinner} from '../dist/reference/adapted-spinner.js';

class Events{listeners=new Map();addEventListener(n,f){if(!this.listeners.has(n))this.listeners.set(n,new Set());this.listeners.get(n).add(f);}removeEventListener(n,f){this.listeners.get(n)?.delete(f);}emit(n){for(const f of this.listeners.get(n)||[])f();}}
function fixture(){
 const doc=new Events(),media=new Events();media.matches=false;
 const animation={currentTime:0,playState:'idle',play(){this.playState='running';},pause(){this.playState='paused';},cancel(){this.playState='idle';this.canceled=true;}};
 const graphic={animate(){return animation;}};
 const marker={dataset:{},firstElementChild:graphic,remove(){this.removed=true;}};
 const observer={disconnect(){this.disconnected=true;},observe(){}};
 let intersectionCallback;
 doc.defaultView={matchMedia:()=>media,IntersectionObserver:class{constructor(fn){intersectionCallback=fn;}observe(){}disconnect(){observer.disconnected=true;}},MutationObserver:class{observe(){}disconnect(){}}};
 doc.documentElement={dataset:{motion:'normal'}};doc.visibilityState='visible';doc.createElement=()=>marker;
 const host={ownerDocument:doc,hidden:false,append(){}};
 return{doc,media,host,animation,marker,observer,intersection(visible){intersectionCallback([{target:host,isIntersecting:visible}]);}};
}

test('general spinner preserves phase while hidden or paused, respects reduced motion and cleans up',async()=>{
 const f=fixture();let motion='normal';const spinner=mountAdaptedSpinner(f.host,{preferences:()=>({motion})});
 assert.equal(await spinner.ready,true);assert.equal(f.animation.playState,'running');
 f.animation.currentTime=450;spinner.setPaused(true);assert.equal(f.animation.playState,'paused');assert.equal(f.animation.currentTime,450);
 spinner.setPaused(false);assert.equal(f.animation.playState,'running');
 f.intersection(false);assert.equal(f.animation.playState,'paused');f.intersection(true);assert.equal(f.animation.playState,'running');
 f.doc.visibilityState='hidden';f.doc.emit('visibilitychange');assert.equal(f.animation.playState,'paused');
 f.doc.visibilityState='visible';f.doc.emit('visibilitychange');assert.equal(f.animation.playState,'running');
 motion='reduced';f.doc.emit('referencepreferenceschange');assert.equal(spinner.state.running,false);assert.equal(f.animation.currentTime,0);
 motion='normal';f.media.matches=true;f.doc.emit('referencepreferenceschange');assert.equal(spinner.state.running,true);
 spinner.setVisible(false);assert.equal(f.host.hidden,true);assert.equal(spinner.state.running,false);
 spinner.dispose();assert.equal(f.animation.canceled,true);assert.equal(f.marker.removed,true);assert.equal(f.observer.disconnected,true);
 assert.equal([...f.doc.listeners.values()].reduce((n,s)=>n+s.size,0),0);
 spinner.setVisible(true);assert.equal(spinner.state.running,false);
});
