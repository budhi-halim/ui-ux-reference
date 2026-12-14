import test from 'node:test';
import assert from 'node:assert/strict';
import {HDRLayer} from '../dist/demo/hdr-renderer.js';

test('configured HDR is not reported as presented when the section contains ordinary CSS only',()=>{
  const priorDocument=globalThis.document;
  globalThis.document={hidden:false};
  try{
    const layer=Object.create(HDRLayer.prototype);
    Object.assign(layer,{config:{toneMapping:{mode:'extended'},colorSpace:'display-p3-linear',format:'rgba16float'},enabled:true,
      forcedColorsQuery:{matches:false},hdrQuery:{matches:true},p3Query:{matches:true},device:{},regions:new Map(),_reducedMotion:()=>false});
    let status=layer.getStatus();
    assert.equal(status.extendedConfirmed,true);
    assert.equal(status.renderedRegions,0);
    assert.equal(status.presentation,'standard-ui');
    const element={isConnected:true};
    const region={element,visible:true,configured:true,submitted:false};layer.regions.set(element,region);
    status=layer.getStatus();assert.equal(status.visibleRegions,1);assert.equal(status.renderedRegions,0);
    region.submitted=true;status=layer.getStatus();assert.equal(status.presentation,'hdr-surfaces');assert.equal(status.renderedRegions,1);
    document.hidden=true;assert.equal(layer.getStatus().presentation,'standard-ui');
    document.hidden=false;region.visible=false;assert.equal(layer.getStatus().renderedRegions,0);
    region.visible=true;element.isConnected=false;assert.equal(layer.getStatus().visibleRegions,0);
    element.isConnected=true;layer.enabled=false;assert.equal(layer.getStatus().mode,'html-css');assert.equal(layer.getStatus().renderedRegions,0);
  }finally{if(priorDocument===undefined)delete globalThis.document;else globalThis.document=priorDocument;}
});
