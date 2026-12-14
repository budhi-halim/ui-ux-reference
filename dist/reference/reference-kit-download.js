/* The published kit combines small parts with verified, existing large media
   bytes. Its exact ZIP is reconstructed without storing duplicate media. Nothing is fetched until the
   existing download link is activated. The portable ZIP carries an explicit
   embedded manifest, so it never tries to download its own omitted chunks. */
const manifestURL=new URL('./reference-kit/manifest.json',import.meta.url);
const hexDigest=buffer=>Array.from(new Uint8Array(buffer),byte=>byte.toString(16).padStart(2,'0')).join('');
const validHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/i.test(value);
const validBytes=value=>Number.isSafeInteger(value)&&value>0;

function readManifest(value){
 if(!value||value.schemaVersion!==1)throw new Error('The kit manifest is invalid.');
 if(value.embedded===true)return value;
 if(value.filename!=='endfield-reference-kit.zip'||!validBytes(value.bytes)||!validHash(value.sha256)||!Array.isArray(value.parts)||!value.parts.length)throw new Error('The kit manifest is incomplete.');
 const base=new URL('./',manifestURL),siteRoot=new URL('../../',manifestURL),seen=new Set();let bytes=0;
 for(const part of value.parts){
  if(!part||typeof part.path!=='string'||!validBytes(part.bytes)||!validHash(part.sha256))throw new Error('The kit part manifest is invalid.');
  const url=new URL(part.path,base);
  const shared=part.sharedPublicAsset===true&&url.pathname.startsWith(siteRoot.pathname)&&/\.(mp4|webp|woff2|png|jpe?g)$/i.test(url.pathname);
  if(url.origin!==base.origin||(!url.pathname.startsWith(base.pathname)&&!shared)||url.search||url.hash||seen.has(url.href))throw new Error('The kit part location is invalid.');
  seen.add(url.href);bytes+=part.bytes;
 }
 if(!Number.isSafeInteger(bytes)||bytes!==value.bytes)throw new Error('The kit manifest size does not match its parts.');
 return value;
}

export function installReferenceKitDownload(link,status){
 if(!link||!status)return;
 let busy=false,controller=null,objectURL='',revokeTimer;
 const report=(text,state)=>{status.hidden=false;status.textContent=text;status.dataset.state=state;};
 const releaseURL=()=>{clearTimeout(revokeTimer);if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';};
 const cancel=()=>{controller?.abort();releaseURL();};
 const activate=async event=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();if(busy)return;
  busy=true;controller=new AbortController();link.setAttribute('aria-busy','true');link.setAttribute('aria-disabled','true');releaseURL();
  report('Preparing the reference kit…','loading');
  try{
   const options={credentials:'same-origin',cache:'no-store',signal:controller.signal};
   const response=await fetch(manifestURL,options);
   if(!response.ok)throw new Error(`The kit manifest is unavailable (HTTP ${response.status}).`);
   const manifest=readManifest(await response.json());
   if(manifest.embedded===true){report('You already have the complete reference kit. Its files are in this folder.','embedded');return;}
   if(!globalThis.crypto?.subtle)throw new Error('Download verification requires HTTPS or localhost.');
   const parts=[];let received=0;
   for(let i=0;i<manifest.parts.length;i++){
    const part=manifest.parts[i];
    report(`Downloading part ${i+1} of ${manifest.parts.length} · ${Math.floor(received/manifest.bytes*100)}% verified…`,'loading');
    const partResponse=await fetch(new URL(part.path,manifestURL),options);
    if(!partResponse.ok)throw new Error(`Part ${i+1} is unavailable (HTTP ${partResponse.status}).`);
    let buffer=await partResponse.arrayBuffer();
    if(buffer.byteLength!==part.bytes)throw new Error(`Part ${i+1} was incomplete.`);
    report(`Verifying part ${i+1} of ${manifest.parts.length}…`,'loading');
    const digest=hexDigest(await crypto.subtle.digest('SHA-256',buffer));
    if(digest!==part.sha256.toLowerCase())throw new Error(`Part ${i+1} failed verification.`);
    if(controller.signal.aborted)throw new DOMException('Download canceled','AbortError');
    // Blob parts avoid retaining all ArrayBuffers or creating one additional
    // archive-sized buffer just to concatenate the verified chunks.
    parts.push(new Blob([buffer]));received+=buffer.byteLength;buffer=null;
   }
   const archive=new Blob(parts,{type:'application/zip'});
   if(received!==manifest.bytes||archive.size!==manifest.bytes)throw new Error('The assembled kit size does not match its manifest.');
   objectURL=URL.createObjectURL(archive);
   const download=document.createElement('a');download.href=objectURL;download.download=manifest.filename;download.hidden=true;
   document.body.append(download);download.click();download.remove();
   report('Every part verified. Your reference kit ZIP download has started.','complete');
   // Retain the object URL long enough for browsers to start the download;
   // release it on the next attempt, page exit, or this nonblocking timer.
   revokeTimer=setTimeout(releaseURL,60000);
  }catch(error){
   const message=error?.name==='AbortError'?'Download canceled.':error instanceof SyntaxError?'The kit manifest could not be read.':error?.message||'The kit could not be downloaded.';
   report(`${message} Select “Download the reference kit” to retry.`,'error');
  }finally{
   busy=false;controller=null;link.removeAttribute('aria-busy');link.removeAttribute('aria-disabled');
  }
 };
 link.addEventListener('click',activate);window.addEventListener('pagehide',cancel);
 return ()=>{cancel();link.removeEventListener('click',activate);window.removeEventListener('pagehide',cancel);};
}
