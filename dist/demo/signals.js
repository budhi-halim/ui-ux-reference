import { createNotificationCenter } from './notifications-core.js';

/* The game owns presentation cues; ERP events own retention and actions. */
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = name => `<svg aria-hidden="true"><use href="#icon-${esc(name)}"/></svg>`;
const count = value => new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(Number(value)||0);
const center = createNotificationCenter({storageKey:'sweet-times.endfield.signals.v1'});
const S = window.SuiteStore, U = window.SuiteUI;
let snapshot = center.snapshot();
let hdr = null, trayFilter = 'all', trayOpen = false, trayVersion = '', activeResult = null, trayGeneration = 0;
let manualPause = false, exportSequence = 0, currentLayerOwner = null, mountQueued = false;
let feedCloseTimer = null, feedHideTimer = null;
const dialogOrder = new WeakMap();
let dialogSequence = 0;
const attentionActions = new Map();
const seenEvents = new Set();
const announcementKeys = new Set();

const layer = document.createElement('div');
layer.className = 'ef-signal-layer';
layer.innerHTML = '<div class="ef-common-stack"></div><div class="ef-context-stack"></div><div class="ef-feed-stack" hidden><div class="ef-feed-heading" aria-hidden="true"><span>Acquired</span><i></i></div><div class="ef-feed-rows"></div></div><div class="ef-system-stack"></div><div class="ef-announcer" role="status" aria-live="polite" aria-atomic="true"></div>';
document.body.append(layer);
const commonHost = $('.ef-common-stack',layer), contextHost = $('.ef-context-stack',layer), feedGroup = $('.ef-feed-stack',layer), feedHost = $('.ef-feed-rows',layer), systemHost = $('.ef-system-stack',layer), announcer = $('.ef-announcer',layer);
center.bindDocumentLifecycle(document);

const labels = {
  approvalRequested:'REVIEW REQUIRED',orderReceived:'NEW RECORD',stockReceived:'MATERIAL RECEIPT',
  lowStock:'STOCK ALERT',productionBlocked:'PRODUCTION ALERT',syncFailed:'SERVICE ALERT',
  exportComplete:'EXPORT READY',batchComplete:'COMPLETED RESULT',syncStarted:'SYSTEM',syncRestored:'SYSTEM',
};
const isTest = e => e?.entityId?.startsWith('test:');
const eventKey = e => `${e.id}:${e.generation ?? 0}`;
const statusText = e => e.resolved ? 'Resolved' : e.needsAction ? 'Needs action' : e.read ? 'Read' : 'Unread';

function keyed(host, events, create) {
  const wanted = new Set(events.map(eventKey));
  for (const node of [...host.children]) if (!wanted.has(node.dataset.signalKey)) node.remove();
  events.forEach((event,index) => {
    const key = eventKey(event);
    let node = [...host.children].find(n => n.dataset.signalKey === key);
    if (!node) {
      node = create(event); node.dataset.signalKey = key; node.dataset.signalId = event.id;
      node.addEventListener('pointerenter',()=>center.setItemPaused(event.id,'hover',true));
      node.addEventListener('pointerleave',()=>center.setItemPaused(event.id,'hover',false));
      node.addEventListener('focusin',()=>center.setItemPaused(event.id,'focus',true));
      node.addEventListener('focusout',e=>{if(!node.contains(e.relatedTarget))center.setItemPaused(event.id,'focus',false);});
    }
    if (host.children[index] !== node) host.insertBefore(node,host.children[index] || null);
    node.dataset.phase = event.phase || 'visible';
  });
}

function makeToast(event) {
  const node = document.createElement('div'); node.className = 'ef-common-toast';
  node.innerHTML = `<span class="ef-toast-label">${esc(event.text)}</span><span class="ef-toast-register" aria-hidden="true"></span>`;
  return node;
}
function makeContext(event) {
  const node = document.createElement('article'); node.className = 'ef-context-notice'; node.dataset.kind = event.kind;
  node.dataset.channel = event.channel;
  const glyph = event.kind === 'lowStock' ? 'box' : event.kind === 'productionBlocked' ? 'production' : event.kind === 'approvalRequested' ? 'users' : event.kind === 'exportComplete' ? 'download' : 'bell';
  const color = event.severity === 'error' ? '#FF263B' : '#FDCFBB';
  const descriptionId = `signal-description-${event.id.replace(/[^a-zA-Z0-9_-]/g,'')}`;
  node.innerHTML = `${event.channel==='banner'?`<span class="ef-notice-light" aria-hidden="true" data-hdr="line" data-hdr-color="${color}" data-hdr-background="#282828" data-hdr-strength="1.8"></span>`:''}<button type="button" class="ef-context-action" aria-describedby="${descriptionId}" title="${esc(event.message)}" aria-label="${esc((event.title||'Workspace update')+' · '+(event.action?.label||'Open notification tray'))}">${icon(glyph)}<span class="ef-context-copy"><span class="ef-context-title">${esc(event.title||'Workspace update')}</span><span id="${descriptionId}" class="ef-context-description">${esc(event.message)}</span></span></button><button type="button" class="ef-context-close" aria-label="Dismiss notice">${icon('close')}</button>`;
  $('.ef-context-close',node).addEventListener('click',eventClick=>{eventClick.stopPropagation();center.dismiss(event.id);});
  $('.ef-context-action',node).addEventListener('click',eventClick=>{eventClick.stopPropagation();if(event.retainedId)center.markRead(event.retainedId);center.dismiss(event.id);if(event.action)runAction(event.action.target,event);else openTray();});
  return node;
}
function makeFeed(event) {
  const item = event.item || {};
  const node = document.createElement('div'); node.className = 'ef-feed-row';
  const glyph = /label/i.test(item.name) ? 'label' : /carton/i.test(item.name) ? 'box' : /tempe|soy/i.test(item.name) ? 'tempeh' : 'pouch';
  node.innerHTML = `<span class="ef-feed-icon" aria-hidden="true">${icon(glyph)}</span><span class="ef-feed-rarity" aria-hidden="true" data-hdr="line" data-hdr-color="#FDCFBB" data-hdr-background="#282828" data-hdr-strength="1.4"></span><span class="ef-feed-copy"><strong>${esc(item.name||event.title)}</strong><span class="ef-feed-quantity"> × ${count(item.quantity)}${item.unit && !/^(pcs|packs|units?)$/i.test(item.unit)?' '+esc(item.unit):''}</span></span>`;
  return node;
}
function updateFeedGroup(hasItems) {
  if (hasItems) {
    clearTimeout(feedCloseTimer); clearTimeout(feedHideTimer);
    feedCloseTimer = feedHideTimer = null;
    feedGroup.hidden = false;
    feedGroup.dataset.phase = 'visible';
  } else if (!feedGroup.hidden && !feedCloseTimer && !feedHideTimer) {
    // CommonItemToastCtrl waits 0.5s after its list is empty before the
    // separate group-heading exit (216.667ms). Row and heading are not one clip.
    feedCloseTimer = setTimeout(()=>{
      feedCloseTimer = null;
      feedGroup.dataset.phase = 'exiting';
      feedHideTimer = setTimeout(()=>{
        feedHideTimer = null;
        feedGroup.hidden = true;
        delete feedGroup.dataset.phase;
      },216.667);
    },500);
  }
}
function makeSystem(event) {
  const node = document.createElement('div'); node.className = 'ef-system-notice';
  node.innerHTML = `<span class="ef-system-symbol" aria-hidden="true">${icon(event.kind==='syncRestored'?'check':'time')}</span><span class="ef-system-copy">${esc(event.message||event.title)}</span>`;
  return node;
}

function mountLayer() {
  mountQueued = false;
  const dialogs = [...document.querySelectorAll('dialog[open]')].filter(d=>!d.classList.contains('terminal-mobile-menu'));
  // Native top-layer order follows opening, not the dialogs' DOM position.
  // Focus identifies the active modal immediately; opening order is a fallback
  // for the short interval while the browser is restoring focus after close.
  const focused = document.activeElement?.closest?.('dialog[open]');
  const owner = dialogs.includes(focused) ? focused :
    dialogs.sort((a,b)=>(dialogOrder.get(a)||0)-(dialogOrder.get(b)||0)).at(-1) || document.body;
  if (owner !== currentLayerOwner || layer.parentElement !== owner) {
    currentLayerOwner = owner;
    owner.append(layer);
    layer.dataset.owner = owner === document.body ? 'page' : 'modal';
  }
  if(trayOpen && !document.querySelector('dialog[open] #signal-tray-list'))trayOpen=false;
  showPendingResult();
}
function queueMount() { if (!mountQueued) {mountQueued = true;requestAnimationFrame(mountLayer);} }
new MutationObserver(records=>{
  records.forEach(r=>{if(r.type==='attributes'&&r.target.tagName==='DIALOG'&&r.target.open)dialogOrder.set(r.target,++dialogSequence);});
  if(records.some(r=>r.type==='attributes' && r.target.tagName==='DIALOG' || r.type==='childList' && [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.tagName==='DIALOG'||n.querySelector?.('dialog')))))queueMount();
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
document.addEventListener('close',queueMount,true);
document.addEventListener('focusin',event=>{if(event.target.closest?.('dialog[open]')!==currentLayerOwner)queueMount();});

function showPendingResult() {
  const event=snapshot.result;
  if(!event || event.id===activeResult || document.querySelector('dialog[open]'))return;
  // A queued demo result must not replace a tray, working form, or an unrelated
  // real ERP result. Native close/focus events retry once that surface is done.
  showResult(event);
}

function announceNew(state) {
  const active = [...state.toasts,...state.feed,...state.banners,state.notice,state.system].filter(Boolean);
  const fresh = active.filter(e=>!announcementKeys.has(eventKey(e)));
  active.forEach(e=>announcementKeys.add(eventKey(e)));
  if (announcementKeys.size>300) {announcementKeys.clear();active.forEach(e=>announcementKeys.add(eventKey(e)));}
  if(fresh.length) {
    const messages = fresh.map(e=>e.channel==='feed'?`${e.item?.name}: ${count(e.item?.quantity)} ${e.item?.unit||''}`:(e.title&&e.message&&e.title!==e.message?e.title+'. '+e.message:e.text));
    announcer.textContent = messages.slice(-3).join('. ');
  }
}
function updateBadge() {
  const state = snapshot;
  const total = state.tray.filter(e=>!e.read || e.needsAction&&!e.resolved).length;
  const badge = $('#notification-count');
  if(badge){badge.textContent=String(total);badge.hidden=!total;}
  $('#suite-notifications')?.setAttribute('aria-label',`Notifications, ${state.stats.unread} unread, ${state.stats.needsAction} need action`);
}
function updateState(state) {
  snapshot = state;
  keyed(commonHost,state.toasts,makeToast);
  keyed(contextHost,[state.notice,...state.banners.slice(0,2)].filter(Boolean),makeContext);
  keyed(feedHost,state.feed,makeFeed);
  updateFeedGroup(state.feed.length > 0);
  keyed(systemHost,state.system?[state.system]:[],makeSystem);
  layer.dataset.rich = String(!!(state.notice||state.banners.length));
  layer.dataset.paused = String(state.stats.paused);
  $('#signals-visible').textContent = state.stats.visible;
  $('#signals-pending').textContent = state.stats.pending+state.stats.pendingNotices+state.stats.pendingFeed+state.stats.pendingResults;
  $('#signals-retained').textContent = state.stats.retained;
  $('#signals-action-count').textContent = state.stats.needsAction;
  const pause = $('#signals-pause');pause.setAttribute('aria-pressed',String(manualPause));$('span',pause).textContent=manualPause?'Resume delivery clocks':'Pause delivery clocks';
  updateBadge();announceNew(state);queueMount();
  if(trayOpen && traySignature()!==trayVersion) {const n=$('#signal-tray-new');if(n)n.hidden=false;}
  showPendingResult();
  hdr?.refresh();
}

function quick(message,kind='info') {
  return center.emit({kind,message:String(message),title:kind==='saved'?'Saved':''});
}
function saved(info) {
  return center.emit({kind:'saved',title:info.title||'Changes saved',message:[info.title||'Changes saved',info.detail].filter(Boolean).join(' · ')});
}

function syncAttention() {
  const desired=[];attentionActions.clear();
  S.materials().filter(m=>m.qty<m.required).forEach(m=>{
    const entityId='attention:stock:'+m.id;
    desired.push({kind:'lowStock',entityId,title:m.name+' is below batch requirement',message:`${count(m.qty)} ${m.unit} on hand · ${count(m.required-m.qty)} ${m.unit} short`,details:'Live inventory condition',action:{label:'Inspect material',target:'stock:'+m.id}});
  });
  S.state.purchases.filter(p=>p.status==='ordered'&&p.expected<=S.today).forEach(p=>{
    desired.push({kind:'approvalRequested',entityId:'attention:purchase:'+p.id,title:'Expected receipt · '+p.supplier,message:p.id+' · expected '+U.date(p.expected),details:'Live purchasing condition',action:{label:'Inspect purchase',target:'purchase:'+p.id}});
  });
  const overdue=S.state.invoices.filter(i=>i.paid<i.amount&&i.due<S.today);
  if(overdue.length)desired.push({kind:'approvalRequested',entityId:'attention:receivables',title:overdue.length+' overdue invoices',message:U.money(overdue.reduce((sum,i)=>sum+i.amount-i.paid,0))+' remains outstanding.',details:'Live collections condition',action:{label:'Review receivables',target:'finance:overdue'}});
  const requests=S.state.requests.filter(r=>r.status==='pending');
  if(requests.length)desired.push({kind:'approvalRequested',entityId:'attention:team',title:requests.length+' team requests await a decision',message:'Review upcoming leave and shift changes.',details:'Live team condition',action:{label:'Review requests',target:'/team'}});
  const liveIds=new Set(desired.map(e=>e.entityId));
  const before=center.snapshot().tray;
  before.filter(e=>e.entityId.startsWith('attention:')&&!e.resolved&&!liveIds.has(e.entityId)).forEach(e=>center.resolve(e.id));
  desired.forEach(e=>{
    const previous=before.find(r=>r.entityId===e.entityId&&!r.resolved);
    if(!previous || previous.title!==e.title || previous.message!==e.message)center.emit(e,{visual:false,read:previous?.read||false});
  });
}

function traySignature(){return JSON.stringify(snapshot.tray.map(e=>[e.id,e.updatedAt,e.read,e.resolved]));}
function trayItems() {
  return snapshot.tray.filter(e=>trayFilter==='attention'?e.needsAction&&!e.resolved:trayFilter==='unread'?!e.read:true);
}
function trayMarkup() {
  const rows=trayItems();
  return rows.length?rows.map(e=>`<article class="signal-tray-item" data-unread="${!e.read}" data-needs-action="${e.needsAction&&!e.resolved}"><div class="signal-tray-item-heading">${!e.read?'<i class="signal-tray-unread" aria-label="Unread"></i>':''}<span>${esc(statusText(e))}</span>${isTest(e)?'<span class="signal-test-chip">Test</span>':''}<time datetime="${new Date(e.updatedAt).toISOString()}">${new Date(e.updatedAt).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})} WIB</time></div><h3>${esc(e.title||e.text)}</h3>${e.message&&e.message!==e.title?`<p>${esc(e.message)}</p>`:''}${e.items?.length?`<small>${e.items.map(i=>`${esc(i.name)} · ${count(i.quantity)} ${esc(i.unit)}`).join(' / ')}</small>`:''}${e.occurrences>1?`<small>Updated ${e.occurrences} times</small>`:''}<div class="signal-tray-item-actions">${e.action?`<button type="button" class="suite-button" data-tray-action="${esc(e.id)}">${esc(e.action.label)}</button>`:''}<button type="button" class="text-button" data-tray-read="${esc(e.id)}">${e.read?'Mark unread':'Mark read'}</button>${isTest(e)&&e.needsAction&&!e.resolved?`<button type="button" class="text-button" data-tray-resolve="${esc(e.id)}">Resolve test</button>`:''}${!e.needsAction||e.resolved?`<button type="button" class="text-button" data-tray-archive="${esc(e.id)}">Archive</button>`:''}</div></article>`).join(''):U.empty(trayFilter==='attention'?'No outstanding work':trayFilter==='unread'?'All caught up':'No retained notifications','Brief feedback and invalid input messages do not appear here.');
}
function refreshTray(focusSelector) {
  const list=$('#signal-tray-list');if(!list)return;
  list.innerHTML=trayMarkup();trayVersion=traySignature();$('#signal-tray-new').hidden=true;
  document.querySelectorAll('[data-tray-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.trayFilter===trayFilter)));
  if(focusSelector){const target=$(focusSelector)||$('#signal-tray-list button')||$('#signal-tray-all-read');target?.focus({preventScroll:true});}
}
function openTray() {
  window.TerminalMotion?.dismiss('tray');
  const generation=++trayGeneration;
  trayFilter='all';trayOpen=true;
  const dialog=U.open({title:'Notifications',eyebrow:'TERMINAL / ATTENTION & UPDATES',drawer:true,html:`<p class="signal-tray-intro">Ongoing work and meaningful results. Reading a notification does not resolve the business task.</p><div class="signal-tray-controls"><button type="button" class="suite-button" data-tray-filter="all" aria-pressed="true">All</button><button type="button" class="suite-button" data-tray-filter="attention" aria-pressed="false">Needs action</button><button type="button" class="suite-button" data-tray-filter="unread" aria-pressed="false">Unread</button><button type="button" class="text-button" id="signal-tray-all-read">Mark all read</button></div><div class="signal-tray-new" id="signal-tray-new" hidden><span>Notifications have changed.</span><button type="button" id="signal-tray-refresh">Show latest</button></div><div class="signal-tray-list" id="signal-tray-list"></div><p class="signal-tray-footer">Up to 100 meaningful notices are kept in this browser. The Activity workspace keeps business history separately. <span id="signal-tray-storage"></span></p>`});
  refreshTray();
  $('#signal-tray-storage').textContent=snapshot.stats.persistence==='memory'?'Browser storage is unavailable; this session uses memory.':'';
  const body=$('.suite-modal-body',dialog);
  body.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.dataset.trayFilter){trayFilter=button.dataset.trayFilter;refreshTray(`[data-tray-filter="${trayFilter}"]`);}
    if(button.id==='signal-tray-refresh')refreshTray('#signal-tray-list button');
    if(button.id==='signal-tray-all-read'){center.markAllRead();refreshTray('#signal-tray-all-read');}
    const read=button.dataset.trayRead,archive=button.dataset.trayArchive,resolve=button.dataset.trayResolve,action=button.dataset.trayAction;
    if(read){const r=snapshot.tray.find(r=>r.id===read);center.markRead(read,!r?.read);refreshTray(`[data-tray-read="${read}"]`);}
    if(archive){center.archive(archive);refreshTray('#signal-tray-list button');}
    if(resolve){center.resolve(resolve);refreshTray(`[data-tray-read="${resolve}"]`);}
    if(action){const r=snapshot.tray.find(r=>r.id===action);if(r){center.markRead(r.id);trayOpen=false;U.close();runAction(r.action.target,r);}}
  });
  const closed=()=>{
    if(generation!==trayGeneration){dialog.removeEventListener('close',closed);return;}
    // SuiteUI reuses this native dialog. An old close event can be delivered
    // after its new tray has opened; leave the current tray alive in that case.
    if(dialog.open && $('#signal-tray-list',dialog))return;
    trayOpen=false;dialog.removeEventListener('close',closed);
  };
  dialog.addEventListener('close',closed);queueMount();
}

function runAction(target,event) {
  if(target==='test:export'){downloadTestExport();return;}
  if(target==='test:result') {
    // Reopen the retained result without emitting another business event.
    const items=event.items||[];
    return window.TerminalMotion.complete({test:true,skipSignalRecord:true,eyebrow:'PRODUCTION / COMPLETED',title:event.title||'Batch complete',record:'PB-TEST-120',description:event.message,items,metrics:[{label:'Output',value:items.reduce((n,i)=>n+i.quantity,0)+' packs'},{label:'Quality checks',value:'Passed'}],primary:{label:'Acknowledge'}});
  }
  if(target?.startsWith('test:')) {
    const r=event.retainedId?snapshot.tray.find(r=>r.id===event.retainedId):event;
    const itemList=r?.items?.length?`<ul class="signal-receipt-lines">${r.items.map(i=>`<li><span>${esc(i.name)}</span><strong>${count(i.quantity)} ${esc(i.unit)}</strong></li>`).join('')}</ul>`:'';
    const dialog=U.open({title:event.title||'Test notification',eyebrow:'NOTIFICATION TEST / NO BUSINESS CHANGE',html:`<p class="signal-tray-intro">${esc(event.message||event.text)}</p>${itemList}<p class="signal-tray-intro">${r?.needsAction?'Use the action below to resolve only this test issue.':'This is a notification simulation; business records are unchanged.'}</p>`,actions:[{label:'Close',run:U.close},...(r?.needsAction?[{label:'Resolve test',primary:true,run:()=>{center.resolve(r.id);U.close();testEvent('saved',{title:'Test issue resolved',message:'Test issue resolved.'});}}]:[])]});
    queueMount();return dialog;
  }
  if(target?.startsWith('stock:')){window.TerminalRouter.go('/inventory');window.ERP.inspectStock(target.slice(6));return;}
  if(target?.startsWith('purchase:')){window.TerminalRouter.go('/purchasing');window.SuiteCommerce.openPurchase(target.slice(9));return;}
  if(target==='finance:overdue'){window.dispatchEvent(new CustomEvent('suite:finance-filter',{detail:{status:'overdue'}}));window.TerminalRouter.go('/finance');return;}
  if(typeof target==='string'&&/^\/(home|sales|purchasing|production|planning|recipes|inventory|movements|finance|contacts|team|insights|activity|notifications)(\/|$)/.test(target))window.TerminalRouter.go(target);
}

function resultItems(info) {
  if(Array.isArray(info.items))return info.items.slice(0,6);
  const po=S.state.purchases.find(p=>p.id===info.record);
  if(po&&/received/i.test(info.title))return po.lines.slice(0,6).map(l=>({id:l.materialId,name:l.name,quantity:l.qty,unit:l.unit}));
  const batch=S.state.batches.find(b=>b.id===info.record);
  if(batch&&/complete/i.test(info.title))return[{name:batch.product,quantity:batch.quantity,unit:'packs'}];
  if(info.record==='PB-261116-03'&&/complete/i.test(info.title))return[{name:'Tempe Chips Original',quantity:80,unit:'packs'},{name:'Tempe Chips Rendang',quantity:40,unit:'packs'}];
  return [];
}
function decorateResult(dialog,info) {
  dialog.dataset.sourceResult='true';
  // The native result closes through its full-surface BtnClose. ERP results
  // also have explicit destinations; use the game's action-capsule family.
  for(const [selector,kind,controlClass] of [
    ['.tm-result-primary','confirm','primary-button'],
    ['.tm-result-secondary','interactive','secondary-button'],
  ]) {
    const action=$(selector,dialog);
    action.classList.add(controlClass);
    action.dataset.nativeAction=controlClass==='primary-button'?'accent':'gray';
    $('svg',action)?.remove();
    const glyph=document.createElement('span');glyph.className='game-action-glyph';glyph.dataset.nativeGlyph=kind;glyph.setAttribute('aria-hidden','true');action.append(glyph);
  }
  const emblem=$('.tm-result-emblem',dialog);
  if (!emblem.querySelector('img')) emblem.innerHTML='<img src="./source-assets/icon_equip_enhance_result.png" width="151" height="100" alt="" draggable="false">';
  const hero=$('.tm-result-hero',dialog),copy=$('.tm-result-copy',dialog);
  if(!$('.ef-result-barcode',copy)) {
    const barcode=document.createElement('span');barcode.className='ef-result-barcode';barcode.setAttribute('aria-hidden','true');copy.append(barcode);
  }
  // The native root reanchors the complete header from centre to top in one
  // authored frame. Measure this layout's offset rather than inventing a slide.
  const measure=()=>{
    const frame=$('.tm-result-frame',dialog);
    const box=frame.getBoundingClientRect();
    dialog.style.setProperty('--ef-result-centre-shift',`${Math.max(0,innerHeight/2-box.top-hero.offsetTop-hero.offsetHeight/2)}px`);
  };
  const body=$('.tm-result-body',dialog);let items=$('.ef-result-items',body),note=$('.ef-result-disclaimer',body);
  if(!items){items=document.createElement('div');items.className='ef-result-items';body.insertBefore(items,$('.tm-result-description',body));}
  const record=$('.tm-result-record',dialog);
  if(record.parentElement!==body)body.insertBefore(record,$('.tm-result-description',body));
  if(!note){note=document.createElement('p');note.className='ef-result-disclaimer';body.insertBefore(note,$('.tm-result-actions',body));}
  const content=resultItems(info);
  items.hidden=!content.length;
  items.innerHTML=content.map((item,i)=>`<div class="ef-result-item" style="--item-index:${i}"><div class="ef-result-tile" data-hdr="result" data-hdr-color="#FDCFBB" data-hdr-background="#242424" data-hdr-strength="1.5">${icon(/label/i.test(item.name)?'label':/carton/i.test(item.name)?'box':/chips|tempe/i.test(item.name)?'tempeh':'pouch')}<strong>${count(item.quantity)} <small>${esc(item.unit)}</small></strong><span class="ef-result-light" data-hdr="line" data-hdr-color="#FDCFBB" data-hdr-background="#242424" data-hdr-strength="2" aria-hidden="true"></span></div><span>${esc(item.name)}</span></div>`).join('');
  note.hidden=!info.test;note.textContent=info.test?'Notification test · no inventory or business records changed':'';
  let rule=$('.ef-result-hdr-rule',dialog);
  if(!rule){rule=document.createElement('div');rule.className='signal-emphasis-rule ef-result-hdr-rule';rule.setAttribute('aria-hidden','true');rule.dataset.hdr='line';rule.dataset.hdrColor='#FDCFBB';rule.dataset.hdrBackground='#2b2b2b';rule.dataset.hdrStrength='2.4';hero.append(rule);}
  requestAnimationFrame(measure);
  hdr?.refresh();
}
function recordResult(info) {
  if(info.test||info.skipSignalRecord)return;
  const entityId='record:'+(info.record||info.title);
  center.emit({kind:'batchComplete',entityId,eventId:'result:'+info.title,title:info.title||'Record completed',message:info.description||'The record has been updated.',items:resultItems(info),details:'Completed ERP workflow',action:{label:'View related workspace',target:/^PO/.test(info.record)?'/purchasing':/^INV/.test(info.record)?'/finance':/^PB/.test(info.record)?'/planning':'/sales'}},{visual:false,read:true});
}
function showResult(event) {
  activeResult=event.id;
  const page=event.pages>1?` · ${event.page} of ${event.pages}`:'';
  window.TerminalMotion.complete({test:true,skipSignalRecord:true,eyebrow:'PRODUCTION / COMPLETED'+page,title:event.title||'Batch complete',record:'PB-TEST-120',description:event.message||'The sample batch has completed all stages.',items:event.items,metrics:[{label:'Output',value:event.items.reduce((n,i)=>n+i.quantity,0)+' packs'},{label:'Quality checks',value:'Passed'}],primary:{label:event.page<event.pages?'Next items':'Acknowledge'},secondary:{label:'Open notification tray',run:()=>{if(event.retainedId)center.markRead(event.retainedId);openTray();}}}).then(()=>{
    if(event.retainedId)center.markRead(event.retainedId);
    if(activeResult===event.id)activeResult=null;
    center.dismiss(event.id);
  });
}

function testEvent(kind,values={}) {
  const event={kind,entityId:'test:'+kind,details:'Notification test · no business records changed',...values};
  const result=center.emit(event);
  const retained=['approvalRequested','orderReceived','stockReceived','lowStock','productionBlocked','syncFailed','exportComplete','batchComplete'].includes(kind);
  $('#signals-last-event').textContent=(event.title||event.message)+' · '+(retained?'Retained in the notification tray.':'Temporary feedback; not stored in the tray.');
  return result;
}
const materialItems=[{id:'pouch',name:'Stand-up pouches',quantity:120,unit:'pcs'},{id:'label',name:'Product labels',quantity:120,unit:'pcs'},{id:'carton',name:'Shipping cartons',quantity:10,unit:'pcs'}];
function downloadTestExport() {
  const csv='Item,Quantity,Unit\r\n'+materialItems.map(i=>`${i.name},${i.quantity},${i.unit}`).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='notification-test-receipt.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function validateQuantity(forceInvalid=false) {
  const input=$('#signal-quantity');if(forceInvalid){input.value='0';input.dispatchEvent(new Event('input',{bubbles:true}));}
  const valid=input.validity.valid&&Number.isInteger(Number(input.value));
  input.setAttribute('aria-invalid',String(!valid));
  $('#signal-quantity-error').textContent=valid?'':'Enter a whole number from 1 to 99,999 packs.';
  testEvent(valid?'saved':'validation',{title:valid?'Quantity checked':'Check the quantity',message:valid?`${count(input.value)} packs · quantity is valid.`:'Enter a whole number from 1 to 99,999 packs.'});
  if(!valid)input.focus({preventScroll:true});
  return valid;
}
function testDialog() {
  const dialog=U.open({title:'Purchase quantity',eyebrow:'NOTIFICATION TEST / NESTED FEEDBACK',html:'<p class="signal-tray-intro">Validation stays beside this field. The dialog remains open so you can correct the entry.</p><form id="signal-dialog-form" novalidate><label class="suite-field"><span>Quantity in packs</span><input name="testQuantity" data-source-quantity type="number" min="1" max="99999" step="1" value="0" required aria-describedby="signal-dialog-error"></label><p class="signal-field-error" id="signal-dialog-error" aria-live="polite"></p><button type="submit" class="suite-button is-primary">Validate</button></form>'});
  $('#signal-dialog-form',dialog).addEventListener('submit',e=>{
    e.preventDefault();const field=$('input',e.target),valid=field.checkValidity()&&Number.isInteger(Number(field.value));
    field.setAttribute('aria-invalid',String(!valid));$('#signal-dialog-error').textContent=valid?'':'Enter a whole number from 1 to 99,999 packs.';
    if(valid){window.TerminalMotion.saved({title:'Quantity checked',detail:count(field.value)+' packs',record:'TEST PURCHASE'});}
    else {testEvent('validation',{message:'Check the purchase quantity.'});field.focus({preventScroll:true});}
  });
  queueMount();
}
function testConfirmation() {
  U.open({title:'Confirm this test?',html:'<p class="signal-tray-intro">This is a simulated confirmation. Confirming it shows temporary feedback without changing inventory or business records.</p>',actions:[
    {label:'Cancel',run:U.close},
    {label:'Confirm',primary:true,run:()=>{U.close();testEvent('saved',{title:'Test confirmed',message:'Test confirmed'});}},
  ]});
  queueMount();
}

const scenarios={
  saved:()=>testEvent('saved',{message:'Draft saved',title:'Draft saved'}),
  duplicates:()=>{for(let i=0;i<12;i++)testEvent('saved',{message:'Draft saved',title:'Draft saved'});$('#signals-last-event').textContent='12 identical messages · one visible strip, moved to the newest position with a fresh lifetime.';},
  burst:()=>{for(let i=1;i<=8;i++)testEvent('info',{entityId:'test:burst:'+i,message:'Order line '+i+' checked'});$('#signals-last-event').textContent='8 distinct messages · five visible, three waiting. None are stored in the tray.';},
  approval:()=>testEvent('approvalRequested',{title:'Purchase approval requested',message:'PO-TEST-018 · Prima Kemasan · Packaging for the next production batch.',action:{label:'Review request',target:'test:approval'}}),
  order:()=>testEvent('orderReceived',{title:'A new order is ready to review',message:'Cahaya Market · 120 packs · SO-TEST-043',action:{label:'View test order',target:'test:order'}}),
  stock:()=>testEvent('lowStock',{title:'Product labels are running low',message:'84 labels on hand · 120 required for the batch · 36 short.',action:{label:'Review stock alert',target:'test:stock'}}),
  blocked:()=>testEvent('productionBlocked',{title:'Batch release is blocked',message:'Complete the final quality check before releasing PB-TEST-120.',action:{label:'Review release check',target:'test:blocked'}}),
  receipt:()=>testEvent('stockReceived',{title:'Packaging materials received',message:'PO-TEST-018 · 3 material lines received.',items:materialItems,action:{label:'View receipt',target:'test:receipt'}}),
  'many-items':()=>testEvent('stockReceived',{entityId:'test:receipt-8',title:'Supply delivery received',message:'8 material lines received in one delivery.',items:[...materialItems,{name:'Tempeh',quantity:8.4,unit:'kg'},{name:'Seasoning',quantity:0.6,unit:'kg'},{name:'Oil',quantity:3,unit:'L'},{name:'Seal rolls',quantity:2,unit:'rolls'},{name:'Dispatch labels',quantity:24,unit:'pcs'}],action:{label:'View receipt',target:'test:receipt-8'}}),
  result:()=>testEvent('batchComplete',{title:'Batch complete',message:'Tempe Chips · 120 packs prepared, checked, and ready for dispatch.',items:[{name:'Tempe Chips Original',quantity:80,unit:'packs'},{name:'Tempe Chips Rendang',quantity:40,unit:'packs'}],action:{label:'View result',target:'test:result'}}),
  export:()=>testEvent('exportComplete',{entityId:'test:export:'+ ++exportSequence,title:'Your export is ready',message:'The sample receipt contains 3 material lines. Download it when you are ready.',action:{label:'Download sample CSV',target:'test:export'}}),
  sync:()=>testEvent('syncStarted',{entityId:'test:sync',title:'Checking service connection',message:'Checking the sample service connection…'}),
  'sync-fail':()=>testEvent('syncFailed',{entityId:'test:sync',title:'Service connection needs attention',message:'The simulated connection failed. Your local entries remain available.',action:{label:'Review connection',target:'test:sync'}}),
  'sync-restore':()=>testEvent('syncRestored',{entityId:'test:sync',title:'Connection restored',message:'Connection restored · the previous service issue is resolved.'}),
  invalid:()=>validateQuantity(true),dialog:testDialog,confirmation:testConfirmation,
};
document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-signal-test]');if(trigger){scenarios[trigger.dataset.signalTest]?.();return;}
  if(e.target.closest('[data-signal-open-tray]'))openTray();
});
$('#signal-validation-form').addEventListener('submit',e=>{e.preventDefault();validateQuantity();});
$('#signal-quantity').addEventListener('input',e=>{if(e.target.validity.valid){e.target.removeAttribute('aria-invalid');$('#signal-quantity-error').textContent='';}});
$('#signals-pause').addEventListener('click',()=>{manualPause=!manualPause;center.setPaused('manual',manualPause);});
$('#signals-reset').addEventListener('click',()=>{
  if(activeResult){window.TerminalMotion.dismiss('reset');activeResult=null;}
  center.clearScope('test:');manualPause=false;center.setPaused('manual',false);
  $('#signal-quantity').value='12';$('#signal-quantity').removeAttribute('aria-invalid');$('#signal-quantity-error').textContent='';
  $('#signal-quantity').dispatchEvent(new Event('input',{bubbles:true}));
  $('#signals-last-event').textContent='Notification tests cleared. Your ERP records and business notifications are unchanged.';
});
document.querySelectorAll('.signals-section-nav a').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();$(link.getAttribute('href'))?.scrollIntoView({behavior:document.documentElement.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});}));

window.ERPSignals=Object.freeze({quick,saved,openTray,updateBadge,syncAttention,recordResult,decorateResult,getSnapshot:()=>center.snapshot()});
center.subscribe(updateState);
syncAttention();
S.subscribe(()=>queueMicrotask(syncAttention));
['erp:stockupdated','erp:productionchange','erp:outputupdated'].forEach(type=>window.addEventListener(type,()=>queueMicrotask(syncAttention)));
window.addEventListener('suite:committed',event=>{
  const e=event.detail;if(!e||seenEvents.has(e.id))return;seenEvents.add(e.id);
  // Draft edits and routine local writes belong in Activity; result() records milestones.
  queueMicrotask(syncAttention);
});
window.addEventListener('terminal:route',()=>{queueMount();updateBadge();hdr?.refresh();});
window.addEventListener('storage',event=>{if(event.key==='sweet-times-erp-suite-v5')$('#signals-last-event').textContent='Business records changed in another tab. Reload this demo to use the latest saved records.';});

function setHDRStatus(status) {
  const mode=status.mode||'html-css';
  const standard=mode==='html-css'||mode==='css';
  const rendered=Number(status.renderedRegions)||0;
  const extended=status.presentation==='hdr-surfaces'&&rendered>0&&status.extendedConfirmed;
  const sdr=status.presentation==='sdr-surfaces'&&rendered>0;
  $('#hdr-mode-label').textContent=extended?'HDR canvas active':sdr?'SDR canvas active':'Standard HTML / CSS';
  $('#hdr-mode-detail').textContent=status.message||(status.diagnostic?status.reason:status.scope)||status.reason||(extended?`${rendered} visible canvas surface${rendered===1?'':'s'} submitted extended-range pixels. CSS text and controls retain their authored colors.`:'No visible HDR surface is being rendered. Ordinary text and controls retain their authored CSS colors.');
  $('#hdr-api-status').textContent=status.webgpu===false||standard?'HTML / CSS fallback':rendered?'WebGPU rendering':'WebGPU available';
  $('#hdr-range-status').textContent=status.hdrCapability?'High dynamic range reported':'Standard dynamic range';
  $('#hdr-gamut-status').textContent=(status.colorSpace||'').includes('p3')?'Display P3':standard&&status.p3Capability?'Display P3 available · CSS':'sRGB';
  $('#hdr-format-status').textContent=status.format||'HTML / CSS';
  $('#hdr-tonemap-status').textContent=extended?'Extended':sdr?'Luminance shoulder + gamut compression':standard?'CSS fallback':'No visible canvas surface';
}
import('./hdr-renderer.js').then(async ({createHDRLayer})=>{
  hdr=await createHDRLayer({root:document,onStatus:setHDRStatus});
  document.querySelectorAll('.hub-focus .technical-label i').forEach(node=>{node.dataset.hdr='line';node.dataset.hdrColor='#FDCFBB';node.dataset.hdrBackground='#565656';node.dataset.hdrStrength='1.4';});
  if(hdr.lastError)console.warn('HDR configuration detail:',hdr.lastError);
  window.ERPDisplay=Object.freeze({status:()=>hdr.getStatus(),refresh:()=>hdr.refresh()});
  $('#hdr-refresh').addEventListener('click',()=>{hdr.refresh();hdr.retry();});
}).catch(error=>{
  console.warn('HDR enhancement unavailable; HTML/CSS remains active.',error.message);
  setHDRStatus({mode:'css',webgpu:false,message:'WebGPU enhancement is unavailable here. All ERP controls and notification effects use the standard interface.'});
});

