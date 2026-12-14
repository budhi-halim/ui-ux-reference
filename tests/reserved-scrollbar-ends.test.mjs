import test from 'node:test';
import assert from 'node:assert/strict';
import {mountReservedScrollbar,resolveScrollbarEnds} from '../dist/reference/reserved-scrollbar.js';

function withScrollbar(run){
  const globals=['window','document','getComputedStyle','ResizeObserver','MutationObserver','requestAnimationFrame','cancelAnimationFrame'];
  const originals=Object.fromEntries(globals.map(name=>[name,globalThis[name]]));
  const frames=new Map(),observers=[];let serial=0;
  class Element extends EventTarget{
    constructor(rect={left:0,top:0,width:0,height:0}){
      super();this.rect=rect;this.style={position:''};this.dataset={};this.children=[];this.classes=new Set();
      this.classList={contains:name=>this.classes.has(name),add:name=>this.classes.add(name),remove:name=>this.classes.delete(name)};
      this.offsetWidth=rect.width;this.offsetHeight=rect.height;this.clientLeft=0;this.clientTop=0;this.scrollLeft=0;this.scrollTop=0;
    }
    append(child){this.children.push(child);child.parentElement=this;}
    remove(){const children=this.parentElement.children;children.splice(children.indexOf(this),1);}
    setAttribute(){}
    getBoundingClientRect(){return this.rect;}
    getClientRects(){return [this.rect];}
    get firstElementChild(){return this.children[0]||null;}
  }
  const root=new Element(),host=new Element({left:0,top:0,width:300,height:160}),scroller=new Element({left:10,top:20,width:200,height:100});
  scroller.clientHeight=100;scroller.scrollHeight=100;
  // Model native vertical-gutter allocation at this test boundary. The browser
  // integration check separately verifies actual overflow:auto/gutter:auto CSS;
  // the controller must preserve the outer owner while following those metrics.
  Object.defineProperty(scroller,'clientWidth',{get(){return this.offsetWidth-(this.dataset.scrollbarIdle==='hidden'&&this.scrollHeight<=this.clientHeight?0:12);}});
  host.append(scroller);
  const doc={documentElement:root,createElement:()=>new Element()};scroller.ownerDocument=doc;
  globalThis.document=doc;globalThis.window=new EventTarget();
  // These are the earlier approved rail settings, supplied through the same
  // computed-style boundary used by real dropdowns and tables.
  globalThis.getComputedStyle=node=>({position:node===host?'static':'relative',direction:'ltr',getPropertyValue:name=>({'--rs-track':'12px','--rs-inset':'3px','--rs-margin':'2px','--rs-thumb':'#707070'}[name]||'')});
  globalThis.ResizeObserver=class{
    constructor(fn){this.fn=fn;this.nodes=new Map();observers.push(this);}
    observe(node,options){this.nodes.set(node,options);}unobserve(node){this.nodes.delete(node);}disconnect(){this.nodes.clear();}
  };
  globalThis.MutationObserver=class extends ResizeObserver{};
  globalThis.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
  const flush=()=>{const jobs=[...frames.values()];frames.clear();jobs.forEach(fn=>fn());};
  const changedMode=node=>{for(const observer of observers)if(observer.nodes.get(node)?.attributeFilter?.includes('data-scrollbar-ends'))observer.fn([{type:'attributes',target:node,attributeName:'data-scrollbar-ends'}]);};
  try{run({root,host,scroller,frames,observers,flush,changedMode});}
  finally{for(const name of globals){if(originals[name]===undefined)delete globalThis[name];else globalThis[name]=originals[name];}}
}

test('code-only idle endpoint policy defaults to flush and permits a local override',()=>{
  assert.equal(resolveScrollbarEnds(),'flush');
  assert.equal(resolveScrollbarEnds(undefined,'flush'),'flush');
  assert.equal(resolveScrollbarEnds('inset','flush'),'inset');
  assert.equal(resolveScrollbarEnds('flush','inset'),'flush');
  assert.equal(resolveScrollbarEnds('inherit','flush'),'flush');
});

test('idle line is flush, moving thumb is padded, and transitions preserve the rail and scroll position',()=>withScrollbar(f=>{
  const lifetime=new AbortController(),control=mountReservedScrollbar(f.scroller,{signal:lifetime.signal});f.flush();
  const thumb=f.host.children[1],layout=[f.host.offsetWidth,f.host.offsetHeight,f.scroller.offsetWidth,f.scroller.clientWidth,f.scroller.clientHeight];
  const lateral={left:thumb.style.left,width:thumb.style.width};
  assert.equal(thumb.hidden,false);assert.equal(thumb.style.top,'20px');assert.equal(thumb.style.height,'100px');
  assert.equal(f.scroller.dataset.scrollbarStateEnds,'flush');
  control.setEnds('inset');f.flush();
  assert.equal(thumb.style.top,'25px');assert.equal(thumb.style.height,'90px');
  assert.deepEqual({left:thumb.style.left,width:thumb.style.width},lateral);
  f.scroller.scrollHeight=250;f.scroller.scrollTop=75;control.refresh();f.flush();
  assert.equal(thumb.hidden,true);assert.equal(f.scroller.dataset.scrollable,'true');assert.equal(f.scroller.dataset.scrollbarStateEnds,'inset');
  control.setEnds('flush');f.flush();
  assert.equal(thumb.hidden,true);assert.equal(f.scroller.dataset.scrollbarStateEnds,'inset','flush applies only to the idle line');
  assert.equal(f.scroller.scrollTop,75);assert.equal(f.scroller.scrollHeight,250);
  f.scroller.scrollHeight=100;f.scroller.scrollTop=0;control.refresh();f.flush();
  assert.equal(thumb.hidden,false);assert.equal(thumb.style.top,'20px');assert.equal(thumb.style.height,'100px');
  assert.equal(f.scroller.dataset.scrollbarStateEnds,'flush');
  assert.deepEqual({left:thumb.style.left,width:thumb.style.width},lateral);
  assert.deepEqual([f.host.offsetWidth,f.host.offsetHeight,f.scroller.offsetWidth,f.scroller.clientWidth,f.scroller.clientHeight],layout);
  lifetime.abort();assert.equal(f.host.children.length,1);assert.equal(f.host.style.position,'');assert.equal(f.scroller.dataset.scrollbarEnds,undefined);
  assert.equal(f.scroller.dataset.scrollbarStateEnds,undefined);
  assert.ok(f.observers.every(observer=>observer.nodes.size===0));assert.equal(f.frames.size,0);
  window.dispatchEvent(new Event('referencepreferenceschange'));assert.equal(f.frames.size,0);
}));

test('live root changes follow inheritance and a per-scroller override remains independent',()=>withScrollbar(f=>{
  f.root.dataset.scrollbarEnds='flush';
  const control=mountReservedScrollbar(f.scroller);f.flush();const thumb=f.host.children[1];
  assert.equal(thumb.style.height,'100px');
  f.scroller.dataset.scrollbarEnds='inset';f.changedMode(f.scroller);f.flush();
  assert.equal(control.ends,'inset');assert.equal(thumb.style.height,'90px');
  f.root.dataset.scrollbarEnds='inset';f.changedMode(f.root);f.flush();
  control.setEnds('flush');f.flush();assert.equal(thumb.style.height,'100px');
  control.setEnds('inherit');f.flush();assert.equal(thumb.style.height,'90px');
  f.root.dataset.scrollbarEnds='flush';f.changedMode(f.root);f.flush();assert.equal(thumb.style.height,'100px');
  control.dispose();assert.equal(f.scroller.dataset.scrollbarEnds,undefined);assert.equal(f.frames.size,0);
}));

test('disposal restores the pre-mount endpoint choice and releases pending mode measurements',()=>withScrollbar(f=>{
  f.scroller.dataset.scrollbarEnds='inset';
  const control=mountReservedScrollbar(f.scroller,{ends:'flush'});f.flush();
  assert.equal(f.scroller.dataset.scrollbarEnds,'flush');
  control.setEnds('inherit');assert.equal(f.frames.size,1);control.dispose();
  assert.equal(f.scroller.dataset.scrollbarEnds,'inset');assert.equal(f.frames.size,0);assert.equal(f.host.children.length,1);
  assert.ok(f.observers.every(observer=>observer.nodes.size===0));
  control.setEnds('flush');assert.equal(f.scroller.dataset.scrollbarEnds,'inset');assert.equal(f.frames.size,0);
}));

test('external per-scroller changes survive disposal and invalid mount options allocate no owner',()=>withScrollbar(f=>{
  assert.throws(()=>mountReservedScrollbar(f.scroller,{ends:'rounded'}),TypeError);
  assert.equal(f.host.children.length,1);assert.equal(f.observers.length,0);assert.equal(f.host.style.position,'');
  const control=mountReservedScrollbar(f.scroller,{ends:'inset'});f.flush();
  f.scroller.dataset.scrollbarEnds='flush';f.changedMode(f.scroller);f.flush();
  assert.equal(control.ends,'flush');control.dispose();assert.equal(f.scroller.dataset.scrollbarEnds,'flush');
}));

test('single-section fitting content reclaims its gutter while outer width and multi-section rails stay stable',()=>withScrollbar(f=>{
  const lifetime=new AbortController(),control=mountReservedScrollbar(f.scroller,{signal:lifetime.signal,idle:'hidden'});f.flush();
  const thumb=f.host.children[1],layout=[f.scroller.offsetWidth,f.scroller.clientWidth,f.scroller.clientHeight];
  assert.equal(control.idle,'hidden');assert.equal(thumb.hidden,true);assert.equal(f.scroller.dataset.scrollable,'false');
  assert.equal(f.scroller.offsetWidth-f.scroller.clientWidth,0,'fitting single section owns the full content width');
  f.scroller.scrollHeight=250;control.refresh();f.flush();
  assert.equal(f.scroller.dataset.scrollable,'true');assert.equal(f.scroller.dataset.scrollbarStateEnds,'inset');
  assert.equal(control.idle,'hidden','idle presentation does not hide a scrolling native rail');
  assert.equal(f.scroller.offsetWidth-f.scroller.clientWidth,12,'overflow allocates the native rail');
  assert.equal(f.scroller.offsetWidth,layout[0],'popup outer width is independent of the rail');
  f.scroller.scrollHeight=100;control.refresh();f.flush();assert.equal(thumb.hidden,true);
  assert.equal(f.scroller.offsetWidth-f.scroller.clientWidth,0,'filtering back to fitting content releases the whole rail');
  control.setIdle('line');f.flush();assert.equal(thumb.hidden,false);assert.equal(thumb.style.top,'20px');assert.equal(thumb.style.height,'100px');
  assert.equal(f.scroller.offsetWidth-f.scroller.clientWidth,12,'a second visible section restores the flush idle rail');
  assert.equal(f.scroller.offsetWidth,layout[0]);
  control.setIdle('hidden');f.flush();assert.equal(thumb.hidden,true);
  assert.deepEqual([f.scroller.offsetWidth,f.scroller.clientWidth,f.scroller.clientHeight],layout);
  lifetime.abort();assert.equal(f.scroller.dataset.scrollbarIdle,undefined);assert.equal(f.host.children.length,1);assert.equal(f.frames.size,0);
  control.setIdle('line');assert.equal(f.scroller.dataset.scrollbarIdle,undefined);
}));
