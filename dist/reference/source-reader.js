/* Resolve only identities in the packaged index. Gzip is a hosted transport;
   original size/hash and the downloadable bytes remain the source authority. */
const baseURL=new URL('./',import.meta.url),indexURL=new URL('evidence/source-index.json',baseURL);
const PREVIEW_BYTES=128*1024;
const $=id=>document.getElementById(id);
const sourceID=new URL(location.href).searchParams.get('source');
const validHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/i.test(value);
const validBytes=value=>Number.isSafeInteger(value)&&value>=0;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
let controller=null,downloadURL='',loading=false;
const status=(message,state='loading')=>{$('source-status').textContent=message;$('source-reader').dataset.state=state;};
const release=()=>{if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL='';};
function listedURL(record){
 if(typeof record.publicPath!=='string')throw new Error('This source record has no downloadable file.');
 const url=new URL(record.publicPath,baseURL),allowed=new URL('evidence/source/',baseURL);
 if(url.origin!==baseURL.origin||!url.pathname.startsWith(allowed.pathname)||url.search||url.hash)throw new Error('The indexed source location is invalid.');
 return url;
}
async function load(){
 if(loading)return;loading=true;controller=new AbortController();release();
 $('source-retry').hidden=true;$('source-download').hidden=true;$('source-text').hidden=true;$('source-details').hidden=true;$('source-preview').textContent='';
 try{
  if(!sourceID)throw new Error('Choose an original source link from the reference catalog.');
  status('Loading the source index…');
  const options={credentials:'same-origin',signal:controller.signal};
  const indexResponse=await fetch(indexURL,options);
  if(!indexResponse.ok)throw new Error(`The source index could not load (HTTP ${indexResponse.status}).`);
  const index=await indexResponse.json(),entries=Array.isArray(index)?index:index.entries||index.files||[];
  const matches=entries.filter(entry=>entry?.path===sourceID);
  if(matches.length!==1)throw new Error('This source identity is not listed in the reference index.');
  const record=matches[0],encoding=record.encoding||'identity';
  if(!validBytes(record.bytes)||!validHash(record.sha256))throw new Error('This source record has incomplete verification data.');
  if(!['identity','gzip'].includes(encoding))throw new Error('This source uses an unsupported transport encoding.');
  const filename=record.path.split('/').at(-1)||'original-source.txt';
  $('source-title').textContent=filename;$('source-identity').textContent=record.path;document.title=filename+' · Original source';
  $('source-size').textContent=record.bytes.toLocaleString()+' bytes';$('source-hash').textContent=record.sha256;$('source-details').hidden=false;
  if(encoding==='gzip'&&typeof DecompressionStream==='undefined')throw new Error('This browser cannot unpack hosted source files. Get the complete reference kit below; it contains the original files.');
  if(!globalThis.crypto?.subtle)throw new Error('Source verification requires HTTPS or localhost. The complete kit contains the original files.');
  status('Loading the indexed source file…');
  const response=await fetch(listedURL(record),options);
  if(!response.ok)throw new Error(`The indexed source file could not load (HTTP ${response.status}).`);
  let original=await response.arrayBuffer();
  if(encoding==='gzip'){
   if(!validBytes(record.compressedBytes)||!validHash(record.compressedSha256))throw new Error('The compressed source record has incomplete verification data.');
   if(original.byteLength!==record.compressedBytes)throw new Error('The compressed source file is incomplete. Retry or use the complete kit.');
   if(await digest(original)!==record.compressedSha256.toLowerCase())throw new Error('The compressed source file failed verification. Retry or use the complete kit.');
   status('Unpacking the original source…');
   original=await new Response(new Blob([original]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if(controller.signal.aborted)throw new DOMException('Source loading canceled','AbortError');
  status('Verifying the original bytes and SHA-256…');
  if(original.byteLength!==record.bytes)throw new Error('The original source size does not match its index.');
  if(await digest(original)!==record.sha256.toLowerCase())throw new Error('The original source failed SHA-256 verification.');
  if(controller.signal.aborted)throw new DOMException('Source loading canceled','AbortError');
  const truncated=original.byteLength>PREVIEW_BYTES,previewBytes=new Uint8Array(original,0,Math.min(original.byteLength,PREVIEW_BYTES));
  // Streaming decode omits an incomplete final UTF-8 code point at the preview
  // boundary. The download always uses every verified original byte.
  $('source-preview').textContent=new TextDecoder('utf-8').decode(previewBytes,{stream:truncated});
  $('source-preview').dataset.truncated=String(truncated);
  $('source-preview-note').textContent=truncated?`Preview truncated to the first ${PREVIEW_BYTES.toLocaleString()} bytes of ${record.bytes.toLocaleString()}. Download the original file for the complete source.`:'The complete text is shown below. The download preserves the original bytes.';
  $('source-text').hidden=false;
  downloadURL=URL.createObjectURL(new Blob([original],{type:'application/octet-stream'}));
  $('source-download').href=downloadURL;$('source-download').download=filename;$('source-download').hidden=false;
  status('Original source verified: byte count and SHA-256 match the index.','verified');
 }catch(error){
  status(error?.name==='AbortError'?'Source loading canceled. Retry to continue.':error instanceof SyntaxError?'The source index could not be read. Retry or use the complete kit.':error?.message||'The source could not be loaded. Retry or use the complete kit.','error');
  $('source-retry').hidden=false;
 }finally{loading=false;controller=null;}
}
$('source-retry').addEventListener('click',load);
window.addEventListener('pagehide',()=>{controller?.abort();release();});
window.addEventListener('pageshow',event=>{if(event.persisted&&!loading)load();});
load();
