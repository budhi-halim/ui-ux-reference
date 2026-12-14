import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceQuantityAdvance} from '../dist/reference/precision-controls.js';
import {quantityCapsuleGeometry,capsulePath} from '../dist/reference/capsule-geometry.js';

test('Unbounded ERP counts preserve individual units and all hold gears above binary64 precision',()=>{
 const large=9007199254740993123456789n;
 assert.equal(sourceQuantityAdvance(large,1,0,0n,null),large+1n);
 assert.equal(sourceQuantityAdvance(large,-1,0,0n,null),large-1n);
 assert.equal(sourceQuantityAdvance(large,1,1,0n,null),9007199254740993123456790n);
 assert.equal(sourceQuantityAdvance(large,-1,3,0n,null),9007199254740993123456780n);
 assert.equal(sourceQuantityAdvance(large,1,4,0n,null),large+100n);
 assert.equal(sourceQuantityAdvance(large,-1,7,0n,null),large-500n);
 assert.equal(sourceQuantityAdvance(large,1,13,0n,null),large+1000n);
 assert.equal(sourceQuantityAdvance(0n,-1,13,0n,null),0n);
 assert.equal(sourceQuantityAdvance(1n,-1,4,0n,null),0n);
});

test('Exact repeat snapping has the same floor/ceil meaning for negative counts and bounded fixtures',()=>{
 for(let n=-57;n<=57;n++)for(const direction of [-1,1])for(const repeat of [0,1,3,4,7,10,13]){
  const numeric=sourceQuantityAdvance(n,direction,repeat,-100,100);
  assert.equal(sourceQuantityAdvance(BigInt(n),direction,repeat,-100n,100n),BigInt(numeric));
 }
 const huge=BigInt(Number.MAX_SAFE_INTEGER)+10n;
 assert.equal(sourceQuantityAdvance(huge,1,13,0n,huge+3n),huge+3n);
 assert.equal(sourceQuantityAdvance(huge,1,13,huge+1n,huge),huge);
});

test('Reconstructed endpoint caps stay concentric through magnification on both ends',()=>{
 for(const variant of ['gear','compact','endpoints','exchange']){
  const g=quantityCapsuleGeometry(variant);
  for(let endpoint=0;endpoint<2;endpoint++)for(const scale of [.25,.8,1,4,8]){
   const endpointCenter=g.width/2+g.endpoints[endpoint];
   const innerRadius=g.radius*.8;
   const gaps=[];
   for(let degrees=-90;degrees<=90;degrees+=15){
    const theta=degrees*Math.PI/180,sign=endpoint===0?-1:1;
    const x=g.centers[endpoint]+sign*g.radius*Math.cos(theta),y=g.centerY+g.radius*Math.sin(theta);
    gaps.push((Math.hypot(x-endpointCenter,y-g.height/2)-innerRadius)*scale);
   }
   assert.ok(Math.max(...gaps)-Math.min(...gaps)<1e-10,`${variant}, endpoint${endpoint}, scale${scale}`);
  }
 }
 assert.throws(()=>capsulePath(5,2,0,3),TypeError);
 assert.throws(()=>capsulePath(0,2,0,0),TypeError);
});
