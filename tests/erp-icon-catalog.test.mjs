import test from 'node:test';
import assert from 'node:assert/strict';
import {validateIconCollection,filterIconCollection,iconCollectionPage} from '../dist/reference/icons.js';

const icon=(id,name,category,keywords,use='')=>({id,name,category,keywords,use,w:32,h:32,vector:{file:`vector-assets/erp/${id}.svg`,sha256:'verified-test-hash'}});
const items=[icon('search','Search','actions',['find','magnifier'],'Find a record'),icon('inventory','Inventory','inventory',['stock','depot'],'Dépot stock levels'),icon('save','Save','actions',['commit'],'Save a record')];
const collection={schemaVersion:1,groups:[{id:'actions',label:'Actions'},{id:'inventory',label:'Inventory'}],items};

test('Curated icon search combines ERP aliases, diacritic folding and category selection',()=>{
  assert.deepEqual(filterIconCollection(items,{query:'depot STOCK'}).map(item=>item.id),['inventory']);
  assert.deepEqual(filterIconCollection(items,{query:'record',category:'actions'}).map(item=>item.id),['search','save']);
  assert.deepEqual(filterIconCollection(items,{query:'record stock'}),[]);
  assert.deepEqual(filterIconCollection(items,{query:'magnifier',category:'inventory'}),[]);
  assert.deepEqual(filterIconCollection(items,{query:'  '}),items);
});

test('Gallery pagination clamps stale state after a search changes result count',()=>{
  const more=Array.from({length:50},(_,id)=>({id}));
  const last=iconCollectionPage(more,99,24);
  assert.equal(last.page,2);assert.equal(last.pages,3);assert.deepEqual(last.items,[{id:48},{id:49}]);
  const filtered=iconCollectionPage([items[0]],last.page,24);
  assert.equal(filtered.page,0);assert.equal(filtered.end,1);assert.deepEqual(filtered.items,[items[0]]);
  const empty=iconCollectionPage([],last.page,24);
  assert.equal(empty.page,0);assert.equal(empty.pages,0);assert.deepEqual(empty.items,[]);
});

test('The browsable collection rejects missing vectors, duplicate identities and orphan categories',()=>{
  assert.equal(validateIconCollection(collection),collection);
  assert.throws(()=>validateIconCollection({...collection,items:[...items,items[0]]}),/duplicated/);
  assert.throws(()=>validateIconCollection({...collection,items:[{...items[0],vector:{generator:'bitmap-trace'}}]}),/finished vector/);
  assert.throws(()=>validateIconCollection({...collection,items:[{...items[0],category:'game-only'}]}),/usage category/);
});

test('Counterpart references remain usable after collection curation',()=>{
  const pair=[{...items[0],counterparts:['save']},{...items[2],counterparts:['search']}];
  const paired={...collection,items:pair};
  assert.equal(validateIconCollection(paired),paired);
  assert.throws(()=>validateIconCollection({...paired,items:[pair[0]]}),/unresolved counterpart/);
  assert.throws(()=>validateIconCollection({...paired,items:[{...pair[0],counterparts:['search']},pair[1]]}),/unresolved counterpart/);
  assert.throws(()=>validateIconCollection({...paired,items:[{...pair[0],counterparts:'save'},pair[1]]}),/unresolved counterpart/);
});
