/** Report progress is processed records / actual records. Yielding lets the
 * browser paint and honor cancellation; no synthetic percentage timer. */
const csvCell=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
const abortIfNeeded=signal=>{if(signal?.aborted)throw new DOMException('Preparation canceled','AbortError');};
export function yieldReportPaint(signal){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(new DOMException('Preparation canceled','AbortError'));return;}
  let frame;const cancel=()=>{cancelAnimationFrame(frame);signal?.removeEventListener('abort',cancel);reject(new DOMException('Preparation canceled','AbortError'));};
  signal?.addEventListener('abort',cancel,{once:true});
  frame=requestAnimationFrame(()=>{signal?.removeEventListener('abort',cancel);resolve();});
 });
}
export async function prepareReportCSV(records,{signal,onProgress=()=>{},yieldControl=yieldReportPaint}={}){
 const rows=['Order,Supplier,Amount IDR,Date,Status'];onProgress(0,records.length);
 for(let index=0;index<records.length;index++){
  abortIfNeeded(signal);await yieldControl(signal);abortIfNeeded(signal);
  const record=records[index];rows.push([record.id,record.name,record.amount,record.date,record.status].map(csvCell).join(','));onProgress(index+1,records.length);
 }
 abortIfNeeded(signal);return '\uFEFF'+rows.join('\r\n')+'\r\n';
}
