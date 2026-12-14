/** Measured reconstructions of supplied sprites. These are not authoring SVGs.
 * Bounds, nine-slice borders, PPU, native RGBA and runtime tint remain separate. */
import {vectorBindings,vectorFiles,vectorIcons} from './vector-registry-data.js';
const base=new URL('.',import.meta.url);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function localKey(file){try{const url=new URL(file,base);if(url.pathname.startsWith(base.pathname))return url.pathname.slice(base.pathname.length);const site=new URL('../',base).pathname;return url.pathname.startsWith(site)?'../'+url.pathname.slice(site.length):String(file||'');}catch{return String(file||'');}}
export function vectorURL(id){const rec=vectorIcons[id];return rec?.file?new URL(rec.file,base).href:null;}
export function getVectorIcon(id){return vectorIcons[id]||null;}
export function resolveVectorAsset(originalURL){const id=vectorFiles[localKey(originalURL)];return id?vectorURL(id)||originalURL:originalURL;}
export function resolveVectorSprite(sprite){
 if(!sprite)return sprite;
 const key=`${sprite.cab||''}:${sprite.object??sprite.spriteObject??''}`;
 const id=vectorBindings[key]||vectorFiles[localKey(sprite.file)];const rec=vectorIcons[id];
 if(!rec?.file||!rec.runtimeSafe)return sprite;
 return {...sprite,file:new URL(rec.file,base).href,vectorId:id,vectorMethod:rec.method,vectorEvidence:rec.evidence||`icons-catalog.json.gz#${id}`};
}
/** Trusted markup from a fixed generated registry. Native fills remain native;
 * callers may use a mask if the owning source renders a monochrome tint. */
export function iconMarkup(id,{label='',className=''}={}){
 const r=vectorIcons[id],url=vectorURL(id);if(!r||!url)return '';
 return `<svg class="ef-vector-icon ${esc(className)}" viewBox="0 0 ${r.w} ${r.h}" ${label?`role="img" aria-label="${esc(label)}"`:'aria-hidden="true"'}><use href="${esc(url)}#icon"></use></svg>`;
}
export {vectorBindings};
