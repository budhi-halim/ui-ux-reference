const output=document.getElementById('document-status'),preview=document.getElementById('document-preview'),download=document.getElementById('document-download');
const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
let blobURL;
try{
 const manifestResponse=await fetch('evidence-documents.json');if(!manifestResponse.ok)throw new Error('Document index unavailable');
 const manifest=await manifestResponse.json(),name=new URLSearchParams(location.search).get('document'),entry=manifest.entries.find(e=>e.path===name);
 if(!entry)throw new Error('Choose a known evidence document from its reference family.');
 document.querySelector('h1').textContent=entry.path;output.textContent='Downloading and checking the evidence document…';
 const response=await fetch(entry.publicPath);if(!response.ok)throw new Error(`Evidence request failed: ${response.status}`);
 let bytes=new Uint8Array(await response.arrayBuffer());
 if(entry.encoding==='gzip'){
  if(bytes.length!==entry.compressedBytes||await hash(bytes)!==entry.compressedSha256)throw new Error('Compressed evidence did not match its integrity record.');
  if(!('DecompressionStream'in window))throw new Error('This browser cannot decompress the document. Use the portable reference kit for its original JSON.');
  bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 }
 if(bytes.length!==entry.bytes||await hash(bytes)!==entry.sha256)throw new Error('Evidence did not match the original integrity record.');
 const text=new TextDecoder().decode(bytes);JSON.parse(text);blobURL=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));
 download.disabled=false;download.addEventListener('click',()=>{const a=document.createElement('a');a.href=blobURL;a.download=entry.path;a.click()});
 preview.textContent=text.slice(0,128*1024);output.textContent=`Verified original · ${bytes.length.toLocaleString()} bytes · SHA-256 ${entry.sha256}. ${text.length>128*1024?'Preview shows the first 128 KiB; the download contains the complete document.':'Complete preview below.'}`;
}catch(error){output.textContent=error.message;output.setAttribute('role','alert')}
window.addEventListener('pagehide',()=>{if(blobURL)URL.revokeObjectURL(blobURL)});
