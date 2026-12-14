import test from 'node:test';
import assert from 'node:assert/strict';
import {placePopup} from '../dist/reference/adapted-popup-boundary.js';
import {mountReservedScrollbar,reservedScrollbarState} from '../dist/reference/reserved-scrollbar.js';

const bounds={left:10,top:10,right:790,bottom:590,width:780,height:580};
test('automatic dropdown placement chooses a fitting side and remains in its owner',()=>{
 const top={left:35,right:315,top:60,bottom:104};
 const low={...top,top:510,bottom:554};
 const down=placePopup(bounds,top,280,220,80),up=placePopup(bounds,low,280,220,80);
 assert.equal(down.direction,'below');assert.equal(up.direction,'above');
 for(const p of [down,up]){assert.ok(p.left>=bounds.left);assert.ok(p.top>=bounds.top);assert.ok(p.left+p.width<=bounds.right);assert.ok(p.top+p.height<=bounds.bottom);}
});
test('forced up and down remain distinct when both sides have room',()=>{
 const anchor={left:650,right:900,top:270,bottom:314};
 const up=placePopup(bounds,anchor,320,170,80,8,'up'),down=placePopup(bounds,anchor,320,170,80,8,'down');
 assert.equal(up.direction,'above');assert.equal(down.direction,'below');
 assert.ok(up.top+up.height<anchor.top);assert.ok(down.top>anchor.bottom);
 assert.equal(up.left+up.width,bounds.right);assert.equal(down.left+down.width,bounds.right);
});
test('short owners use a contained sheet without exceeding width or height',()=>{
 const small={left:20,top:50,right:220,bottom:150,width:200,height:100};
 const p=placePopup(small,{left:30,right:300,top:65,bottom:110},600,700,80,8,'up');
 assert.equal(p.direction,'sheet');assert.equal(p.requestedDirection,'up');assert.equal(p.width,200);assert.equal(p.height,100);assert.equal(p.top,50);
});
test('full-thumb state changes only when vertical travel is available',()=>{
 assert.equal(reservedScrollbarState(100,100).scrollable,false);
 assert.equal(reservedScrollbarState(100,100.5).scrollable,false);
 assert.equal(reservedScrollbarState(100,230,200).scrollable,true);
 assert.equal(reservedScrollbarState(100,230,200).position,130);
 assert.equal(reservedScrollbarState(100,230,-12).position,0);
});
test('reserved native scrollbar keeps no-overflow ink inside its existing rail and cleans up',()=>{
 const originals={window:globalThis.window,document:globalThis.document,getComputedStyle:globalThis.getComputedStyle,ResizeObserver:globalThis.ResizeObserver,MutationObserver:globalThis.MutationObserver,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 const frames=new Map();let id=0;const resize=[];
 class Element extends EventTarget{
  constructor(rect){super();this.rect=rect;this.style={position:''};this.dataset={};this.classes=new Set();this.classList={contains:n=>this.classes.has(n),add:n=>this.classes.add(n),remove:n=>this.classes.delete(n)};this.children=[];this.offsetWidth=rect?.width||0;this.offsetHeight=rect?.height||0;this.clientLeft=0;this.clientTop=0;this.scrollLeft=0;this.scrollTop=0;}
  append(el){this.children.push(el);el.parent=this;}
  remove(){this.parent.children=this.parent.children.filter(e=>e!==this);}
  setAttribute(){}
  getBoundingClientRect(){return this.rect;}
  getClientRects(){return [this.rect];}
  get firstElementChild(){return this.children[0]||null;}
 }
 const host=new Element({left:0,top:0,width:300,height:160}),scroller=new Element({left:10,top:20,width:200,height:100});scroller.clientHeight=100;scroller.scrollHeight=100;host.append(scroller);
 globalThis.window=new EventTarget();globalThis.document={createElement:()=>new Element()};
 globalThis.getComputedStyle=node=>({position:node===host?'static':'relative',direction:'ltr',getPropertyValue:name=>({'--rs-track':'12px','--rs-inset':'3px','--rs-edge':'5px','--rs-thumb':'#707070'}[name]||'')});
 globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;this.nodes=new Set();resize.push(this);}observe(n){this.nodes.add(n);}unobserve(n){this.nodes.delete(n);}disconnect(){this.nodes.clear();}};
 globalThis.MutationObserver=class{observe(){}disconnect(){}};
 globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};globalThis.cancelAnimationFrame=n=>frames.delete(n);
 const flush=()=>{const jobs=[...frames.values()];frames.clear();jobs.forEach(fn=>fn());};
 try{
  const ac=new AbortController(),control=mountReservedScrollbar(scroller,{host,signal:ac.signal});flush();
  const thumb=host.children[1];assert.equal(thumb.hidden,false);assert.equal(thumb.style.width,'6px');
  assert.ok(parseFloat(thumb.style.left)>=scroller.rect.left+scroller.offsetWidth-12);
  assert.ok(parseFloat(thumb.style.left)+parseFloat(thumb.style.width)<=scroller.rect.left+scroller.offsetWidth);
  assert.equal(scroller.offsetWidth,200);assert.equal(host.children.length,2);
  scroller.scrollHeight=250;control.refresh();flush();assert.equal(thumb.hidden,true);assert.equal(scroller.dataset.scrollable,'true');assert.equal(scroller.offsetWidth,200);
  scroller.scrollHeight=100;control.refresh();flush();assert.equal(thumb.hidden,false);
  ac.abort();assert.equal(host.children.length,1);assert.equal(host.style.position,'');assert.equal(scroller.classList.contains('rs-scroller'),false);assert.ok(resize.every(r=>r.nodes.size===0));assert.equal(frames.size,0);
 }finally{for(const [name,value]of Object.entries(originals)){if(value===undefined)delete globalThis[name];else globalThis[name]=value;}}
});
