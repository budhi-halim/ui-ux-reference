import test from 'node:test';
import assert from 'node:assert/strict';
import '../dist/demo/navigation-pointer-boundary.js';
const {releaseDistance,withinRelease,unionBounds,fromFrame,createInteractionIntent}=globalThis.TerminalPointerBoundary;
test('release tolerance follows the actual scrollbar, including overlay fallback',()=>{
 assert.equal(releaseDistance(15,12),15);
 assert.equal(releaseDistance(0,12),12);
 assert.equal(releaseDistance(0,NaN),12);
});
test('the visible expanded plane owns release even while the layout rail stays compact',()=>{
 const bounds=unionBounds([{left:0,right:80,top:50,bottom:900},{left:0,right:240,top:132,bottom:824},{left:6,right:234,top:56,bottom:132}]);
 assert.deepEqual(bounds,{left:0,right:240,top:50,bottom:900});
 assert.equal(withinRelease({x:230,y:400},bounds,12),true);
 assert.equal(withinRelease({x:251,y:400},bounds,12),true);
 assert.equal(withinRelease({x:253,y:400},bounds,12),false);
 assert.equal(unionBounds([]),null);
});
test('expanded rail tolerates a small overshoot but releases immediately past its boundary',()=>{
 const r={left:0,top:50,right:240,bottom:900};
 assert.equal(withinRelease({x:247,y:400},r,12),true);
 assert.equal(withinRelease({x:252,y:400},r,12),true);
 assert.equal(withinRelease({x:253,y:400},r,12),false);
 assert.equal(withinRelease({x:200,y:913},r,12),false);
 assert.equal(withinRelease(null,r,12),false);
});
test('crossing gradually through the buffer into an embedded reference still releases',()=>{
 const rail={left:0,right:240,top:0,bottom:900},frame={left:80,right:1360,top:156,bottom:900};
 const local=point=>fromFrame(point,frame,{width:1280,height:744});
 assert.equal(withinRelease(local({x:167,y:300}),rail,12),true);
 assert.equal(withinRelease(local({x:400,y:300}),rail,12),false);
 assert.equal(withinRelease(local({x:1200,y:300}),rail,12),false);
 assert.deepEqual(fromFrame({x:20,y:30},{left:100,right:500,top:50,bottom:250},{width:800,height:400,borderLeft:2,borderTop:2}),{x:111,y:66});
});

const mouse=(type,buttons=0,extra={})=>({type,pointerType:'mouse',pointerId:1,buttons,...extra});
const bounds={left:0,top:50,right:240,bottom:900};
test('hover opens only on a clean new visit, not repeated entry or release inside',()=>{
 const intent=createInteractionIntent();
 assert.equal(intent.enter(mouse('pointerenter')),true);
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.finish(mouse('pointerup'),{x:40,y:300},true);
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),true);
});
test('text-selection entry stays blocked after release and re-arms on actual leave',()=>{
 const intent=createInteractionIntent();
 intent.press(mouse('pointerdown',1),{x:380,y:300},false);
 intent.move(mouse('pointermove',1),{x:40,y:300});
 assert.equal(intent.enter(mouse('pointerenter',1)),false);
 assert.equal(intent.holdsPanel(),false);
 assert.deepEqual(intent.finish(mouse('pointerup'),{x:40,y:300},true),{dragged:true,fromPanel:false,dismiss:false});
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),true);
});
test('delayed pointerenter after captured selection release remains a blocked visit',()=>{
 const intent=createInteractionIntent();
 intent.press(mouse('pointerdown',1),{x:380,y:300},false);
 // Capture can omit pointerenter/move. The host observes release coordinates
 // before clearing the press, then the delayed native enter arrives.
 assert.equal(intent.enter(mouse('pointerup')),false);
 intent.finish(mouse('pointerup'),{x:40,y:300},true);
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),true);
});
test('any mouse button blocks hover, including a press started outside the document',()=>{
 for(const buttons of [1,2,4,8,16,3]){
  const intent=createInteractionIntent();
  assert.equal(intent.enter(mouse('pointerenter',buttons)),false);
  intent.finish(mouse('pointerup'),{x:30,y:200},true);
  assert.equal(intent.enter(mouse('pointerenter')),false);
  intent.leave();
  assert.equal(intent.enter(mouse('pointerenter')),true);
 }
});
test('held keys and modifiers block a visit until leave, including repeat and chords',()=>{
 const intent=createInteractionIntent();
 intent.keyDown({code:'ControlLeft'});
 intent.keyDown({code:'KeyA'});
 intent.keyDown({code:'KeyA',repeat:true});
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.keyUp({code:'KeyA'});
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.keyUp({code:'ControlLeft'});
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),true);
 for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey']){
  const outsideKey=createInteractionIntent();
  assert.equal(outsideKey.enter(mouse('pointerenter',0,{[modifier]:true})),false);
  assert.equal(outsideKey.enter(mouse('pointerenter')),false);
  outsideKey.leave();
  assert.equal(outsideKey.enter(mouse('pointerenter')),true);
 }
});
test('outside click dismisses within the buffer while an inside click does not',()=>{
 const intent=createInteractionIntent(),bufferPoint={x:247,y:300};
 assert.equal(withinRelease(bufferPoint,bounds,12),true);
 assert.equal(withinRelease(bufferPoint,bounds,0),false);
 intent.press(mouse('pointerdown',1),bufferPoint,false);
 assert.equal(intent.finish(mouse('pointerup'),bufferPoint,false).dismiss,true);
 intent.press(mouse('pointerdown',1),{x:220,y:300},true);
 assert.equal(intent.finish(mouse('pointerup'),{x:220,y:300},true).dismiss,false);
});
test('scrollbar-origin drag keeps ownership, then retains only the release buffer',()=>{
 const intent=createInteractionIntent(),release={x:247,y:390};
 intent.press(mouse('pointerdown',1),{x:235,y:300},true);
 intent.move(mouse('pointermove',1),{x:400,y:380});
 assert.equal(intent.holdsPanel(),true);
 const result=intent.finish(mouse('pointerup'),release,false);
 assert.deepEqual(result,{dragged:true,fromPanel:true,dismiss:false});
 assert.equal(intent.holdsPanel(),false);
 assert.equal(withinRelease(release,bounds,12),true);
 assert.equal(withinRelease({x:253,y:390},bounds,12),false);
});
test('drag classification survives a return to the original point and ignores sub-slop jitter',()=>{
 const intent=createInteractionIntent(),point={x:247,y:300};
 intent.press(mouse('pointerdown',1),point,false);
 intent.move(mouse('pointermove',1),{x:270,y:320});
 assert.equal(intent.finish(mouse('pointerup'),point,false).dismiss,false);
 intent.press(mouse('pointerdown',1),point,false);
 intent.move(mouse('pointermove',1),{x:249,y:302});
 assert.equal(intent.finish(mouse('pointerup'),point,false).dismiss,true);
});
test('unobserved native scrollbar drag is retained but an outside drag cannot acquire ownership',()=>{
 const native=createInteractionIntent();
 native.adoptScrollbarDrag(mouse('pointerleave',1),{x:241,y:300});
 assert.equal(native.holdsPanel(),true);
 assert.equal(native.finish(mouse('pointerup'),{x:247,y:300},false).dismiss,false);
 const outside=createInteractionIntent();
 outside.press(mouse('pointerdown',1),{x:400,y:300},false);
 outside.adoptScrollbarDrag(mouse('pointerleave',1),{x:241,y:300});
 assert.equal(outside.holdsPanel(),false);
 const secondary=createInteractionIntent();
 secondary.adoptScrollbarDrag(mouse('pointerleave',2),{x:241,y:300});
 assert.equal(secondary.holdsPanel(),false);
});
test('cancel, missing release and loss of application focus cannot leave held state or promote a visit',()=>{
 const intent=createInteractionIntent();
 intent.keyDown({code:'ShiftLeft'});
 intent.press(mouse('pointerdown',1),{x:235,y:300},true);
 assert.equal(intent.enter(mouse('pointerenter',1)),false);
 assert.equal(intent.finish(mouse('pointercancel'),{x:247,y:300},false).dismiss,false);
 assert.equal(intent.holdsPanel(),false);
 intent.reset();
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),true);
 intent.press(mouse('pointerdown',1),{x:235,y:300},true);
 intent.move(mouse('pointermove'),{x:235,y:300});
 assert.equal(intent.holdsPanel(),false);
});
test('host and iframe share one gesture coordinate space and one key latch',()=>{
 const intent=createInteractionIntent();
 const frame={left:80,right:1360,top:156,bottom:900};
 const host=point=>fromFrame(point,frame,{width:1280,height:744});
 intent.press(mouse('pointerdown',1),host({x:100,y:100}),false);
 intent.move(mouse('pointermove',1),host({x:-40,y:100}));
 assert.equal(intent.enter(mouse('pointerenter',1)),false);
 assert.equal(intent.finish(mouse('pointerup'),{x:40,y:256},true).dragged,true);
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 intent.keyDown({code:'KeyA'}); // keydown in reference
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.keyUp({code:'KeyA'}); // keyup in host
 assert.equal(intent.enter(mouse('pointerenter')),false);
 intent.leave();
 assert.equal(intent.enter(mouse('pointerenter')),true);
});
test('native drag lifecycle clears ownership without treating dragend as a click',()=>{
 const intent=createInteractionIntent();
 intent.press(mouse('pointerdown',1),{x:235,y:300},true);
 intent.dragStart();
 intent.finish(mouse('pointercancel'),{x:235,y:300},true);
 assert.equal(intent.holdsPanel(),true);
 assert.equal(intent.finish(mouse('pointerup'),{x:247,y:300},false).dismiss,false);
 intent.dragEnd();
 assert.equal(intent.holdsPanel(),false);
 intent.press(mouse('pointerdown',1),{x:235,y:300},true);
 intent.dragStart(); intent.dragEnd();
 assert.equal(intent.holdsPanel(),false);
});
