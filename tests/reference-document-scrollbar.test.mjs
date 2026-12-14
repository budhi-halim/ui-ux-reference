import test from 'node:test';
import assert from 'node:assert/strict';
import {mountReservedScrollbar} from '../dist/reference/reserved-scrollbar.js';

function documentFixture(run){
  const names=['window','document','getComputedStyle','ResizeObserver','MutationObserver','requestAnimationFrame','cancelAnimationFrame'];
  const saved=Object.fromEntries(names.map(name=>[name,globalThis[name]]));
  const frames=new Map(),observers=[];let nextFrame=0,createdElements=0;
  const classes=new Set();
  const root={style:{},dataset:{},clientHeight:400,scrollHeight:400,scrollTop:0,clientWidth:988,offsetWidth:988,classList:{contains:name=>classes.has(name),add:name=>classes.add(name),remove:name=>classes.delete(name)}};
  const body={style:{position:''}};
  const doc=new EventTarget();Object.assign(doc,{documentElement:root,scrollingElement:root,body,createElement(){createdElements++;throw new Error('The document gutter must not be a DOM overlay.');}});root.ownerDocument=doc;
  globalThis.window=new EventTarget();globalThis.document=doc;
  globalThis.getComputedStyle=()=>({position:'static'});
  globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;this.nodes=new Set();observers.push(this);}observe(node){this.nodes.add(node);}unobserve(node){this.nodes.delete(node);}disconnect(){this.nodes.clear();}};
  globalThis.MutationObserver=class{constructor(fn){this.fn=fn;this.nodes=new Set();observers.push(this);}observe(node){this.nodes.add(node);}disconnect(){this.nodes.clear();}};
  globalThis.requestAnimationFrame=fn=>{frames.set(++nextFrame,fn);return nextFrame;};
  globalThis.cancelAnimationFrame=id=>frames.delete(id);
  const flush=()=>{const current=[...frames.values()];frames.clear();current.forEach(fn=>fn());};
  try{run({root,body,doc,classes,frames,observers,flush,get createdElements(){return createdElements;}});}
  finally{for(const name of names){if(saved[name]===undefined)delete globalThis[name];else globalThis[name]=saved[name];}}
}

test('document scrollbar follows its real scrollport without inserting a viewport overlay',()=>documentFixture(f=>{
  const lifetime=new AbortController();
  const rail=mountReservedScrollbar(f.root,{signal:lifetime.signal});f.flush();
  assert.equal(f.root.dataset.scrollable,'false');
  assert.equal(f.createdElements,0);assert.equal(f.body.style.position,'');
  assert.equal(f.root.clientWidth,988);assert.equal(f.root.clientHeight,400);
  f.root.scrollHeight=760;f.doc.dispatchEvent(new Event('scroll'));f.flush();
  assert.equal(f.root.dataset.scrollable,'true');
  f.root.scrollHeight=400;rail.refresh();f.flush();
  assert.equal(f.root.dataset.scrollable,'false');
  assert.ok(f.observers.some(observer=>observer.nodes.has(f.body)));
  lifetime.abort();assert.equal(f.classes.has('rs-scroller'),false);
  assert.equal(f.root.dataset.scrollable,undefined);assert.equal(f.frames.size,0);
  assert.ok(f.observers.every(observer=>observer.nodes.size===0));
  f.doc.dispatchEvent(new Event('scroll'));window.dispatchEvent(new Event('resize'));
  assert.equal(f.frames.size,0);
}));

test('first-paint scrollbar class survives disposal and pending measurements are cancelled',()=>documentFixture(f=>{
  f.classes.add('rs-scroller');
  const rail=mountReservedScrollbar(f.root);
  assert.equal(f.frames.size,1);rail.dispose();
  assert.equal(f.frames.size,0);assert.equal(f.classes.has('rs-scroller'),true);
  assert.equal(f.body.style.position,'');assert.equal(f.createdElements,0);
}));
