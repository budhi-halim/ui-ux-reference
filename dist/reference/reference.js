import { FAMILIES, findingsForFamily, familyForFinding } from './families.js';
import { mountSpecimen } from './native-components.js';
import { installReferenceKitDownload } from './reference-kit-download.js';
import { installPreviewSettings } from './preview-settings.js';
import { ADAPTED_FAMILIES, adaptedById } from './adapted-families.js';
import { mountAdaptedSpecimen } from './adapted-components.js';
import { installAdaptedSelects } from './adapted-selects.js';
import { installReferenceScrollbars } from './reference-scrollbars.js';
import { paintCurrentFamily } from './reference-stability.js';

/* This document owns isolated reference fixtures and local preview preferences.
   It never imports the ERP store or emits ERP notification / transaction events. */
const $ = id => document.getElementById(id);
installReferenceKitDownload($('reference-kit-download'), $('reference-kit-status'));
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const asList = value => Array.isArray(value) ? value : value == null ? [] : [value];
const asText = value => typeof value === 'string' ? value : value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const titleCase = value => String(value || '').replace(/[-_]/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
const PANELS = ['specimens', 'adapted', 'loading', 'icons', 'catalog', 'audit', 'implementation'];
const PAGE_SIZE = 20;
const PALETTE_KEY = 'endfield.reference.palette.v1';
const MOTION_KEY = 'endfield.reference.motion.v1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let palettePreference = readPreference(PALETTE_KEY, 'native');
let motionPreference = readPreference(MOTION_KEY, 'system');
const state = { panel:'specimens', family:'quantity', adapted:'price', loader:'open-circuit', query:'', basis:'all', category:'all', filterFamily:'', page:1, finding:'' };
let findings = [], contracts = {}, auditItems = [], frames = [], sourceIndex = new Map();
let specimenCleanup = null, mountGeneration = 0, mountedFamily = '', ready = false;
// Retain the parent's lifecycle state across asynchronous catalog loads,
// preference changes and bfcache restoration.
let parentActive = true;
let heightFrame = 0, lastHeight = 0;
let adaptedCleanup=null, mountedAdapted='', iconCleanup=null, iconGeneration=0;
let loadingStudio=null,loadingGeneration=0,adaptedListKey='',nativeListKey='';
let lastPreferences=null;
const referenceSelects=installAdaptedSelects();
let referenceScrollbars=installReferenceScrollbars();
let lastPreviewRoute='';
const previewSettings=installPreviewSettings($('preview-settings-host'),{onChange:(requested,effective)=>{
  const motionChanged=lastPreferences?.motion!==effective.motion;
  lastPreferences={...requested,motion:effective.motion};
  applyPreferences();
  if(ready&&parentActive){if(motionChanged&&state.panel==='specimens')renderSpecimen();}
  $('adapted-stage')?.querySelectorAll('[data-hdr-accent]').forEach(node=>node.dataset.hdrColor=requested.accent==='pink'?'#efb5c0':'#fac5ae');
  referenceSelects.refresh();
  loadingStudio?.refresh();
  scheduleHeight();
}});
lastPreferences={...previewSettings.get(),motion:previewSettings.effective().motion};
function disposeAdapted(){adaptedCleanup?.();adaptedCleanup=null;mountedAdapted='';}
function disposeLoading(){loadingGeneration++;loadingStudio?.dispose();loadingStudio=null;$('loading-studio')?.replaceChildren();}
async function renderLoading(){
 const generation=++loadingGeneration;
 const module=await import('./loading-studio.js');
 if(generation!==loadingGeneration||!parentActive||state.panel!=='loading')return;
 loadingStudio=module.mountLoadingStudio($('loading-studio'),{preferences:()=>previewSettings.get(),initial:state.loader,onSelect:id=>{state.loader=id;writeRoute({replace:true});}});
 const previousLoader=state.loader;state.loader=loadingStudio.selected;
 if(previousLoader!==state.loader)writeRoute({replace:true});
 updatePreviewContext();scheduleHeight();
}
function disposeIcons(){iconGeneration++;iconCleanup?.dispose?.();if(typeof iconCleanup==='function')iconCleanup();iconCleanup=null;$('icon-catalog')?.replaceChildren();}
function renderAdaptedList(){
 const query=$('adapted-query').value.trim().toLowerCase();
 const filtered=ADAPTED_FAMILIES.filter(f=>`${f.title} ${f.group} ${f.description}`.toLowerCase().includes(query));
 const key=filtered.map(f=>f.id).join('|');
 if(adaptedListKey===key&&$('adapted-list').childElementCount){paintCurrentFamily($('adapted-list'),'data-adapted',state.adapted);return;}
 const browser=$('adapted-list').closest('.family-browser'),scrollTop=browser.scrollTop;
 const focused=document.activeElement?.closest('[data-adapted]')?.dataset.adapted;
 const groups=[...new Set(filtered.map(f=>f.group))];
 $('adapted-list').innerHTML=groups.map(group=>`<div class="family-group"><h3>${escapeHTML(group)}</h3>${filtered.filter(f=>f.group===group).map(f=>`<button type="button" data-adapted="${f.id}"${f.id===state.adapted?' aria-current="true"':''}><span>${escapeHTML(f.title)}</span><span>${f.states.length}</span></button>`).join('')}</div>`).join('')||'<p class="micro">No matching components</p>';
 adaptedListKey=key;browser.scrollTop=scrollTop;
 if(focused)$('adapted-list').querySelector(`[data-adapted="${focused}"]`)?.focus({preventScroll:true});
}
function renderAdapted(){
 disposeAdapted();if(!parentActive||state.panel!=='adapted')return;
 const family=adaptedById(state.adapted)||ADAPTED_FAMILIES[0];state.adapted=family.id;
 $('adapted-heading').textContent=family.title;$('adapted-description').textContent=family.description;
 $('adapted-contract').innerHTML=`<p><strong>Native reference:</strong> <button type="button" class="text-action" data-open-specimen="${family.analog}">${escapeHTML(familyById(family.analog)?.title||family.analog)} ↗</button>. ${escapeHTML(family.sourceBasis)}</p><p><strong>States:</strong> ${family.states.map(escapeHTML).join(' · ')}</p><p><strong>Reuse:</strong> <code>${escapeHTML(family.entry)}</code> · <a href="adapted-components.js" download>implementation</a> · <a href="adapted-families.js" download>registry</a>.</p><p>Browser layout, light/dark roles, keyboard access, density, monetary precision and business rules are documented adaptations. See <a href="adapted-integration-evidence.md">source ownership and adaptation details</a>; the Native Endfield tab also keeps the original game context.</p>`;
 adaptedCleanup=mountAdaptedSpecimen($('adapted-stage'),family.id,{preferences:()=>previewSettings.get(),contracts,onStatus:message=>{$('adapted-status').textContent=message;scheduleHeight()}});
 mountedAdapted=family.id;renderAdaptedList();updatePreviewContext();previewSettings.refresh();scheduleHeight();
}
function updatePreviewContext(){
 const adapted=state.panel==='adapted';
 const checkboxes=adapted&&['checkboxes','duration','table','pagination','display'].includes(state.adapted);
 const dropdown=adapted&&['quantity','exchange','record','filters','table','pagination','transfer','permissions'].includes(state.adapted);
 const popupDirection=dropdown||(adapted&&state.adapted==='sort');
 const stage=$(adapted?'adapted-stage':state.panel==='loading'?'loading-studio':'specimen-stage');
 // Studio artwork has no shadow layer. Enhanced settings selects contain
 // dormant native-shadow markup even while using the approved flat face.
 const shadow=state.panel!=='loading'&&Boolean(stage?.querySelector('.ef-action-shadow,.ps-control,[data-shadow-layer],.a-dialog'));
 previewSettings.setContext({checkboxes,dropdown,popupDirection,shadow,hdr:adapted&&state.adapted==='display'});
}
async function renderIcons(){
 const generation=++iconGeneration;$('icon-catalog').innerHTML='<p class="section-heading">Loading the icon inventory…</p>';
 try{const module=await import('./icons.js');if(generation!==iconGeneration||!parentActive||state.panel!=='icons')return;iconCleanup=await module.mountIconCatalog($('icon-catalog'),{onStatus:scheduleHeight});if(generation!==iconGeneration){iconCleanup?.dispose?.();return}scheduleHeight();}catch(error){if(generation===iconGeneration)$('icon-catalog').innerHTML='<p class="section-heading">Icon inventory could not load. Reload this section to retry.</p>';console.error('Icon catalog unavailable',error)}
}


function readPreference(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Private/blocked storage keeps the preference in this document. */ }
}
function safeURL(value, { localOnly = false } = {}) {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f]/.test(value)) return '';
  try {
    const url = new URL(value, location.href);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    if (localOnly && url.origin !== location.origin) return '';
    return url.href;
  } catch { return ''; }
}
function externalLink(url, label, className = '') {
  const href = safeURL(url);
  return href ? `<a${className ? ` class="${escapeHTML(className)}"` : ''} href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>` : `<span>${escapeHTML(label)}</span>`;
}
function sourceLink(path, label) {
  const record = sourceIndex.get(String(path || '').replace(/^\.\//, ''));
  let href = record && safeURL(record.publicPath, {localOnly:true});
  if (href && record.encoding === 'gzip') {
    const reader = new URL('source-reader.html', location.href);
    reader.searchParams.set('source', record.path);
    href = reader.href;
  }
  return href ? `<a href="${escapeHTML(href)}" target="_blank" rel="noopener">${escapeHTML(label || path)}</a>` : `<code>${escapeHTML(label || path)}</code>`;
}
function sourceEvidence(finding) { return finding.verified === 'source' || String(finding.id).startsWith('source-'); }
function evidenceName(finding) { return sourceEvidence(finding) ? 'Decoded source' : 'Video observation'; }
function familyById(id) { return FAMILIES.find(family => family.id === id); }
function relatedForFamily(family) {
  const direct = findingsForFamily(family, findings);
  const videos = new Set(asList(family.videos).map(n => `video-${String(n).padStart(3, '0')}`));
  const related = findings.filter(finding => sourceEvidence(finding) && asList(finding.relatedVideo).some(id => videos.has(id)));
  const seen = new Set();
  return [...direct, ...related].filter(finding => !seen.has(finding.id) && seen.add(finding.id));
}
function familyIdFor(finding) {
  const id = familyForFinding(finding);
  return familyById(id) ? id : 'navigation';
}

function applyPreferences({ remount = false } = {}) {
  let palette = palettePreference;
  if (!['native', 'peach'].includes(palette)) palette = 'native';
  document.documentElement.dataset.palette = palette;
  $('palette').value = palette;
  const motion=previewSettings.get().motion,effective=previewSettings.effective().motion;
  $('motion-pref').textContent = `Motion: ${motion === 'system' ? `system · ${effective}` : motion}`;
  $('motion-pref').setAttribute('aria-pressed', String(effective === 'reduced'));
  $('motion-pref').setAttribute('aria-label', 'Cycle motion preference: system, normal, reduced');
  if (remount && ready && state.panel === 'specimens') renderSpecimen();
}

function disposeSpecimen() {
  mountGeneration += 1;
  const cleanup = specimenCleanup;
  specimenCleanup = null;
  mountedFamily = '';
  try { if (typeof cleanup === 'function') cleanup(); else cleanup?.destroy?.(); } catch (error) { console.error('Reference specimen cleanup failed', error); }
  const stage = $('specimen-stage');
  (stage?.getAnimations?.({subtree:true}) || []).forEach(animation => animation.cancel());
  stage?.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  stage?.replaceChildren();
}

function evidenceHTML(finding) {
  return asList(finding.evidence).map(evidence => {
    const label = evidence.label || (evidence.kind === 'video' ? 'Original recording' : 'Decoded source');
    if (evidence.kind === 'video' || evidence.url) {
      return `<div>${externalLink(evidence.url, `${label}${evidence.time ? ` · ${evidence.time}` : ''}`)}</div>`;
    }
    const path = evidence.path || evidence.file || '';
    const positions = [evidence.objectId ? `Object ${evidence.objectId}` : '', evidence.line ? `Line ${evidence.line}` : '', evidence.lines ? `Lines ${asText(evidence.lines)}` : '', evidence.clip ? `Clip ${evidence.clip}` : '', evidence.binding ? asText(evidence.binding) : ''].filter(Boolean);
    return `<div><strong>${escapeHTML(label)}</strong>${path ? `<br>${sourceLink(path)}` : ''}${positions.length ? `<br><code>${escapeHTML(positions.join(' · '))}</code>` : ''}</div>`;
  }).join('');
}
function findingHTML(finding, scope = 'catalog', open = false) {
  const notes = asList(finding.implementationNotes).filter(Boolean);
  const details = asList(finding.details).filter(Boolean);
  const relatedIds = asList(finding.relatedVideo).filter(id => findings.some(item => item.id === id));
  const chapter = finding.sourceChapter;
  const rowId = `${scope}-${String(finding.id).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  return `<details class="finding-row" id="${escapeHTML(rowId)}" data-finding-id="${escapeHTML(finding.id)}"${open ? ' open' : ''}>
    <summary><span class="finding-id">${escapeHTML(finding.id)}</span><span class="finding-title">${escapeHTML(finding.title)}</span><span class="evidence-badge ${sourceEvidence(finding) ? 'source' : ''}">${escapeHTML(evidenceName(finding))}</span></summary>
    <div class="finding-body">
      <p>${escapeHTML(finding.summary)}</p>
      ${details.length ? `<ul>${details.map(detail => `<li>${escapeHTML(asText(detail))}</li>`).join('')}</ul>` : ''}
      ${chapter ? `<p class="micro">Original chapter ${escapeHTML(chapter.id)} · ${escapeHTML(chapter.title)}</p>` : ''}
      <div class="evidence-links">${evidenceHTML(finding)}</div>
      ${notes.length ? `<div class="finding-notes"><strong>Implementation constraints</strong><ul>${notes.map(note => `<li>${escapeHTML(asText(note))}</li>`).join('')}</ul></div>` : ''}
      ${relatedIds.length ? `<p>Related recording: ${relatedIds.map(id => `<button type="button" class="text-action" data-open-finding="${escapeHTML(id)}">${escapeHTML(id)}</button>`).join(' · ')}</p>` : ''}
      <button type="button" class="text-action" data-open-specimen="${escapeHTML(familyIdFor(finding))}">Open related specimen ↗</button>
      ${scope === 'related' ? `<button type="button" class="text-action" data-open-finding="${escapeHTML(finding.id)}">Open complete catalog record ↗</button>` : `<button type="button" class="text-action" data-copy-finding="${escapeHTML(finding.id)}">Copy record link</button>`}
    </div>
  </details>`;
}
function frameHTML(frame) {
  const href = safeURL(frame.path, {localOnly:true});
  if (!href) return '';
  const width = Number.isFinite(Number(frame.width)) ? Math.max(1, Number(frame.width)) : 2304;
  const height = Number.isFinite(Number(frame.height)) ? Math.max(1, Number(frame.height)) : 1440;
  return `<figure class="reference-frame"><a href="${escapeHTML(href)}" target="_blank" rel="noopener" aria-label="Open full source frame: ${escapeHTML(frame.title)}"><img src="${escapeHTML(href)}" alt="${escapeHTML(frame.caption || frame.title)}" width="${width}" height="${height}" loading="lazy" decoding="async"></a><figcaption><strong>${escapeHTML(frame.title)}</strong>${escapeHTML(frame.caption)}<br>${externalLink(frame.url, `Original recording · ${frame.time || 'view context'}`)}</figcaption></figure>`;
}
function renderFamilyBrowser() {
  const focusedFamily = document.activeElement?.closest?.('[data-open-specimen]')?.dataset.openSpecimen;
  const browser = document.querySelector('.family-browser');
  const scrollTop = browser?.scrollTop || 0;
  const query = $('family-query').value.trim().toLowerCase();
  const matches = FAMILIES.filter(family => [family.id, family.title, family.category, family.summary, ...asList(family.notes)].join(' ').toLowerCase().includes(query));
  const key=matches.map(family=>family.id).join('|');
  if(nativeListKey===key&&$('family-list').childElementCount){paintCurrentFamily($('family-list'),'data-open-specimen',state.family);return;}
  const groups = new Map();
  matches.forEach(family => {
    if (!groups.has(family.category)) groups.set(family.category, []);
    groups.get(family.category).push(family);
  });
  $('family-list').innerHTML = [...groups].map(([category, families]) => `<section class="family-group"><h3>${escapeHTML(category)}</h3>${families.map(family => `<button type="button" data-open-specimen="${escapeHTML(family.id)}"${family.id === state.family ? ' aria-current="true"' : ''}><span>${escapeHTML(family.title)}</span><span aria-label="${relatedForFamily(family).length} related findings">${relatedForFamily(family).length}</span></button>`).join('')}</section>`).join('') || '<p class="empty-results">No component matches. Try another term.</p>';
  nativeListKey=key;
  if (browser) browser.scrollTop = scrollTop;
  if (focusedFamily) $('family-list').querySelector(`[data-open-specimen="${focusedFamily}"]`)?.focus({preventScroll:true});
}
function renderSpecimen() {
  if (!parentActive || !ready) { disposeSpecimen(); return; }
  const family = familyById(state.family) || FAMILIES[0];
  state.family = family.id;
  disposeSpecimen();
  const generation = mountGeneration;
  const stage = $('specimen-stage');
  stage.dataset.surface = family.surface || 'dark';
  stage.dataset.family = family.id;
  $('specimen-category').textContent = family.category;
  $('specimen-title').textContent = family.title;
  $('specimen-summary').textContent = family.summary;
  $('specimen-basis').textContent = family.basis || 'Evidence-linked specimen';
  $('specimen-status').textContent = 'Fixture reset';
  const compressedDocs=['precision-world-evidence.json','precision-transfer-evidence.json','precision-feedback-evidence.json','precision-motion-evidence.json'];
  const propertyEvidence = safeURL(compressedDocs.includes(family.precisionEvidence)?`evidence-reader.html?document=${encodeURIComponent(family.precisionEvidence)}`:family.precisionEvidence, {localOnly:true});
  const implementation = safeURL(family.implementation, {localOnly:true});
  $('specimen-contract').innerHTML = `<div><h3>Preserve these details</h3><ul>${asList(family.notes).map(note => `<li>${escapeHTML(note)}</li>`).join('')}</ul></div><div><h3>Specimen scope</h3><p>${escapeHTML(family.limits || 'The specimen is an isolated browser implementation of the linked behavior.')}</p>${propertyEvidence ? `<p><a href="${escapeHTML(propertyEvidence)}" target="_blank" rel="noopener">Source properties, measurements and unresolved details</a></p>` : ''}${implementation ? `<p><a href="${escapeHTML(implementation)}" download>Current implementation for this family</a></p>` : ''}</div>`;
  const related = relatedForFamily(family);
  $('related-title').textContent = `Evidence for this family · ${related.length}`;
  $('related-findings').innerHTML = related.map(finding => findingHTML(finding, 'related')).join('') || '<p class="empty-results">This specimen is a browser adaptation. Its scope is stated above.</p>';
  const relatedIds = new Set(related.filter(finding => !sourceEvidence(finding)).map(finding => finding.id));
  const familyFrames = frames.filter(frame => frame.family === family.id || asList(frame.findingIds).some(id => relatedIds.has(id)));
  familyFrames.sort((a, b) => Number(b.family === family.id) - Number(a.family === family.id));
  $('reference-frame').innerHTML = familyFrames.slice(0, 3).map(frameHTML).join('');
  mountedFamily = family.id;
  try {
    const cleanup = mountSpecimen(stage, family, { contracts, onMounted: () => {
      if (generation === mountGeneration && mountedFamily === family.id) { applyInspectionScale();updatePreviewContext(); scheduleHeight(); }
    }, status: message => {
      if (generation === mountGeneration && mountedFamily === family.id && state.panel === 'specimens') $('specimen-status').textContent = asText(message);
    }});
    specimenCleanup = typeof cleanup === 'function' ? cleanup : cleanup || null;
    applyInspectionScale();
  } catch (error) {
    console.error('Reference specimen failed', family.id, error);
    stage.innerHTML = '<p>This specimen could not start. Its source evidence is available below. Use Reset specimen to retry.</p>';
    $('specimen-status').textContent = 'Specimen unavailable; evidence remains readable.';
  }
  renderFamilyBrowser();
  scheduleHeight();
}

function catalogMatches() {
  const query = state.query.trim().toLowerCase();
  const family = familyById(state.filterFamily);
  const permitted = family ? new Set(relatedForFamily(family).map(finding => finding.id)) : null;
  return findings.filter(finding => {
    if (state.basis === 'source' && !sourceEvidence(finding)) return false;
    if (state.basis === 'observed' && sourceEvidence(finding)) return false;
    if (state.category !== 'all' && finding.category !== state.category) return false;
    if (permitted && !permitted.has(finding.id)) return false;
    return !query || JSON.stringify(finding).toLowerCase().includes(query);
  });
}
function renderCatalog({ focusFinding = false } = {}) {
  $('catalog-query').value = state.query;
  $('catalog-basis').value = state.basis;
  $('catalog-category').value = state.category;
  const matched = catalogMatches();
  if (state.finding && focusFinding) {
    const index = matched.findIndex(finding => finding.id === state.finding);
    if (index >= 0) state.page = Math.floor(index / PAGE_SIZE) + 1;
  }
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  state.page = Math.min(pageCount, Math.max(1, Number(state.page) || 1));
  const first = (state.page - 1) * PAGE_SIZE;
  const page = matched.slice(first, first + PAGE_SIZE);
  const family = familyById(state.filterFamily);
  $('catalog-result-count').textContent = `${matched.length} of ${findings.length} evidence records${family ? ` · ${family.title}` : ''}${matched.length ? ` · showing ${first + 1}–${first + page.length}` : ''}`;
  $('catalog-list').innerHTML = page.map(finding => findingHTML(finding, 'catalog', finding.id === state.finding)).join('') || '<p class="empty-results">No evidence records match these filters. Clear filters or try a broader search.</p>';
  $('catalog-page').textContent = `Page ${state.page} of ${pageCount}`;
  $('catalog-prev').disabled = state.page <= 1;
  $('catalog-next').disabled = state.page >= pageCount;
  if (focusFinding && state.finding) requestAnimationFrame(() => {
    const detail = $(`catalog-${state.finding.replace(/[^a-zA-Z0-9_-]/g, '-')}`);
    if (detail) { detail.open = true; detail.scrollIntoView({block:'start', behavior:'auto'}); detail.querySelector('summary')?.focus({preventScroll:true}); }
  });
  scheduleHeight();
}

const AUDIT_STATUSES = {matched:'Matched', corrected:'Corrected', adapted:'Adapted', missing:'Reference only', unverified:'Unverified'};
function renderAudit() {
  const counts = Object.fromEntries(Object.keys(AUDIT_STATUSES).map(status => [status, 0]));
  auditItems.forEach(item => { counts[Object.hasOwn(AUDIT_STATUSES, item.status) ? item.status : 'unverified'] += 1; });
  $('audit-summary').innerHTML = Object.entries(AUDIT_STATUSES).map(([status, label]) => `<div class="audit-stat" data-status="${status}"><strong>${counts[status]}</strong><span>${escapeHTML(label)}</span></div>`).join('');
  $('audit-list').innerHTML = auditItems.map(item => {
    const status = Object.hasOwn(AUDIT_STATUSES, item.status) ? item.status : 'unverified';
    const related = [...new Set([...asList(item.videoFindings).map(value => typeof value === 'number' ? `video-${String(value).padStart(3,'0')}` : value), ...asList(item.relatedVideo), ...asList(item.findingIds)])];
    return `<article class="audit-item" data-status="${status}"><div class="audit-state">${escapeHTML(AUDIT_STATUSES[status])}<br><code>${escapeHTML(item.id || '')}</code></div><div><h3>${escapeHTML(item.title)}</h3>${asList(item.notes || item.summary || item.description).map(note => `<p>${escapeHTML(asText(note))}</p>`).join('')}${item.evidence ? `<p><strong>Basis:</strong> ${escapeHTML(asList(item.evidence).map(asText).join(' · '))}</p>` : ''}${asList(item.files).length ? `<p><code>${asList(item.files).map(path => escapeHTML(path)).join('<br>')}</code></p>` : ''}${related.length ? `<p>${related.map(id => `<button type="button" class="text-action" data-open-finding="${escapeHTML(id)}">${escapeHTML(id)}</button>`).join(' · ')}</p>` : ''}</div></article>`;
  }).join('') || '<p class="empty-results">The ERP comparison data is currently unavailable. The reference catalog remains accessible.</p>';
  scheduleHeight();
}

function routeParams() {
  const query = new URLSearchParams(location.search);
  const hash = location.hash.slice(1);
  const params = new URLSearchParams(hash.includes('=') ? hash : hash ? `panel=${encodeURIComponent(hash)}` : '');
  // Once a hash route exists it is authoritative. Initial query-based links must
  // not force a stale specimen after the user switches to another section.
  const routed = params.has('panel') || params.has('specimen') || params.has('finding') || params.has('adapted');
  const get = key => params.has(key) ? params.get(key) : routed ? null : query.get(key);
  let panel = get('panel') || (get('finding') ? 'catalog' : 'specimens');
  if (panel === 'codex') panel = 'implementation';
  const family = get('specimen') || get('family');
  if (get('specimen')) panel = 'specimens';
  if (get('adapted')) panel = 'adapted';
  return { panel:PANELS.includes(panel) ? panel : 'specimens', loader:get('loader')||state.loader, adapted:adaptedById(get('adapted'))?get('adapted'):state.adapted, family:familyById(family) ? family : state.family, filterFamily:panel === 'catalog' && familyById(get('family')) ? get('family') : '', query:get('q') || '', basis:['source','observed'].includes(get('basis')) ? get('basis') : 'all', category:get('category') || 'all', page:Math.max(1, Number(get('page')) || 1), finding:get('finding') || '' };
}
function routeHash() {
  const params = new URLSearchParams();
  if (state.panel === 'specimens') params.set('specimen', state.family);
  else if(state.panel==='adapted')params.set('adapted',state.adapted);
  else params.set('panel', state.panel);
  if(state.panel==='loading')params.set('loader',state.loader);
  if (state.panel === 'catalog') {
    if (state.filterFamily) params.set('family', state.filterFamily);
    if (state.query) params.set('q', state.query);
    if (state.basis !== 'all') params.set('basis', state.basis);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.page > 1) params.set('page', String(state.page));
    if (state.finding) params.set('finding', state.finding);
  }
  return `#${params.toString()}`;
}
function writeRoute({ replace = false } = {}) {
  const href = `${location.pathname}${location.search}${routeHash()}`;
  if (`${location.pathname}${location.search}${location.hash}` !== href) history[replace ? 'replaceState' : 'pushState'](null, '', href);
}
function renderPanel({ focusFinding = false, forceSpecimen = false } = {}) {
  document.documentElement.dataset.referencePanel=state.panel;
  const routeKey=`${state.panel}:${state.panel==='adapted'?state.adapted:state.panel==='specimens'?state.family:''}`;
  if(routeKey!==lastPreviewRoute){
    previewSettings.closeMore();referenceSelects.close();lastPreviewRoute=routeKey;
    window.dispatchEvent(new CustomEvent('referencefamilychange',{detail:{panel:state.panel,family:state.panel==='adapted'?state.adapted:state.family}}));
  }
  if (!parentActive) { disposeSpecimen();disposeAdapted();disposeIcons();disposeLoading();return; }
  document.querySelectorAll('.reference-tabs [data-panel]').forEach(button => {
    if (button.dataset.panel === state.panel) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  PANELS.forEach(panel => { $(`panel-${panel}`).hidden = panel !== state.panel; });
  const marker=$(state.panel==='specimens'?'native-preview-settings':state.panel==='adapted'?'adapted-preview-settings':state.panel==='loading'?'loading-preview-settings':'preview-settings-parking');
  const settingsHost=$('preview-settings-host');if(marker.nextElementSibling!==settingsHost)marker.after(settingsHost);
  if (state.panel === 'specimens') {
    if (forceSpecimen || mountedFamily !== state.family) renderSpecimen();
  } else {
    disposeSpecimen();
    if (state.panel === 'catalog') renderCatalog({focusFinding});
    if (state.panel === 'audit') renderAudit();
  }
  if(state.panel==='adapted'){if(forceSpecimen||mountedAdapted!==state.adapted)renderAdapted()}else disposeAdapted();
  if(state.panel==='loading'){if(!loadingStudio)renderLoading().catch(error=>{console.error('Loading studio unavailable',error);$('loading-studio').textContent='The loading studio could not start. Reload this section to retry.';});}else disposeLoading();
  if(state.panel==='icons'){if(!iconCleanup)renderIcons()}else if(iconCleanup||$('icon-catalog').childNodes.length)disposeIcons();
  referenceSelects.refresh();updatePreviewContext();previewSettings.refresh();
  scheduleHeight();
}
function navigate(patch, { replace = false, focusFinding = false } = {}) {
  previewSettings.closeMore();referenceSelects.close();
  Object.assign(state, patch);
  renderPanel({focusFinding});
  writeRoute({replace});
}
function openFinding(id) {
  if (!findings.some(finding => finding.id === id)) return;
  navigate({panel:'catalog', finding:id, query:'', basis:'all', category:'all', filterFamily:'', page:1}, {focusFinding:true});
}
function changeCatalog(patch) {
  Object.assign(state, patch, {page:1, finding:''});
  renderCatalog();
  writeRoute({replace:true});
}

function parentOrigin() {
  if (window.parent === window) return '';
  try { return window.parent.location.origin === location.origin ? location.origin : ''; } catch { return ''; }
}
function sendHeight() {
  heightFrame = 0;
  const origin = parentOrigin();
  if (!origin) return;
  const height = Math.ceil(Math.max(document.body.scrollHeight, document.body.offsetHeight));
  if (height > 0 && Math.abs(height - lastHeight) > 1) {
    lastHeight = height;
    window.parent.postMessage({type:'endfield-reference:resize', height}, origin);
  }
}
function scheduleHeight() { if (!heightFrame) heightFrame = requestAnimationFrame(sendHeight); }
const sizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleHeight) : null;
sizeObserver?.observe(document.body);
window.addEventListener('resize', scheduleHeight, {passive:true});
document.addEventListener('load', scheduleHeight, true);
document.addEventListener('toggle', scheduleHeight, true);

async function copyText(text) {
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; } } catch { /* A same-origin iframe may use the local selection fallback. */ }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  textarea.setAttribute('aria-label', 'Text to copy');
  textarea.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.append(textarea);
  const active = document.activeElement;
  textarea.select();
  let copied = false;
  try { copied = document.execCommand('copy'); } catch { copied = false; }
  textarea.remove();
  active?.focus?.({preventScroll:true});
  return copied;
}
function handoffText() {
  const base = new URL('./', location.href);
  base.search = ''; base.hash = '';
  const family = familyById(state.family) || FAMILIES[0];
  const related = relatedForFamily(family);
  return `Current preview configuration: ${JSON.stringify(previewSettings.snapshot())}\nAdapted family: ${state.adapted} (read adapted-families.js and adapted-components.js). ERP icon collection: erp-icons.json and icons.js; vector-registry.js separately owns native source bindings.\n\nContinue from the Endfield UI/UX reference at ${base.href}\n\nSelected family: ${family.title} (${family.id})\nSpecimen: ${base.href}#specimen=${encodeURIComponent(family.id)}\nRelated evidence: ${related.map(finding => finding.id).join(', ')}\n\nRead AGENTS.md and README.md in the downloaded reference kit. Start with precision-index.json, the selected family’s complete precision evidence, source-contracts.json and the linked original frames/source files. Follow the correct owning prefab and runtime state before borrowing a value. Use source first, then measured supplied video, then an explicitly labeled adaptation only if both are unavailable. Inspect the current family module identified by the index. Preserve separate hover, selection, press, unavailable and limit states; fixed control geometry; task-specific modal families; and independently animated readable content. Apply peach/pink only to Endfield's emphasis-yellow role; retain semantic status and classification colors.\n\nKeep fixture code independent of the ERP store and notification tray. Adapt business workflow retention, mobile containment, keyboard access and reduced motion explicitly. Do not claim that neutral browser fixtures, browser TMP/SDF rasterization, unsupported shaders, unmeasured curves or browser HDR behavior are exact game-source matches. Update erp-audit.json with tested evidence and limitations.\n\nDownload: ${new URL('#panel=implementation', base).href}`;
}

document.addEventListener('click', async event => {
  const target = event.target.closest?.('button');
  if (!target) return;
  if (target.dataset.panel && target.closest('.reference-tabs') && PANELS.includes(target.dataset.panel)) navigate({panel:target.dataset.panel});
  if(target.dataset.adapted&&adaptedById(target.dataset.adapted))navigate({panel:'adapted',adapted:target.dataset.adapted});
  if (target.dataset.openSpecimen && familyById(target.dataset.openSpecimen)) navigate({panel:'specimens', family:target.dataset.openSpecimen, finding:''});
  if (target.dataset.openFinding) openFinding(target.dataset.openFinding);
  if (target.dataset.copyFinding) {
    const url = new URL(location.href); url.searchParams.delete('embed'); url.hash = `panel=catalog&finding=${encodeURIComponent(target.dataset.copyFinding)}`;
    const copied = await copyText(url.href);
    target.textContent = copied ? 'Record link copied' : 'Copy unavailable in this browser';
  }
});
$('adapted-query').addEventListener('input',renderAdaptedList);
$('adapted-reset').addEventListener('click',renderAdapted);
$('family-query').addEventListener('input', renderFamilyBrowser);
$('specimen-reset').addEventListener('click', renderSpecimen);
function applyInspectionScale(){
 const zoom=Number($('precision-zoom').value)||1;
 document.documentElement.dataset.precisionZoom=String(zoom);
 const views=$('specimen-stage').querySelectorAll('.precision-viewport,.pf-viewport,.pw-viewport,.pfeed-viewport');
 views.forEach(view=>view.dispatchEvent(new CustomEvent('precision-zoom',{detail:{zoom}})));
 $('precision-zoom').disabled=views.length===0;
}
$('precision-zoom').addEventListener('change',applyInspectionScale);
$('show-family-catalog').addEventListener('click', () => navigate({panel:'catalog', filterFamily:state.family, query:'', basis:'all', category:'all', page:1, finding:''}));
$('catalog-query').addEventListener('input', event => changeCatalog({query:event.target.value}));
$('catalog-basis').addEventListener('change', event => changeCatalog({basis:event.target.value}));
$('catalog-category').addEventListener('change', event => changeCatalog({category:event.target.value}));
$('catalog-reset').addEventListener('click', () => changeCatalog({query:'', basis:'all', category:'all', filterFamily:''}));
$('catalog-prev').addEventListener('click', () => { state.page -= 1; state.finding = ''; renderCatalog(); writeRoute(); $('catalog-title').scrollIntoView({block:'start'}); });
$('catalog-next').addEventListener('click', () => { state.page += 1; state.finding = ''; renderCatalog(); writeRoute(); $('catalog-title').scrollIntoView({block:'start'}); });
$('palette').addEventListener('change', event => { palettePreference = event.target.value; savePreference(PALETTE_KEY, palettePreference); document.documentElement.dataset.palette = palettePreference; });
$('motion-pref').addEventListener('click',()=>{const choices=['system','normal','reduced'];previewSettings.set({motion:choices[(choices.indexOf(previewSettings.get().motion)+1)%3]})});
$('copy-codex-prompt').addEventListener('click', async () => {
  const copied = await copyText(handoffText());
  $('copy-status').textContent = copied ? 'Codex handoff copied, including the current family and evidence IDs.' : 'Clipboard access is unavailable. Download README.md and AGENTS.md from the kit.';
});
function readRoute() { if (!ready) return; Object.assign(state, routeParams()); renderPanel({focusFinding:Boolean(state.finding)}); }
window.addEventListener('popstate', readRoute);
window.addEventListener('hashchange', readRoute);
window.addEventListener('message',event=>{
  if(window.parent===window||event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='endfield-reference:active')return;
  if(typeof event.data.active!=='boolean')return;
  parentActive=event.data.active;
  document.documentElement.dataset.referenceActive=String(parentActive);
  if(!parentActive){disposeSpecimen();disposeAdapted();disposeIcons();disposeLoading();}
  else if(ready)renderPanel({forceSpecimen:true});
});
window.addEventListener('pagehide', () => { disposeSpecimen();disposeAdapted();disposeIcons();disposeLoading(); referenceScrollbars?.dispose();referenceScrollbars=null;sizeObserver?.disconnect(); if (heightFrame) cancelAnimationFrame(heightFrame); });
window.addEventListener('pageshow', event => { if (event.persisted && ready) { referenceScrollbars=installReferenceScrollbars();sizeObserver?.observe(document.body); renderPanel({forceSpecimen:true}); } });

async function fetchJSON(path) {
  const response = await fetch(path, {credentials:'same-origin'});
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}
async function start() {
  applyPreferences();
  const paths = ['catalog.json', 'source-contracts.json', 'erp-audit.json', 'evidence/frame-index.json', 'evidence/source-index.json'];
  const results = await Promise.allSettled(paths.map(fetchJSON));
  const value = index => results[index].status === 'fulfilled' ? results[index].value : null;
  const catalog = value(0);
  findings = (Array.isArray(catalog) ? catalog : catalog?.findings || []).filter(finding => finding && typeof finding.id === 'string');
  contracts = value(1) || {};
  const audit = value(2); auditItems = Array.isArray(audit) ? audit : audit?.items || [];
  const frameData = value(3); frames = Array.isArray(frameData) ? frameData : frameData?.frames || [];
  const indexData = value(4);
  const records = Array.isArray(indexData) ? indexData : indexData?.entries || indexData?.files || indexData?.items || [];
  sourceIndex = new Map(records.filter(item => item?.path && item?.publicPath).map(item => [String(item.path).replace(/^\.\//, ''), item]));
  results.forEach((result, index) => { if (result.status === 'rejected' && index !== 4) console.error('Reference data unavailable', paths[index], result.reason); });
  if (!catalog) {
    $('load-error').hidden = false;
    $('load-error').textContent = 'The evidence catalog could not load. Reload this page to retry. If you downloaded the kit, serve its folder over HTTP as described in README.md.';
  }
  const categories = [...new Set(findings.map(finding => finding.category).filter(Boolean))].sort();
  $('catalog-category').innerHTML = '<option value="all">Every category</option>' + categories.map(category => `<option value="${escapeHTML(category)}">${escapeHTML(titleCase(category))}</option>`).join('');
  $('catalog-count').textContent = String(findings.length);
  $('reference-counts').innerHTML = `<span><strong>${FAMILIES.length}</strong>specimen families</span><span><strong>${findings.filter(finding => !sourceEvidence(finding)).length}</strong>video observations</span><span><strong>${findings.filter(sourceEvidence).length}</strong>source contracts</span>`;
  Object.assign(state, routeParams());
  if (state.category !== 'all' && !categories.includes(state.category)) state.category = 'all';
  ready = true;
  referenceScrollbars?.refresh();
  renderFamilyBrowser();
  renderPanel({focusFinding:Boolean(state.finding)});
  writeRoute({replace:true});
  document.fonts?.ready.then(scheduleHeight);
}
start().catch(error => {
  console.error('Reference initialization failed', error);
  $('load-error').hidden = false;
  $('load-error').textContent = 'The reference could not initialize. The downloadable catalog and source contracts remain available in For Codex. Reload to retry.';
});
