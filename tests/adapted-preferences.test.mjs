import test from 'node:test';
import assert from 'node:assert/strict';
import {SETTING_OPTIONS,DEFAULT_SETTINGS,normalizeSettings,resolveSettings,settingsURL,settingsFromURL} from '../dist/reference/preview-settings.js';
import {parseMoney,formatMoney,roundDivide,durationMinutes,paginate} from '../dist/reference/adapted-components.js';
import {ADAPTED_FAMILIES} from '../dist/reference/adapted-families.js';

test('independent theme, motion, HDR, gamut and renderer requests resolve across system capabilities',()=>{
 let combinations=0;
 for(const theme of SETTING_OPTIONS.theme)for(const motion of SETTING_OPTIONS.motion)for(const range of SETTING_OPTIONS.range)for(const gamut of SETTING_OPTIONS.gamut)for(const renderer of SETTING_OPTIONS.renderer)for(let bits=0;bits<32;bits++){
  const c={dark:!!(bits&1),reduced:!!(bits&2),hdr:!!(bits&4),p3:!!(bits&8),forcedColors:!!(bits&16)},p={theme,motion,range,gamut,renderer},r=resolveSettings(p,c);
  assert.equal(r.theme,theme==='system'?(c.dark?'dark':'light'):theme);
  assert.equal(r.motion,motion==='system'?(c.reduced?'reduced':'normal'):motion);
  assert.equal(r.range,range!=='sdr'&&c.hdr&&renderer!=='css'&&!c.forcedColors?'hdr-requested':'sdr');
  assert.equal(r.gamut,gamut!=='srgb'&&c.p3&&!c.forcedColors?'p3':'srgb');
  if(c.forcedColors)assert.equal(r.contrast,'forced');combinations++;
 }
 assert.equal(combinations,5184);
});
test('explicit normal motion wins over OS reduce; auto and explicit reduced remain independent',()=>{
 assert.equal(resolveSettings({motion:'normal'},{reduced:true}).motion,'normal');
 assert.equal(resolveSettings({motion:'system'},{reduced:true}).motion,'reduced');
 assert.equal(resolveSettings({motion:'reduced'},{reduced:false}).motion,'reduced');
});
test('every preference round-trips in a share link without an embedded viewer flag',()=>{
 const p={...DEFAULT_SETTINGS,...Object.fromEntries(Object.entries(SETTING_OPTIONS).map(([key,values])=>[key,values.at(-1)]))};
 const link=settingsURL('https://example.test/reference/?embed=1#adapted=price',p);
 assert.deepEqual(normalizeSettings(settingsFromURL(link)),p);assert.equal(new URL(link).searchParams.has('embed'),false);assert.equal(new URL(link).hash,'#adapted=price');
 assert.deepEqual(normalizeSettings({theme:'invented',motion:null}),DEFAULT_SETTINGS);
});
test('money parsing preserves integer minor units and rejects malformed local formatting',()=>{
 assert.equal(parseMoney('Rp 12.345.678',{currency:'IDR',locale:'id-ID'}).minor,12345678n);
 assert.equal(parseMoney('$ 12,345.67',{currency:'USD',locale:'en-US'}).minor,1234567n);
 assert.equal(parseMoney('12.345,67',{currency:'USD',locale:'id-ID'}).minor,1234567n);
 for(const value of ['','-1','1e6','12,34.00','1.2.3','Infinity','NaN'])assert.equal(parseMoney(value,{currency:'USD',locale:'en-US'}).ok,false,value);
 assert.equal(parseMoney('1,25',{currency:'IDR',locale:'id-ID'}).value,'1.25');
 assert.equal(parseMoney('1,25',{currency:'IDR',locale:'id-ID'}).minor,undefined);
 const huge=12345678901234567890123456789012n;
 assert.equal(parseMoney(formatMoney(huge,{currency:'USD',locale:'en-US',symbol:false}),{currency:'USD',locale:'en-US'}).minor,huge);
 assert.equal(roundDivide(150n,100n),2n);assert.equal(roundDivide(149n,100n),1n);
});
test('overnight shifts and pagination preserve domain boundaries',()=>{
 assert.equal(durationMinutes('08:00','16:00'),480);assert.equal(durationMinutes('22:00','06:00',true),480);
 assert.equal(durationMinutes('22:00','06:00'),null);assert.equal(durationMinutes('08:00','08:00',true),1440);assert.equal(durationMinutes('24:00','06:00',true),null);
 const data=Array.from({length:23},(_,i)=>i);assert.deepEqual(paginate(data,99,10),{items:[20,21,22],page:3,pages:3,total:23});
 assert.equal(paginate([],1,5).pages,1);
});
test('adapted families have explicit native analogs and unique entry points',()=>{
 assert.equal(new Set(ADAPTED_FAMILIES.map(f=>f.id)).size,ADAPTED_FAMILIES.length);
 assert.ok(ADAPTED_FAMILIES.some(f=>f.id==='checkboxes')); assert.ok(ADAPTED_FAMILIES.every(f=>f.basis==='ERP adaptation'&&f.analog&&f.states.length>=3));
});
