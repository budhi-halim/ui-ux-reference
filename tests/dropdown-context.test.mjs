import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveDropdownStyle,dropdownContextFor,dropdownStyleFor} from '../dist/reference/dropdown-context.js';
import {DEFAULT_SETTINGS,normalizeSettings,readSavedPreviewSettings,settingsFromURL} from '../dist/reference/preview-settings.js';

// A small element tree exercises real ancestor and neighbour changes. It does
// not preprogram the answers returned by closest() or querySelectorAll().
class ElementFixture {
  constructor(tag,attributes={},children=[]){
    this.tagName=tag.toUpperCase();this.attributes={...attributes};this.children=[];this.parentElement=null;
    this.dataset=Object.fromEntries(Object.entries(attributes).filter(([name])=>name.startsWith('data-')).map(([name,value])=>[name.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase()),value]));
    this.append(...children);
  }
  append(...children){
    for(const child of children){
      if(child.parentElement)child.parentElement.children.splice(child.parentElement.children.indexOf(child),1);
      child.parentElement=this;this.children.push(child);
    }
    return this;
  }
  matches(selector){
    return selector.split(',').some(part=>{
      const exclusions=[...part.matchAll(/:not\(([^)]+)\)/g)];
      if(exclusions.some(([,excluded])=>this.matches(excluded)))return false;
      const base=part.replace(/:not\([^)]+\)/g,'').trim(),tag=base.match(/^([\w-]+)/)?.[1];
      if(tag&&tag.toUpperCase()!==this.tagName)return false;
      const classes=String(this.attributes.class||'').split(/\s+/);
      if([...base.matchAll(/\.([\w-]+)/g)].some(([,name])=>!classes.includes(name)))return false;
      for(const [,name,value] of base.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)){
        if(!(name in this.attributes)||value!==undefined&&this.attributes[name]!==value)return false;
      }
      return true;
    });
  }
  closest(selector){
    for(let node=this;node;node=node.parentElement)if(node.matches(selector))return node;
    return null;
  }
  querySelectorAll(selector){
    return this.children.flatMap(child=>[...(child.matches(selector)?[child]:[]),...child.querySelectorAll(selector)]);
  }
}
const element=(tag,attributes={},...children)=>new ElementFixture(tag,attributes,children);
const stored=(entries={})=>({getItem:key=>entries[key]??null});
const preferenceKey=version=>`endfield.reference.preferences.v${version}`;

test('contextual dropdowns follow the local field shape and explicit comparison choices win',()=>{
  for(const context of ['form','standalone','capsule']){
    assert.equal(resolveDropdownStyle({context}),context==='form'?'approved':'native');
    assert.equal(resolveDropdownStyle({context,preference:'approved'}),'approved');
    assert.equal(resolveDropdownStyle({context,preference:'native'}),'native');
  }
  assert.equal(resolveDropdownStyle(),'native');
});

test('editable text, quantity, date and notes neighbours select the sharp ERP dropdown',()=>{
  for(const field of [element('input'),element('input',{type:'text'}),element('input',{type:'number'}),element('input',{type:'date'}),element('textarea')]){
    const select=element('select');
    element('form',{},element('label',{},select),element('label',{},field));
    assert.equal(dropdownContextFor(select),'form');
    assert.equal(dropdownStyleFor(select),'approved');
  }
  const select=element('select');
  element('section',{class:'a-card'},element('label',{},select),element('input',{type:'search'}));
  assert.equal(dropdownStyleFor(select),'approved');
});

test('capsules, choices and hidden fields do not turn a standalone dropdown into a form control',()=>{
  const select=element('select');
  element('section',{class:'a-card'},select,
    ...['hidden','checkbox','radio','range','file'].map(type=>element('input',{type})),
    element('div',{class:'a-source-control-scene'},element('input',{type:'number'})),
    element('button',{'data-source-toggle':''},element('input',{type:'text'})),
    element('div',{hidden:''},element('textarea')));
  assert.equal(dropdownContextFor(select),'standalone');
  assert.equal(dropdownStyleFor(select),'native');
});

test('the nearest declared context separates forms from nearby standalone and capsule controls',()=>{
  for(const context of ['standalone','capsule']){
    const select=element('select');
    element('form',{'data-dropdown-context':'form'},element('input',{type:'text'}),element('div',{'data-dropdown-context':context},select));
    assert.equal(dropdownContextFor(select),context);
    assert.equal(dropdownStyleFor(select),'native');
    assert.equal(dropdownStyleFor(select,'approved'),'approved');
  }
  const select=element('select');
  element('section',{'data-dropdown-context':'capsule'},element('div',{'data-dropdown-context':'form'},select));
  assert.equal(dropdownContextFor(select),'form');
  assert.equal(dropdownStyleFor(select,'native'),'native');
});

test('a native portal keeps the hidden select context stable through enhancement, open and close',()=>{
  const select=element('select'),label=element('label',{},select);
  const row=element('div',{},label,element('label',{},element('input',{type:'number'})));
  const page=element('main',{},row),trigger=element('button');
  assert.equal(dropdownStyleFor(select),'approved','before enhancement');
  const wrapper=element('span',{class:'ef-select'},select,trigger);label.append(wrapper);
  Object.assign(select.attributes,{class:'ef-select-source','aria-hidden':'true',tabindex:'-1'});
  assert.equal(dropdownStyleFor(select),'approved','after original select is wrapped');
  const portal=element('div',{class:'ef-select-native-owner'},element('div',{class:'ef-select-floating-face'},trigger));page.append(portal);
  select.value='kg';
  assert.equal(dropdownStyleFor(select),'approved','after only the live face is portaled');
  assert.equal(dropdownStyleFor(select,'native'),'native','comparison override while open');
  wrapper.append(trigger);select.value='packs';
  assert.equal(dropdownStyleFor(select),'approved','after the face returns and value changes');
});

test('unlabelled rows remain stable when enhancement inserts a select wrapper',()=>{
  const select=element('select'),row=element('div',{},select,element('input',{type:'text'}));
  assert.equal(dropdownStyleFor(select),'approved');
  row.append(element('span',{class:'ef-select'},select));
  assert.equal(dropdownStyleFor(select),'approved');
  const standalone=element('select'),capsuleRow=element('div',{},standalone,element('input',{type:'range'}));
  capsuleRow.append(element('span',{class:'ef-select'},standalone));
  assert.equal(dropdownStyleFor(standalone),'native');
});

const legacyPreferences={theme:'dark',motion:'reduced',range:'sdr',gamut:'srgb',renderer:'css',contrast:'high',transparency:'reduced',density:'touch',text:'200',texture:'off',glow:'off',focus:'always',locale:'en-US',currency:'USD',accent:'pink',checkbox:'endfield',dropdown:'native',popupDirection:'up',shadow:'off'};
for(const version of [3,2])test(`v${version} migration enables contextual dropdowns and preserves unrelated preferences`,()=>{
  const saved=readSavedPreviewSettings(stored({[preferenceKey(version)]:JSON.stringify(legacyPreferences)}));
  assert.deepEqual(normalizeSettings(saved),{...DEFAULT_SETTINGS,...legacyPreferences,dropdown:'context'});
});

test('a current v4 choice is preserved; valid v3 preferences take precedence over v2',()=>{
  const v4={...legacyPreferences,dropdown:'approved',theme:'light'},v3={...legacyPreferences,theme:'dark'},v2={theme:'light',dropdown:'approved'};
  assert.deepEqual(readSavedPreviewSettings(stored({[preferenceKey(4)]:JSON.stringify(v4),[preferenceKey(3)]:JSON.stringify(v3)})),v4);
  assert.deepEqual(normalizeSettings(readSavedPreviewSettings(stored({[preferenceKey(3)]:JSON.stringify(v3),[preferenceKey(2)]:JSON.stringify(v2)}))),{...DEFAULT_SETTINGS,...v3,dropdown:'context'});
});

test('invalid current entries recover the latest valid older preferences',()=>{
  for(const corrupt of ['{broken','null','[]','"dark"','true','12']){
    const storage=stored({[preferenceKey(4)]:corrupt,[preferenceKey(3)]:JSON.stringify(legacyPreferences)});
    assert.deepEqual(normalizeSettings(readSavedPreviewSettings(storage)),{...DEFAULT_SETTINGS,...legacyPreferences,dropdown:'context'},corrupt);
  }
  const storage=stored({[preferenceKey(4)]:'null',[preferenceKey(3)]:'{broken',[preferenceKey(2)]:JSON.stringify(legacyPreferences)});
  assert.deepEqual(normalizeSettings(readSavedPreviewSettings(storage)),{...DEFAULT_SETTINGS,...legacyPreferences,dropdown:'context'});
});

test('old preferences without a checkbox choice inherit Center Bloom without losing theme or motion',()=>{
  const saved=readSavedPreviewSettings(stored({[preferenceKey(2)]:JSON.stringify({theme:'dark',motion:'reduced',dropdown:'approved'})}));
  const effective=normalizeSettings(saved);
  assert.equal(effective.checkbox,'center-bloom');assert.equal(effective.dropdown,'context');
  assert.equal(effective.theme,'dark');assert.equal(effective.motion,'reduced');
});

test('unavailable storage falls back safely and a damaged version does not block lower versions',()=>{
  for(const storage of [undefined,stored(),{getItem(){throw new Error('Storage denied');}}]){
    assert.deepEqual(normalizeSettings(readSavedPreviewSettings(storage)),DEFAULT_SETTINGS);
  }
  const storage={getItem(key){if(key===preferenceKey(4))throw new Error('Unreadable current entry');return key===preferenceKey(3)?JSON.stringify(legacyPreferences):null;}};
  assert.equal(readSavedPreviewSettings(storage).theme,'dark');
  assert.equal(readSavedPreviewSettings(storage).dropdown,'context');
});

test('a shared comparison link overrides migrated dropdown policy without clearing other preferences',()=>{
  const saved=readSavedPreviewSettings(stored({[preferenceKey(3)]:JSON.stringify(legacyPreferences)}));
  const effective=normalizeSettings({...saved,...settingsFromURL('https://example.test/reference/?p_dropdown=approved')});
  assert.equal(effective.dropdown,'approved');assert.equal(effective.theme,'dark');assert.equal(effective.motion,'reduced');
});
