import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import vm from 'node:vm';

const root=path.resolve('dist/reference');
const catalog=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'icons-catalog.json.gz'))));
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');

test('Every recovered icon has verified original pixels and a real vector route',()=>{
 const checked=new Map();let count=0;
 for(const item of catalog.items){
  if(item.status!=='recovered')continue;count++;
  assert.ok(item.original?.file,item.id);
  assert.ok(item.vector?.file||item.vector?.generator,item.id);
  const original=item.original;if(!checked.has(original.file))checked.set(original.file,sha(fs.readFileSync(path.resolve(root,original.file))));
  assert.equal(checked.get(original.file),original.sha256,item.path);
 }
 assert.equal(count,catalog.summary.recovered);
 assert.equal(catalog.items.filter(x=>x.status==='unavailable').length,catalog.summary.unavailable);
});

test('Stored SVG transport hashes and full native Sprite bounds agree',()=>{
 const checked=new Map();
 for(const item of catalog.items){const vector=item.vector;if(!vector?.file)continue;
  let value=checked.get(vector.file);
  if(!value){let bytes=fs.readFileSync(path.resolve(root,vector.file));if(vector.encoding==='gzip')bytes=zlib.gunzipSync(bytes);const text=bytes.toString();value={hash:sha(bytes),text};checked.set(vector.file,value);assert.doesNotMatch(text,/<image\b|<foreignObject\b|data:image\//i,vector.file);}
  assert.equal(value.hash,vector.sha256,item.id);
  const box=value.text.match(/viewBox="([^"]+)"/);assert.ok(box,item.id);const parts=box[1].split(/\s+/).map(Number);
  assert.deepEqual(parts,[0,0,item.w,item.h],item.path);
  if(item.status==='recovered')assert.match(value.text,/preserveAspectRatio="none"/,item.id);
 }
});

test('On-demand contour fitting keeps a closed rectangular glyph within source bounds',()=>{
 const width=32,height=24,pixels=new Uint8ClampedArray(width*height*4);
 for(let y=4;y<20;y++)for(let x=5;x<27;x++){const p=(y*width+x)*4;pixels[p]=pixels[p+1]=pixels[p+2]=pixels[p+3]=255;}
 let result;const scope={self:{postMessage:message=>result=message}};vm.createContext(scope);
 vm.runInContext(fs.readFileSync(path.join(root,'vector-trace-worker.js'),'utf8'),scope);
 scope.self.onmessage({data:{id:1,width,height,pixels:pixels.buffer,colors:4}});
 assert.equal(result.error,undefined);assert.ok(result.svg.includes('<path'));
 assert.doesNotMatch(result.svg,/<image\b|data:image\//i);
 const d=result.svg.match(/<path[^>]+d="([^"]+)"/)[1];assert.ok(d.endsWith('Z'));
 const values=d.match(/-?\d+(?:\.\d+)?/g).map(Number);
 for(let i=0;i<values.length;i+=2){assert.ok(values[i]>=4.4&&values[i]<=27.6,'x control point remains bounded');assert.ok(values[i+1]>=3.4&&values[i+1]<=20.6,'y control point remains bounded');}
});
