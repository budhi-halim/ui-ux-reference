import test from 'node:test';
import assert from 'node:assert/strict';
import {checkboxGroupState,updateCheckboxSelection,checkboxMarkup} from '../dist/reference/adapted-checkboxes.js';
import {coreCombination,normalizeSettings,resolveSettings,settingsURL,settingsFromURL} from '../dist/reference/preview-settings.js';
import {fitToggleFont,sourceToggleMarkup} from '../dist/reference/source-toggle.js';
import {HDRLayer} from '../dist/demo/hdr-renderer.js';

test('a partially selected group becomes fully selected and clears without changing locked records',()=>{
  const rows=[{id:'one'},{id:'two'},{id:'locked',disabled:true}],original=['one','locked'];
  assert.deepEqual(checkboxGroupState(rows,original),{checked:false,indeterminate:true,selectedCount:1,availableCount:2});
  const selected=updateCheckboxSelection(rows,original,'all',true);
  assert.deepEqual(selected,['one','two','locked']);
  assert.equal(checkboxGroupState(rows,selected).checked,true);
  const cleared=updateCheckboxSelection(rows,selected,'all',false);
  assert.deepEqual(cleared,['locked']);
  assert.deepEqual(checkboxGroupState(rows,cleared),{checked:false,indeterminate:false,selectedCount:0,availableCount:2});
  assert.deepEqual(original,['one','locked']);
  assert.deepEqual(updateCheckboxSelection(rows,original,'locked',false),original);
  assert.deepEqual(updateCheckboxSelection(rows,original,'unknown',true),original);
});
test('empty and unavailable-only groups never appear checked or mixed',()=>{
  for(const rows of [[],[{id:'locked',disabled:true}]])assert.deepEqual(checkboxGroupState(rows,['locked']),{checked:false,indeterminate:false,selectedCount:0,availableCount:0});
});
test('checkbox style changes round trip without changing any independent preview preference',()=>{
  const first=normalizeSettings({theme:'dark',motion:'reduced',range:'hdr',gamut:'srgb',renderer:'css',checkbox:'endfield'});
  const second=normalizeSettings({...first,checkbox:'center-bloom'});
  assert.deepEqual({...second,checkbox:first.checkbox},first);
  const restored=normalizeSettings(settingsFromURL(settingsURL('https://example.test/reference/#adapted=checkboxes',second)));
  assert.deepEqual(restored,second);
  assert.equal(resolveSettings(second,{hdr:true,p3:true,reduced:false}).range,'sdr');
  assert.equal(resolveSettings(second,{hdr:true,p3:true,reduced:false}).checkbox,'center-bloom');
  assert.equal(normalizeSettings({checkbox:'cushion'}).checkbox,'center-bloom');
});
test('the core cycle covers all eight modes while a merge preserves checkbox and gamut selections',()=>{
  const start=normalizeSettings({checkbox:'center-bloom',gamut:'p3',locale:'en-US'});
  const all=Array.from({length:8},(_,i)=>coreCombination(i));
  assert.equal(new Set(all.map(v=>JSON.stringify(v))).size,8);
  for(const patch of all){const merged=normalizeSettings({...start,...patch});assert.equal(merged.checkbox,'center-bloom');assert.equal(merged.gamut,'p3');assert.equal(merged.locale,'en-US');}
  assert.deepEqual(coreCombination(8),coreCombination(0));assert.deepEqual(coreCombination(-1),coreCombination(7));
});
test('removing glow preserves the configured HDR output and renderer state',()=>{
  const layer=Object.create(HDRLayer.prototype),config={format:'rgba16float',colorSpace:'display-p3',toneMapping:{mode:'extended'}};
  let refreshed=0,reconfigured=0;
  Object.assign(layer,{enabled:true,glowEnabled:true,previewMode:'hdr',gamutMode:'p3',config,refresh(){refreshed++},_reconfigure(){reconfigured++}});
  layer.setGlowEnabled(false);
  assert.equal(layer.glowEnabled,false);assert.equal(layer.enabled,true);assert.equal(layer.previewMode,'hdr');assert.equal(layer.gamutMode,'p3');assert.equal(layer.config,config);
  assert.equal(refreshed,1);assert.equal(reconfigured,0);
  layer.setGlowEnabled(false);assert.equal(refreshed,1);
  layer.setGlowEnabled(true);assert.equal(refreshed,2);assert.equal(reconfigured,0);assert.equal(layer.config,config);
});
test('toggle label fitting uses one shared size and observes source autosize bounds',()=>{
  const widths={Short:20,Long:104,Overflow:400};
  const measure=text=>widths[text];
  assert.equal(fitToggleFont(['Short','Short'],measure),26);
  assert.equal(fitToggleFont(['Short','Long'],measure),19);
  assert.equal(fitToggleFont(['Long','Short'],measure),19);
  assert.equal(fitToggleFont(['Short','Overflow'],measure),18);
});
test('reusable visual markup escapes labels and keeps one native checkbox in either style',()=>{
  for(const style of ['endfield','center-bloom']){
    const result=checkboxMarkup({style,label:'Reserve <stock> & "materials"',name:'reserve',checked:true});
    assert.equal((result.match(/type="checkbox"/g)||[]).length,1);assert.ok(result.includes('Reserve &lt;stock&gt; &amp; &quot;materials&quot;'));assert.ok(result.includes(`data-checkbox-preview="${style}"`));
  }
  const toggle=sourceToggleMarkup({label:'Amount "currency"',values:['IDR','USD'],labels:['Rp','$'],value:'USD'});
  assert.ok(toggle.includes('data-toggle-value="USD"'));assert.ok(toggle.includes('Amount &quot;currency&quot;'));assert.equal((toggle.match(/role="switch"/g)||[]).length,1);assert.ok(toggle.includes('aria-checked="true"'));
});
