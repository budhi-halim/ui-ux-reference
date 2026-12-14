import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {FAMILIES,familyForFinding} from '../dist/reference/families.js';
import {mountSpecimen,validIntegerQuantity,transferStack} from '../dist/reference/native-components.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const ref=resolve(root,'dist/reference');
const json=async name=>JSON.parse(await readFile(resolve(ref,name),'utf8'));

test('Reference module links and rejects quantities that could corrupt fixture balances',()=>{
 assert.equal(typeof mountSpecimen,'function');
 for(const value of ['',-1,'-1',1.2,'1.2',1000,'text',null,true,Infinity,Number.MAX_SAFE_INTEGER+1])assert.equal(validIntegerQuantity(value,1,697),null,String(value));
 assert.equal(validIntegerQuantity('697',1,697),697);
 assert.equal(validIntegerQuantity(0,0,20),0);
 const state={source:27,destination:76,capacity:24,carried:true};
 assert.deepEqual(transferStack(state,'hotbar'),state);
 assert.deepEqual(transferStack(state,'depot'),{source:0,destination:103,capacity:23,carried:false});
 assert.deepEqual(state,{source:27,destination:76,capacity:24,carried:true});
});

test('Reference preserves every numbered observation and source record with a usable specimen mapping',async()=>{
 const {findings}=await json('catalog.json');
 assert.equal(findings.length,179);
 assert.equal(new Set(findings.map(f=>f.id)).size,179);
 const video=findings.filter(f=>f.id.startsWith('video-'));
 assert.deepEqual(video.map(f=>f.id).sort(),Array.from({length:82},(_,i)=>`video-${String(i+1).padStart(3,'0')}`));
 assert.equal(findings.filter(f=>f.verified==='source').length,97);
 const ids=new Set(FAMILIES.map(f=>f.id));
 for(const finding of findings){
  assert.ok(finding.evidence?.length,`${finding.id}: missing evidence`);
  assert.ok(finding.details?.length,`${finding.id}: missing details`);
  assert.ok(ids.has(finding.specimenId),`${finding.id}: missing canonical specimen destination`);
  assert.ok(ids.has(familyForFinding(finding)),`${finding.id}: orphan specimen mapping`);
 }
 const covered=new Set(FAMILIES.flatMap(f=>f.videos));
 for(let i=1;i<=82;i++)assert.ok(covered.has(i),`Video observation ${i} is not represented by a specimen family`);
 for(const [id,family] of Object.entries({'video-020':'workbench','video-021':'workbench','video-027':'material','video-070':'search'})){
  assert.equal(familyForFinding(findings.find(f=>f.id===id)),family,`${id}: primary catalog destination must demonstrate its defining interaction`);
 }
});

test('Compressed source evidence and retained originals match both indexed integrity records',async()=>{
 const index=await json('evidence/source-index.json');
 assert.ok(index.entries.length >= 544, 'Every source present before deployment compression must be retained');
 const paths=new Set();
 for(const entry of index.entries){
  assert.ok(!paths.has(entry.path),`duplicate source ${entry.path}`);paths.add(entry.path);
  assert.equal(entry.encoding,'gzip',entry.path);
  assert.equal(entry.originalPublicPath,`evidence/source/${entry.path}`,entry.path);
  assert.equal(entry.publicPath,`${entry.originalPublicPath}.gz`,entry.path);
  const compressed=await readFile(resolve(ref,entry.publicPath));
  assert.equal(compressed.length,entry.compressedBytes,`${entry.path}: compressed byte count`);
  assert.equal(createHash('sha256').update(compressed).digest('hex'),entry.compressedSha256,`${entry.path}: compressed digest`);
  assert.equal(compressed.readUInt32LE(4),0,`${entry.path}: gzip timestamp must be deterministic`);
  assert.equal(compressed[3]&8,0,`${entry.path}: gzip must omit the source filename`);
  const data=gunzipSync(compressed);
  assert.equal(data.length,entry.bytes,entry.path);
  assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256,entry.path);
  const original=await readFile(resolve(root,'reference-source',entry.path));
  assert.deepEqual(data,original,`${entry.path}: retained original must be byte-identical`);
  await assert.rejects(access(resolve(ref,entry.originalPublicPath)),{code:'ENOENT'},`${entry.path}: raw duplicate must not remain in deployment`);
 }
 const {findings}=await json('catalog.json');
 for(const finding of findings.filter(f=>f.verified==='source')){
  for(const evidence of finding.evidence){if(evidence.path)assert.ok(paths.has(evidence.path),`${finding.id}: unavailable source ${evidence.path}`);}
 }
});

test('Video frames and audit records retain valid references and honest coverage states',async()=>{
 const frameData=await json('evidence/frame-index.json');
 const frames=Array.isArray(frameData)?frameData:frameData.frames;
 assert.equal(frames.length,25);
 for(const frame of frames){await access(resolve(ref,frame.path));assert.ok(frame.url.startsWith('https://www.youtube.com/'));assert.ok(frame.findingIds?.length);}
 const audit=await json('erp-audit.json');
 assert.ok(audit.length>=65,'Earlier audit records remain available alongside revision findings');
 assert.equal(new Set(audit.map(x=>x.id)).size,audit.length);
 const allowed=new Set(['matched','corrected','adapted','missing','unverified']);
 for(const entry of audit){assert.ok(allowed.has(entry.status));assert.ok(entry.evidence?.length);}
});

test('Reference stays isolated from the ERP while the main route remains wired in both entry documents',async()=>{
 for(const name of ['reference.js','native-components.js','precision-workflows.js','precision-transfer.js','precision-navigation.js']){
  const text=await readFile(resolve(ref,name),'utf8');
  assert.doesNotMatch(text,/import[^;]*suite-store|window\.SuiteStore|dispatchEvent\([^\n]*['"](?:suite|terminal):/i,name);
 }
 const demo=await readFile(resolve(root,'dist/demo/index.html'),'utf8');
 const main=await readFile(resolve(root,'dist/index.html'),'utf8');
 assert.equal(main.replace('<base href="demo/">',''),demo);
 assert.match(demo,/id="view-endfield"/);
 assert.match(demo,/data-src="\.\.\/reference\/\?embed=1"/);
 const ids=[...demo.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(new Set(ids).size,ids.length,'duplicate HTML ids in ERP entry');
});


test('Large hosted evidence transports retain exact original documents',async()=>{
 const manifest=await json('evidence-documents.json');
 for(const entry of manifest.entries){
  const pointer=await json(entry.path);assert.equal(pointer.transport,'gzip');
  const compressed=await readFile(resolve(ref,entry.publicPath));
  assert.equal(compressed.length,entry.compressedBytes);
  assert.equal(createHash('sha256').update(compressed).digest('hex'),entry.compressedSha256);
  const decoded=gunzipSync(compressed),raw=await readFile(resolve(root,'reference-evidence',entry.path));
  assert.deepEqual(decoded,raw);assert.equal(decoded.length,entry.bytes);
  assert.equal(createHash('sha256').update(decoded).digest('hex'),entry.sha256);
  assert.ok(JSON.parse(decoded));
 }
});
