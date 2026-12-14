import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_SEARCH_THRESHOLD,validSearchThreshold,normalizeSearchThreshold,resolveDropdownSearch,dropdownSearchPolicy,selectableOptionCount,visibleDropdownOptions,searchPresentation,nextInitialMatch} from '../dist/reference/dropdown-search-policy.js';
import {DEFAULT_SETTINGS,normalizeSettings,settingsURL,settingsFromURL,previewSettingApplies} from '../dist/reference/preview-settings.js';
const option=(label,props={})=>({label,value:label,hidden:false,disabled:false,...props,closest:()=>props.group||null});
const select=(count,props={})=>({options:Array.from({length:count},(_,i)=>option('Option '+i)),dataset:{},multiple:false,...props});

test('automatic search uses the inclusive freely configurable threshold',()=>{
 for(const threshold of [1,3,8,20,501]){
  assert.equal(resolveDropdownSearch({threshold,count:threshold-1}).searchable,false);
  assert.equal(resolveDropdownSearch({threshold,count:threshold}).searchable,true);
  assert.equal(resolveDropdownSearch({threshold,count:threshold+1}).searchable,true);
 }
 assert.equal(resolveDropdownSearch({count:8}).threshold,DEFAULT_SEARCH_THRESHOLD);
});
test('fixed Always/Never are independent of option count and threshold',()=>{
 for(const count of [0,1,8,1000]){
  assert.equal(resolveDropdownSearch({mode:'always',count,threshold:500}).searchable,true);
  assert.equal(resolveDropdownSearch({mode:'never',count,threshold:1}).searchable,false);
 }
});
test('threshold rejects nonpositive and fractional values without restricting useful positive integers',()=>{
 for(const v of ['',null,undefined,0,-1,2.5,'bad',Infinity,true,{},[]])assert.equal(validSearchThreshold(v),false,String(v));
 for(const v of [1,'1',8,'008',37,1000000,'1e3'])assert.equal(validSearchThreshold(v),true,String(v));
 assert.equal(normalizeSearchThreshold('bad',37),37);
 assert.equal(normalizeSearchThreshold('37'),37);
});
test('automatic counts total selectable options, not filtered results or disabled headings',()=>{
 const control=select(8);control.options[0].label='Only match';control.value='Option 3';
 const before=dropdownSearchPolicy(control,{mode:'auto',threshold:8});
 const matches=visibleDropdownOptions(control).filter(o=>o.label.includes('Only'));
 assert.equal(matches.length,1);assert.equal(before.searchable,true);
 assert.deepEqual(dropdownSearchPolicy(control,{mode:'auto',threshold:8}),before);
 assert.equal(control.value,'Option 3');
});
test('hidden/disabled options and hidden/disabled optgroups are excluded from selectable count',()=>{
 const control=select(0,{options:[option('enabled'),option('disabled',{disabled:true}),option('hidden',{hidden:true}),option('group disabled',{group:{disabled:true}}),option('group hidden',{group:{hidden:true}})]});
 assert.equal(selectableOptionCount(control),1);
 assert.equal(visibleDropdownOptions(control).length,3,'disabled rows can remain visible without counting as selectable');
 const multiple=select(0,{multiple:true,options:[option('empty',{value:''}),option('all',{value:'all'}),option('actual')]});
 assert.equal(selectableOptionCount(multiple),1);
});
test('local fixed policy wins over installation defaults and configure options win over data attributes',()=>{
 const control=select(3,{dataset:{searchMode:'always',searchThreshold:'2'}});
 assert.equal(dropdownSearchPolicy(control,{mode:'never',threshold:99}).searchable,true);
 assert.equal(dropdownSearchPolicy(control,{mode:'never',threshold:99},{searchMode:'auto',searchThreshold:4}).searchable,false);
 assert.equal(dropdownSearchPolicy(control,{mode:'always',threshold:1},{searchMode:'never'}).searchable,false);
 assert.equal(dropdownSearchPolicy(control,{mode:'never',threshold:99},{}).searchable,true,'cleared API override returns to data policy');
});
test('option mutations re-evaluate automatic search independently from selected values',()=>{
 const control=select(7);control.value='Option 4';
 assert.equal(dropdownSearchPolicy(control).searchable,false);
 control.options.push(option('Option 7'));assert.equal(dropdownSearchPolicy(control).searchable,true);
 control.options[0].disabled=true;assert.equal(dropdownSearchPolicy(control).searchable,false);
 assert.equal(control.value,'Option 4');
});
test('hiding search clears hidden filtering and moves only hidden search focus to the list',()=>{
 const hidden=resolveDropdownSearch({mode:'never',count:12});
 assert.deepEqual(searchPresentation(hidden,{query:'supplier',focus:'search'}),{searchable:false,query:'',focus:'list'});
 assert.deepEqual(searchPresentation(hidden,{query:'supplier',focus:'other'}),{searchable:false,query:'',focus:'other'});
 const shown=resolveDropdownSearch({mode:'always',count:2});
 assert.deepEqual(searchPresentation(shown,{query:'supplier',focus:'list'}),{searchable:true,query:'supplier',focus:'list'});
 assert.equal(searchPresentation(shown,{focus:'other'}).focus,'other');
});
test('non-searchable list initial navigation cycles matching enabled options without filtering',()=>{
 const rows=[{label:'Apple'},{label:'Apricot',disabled:true},{label:'Amount'},{label:'Banana'},{label:'Água'}];
 assert.equal(nextInitialMatch(rows,0,'a'),2);
 assert.equal(nextInitialMatch(rows,2,'a'),4);
 assert.equal(nextInitialMatch(rows,4,'a'),0);
 assert.equal(nextInitialMatch(rows,0,'b'),3);
 assert.equal(nextInitialMatch(rows,3,'z'),3);
 assert.equal(rows.length,5);
});
test('legacy search and endpoint preferences cannot override code policy or leak into new share links',()=>{
 const legacy={dropdownSearch:'always',dropdownSearchThreshold:1,scrollbarEnds:'inset',theme:'dark'};
 const settings=normalizeSettings(legacy);
 assert.equal(settings.theme,'dark');
 for(const key of ['dropdownSearch','dropdownSearchThreshold','scrollbarEnds'])assert.equal(key in settings,false);
 const oldURL='https://example.test/reference/?p_dropdownSearch=always&p_dropdownSearchThreshold=1&p_scrollbarEnds=inset#adapted=table';
 const link=settingsURL(oldURL,settings),parsed=new URL(link);
 for(const key of ['dropdownSearch','dropdownSearchThreshold','scrollbarEnds'])assert.equal(parsed.searchParams.has(`p_${key}`),false);
 assert.equal(parsed.hash,'#adapted=table');
 assert.deepEqual(normalizeSettings(settingsFromURL(link)),settings);
 assert.equal(dropdownSearchPolicy(select(3)).searchable,false);
 assert.equal(dropdownSearchPolicy(select(8)).searchable,true);
});
test('code-owned search and chosen idle endpoints are absent from every preview context',()=>{
 for(const key of ['dropdownSearch','dropdownSearchThreshold','scrollbarEnds']){
  assert.equal(previewSettingApplies(key,{dropdown:true,scrollbars:true}),false);
  assert.equal(previewSettingApplies(key,{}),false);
  assert.equal(key in DEFAULT_SETTINGS,false);
 }
});
