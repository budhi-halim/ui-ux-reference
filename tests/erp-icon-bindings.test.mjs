import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveVectorAsset,resolveVectorSprite,getVectorIcon} from '../dist/reference/vector-registry.js';

const collection=JSON.parse(fs.readFileSync(new URL('../dist/reference/erp-icons.json',import.meta.url)));
const bound=collection.items.filter(item=>item.source.runtimeBindings.length&&item.vector.runtimeSafe);

test('curated replacements flow through existing shared source aliases without changing sprite layout metadata',()=>{
 assert.ok(bound.length>0);
 for(const item of bound){
  const url=new URL('../dist/reference/'+item.vector.file,import.meta.url).href;
  assert.equal(getVectorIcon(item.source.id).file,item.vector.file);
  for(const file of item.source.runtimeFiles)assert.equal(resolveVectorAsset(file),url,item.id);
  for(const binding of item.source.runtimeBindings){
   const split=binding.lastIndexOf(':');
   const sprite={cab:binding.slice(0,split),object:binding.slice(split+1),file:item.original.file,border:item.source.border,pixelsPerUnit:item.source.ppu,pivot:[.5,.5],color:[.8,.7,.6,.5]};
   const resolved=resolveVectorSprite(sprite);
   assert.equal(resolved.file,url,item.id);
   assert.equal(resolved.vectorEvidence,'erp-icon-evidence.json#'+item.id);
   assert.deepEqual(resolved.border,sprite.border);
   assert.equal(resolved.pixelsPerUnit,sprite.pixelsPerUnit);
   assert.deepEqual(resolved.pivot,sprite.pivot);
   assert.deepEqual(resolved.color,sprite.color);
   assert.equal(sprite.file,item.original.file,'The caller source record remains unchanged');
  }
 }
});

test('unrelated native sprites remain untouched by ERP icon curation',()=>{
 const sprite={cab:'not-a-curated-bundle',object:'1234567890123456789',file:'unrelated-source.png',border:[4,0,4,0]};
 assert.equal(resolveVectorSprite(sprite),sprite);
 assert.equal(resolveVectorAsset(sprite.file),sprite.file);
 assert.equal(resolveVectorSprite(null),null);
});

test('pre-oriented direction exports cannot replace the native source that callers still transform',()=>{
 const variants=collection.items.filter(item=>item.source.variantOf);
 assert.ok(variants.length>0);
 for(const item of variants){
  const base=collection.items.find(candidate=>candidate.id===item.source.variantOf);
  assert.ok(base,item.id);
  assert.equal(item.source.id,base.source.id,'The original source identity is retained');
  assert.equal(item.original.sha256,base.original.sha256,'Source pixels remain unchanged');
  assert.notEqual(item.vector.file,base.vector.file,'The pre-oriented export is a separate standalone asset');
  assert.deepEqual(item.source.runtimeBindings,[]);
  assert.deepEqual(item.source.runtimeFiles,[]);
  assert.equal(item.vector.runtimeSafe,false);
  if(base.vector.runtimeSafe){
   assert.equal(getVectorIcon(base.source.id).file,base.vector.file,'The source lookup must resolve the untransformed base');
   assert.notEqual(getVectorIcon(base.source.id).file,item.vector.file,'Otherwise the native state transform would reflect the icon twice');
  }
 }
});
