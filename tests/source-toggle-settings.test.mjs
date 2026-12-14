import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceToggleMarkup,mountSourceToggle,toggleLayout} from '../dist/reference/source-toggle.js';
import {DEFAULT_SETTINGS,normalizePreviewContext,previewSettingApplies,normalizeSettings,settingsURL,settingsFromURL} from '../dist/reference/preview-settings.js';

const proportional=(text,size)=>text.length*size/2;
test('long labels cannot be intersected by the opposite settled capsule, including labels longer than source minimum-font box',()=>{
  for(const pair of [['On','Off'],['Light','Dark'],['Normal','Reduced'],['Endfield','Bloom'],['A long localized preference','另一個比較長的選項']]){
    const layout=toggleLayout(pair,proportional),center=layout.selectedWidth/2-4;
    assert.ok(layout.fontSize>=18&&layout.fontSize<=26);
    assert.ok(center+layout.travel-layout.textWidth/2>=center+layout.selectedWidth/2);
    assert.ok(center+layout.textWidth/2<=center+layout.travel-layout.selectedWidth/2);
    assert.ok(layout.labelWidth>=layout.textWidth);
  }
  const native=toggleLayout(['On','Off'],proportional);
  assert.equal(native.width,183);assert.equal(native.travel,79);
});

class FakeSwitch extends EventTarget{
  constructor(){super();this.dataset={toggleValue:'light',toggleCheckedValue:'dark'};this.disabled=false;this.props=new Map();this.style={setProperty:(k,v)=>this.props.set(k,v)};this.attributes=new Map();this.options=['light','dark'].map(v=>({dataset:{sourceValue:v,sourceLabel:v},textContent:v}));}
  querySelectorAll(){return this.options;}
  setAttribute(k,v){this.attributes.set(k,String(v));}
  getAttribute(k){return this.attributes.get(k)??null;}
}
function withDOM(fn){
 const old={document:globalThis.document,getComputedStyle:globalThis.getComputedStyle,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,ResizeObserver:globalThis.ResizeObserver};
 let next=0;const frames=new Map();
 globalThis.document={createElement:()=>({getContext:()=>({font:'',measureText:text=>({width:text.length*10})})}),fonts:{ready:Promise.resolve()}};
 globalThis.getComputedStyle=()=>({fontWeight:'400',fontFamily:'Test'});globalThis.requestAnimationFrame=fn=>{frames.set(++next,fn);return next};globalThis.cancelAnimationFrame=id=>frames.delete(id);globalThis.ResizeObserver=undefined;
 try{return fn({frames});}finally{for(const[k,v]of Object.entries(old))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
}
test('one whole-control activation reverses either state; disabling and disposal prevent further changes',()=>withDOM(()=>{
 const host=new FakeSwitch(),changes=[],controller=mountSourceToggle(host,{onChange:value=>changes.push(value)});
 assert.equal(controller.getValue(),'light');assert.equal(host.getAttribute('aria-checked'),'false');
 // A native button click is the same activation event for pointer, Enter and Space.
 host.dispatchEvent(new Event('click'));assert.equal(controller.getValue(),'dark');assert.equal(host.getAttribute('aria-checked'),'true');
 host.dispatchEvent(new Event('click'));assert.equal(controller.getValue(),'light');
 host.disabled=true;host.dispatchEvent(new Event('click'));assert.equal(controller.getValue(),'light');
 host.disabled=false;controller.setValue('dark');assert.deepEqual(changes,['dark','light']);
 controller.dispose();host.dispatchEvent(new Event('click'));assert.equal(controller.getValue(),'dark');assert.deepEqual(changes,['dark','light']);
}));
test('direction keys keep one focus target and select deterministically without duplicating native Space/Enter activation',()=>withDOM(()=>{
 const host=new FakeSwitch(),changes=[],controller=mountSourceToggle(host,{onChange:value=>changes.push(value)});
 const key=(name)=>{const event=new Event('keydown',{cancelable:true});Object.defineProperty(event,'key',{value:name});host.dispatchEvent(event);return event.defaultPrevented;};
 assert.equal(key('ArrowRight'),true);assert.equal(controller.getValue(),'dark');
 assert.equal(key('Home'),true);assert.equal(controller.getValue(),'light');
 assert.equal(key(' '),false);assert.equal(key('Enter'),false);assert.deepEqual(changes,['dark','light']);
 controller.dispose();
}));
test('owner cancellation disposes a switch before its pending entry frame and prevents retained listeners from changing state',()=>withDOM(({frames})=>{
 const owner=new AbortController(),host=new FakeSwitch(),changes=[];
 const controller=mountSourceToggle(host,{signal:owner.signal,onChange:value=>changes.push(value)});
 assert.equal(frames.size,1);
 owner.abort();
 assert.equal(frames.size,0);
 host.dispatchEvent(new Event('click'));
 controller.setValue('dark',{notify:true});
 assert.equal(controller.getValue(),'light');assert.deepEqual(changes,[]);
 controller.dispose();
}));
test('source switch markup has one native activation target and stable accessible label',()=>{
 const markup=sourceToggleMarkup({label:'Appearance',values:['light','dark'],labels:['Light','Dark'],value:'dark'});
 assert.equal((markup.match(/<button\b/g)||[]).length,1);
 assert.equal((markup.match(/role="switch"/g)||[]).length,1);
 assert.ok(markup.includes('aria-checked="true"'));assert.ok(markup.includes('aria-label="Appearance"'));
 assert.equal((markup.match(/data-source-value=/g)||[]).length,2);
});
test('irrelevant checkbox, dropdown, shadow and HDR controls are gated by active specimen context without resetting preferences',()=>{
 const none=normalizePreviewContext(),form=normalizePreviewContext({checkboxes:true,shadow:true}),picker=normalizePreviewContext({dropdown:true,shadow:true}),display=normalizePreviewContext({hdr:true});
 for(const key of ['checkbox','dropdown','popupDirection','shadow','range','gamut','renderer','glow'])assert.equal(previewSettingApplies(key,none),false,key);
 for(const key of ['theme','motion','contrast','text'])assert.equal(previewSettingApplies(key,none),true,key);
 assert.equal(previewSettingApplies('checkbox',form),true);assert.equal(previewSettingApplies('dropdown',form),false);
 assert.equal(previewSettingApplies('checkbox',picker),false);assert.equal(previewSettingApplies('dropdown',picker),true);assert.equal(previewSettingApplies('popupDirection',picker),true);
 assert.equal(previewSettingApplies('range',display),true);assert.equal(previewSettingApplies('shadow',display),false);
 const prefs=normalizeSettings({checkbox:'endfield',dropdown:'approved',popupDirection:'up',shadow:'off',range:'hdr'});
 assert.deepEqual(normalizeSettings(settingsFromURL(settingsURL('https://example.test/reference/',prefs))),prefs);
 assert.equal(DEFAULT_SETTINGS.checkbox,'center-bloom');assert.equal(DEFAULT_SETTINGS.dropdown,'context');assert.equal(DEFAULT_SETTINGS.popupDirection,'auto');
});
test('source-only menus expose direction without an ineffective style switch and preserve legacy dropdown context',()=>{
 const sourceOnly=normalizePreviewContext({dropdown:false,popupDirection:true});
 assert.equal(previewSettingApplies('dropdown',sourceOnly),false);
 assert.equal(previewSettingApplies('popupDirection',sourceOnly),true);
 const legacy=normalizePreviewContext({dropdown:true});
 assert.equal(previewSettingApplies('dropdown',legacy),true);
 assert.equal(previewSettingApplies('popupDirection',legacy),true);
 const fixedPlacement=normalizePreviewContext({dropdown:true,popupDirection:false});
 assert.equal(previewSettingApplies('dropdown',fixedPlacement),true);
 assert.equal(previewSettingApplies('popupDirection',fixedPlacement),false);
 assert.deepEqual(normalizePreviewContext(sourceOnly),sourceOnly);
 assert.equal(normalizePreviewContext({dropdown:false}).popupDirection,false);
});
