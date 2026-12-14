import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdaptedSourceOwner,normalizeStageIndex,sourcePagerProgress} from '../dist/reference/adapted-source-reuse.js';
import {levelPager} from '../dist/reference/adapted-level-source.js';

test('the adapted owner holds delayed source frames and releases completed fills, events and timers',async()=>{
  const owner=createAdaptedSourceOwner(),target=new EventTarget(),calls=[];
  let canceled=0,handled=0,cleaned=0,timed=0;
  const node={animate(frames,options){calls.push({frames,options});return{finished:Promise.resolve(),cancel(){canceled++}}}};
  const frames=[{opacity:0},{opacity:1}];
  owner.ctx.animate(node,frames,{delay:200,duration:100});
  owner.ctx.animate(node,frames,{fill:'forwards',duration:100});
  assert.equal(calls[0].options.fill,'both');assert.equal(calls[1].options.fill,'forwards');
  owner.ctx.on(target,'change',()=>handled++);target.dispatchEvent(new Event('change'));assert.equal(handled,1);
  owner.ctx.own(()=>cleaned++);owner.ctx.later(()=>timed++,0);
  await Promise.resolve(); // finished, fill-both animations still need ownership
  owner.dispose();owner.dispose();target.dispatchEvent(new Event('change'));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(canceled,2);assert.equal(cleaned,1);assert.equal(handled,1);assert.equal(timed,0);
  assert.equal(owner.ctx.animate(node,frames,{}),null);
});

test('stage indices stay bounded and preserve the prior state for invalid updates',()=>{
  assert.equal(normalizeStageIndex(-8,5,2),0);assert.equal(normalizeStageIndex(8,5,2),4);
  assert.equal(normalizeStageIndex(2.9,5,0),2);assert.equal(normalizeStageIndex('3',5,0),3);
  for(const invalid of [NaN,Infinity,-Infinity,undefined,null,true,{},'',' ','missing'])assert.equal(normalizeStageIndex(invalid,5,2),2);
  assert.equal(normalizeStageIndex(NaN,5,NaN),0);
  assert.equal(normalizeStageIndex(3,0,2),null);assert.equal(normalizeStageIndex(3,-1,2),null);
});

test('source pager easing is monotonic, reaches exact endpoints and eases toward the inspected stage',()=>{
  const duration=levelPager.pagerSnapDuration*1000;
  assert.equal(sourcePagerProgress(-1),0);assert.equal(sourcePagerProgress(NaN),0);
  assert.equal(sourcePagerProgress(0),0);assert.equal(sourcePagerProgress(duration),1);assert.equal(sourcePagerProgress(duration*2),1);
  let prior=0;
  for(let i=1;i<=100;i++){const progress=sourcePagerProgress(duration*i/100);assert.ok(progress>=prior&&progress<=1);prior=progress;}
  assert.ok(sourcePagerProgress(duration/2)>.5);
  const early=sourcePagerProgress(duration*.1)-sourcePagerProgress(0),late=sourcePagerProgress(duration)-sourcePagerProgress(duration*.9);
  assert.ok(early>late);
});
