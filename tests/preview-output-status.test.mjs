import test from 'node:test';
import assert from 'node:assert/strict';
import {previewOutputSummary} from '../dist/reference/preview-settings.js';
import {HDRLayer} from '../dist/demo/hdr-renderer.js';

test('compact output distinguishes pending initialization from explicit CSS and unavailable graphics',()=>{
 assert.equal(previewOutputSummary(null),'Checking graphics output…');
 assert.equal(previewOutputSummary(null,{renderer:'css'}),'HTML / CSS');
 assert.equal(previewOutputSummary(null,{hdrContext:false}),'HTML / CSS');
 assert.equal(previewOutputSummary({mode:'html-css',presentation:'standard-ui',renderedRegions:0,reason:'No WebGPU adapter'}),'HTML / CSS');
 // Range requests and an accepted configuration cannot override CSS selection.
 const stale={mode:'hdr-webgpu',presentation:'hdr-surfaces',renderedRegions:1};
 assert.equal(previewOutputSummary(stale,{renderer:'css'}),'HTML / CSS');
 assert.equal(previewOutputSummary(stale,{hdrContext:false}),'HTML / CSS');
});

test('compact output follows actual HDRLayer configuration, submission, visibility and disabling',()=>{
 const previousDocument=globalThis.document;globalThis.document={hidden:false};
 try{
  const layer=Object.create(HDRLayer.prototype);
  Object.assign(layer,{config:null,enabled:true,device:null,regions:new Map(),forcedColorsQuery:{matches:false},hdrQuery:{matches:true},p3Query:{matches:true},_reducedMotion:()=>false});
  assert.equal(previewOutputSummary(layer.getStatus()),'HTML / CSS');
  layer.device={};layer.config={toneMapping:{mode:'extended'},colorSpace:'display-p3-linear',format:'rgba16float'};
  assert.equal(previewOutputSummary(layer.getStatus()),'HDR ready · HTML/CSS visible');
  const element={isConnected:true},region={element,visible:true,configured:true,submitted:false};layer.regions.set(element,region);
  assert.equal(previewOutputSummary(layer.getStatus()),'HDR ready · HTML/CSS visible');
  region.submitted=true;assert.equal(previewOutputSummary(layer.getStatus()),'HDR canvas active');
  layer.config.toneMapping.mode='standard';assert.equal(previewOutputSummary(layer.getStatus()),'SDR canvas active');
  region.visible=false;assert.equal(previewOutputSummary(layer.getStatus()),'SDR ready · HTML/CSS visible');
  region.visible=true;document.hidden=true;assert.equal(previewOutputSummary(layer.getStatus()),'SDR ready · HTML/CSS visible');
  document.hidden=false;layer.enabled=false;assert.equal(previewOutputSummary(layer.getStatus()),'HTML / CSS');
  layer.enabled=true;layer.forcedColorsQuery.matches=true;assert.equal(previewOutputSummary(layer.getStatus()),'HTML / CSS');
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('a canvas-active claim requires agreeing mode, presentation and a submitted visible region',()=>{
 for(const mode of ['hdr-webgpu','sdr-webgpu']){
  for(const presentation of ['standard-ui',undefined])assert.ok(!previewOutputSummary({mode,presentation,renderedRegions:1}).includes('canvas'));
  for(const renderedRegions of [0,undefined])assert.ok(!previewOutputSummary({mode,presentation:mode==='hdr-webgpu'?'hdr-surfaces':'sdr-surfaces',renderedRegions}).includes('canvas'));
 }
 assert.ok(!previewOutputSummary({mode:'hdr-webgpu',presentation:'sdr-surfaces',renderedRegions:1}).includes('canvas'));
 assert.equal(previewOutputSummary({mode:'html-css',presentation:'hdr-surfaces',renderedRegions:1}),'HTML / CSS');
});
