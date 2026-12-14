import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {sourceQuantityAdvance,sourceQuantityProfile} from '../dist/reference/precision-controls.js';
import {sourceCurveValue,sourceCurveFrames,sourceSegmentEasing} from '../dist/reference/precision-curves.js';

const reference=new URL('../dist/reference/',import.meta.url);
const readJSON=async name=>{try{const value=JSON.parse(await readFile(new URL(name,reference),'utf8'));return value.transport==='gzip'?JSON.parse(gunzipSync(await readFile(new URL(value.publicPath,reference)))):value;}catch(error){throw new SyntaxError(`${name}: ${error.message}`);}};
const contracts=await readJSON('source-contracts.json');
const curve=(clip,path,attribute)=>{
 const found=contracts.clipContracts[clip]?.curves.find(c=>c.path===path&&c.attribute===attribute);
 assert.ok(found,`${clip}: ${path}/${attribute} must remain available to the runtime`);
 return found;
};
const near=(actual,expected,tolerance=1e-5)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} differs from ${expected}`);

test('Runtime source contracts and every precision evidence document are strict JSON',async()=>{
 const names=(await readdir(reference)).filter(name=>name==='source-contracts.json'||/^precision-.*\.json$/.test(name));
 assert.ok(names.includes('precision-controls-evidence.json'));
 assert.ok(names.includes('precision-transfer-evidence.json'));
 for(const name of names){const data=await readJSON(name);assert.ok(data&&typeof data==='object',name);}
 // Infinite Unity tangents are a deliberate discrete-key signal. Preserving
 // them as strings lets both JSON.parse and sourceCurveValue consume the data.
 const active=curve('commonpopuo_in','Main/Content/ItemScrollList/Container','m_IsActive');
 assert.equal(active.keyframes[0].outSlope,'Infinity');
});

test('NumberSelector follows the source hold gears without an extra long-press delay',()=>{
 // NumberSelector.lua uses an immediate +/-1, then UIConst's three-repeat
 // gears. In fast mode the remainder is preserved, so this is not a jump to
 // the next hundred/five-hundred/thousand boundary.
 let current=7;
 const values=[];
 for(let repeat=0;repeat<=13;repeat++){
  current=sourceQuantityAdvance(current,1,repeat,0,99999);values.push(current);
 }
 assert.deepEqual(values,[8,10,20,30,130,230,330,830,1330,1830,2830,3830,4830,5830]);
 assert.deepEqual(Array.from({length:14},(_,i)=>sourceQuantityProfile(i).interval),[0,500,500,500,500,500,500,500,500,500,500,500,500,250]);
 assert.equal(sourceQuantityProfile(500).interval,250);
 assert.equal(sourceQuantityAdvance(1578,-1,1,0,99999),1570);
 assert.equal(sourceQuantityAdvance(1570,-1,3,0,99999),1560);
 assert.equal(sourceQuantityAdvance(1578,-1,4,0,99999),1478);
 assert.equal(sourceQuantityAdvance(1578,-1,7,0,99999),1078);
 assert.equal(sourceQuantityAdvance(1578,-1,10,0,99999),578);
});

test('Native quantity clamping prevents a repeat from escaping owner bounds',()=>{
 assert.equal(sourceQuantityAdvance(696,1,0,1,697),697);
 assert.equal(sourceQuantityAdvance(696,1,4,1,697),697);
 assert.equal(sourceQuantityAdvance(697,1,13,1,697),697);
 assert.equal(sourceQuantityAdvance(2,-1,0,1,697),1);
 assert.equal(sourceQuantityAdvance(2,-1,9,1,697),1);
 assert.equal(sourceQuantityAdvance(1,-1,13,1,697),1);
 assert.equal(sourceQuantityAdvance(5,1,13,5,5),5);
 for(const value of [NaN,Infinity,-Infinity,3.5,Number.MAX_SAFE_INTEGER+1,'5']){
  assert.equal(sourceQuantityAdvance(value,1,0,1,697),value);
 }
 assert.equal(sourceQuantityAdvance(5,0,0,1,697),5);
 assert.equal(sourceQuantityAdvance(5,1,0,697,1),5);
 assert.equal(sourceQuantityAdvance(5,1,0,1,Infinity),5);
});

test('ShopDetail weighted width and content position evaluate their authored time handles',()=>{
 const width=curve('shopdetail_in','Main/Bg/BgWhite','m_SizeDelta.x');
 const [a,b]=width.keyframes;
 assert.equal(sourceCurveValue(width,-1),40);
 assert.equal(sourceCurveValue(width,1),1754);
 // At Bezier parameter 1/2, zero-slope value handles put the value exactly
 // halfway. The weighted time handles put that point at 3/4 elapsed time,
 // rather than at 1/2 elapsed time as an unweighted smoothstep would.
 const middleTime=a.time+(b.time-a.time)*(.375*a.outWeight+.375*(1-b.inWeight)+.125);
 near(sourceCurveValue(width,middleTime),897);
 assert.ok(sourceCurveValue(width,(a.time+b.time)/2)<897);
 const position=curve('shopdetail_in','Main/CenterNode','m_AnchoredPosition.x');
 assert.equal(sourceCurveValue(position,0),10);
 const [p,q]=position.keyframes.slice(-2);
 const positionMiddle=p.time+(q.time-p.time)*(.375*p.outWeight+.375*(1-q.inWeight)+.125);
 near(sourceCurveValue(position,positionMiddle),5);
 assert.equal(sourceCurveValue(position,1),0);
 const converted=sourceCurveFrames(position,'--position');
 near(converted.options.duration,q.time*1000);
 assert.equal(converted.frames[0]['--position'],10);
 assert.equal(converted.frames.at(-1)['--position'],0);
 assert.equal(converted.frames.at(-1).offset,1);
});

test('Source activation keys remain discrete at exact boundaries after strict JSON serialization',()=>{
 const active=curve('commonpopuo_in','Main/Content/ItemScrollList/Container','m_IsActive');
 const transition=active.keyframes.find(k=>k.value===1);
 assert.ok(transition);
 assert.equal(sourceCurveValue(active,transition.time-1e-9),0);
 assert.equal(sourceCurveValue(active,transition.time),1);
 assert.equal(sourceCurveValue(active,transition.time+1e-9),1);
 assert.equal(sourceSegmentEasing(active.keyframes[0],active.keyframes[1]),'steps(1,end)');
 const converted=sourceCurveFrames(active,'visibility',v=>v?'visible':'hidden');
 assert.equal(converted.frames[0].visibility,'hidden');
 assert.equal(converted.frames.find(f=>f.visibility==='visible').offset,transition.time/active.keyframes.at(-1).time);
});

test('Delayed opacity starts at its authored key time and clamps outside its range',()=>{
 const opacity=curve('shopdetail_in','Main/CenterNode','m_Alpha');
 const [first,last]=opacity.keyframes;
 assert.equal(sourceCurveValue(opacity,0),0);
 assert.equal(sourceCurveValue(opacity,first.time),0);
 near(sourceCurveValue(opacity,(first.time+last.time)/2),.5,1e-8);
 assert.equal(sourceCurveValue(opacity,last.time),1);
 assert.equal(sourceCurveValue(opacity,10),1);
 const converted=sourceCurveFrames(opacity,'opacity');
 near(converted.options.delay,first.time*1000);
 near(converted.options.duration,(last.time-first.time)*1000);
});
