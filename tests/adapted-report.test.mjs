import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareReportCSV,yieldReportPaint} from '../dist/reference/adapted-report.js';
test('report serializes exact amounts, escapes quoted names, and reports completed work',async()=>{
 const progress=[];const report=await prepareReportCSV([{id:'PO-1',name:'A, "B"',amount:900719925474099312345n,date:'2026-12-11',status:'Draft'}],{yieldControl:async()=>{},onProgress:(n,total)=>progress.push([n,total])});
 assert.deepEqual(progress,[[0,1],[1,1]]);assert.match(report,/"A, ""B"""/);assert.match(report,/900719925474099312345/);assert.equal(report.split('\r\n').length,3);
});
test('cancellation during a yield aborts before serializing another record',async()=>{
 const controller=new AbortController(),progress=[];await assert.rejects(prepareReportCSV([{id:'A'},{id:'B'}],{signal:controller.signal,yieldControl:async()=>{controller.abort();},onProgress:n=>progress.push(n)}),{name:'AbortError'});assert.deepEqual(progress,[0]);
});
test('canceling before the next paint releases its scheduled frame immediately',async()=>{
 const oldRequest=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;let pending=null,canceled=null;
 globalThis.requestAnimationFrame=callback=>{pending=callback;return 91;};globalThis.cancelAnimationFrame=id=>{canceled=id;pending=null;};
 try{const controller=new AbortController(),waiting=yieldReportPaint(controller.signal);controller.abort();await assert.rejects(waiting,{name:'AbortError'});assert.equal(canceled,91);assert.equal(pending,null);}finally{if(oldRequest)globalThis.requestAnimationFrame=oldRequest;else delete globalThis.requestAnimationFrame;if(oldCancel)globalThis.cancelAnimationFrame=oldCancel;else delete globalThis.cancelAnimationFrame;}
});
