(function () {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const money = value => 'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value);
  const number = value => new Intl.NumberFormat('en-US').format(value);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const catalog = {
    original: { name: 'Tempe Chips Original', code: 'TC-ORG-065', price: 20000 },
    rendang: { name: 'Tempe Chips Rendang', code: 'TC-REN-065', price: 20000 },
    smoky: { name: 'Tempe Chips Smoky BBQ', code: 'TC-BBQ-065', price: 20000 }
  };
  const initialLines = () => [{ key: 'original', qty: 80, price: 20000 }, { key: 'rendang', qty: 40, price: 20000 }];
  let lines = initialLines();
  let selectedKeys = new Set();
  let toastTimeout;
  const storageKey = 'sweet-times-shared-erp-demo-v2';
  const isPreview = document.documentElement.dataset.preview === 'true';
  const form = $('#order-form');

  $$('.check-host').forEach(host => {
    host.innerHTML = window.centerBloomMarkup({ id: host.dataset.check, label: host.dataset.label, name: host.dataset.check, checked: host.dataset.checked === 'true' });
  });

  function emit(name, detail) { window.dispatchEvent(new CustomEvent('erp:' + name, { detail: detail || {} })); }

  function notify(message) {
    if (isPreview) return;
    if (window.ERPSignals) { window.ERPSignals.quick(message); return; }
    clearTimeout(toastTimeout);
    $('#toast').textContent = message;
    $('#toast').classList.add('is-visible');
    toastTimeout = setTimeout(() => $('#toast').classList.remove('is-visible'), 4400);
  }

  function markUnsaved() {
    $('#draft-status').innerHTML = '<span></span> Draft';
    $('#save-note').textContent = 'Unsaved changes';
    emit('orderchange');
  }

  function totals() {
    return lines.reduce((result, item) => ({ quantity: result.quantity + item.qty, amount: result.amount + item.qty * item.price }), { quantity: 0, amount: 0 });
  }

  function updateTotals() {
    const total = totals();
    $('#grand-total').textContent = money(total.amount);
    $('#subtotal').textContent = money(total.amount);
    $('#summary-quantity').textContent = number(total.quantity) + (total.quantity === 1 ? ' pack' : ' packs');
    $('#summary-lines').textContent = lines.length + (lines.length === 1 ? ' line' : ' lines');
    $('#items-count').textContent = String(lines.length).padStart(2, '0') + (lines.length === 1 ? ' LINE' : ' LINES');
    lines.forEach(line => {
      const amount = $('[data-amount="' + line.key + '"]');
      if (amount) amount.textContent = money(line.qty * line.price);
    });
  }

  function updateSelection() {
    const selected = $$('#line-items input[type="checkbox"]:checked').length;
    $('#selection-count').textContent = selected;
    $('#remove-items').disabled = selected === 0;
  }

  function renderLines() {
    $('#line-items').innerHTML = lines.map(line => {
      const product = catalog[line.key];
      return '<tr data-key="' + line.key + '"><td class="product-cell">' + window.centerBloomMarkup({ id: 'item-' + line.key, label: product.name, value: line.key, checked: selectedKeys.has(line.key) }) + '<span class="product-code">' + product.code + ' / 65 G</span></td><td><label class="sr-only" for="qty-' + line.key + '">Quantity for ' + product.name + '</label><input class="line-input line-qty" id="qty-' + line.key + '" name="qty-' + line.key + '" data-property="qty" type="number" inputmode="numeric" min="1" max="99999" step="1" required value="' + line.qty + '"></td><td><label class="sr-only" for="price-' + line.key + '">Unit price in rupiah for ' + product.name + '</label><input class="line-input line-price" id="price-' + line.key + '" name="price-' + line.key + '" data-property="price" type="number" inputmode="numeric" min="0" max="999999999" step="1" required value="' + line.price + '"></td><td class="line-amount" data-amount="' + line.key + '">' + money(line.qty * line.price) + '</td></tr>';
    }).join('');
    if (!lines.length) $('#line-items').innerHTML = '<tr><td colspan="4" class="empty-state">No products yet. Add an item to build this order.</td></tr>';
    updateTotals();
    updateSelection();
  }

  $('#line-items').addEventListener('input', event => {
    const input = event.target;
    if (!input.dataset.property) return;
    const line = lines.find(item => item.key === input.closest('tr').dataset.key);
    if (!line) return;
    const parsed = Number(input.value);
    if (input.value !== '' && Number.isFinite(parsed) && parsed >= 0) {
      line[input.dataset.property] = parsed;
      updateTotals();
    }
    markUnsaved();
  });
  $('#line-items').addEventListener('change', event => {
    if (event.target.type === 'checkbox') { event.target.checked ? selectedKeys.add(event.target.value) : selectedKeys.delete(event.target.value); updateSelection(); }
  });

  $('#remove-items').addEventListener('click', () => {
    const selected = $$('#line-items input[type="checkbox"]:checked').map(input => input.value);
    if (!selected.length) return;
    lines = lines.filter(item => !selected.includes(item.key));
    selected.forEach(key=>selectedKeys.delete(key));
    renderLines();
    markUnsaved();
    notify(selected.length + (selected.length === 1 ? ' product removed from this draft.' : ' products removed from this draft.'));
    $('#add-item').focus();
  });

  function openDialog(id) {
    const dialog = $('#' + id);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }
  function closeDialog(id) {
    const dialog = $('#' + id);
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }
  $$('[data-close]').forEach(button => button.addEventListener('click', () => closeDialog(button.dataset.close)));
  $$('dialog.dialog').forEach(dialog => window.ModalBackdrop.bind(dialog, {
    closeButton: () => dialog.querySelector('.close-button[data-close]')
  }));
  $('#add-item').addEventListener('click', () => {$('#new-quantity').setCustomValidity(''); openDialog('item-dialog');});
  $('#new-quantity').addEventListener('input',event=>event.target.setCustomValidity(''));
  $('#new-product').addEventListener('change',()=>$('#new-quantity').setCustomValidity(''));
  $('#item-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const key = $('#new-product').value;
    const qty = Number($('#new-quantity').value);
    const existing = lines.find(item => item.key === key);
    if (existing && existing.qty + qty > 99999) { const field=$('#new-quantity'); field.setCustomValidity('The combined quantity must be 99,999 packs or fewer.'); field.reportValidity(); return; }
    if (existing) existing.qty += qty;
    else lines.push({ key, qty, price: catalog[key].price });
    renderLines();
    markUnsaved();
    closeDialog('item-dialog');
    notify(number(qty) + ' packs of ' + catalog[key].name + ' added.');
  });

  function updateDispatch() {
    const raw = $('#delivery-date').value;
    const date = raw ? new Date(raw + 'T12:00:00') : null;
    if (date && !Number.isNaN(date.getTime())) {
      $('#dispatch-day').textContent = String(date.getDate()).padStart(2, '0');
      $('#dispatch-month').textContent = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
      $('#dispatch-weekday').textContent = date.toLocaleDateString('en-US', { weekday: 'long' });
    } else {
      $('#dispatch-day').textContent = '—';
      $('#dispatch-month').textContent = 'DATE NOT SET';
      $('#dispatch-weekday').textContent = 'Choose a delivery date';
    }
    $('#dispatch-customer').textContent = $('#customer').value.trim() || 'Customer not set';
    $('.batch-customer').textContent = $('#customer').value.trim() || 'Customer not set';
    const origin = $('.dispatch-line p');
    if (origin) origin.textContent = 'From ' + $('#site').value;
  }
  form.addEventListener('input', event => { if(event.target.matches('#line-items input[type=checkbox]'))return; markUnsaved(); updateDispatch(); });
  form.addEventListener('change', event => { if(event.target.matches('#line-items input[type=checkbox]'))return; markUnsaved(); updateDispatch(); });

  function validateOrder() {
    if (!form.reportValidity()) return false;
    if (!lines.length) { notify('Add at least one product to this order.'); $('#add-item').focus(); return false; }
    return true;
  }
  function saveDraft(options) {
    options = options || {};
    if (!validateOrder() || isPreview) return null;
    const data = Object.fromEntries(new FormData(form));
    const savedAt = new Date().toISOString();
    const preferences = $$('.preference-grid input').map(input => ({ id: input.id, checked: input.checked }));
    try {
      localStorage.setItem(storageKey, JSON.stringify({ data, lines, preferences, savedAt }));
      $('#draft-status').innerHTML = '<span></span> Draft saved';
      $('#save-note').textContent = 'Saved at ' + new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (!options.silent) {
        emit('draftsaved', { savedAt, total: totals() });
        if (!window.TerminalMotion) notify('Draft saved.');
      }
      return { data, lines: lines.map(line => ({ ...line })), preferences, savedAt };
    } catch (_) {
      $('#save-note').textContent = 'Could not save. Your changes remain open.';
      notify('Browser storage is unavailable. Your changes have not been saved.');
      return null;
    }
  }
  form.addEventListener('submit', event => { event.preventDefault(); saveDraft(); });

  $('#preview-order').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    if (!lines.length) { notify('Add a product to preview the order.'); $('#add-item').focus(); return; }
    const date = $('#delivery-date').value ? new Date($('#delivery-date').value + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set';
    $('#preview-content').innerHTML = '<div class="preview-meta"><div><strong>' + escapeHTML($('#customer').value) + '</strong><p>' + escapeHTML($('#address').value) + '</p><p>Reference: ' + escapeHTML($('#reference').value || '—') + '</p></div><div><strong>Delivery: ' + escapeHTML(date) + '</strong><p>' + escapeHTML($('#payment').value) + '</p></div></div><div class="suite-scroll table-detail-scroll"><table class="preview-lines"><caption class="sr-only">Order preview line items</caption><thead><tr><th scope="col">PRODUCT</th><th scope="col">AMOUNT</th></tr></thead><tbody>' + lines.map(item => '<tr><td>' + escapeHTML(catalog[item.key].name) + '<span>' + number(item.qty) + ' packs × ' + money(item.price) + '</span></td><td>' + money(item.qty * item.price) + '</td></tr>').join('') + '</tbody></table></div><div class="preview-total"><span>Order total</span><strong>' + money(totals().amount) + '</strong></div>' + ($('#notes').value ? '<p class="preview-note">' + escapeHTML($('#notes').value) + '</p>' : '');
    openDialog('preview-dialog');
  });

  $('#reset-demo').addEventListener('click', () => {
    form.reset();
    selectedKeys.clear();
    lines = initialLines();
    renderLines();
    updateDispatch();
    $('#draft-status').innerHTML = '<span></span> Draft';
    $('#save-note').textContent = 'No changes saved yet.';
    try { if(!isPreview)localStorage.removeItem(storageKey); } catch (_) { /* Current sample remains usable. */ }
    emit('orderreset');
    notify('Sample order restored.');
  });

  $('.skip-link').addEventListener('click', event => {
    event.preventDefault(); const main = $('#main'); main.setAttribute('tabindex', '-1'); main.focus();
  });

  $('#inventory-search').addEventListener('input', event => {
    const query = event.target.value.trim().toLowerCase();
    let count = 0;
    $$('#stock-rows tr').forEach(row => {
      row.hidden = !row.dataset.material.includes(query);
      if (!row.hidden) count++;
    });
    $('#inventory-empty').hidden = count > 0;
    $('#inventory-count').textContent = String(count).padStart(2, '0') + (count === 1 ? ' MATERIAL' : ' MATERIALS');
  });


  // Shared demonstration state; no network or live ERP writes.
  const productionKey = 'sweet-times-production-demo-v2';
  const stock = [
    {id:'tempeh',name:'Fermented tempeh',code:'RAW / TMP-004',qty:12.6,unit:'kg',location:'Cold storage · A-02',required:8.4},
    {id:'seasoning',name:'Seasoning mix',code:'RAW / SEA-018',qty:1.2,unit:'kg',location:'Dry storage · A-06',required:0.24},
    {id:'pouch',name:'Packaging pouches',code:'PACK / PCK-021',qty:1280,unit:'pcs',location:'Packaging · B-03',required:120},
    {id:'label',name:'Product labels',code:'PACK / LAB-065',qty:116,unit:'pcs',location:'Packaging · B-04',required:120},
    {id:'carton',name:'Dispatch cartons',code:'PACK / CTN-012',qty:42,unit:'pcs',location:'Dispatch · C-01',required:10},
    {id:'oil',name:'Cooking oil',code:'RAW / OIL-003',qty:18,unit:'L',location:'Dry storage · A-04',required:3}
  ];
  let packedOutput = 84;
  let inspectedStock = null;
  let stockReturnView = 'view-inventory';
  let stockReturnFocus = null;
  const initialStock = stock.map(item=>item.qty);
  const stageDetails = {
    prepare: {title:'01 / PREPARATION',time:'13 NOV · 08:00 — 10:00',text:'Soybeans prepared and inoculated. The ingredient quantities and batch record have been checked.'},
    ferment: {title:'02 / FERMENTATION',time:'13 — 15 NOV',text:'Fermentation completed. Temperature records and the visual inspection are attached to this sample batch.'},
    process: {title:'03 / PROCESSING',time:'16 NOV · 07:00 — 09:15',text:'Tempeh sliced, fried, drained, and seasoned. Original and Rendang lots are separated for packing.'},
    pack: {title:'04 / PACKING',time:'09:30 — 10:45',text:'Weigh, seal, and label each pack. Keep the two flavors in separate cartons.'}
  };
  function persistProduction(){
    if(isPreview)return false;
    try {localStorage.setItem(productionKey,JSON.stringify({output:packedOutput,checks:$$('.packing-checks input').map(el=>({id:el.id,checked:el.checked})),stock:stock.map(item=>({id:item.id,qty:item.qty}))})); return true;} catch(_) {notify('Browser storage is unavailable. Your changes remain on this page.'); return false;}
  }
  function updateOutput(){
    $('#output-value').textContent=String(packedOutput).padStart(3,'0');
    $('#remaining-output').textContent=120-packedOutput;
    const percent=Math.round(packedOutput/120*100);
    $('#output-percent').textContent=percent+'% COMPLETE';
    $('#output-progress').setAttribute('stroke-dasharray',percent+' 100');
    $('#output-input').value=packedOutput;
    $('#batch-status').lastChild.textContent=packedOutput===120?' Packed':' Packing';
    $('#batch-count').textContent=packedOutput===120?'1 batch packed':'1 batch in progress';
    $('#pack-status').textContent=packedOutput===120?'Complete':'In progress';
    const packingStage=$('.stage-button[data-stage="pack"]');
    packingStage.classList.toggle('complete',packedOutput===120);
    packingStage.classList.toggle('current',packedOutput<120);
    $('.stage-node use',packingStage).setAttribute('href',packedOutput===120?'#icon-check':'#icon-box');
    $('.batch-panel').dataset.batchComplete=String(packedOutput===120);
    $('#output-value').setAttribute('aria-label',packedOutput+' of 120 packs completed');
  }
  function updatePackingChecks(){
    const checked=$$('.packing-checks input:checked').length;
    $('#check-progress').textContent=checked+' / 4';
    $('#packing-note').textContent=checked===4?'All packing checks complete':(4-checked)+' '+(checked===3?'check':'checks')+' remaining before dispatch';
  }
  function filterStock(){
    const query=$('#inventory-search').value.trim().toLowerCase();
    let count=0;
    $$('#stock-rows tr').forEach(row=>{row.hidden=!row.dataset.material.includes(query);if(!row.hidden)count++;});
    $('#inventory-empty').hidden=count>0;
    $('#inventory-count').textContent=String(count).padStart(2,'0')+(count===1?' MATERIAL':' MATERIALS');
  }
  function renderStock(){
    $('#stock-rows').innerHTML=stock.map(item=>{
      const low=item.qty<item.required;
      const rowClass=(low?'attention-row ':'')+(inspectedStock&&inspectedStock.id===item.id?'is-inspected':'');
      return '<tr data-material="'+escapeHTML((item.name+' '+item.code+' '+item.location).toLowerCase())+'" class="'+rowClass+'"><td><button class="stock-name" type="button" data-stock="'+item.id+'" aria-haspopup="dialog" aria-controls="stock-dialog"><strong>'+escapeHTML(item.name)+'</strong><span class="stock-code">'+escapeHTML(item.code)+'</span></button></td><td class="stock-quantity">'+number(item.qty)+'</td><td>'+item.unit+'</td><td>'+escapeHTML(item.location)+'</td><td><span class="stock-state"><span></span>'+(low?number(Math.round((item.required-item.qty)*100)/100)+' short':'Available')+'</span></td><td><button class="stock-row-button" type="button" data-stock="'+item.id+'" aria-haspopup="dialog" aria-controls="stock-dialog" aria-label="Inspect '+escapeHTML(item.name)+'"><svg class="inline-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></button></td></tr>';
    }).join('');
    $('#low-stock-count').textContent=String(stock.filter(item=>item.qty<item.required).length).padStart(2,'0');
    const symbols=['icon-tempeh','icon-seasoning','icon-pouch','icon-label'];
    $('.material-table tbody').innerHTML=stock.slice(0,4).map((item,index)=>{
      const short=Math.max(0,Math.round((item.required-item.qty)*100)/100);
      return '<tr'+(short?' class="attention-row"':'')+'><td><span class="material-symbol" aria-hidden="true"><svg><use href="#'+symbols[index]+'"/></svg></span> '+escapeHTML(item.name)+'</td><td>'+number(item.required)+' '+item.unit+'</td><td>'+number(item.qty)+' '+item.unit+'</td><td>'+(short?'<button type="button" class="stock-alert" data-stock="'+item.id+'" aria-haspopup="dialog" aria-controls="stock-dialog">'+number(short)+' short <span aria-hidden="true"><svg class="inline-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></span></button>':'<span class="availability">Ready</span>')+'</td></tr>';
    }).join('');
    filterStock();
  }
  function inspectStock(id){
    inspectedStock=stock.find(item=>item.id===id);
    if(!inspectedStock)return;
    stockReturnView=$('.view:not([hidden])').id;
    stockReturnFocus=document.activeElement;
    $$('#stock-rows tr').forEach(row=>row.classList.toggle('is-inspected',Boolean(row.querySelector('[data-stock="'+id+'"]'))));
    $('#stock-dialog-title').textContent=inspectedStock.name;
    $('#stock-dialog-code').textContent=inspectedStock.code;
    $('#stock-dialog-location').textContent=inspectedStock.location;
    $('#stock-dialog-required').textContent=number(inspectedStock.required)+' '+inspectedStock.unit;
    $('#stock-dialog-unit').textContent=inspectedStock.unit.toUpperCase();
    $('#stock-balance').step=inspectedStock.unit==='pcs'?'1':'0.01';
    $('#stock-balance').value=inspectedStock.qty;
    openDialog('stock-dialog');
  }
  $('#stock-rows').addEventListener('click',event=>{const button=event.target.closest('[data-stock]');if(button)inspectStock(button.dataset.stock);});
  $('.material-table').addEventListener('click',event=>{const button=event.target.closest('[data-stock]');if(button)inspectStock(button.dataset.stock);});
  $('#stock-use-required').addEventListener('click',()=>{if(!inspectedStock)return;$('#stock-balance').value=inspectedStock.required;$('#stock-balance').focus();});
  $('#stock-form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!event.currentTarget.reportValidity()||!inspectedStock)return;
    const previous=inspectedStock.qty;
    inspectedStock.qty=Number($('#stock-balance').value);
    renderStock();const persisted=persistProduction();closeDialog('stock-dialog');
    const returnTarget=stockReturnView==='view-production'
      ?$('.material-table [data-stock="'+inspectedStock.id+'"]')||$('#materials-title')
      :stockReturnView==='view-inventory'?$('#stock-rows .stock-name[data-stock="'+inspectedStock.id+'"]')
      :stockReturnFocus && stockReturnFocus.isConnected && !stockReturnFocus.closest('[hidden]')?stockReturnFocus:$('.view:not([hidden]) h1');
    if(returnTarget){if(returnTarget.matches('h1,h2'))returnTarget.setAttribute('tabindex','-1');returnTarget.focus({preventScroll:true});}
    emit('stockupdated',{persisted,id:inspectedStock.id,name:inspectedStock.name,previous,qty:inspectedStock.qty,unit:inspectedStock.unit});
    if(!window.TerminalMotion && persisted)notify(inspectedStock.name+': balance updated.');
  });
  $('#reset-inventory').addEventListener('click',()=>{
    const previous=stock.map(item=>item.qty);
    const balances=stock.map((item,index)=>({id:item.id,previous:item.qty,qty:initialStock[index]}));
    stock.forEach((item,index)=>{item.qty=initialStock[index];});
    if(!persistProduction()){
      stock.forEach((item,index)=>{item.qty=previous[index];});
      renderStock();notify('The stock reset could not be saved. Previous balances are unchanged.');return;
    }
    // The suite listener records matching ledger adjustments synchronously.
    // Keep workflow events and success feedback behind both persisted writes.
    const result={persisted:true,balances,handled:false,recorded:false};
    emit('stockreset',result);
    if(window.SuiteStore&&(!result.handled||!result.recorded)){
      stock.forEach((item,index)=>{item.qty=previous[index];});
      const restored=persistProduction();
      renderStock();
      notify(restored?'The stock reset was not saved. Previous balances were restored.':'The stock reset was not saved. Previous balances are restored on this page, but browser storage could not be restored.');
      return;
    }
    inspectedStock=null;renderStock();emit('productionchange',{reset:true});notify('Sample inventory balances restored.');
  });
  $('#update-output').addEventListener('click',()=>{ $('#output-input').value=packedOutput;openDialog('output-dialog'); });
  $('#output-form').addEventListener('submit',event=>{
    event.preventDefault();if(!event.currentTarget.reportValidity())return;
    const previous=packedOutput;
    packedOutput=Number($('#output-input').value);updateOutput();const persisted=persistProduction();closeDialog('output-dialog');
    $('#output-value').classList.remove('is-changing');void $('#output-value').offsetWidth;$('#output-value').classList.add('is-changing');
    emit('outputupdated',{persisted,previous,output:packedOutput});
    if(!window.TerminalMotion && persisted)notify('Packing output updated: '+packedOutput+' of 120 packs.');
  });
  $$('.stage-button').forEach(button=>button.addEventListener('click',()=>{
    $$('.stage-button').forEach(el=>{const active=el===button;el.classList.toggle('is-inspected',active);el.setAttribute('aria-pressed',String(active));});
    const detail=stageDetails[button.dataset.stage];
    $('#stage-detail-label').textContent=detail.title;$('#stage-detail-time').textContent=detail.time;$('#stage-detail-text').textContent=detail.text;
    const panel=$('.stage-inspector');panel.classList.remove('is-updating');
    if(!window.SuiteUI?.enter(panel)){void panel.offsetWidth;panel.classList.add('is-updating');}
  }));
  $('.packing-checks').addEventListener('change',()=>{updatePackingChecks();persistProduction();emit('productionchange');});
  $('#production-reset').addEventListener('click',()=>{
    const previousOutput=packedOutput;
    const checks=$$('.packing-checks input');
    const previousChecks=checks.map(input=>input.checked);
    packedOutput=84;$$('.packing-checks input').forEach((input,index)=>input.checked=index===0);
    if(!persistProduction()){
      packedOutput=previousOutput;checks.forEach((input,index)=>{input.checked=previousChecks[index];});
      updateOutput();updatePackingChecks();notify('The batch reset could not be saved. Previous output and checks are unchanged.');return;
    }
    updateOutput();updatePackingChecks();emit('productionchange',{reset:true});notify('Sample batch output and packing checks restored.');
  });
  if(!isPreview){
    try{const saved=JSON.parse(localStorage.getItem(productionKey)||'null');if(saved){
      if(Number.isInteger(saved.output)&&saved.output>=0&&saved.output<=120)packedOutput=saved.output;
      if(Array.isArray(saved.checks))saved.checks.forEach(savedCheck=>{const input=$$('.packing-checks input').find(el=>el.id===savedCheck.id);if(input)input.checked=savedCheck.checked===true;});
      if(Array.isArray(saved.stock))saved.stock.forEach(savedStock=>{const item=stock.find(el=>el.id===savedStock.id);if(item&&Number.isFinite(savedStock.qty)&&savedStock.qty>=0&&savedStock.qty<=999999&&(item.unit!=='pcs'||Number.isInteger(savedStock.qty)))item.qty=savedStock.qty;});
    }}catch(_){}
  }
  $$('.stage-button').forEach(button=>button.setAttribute('aria-pressed',String(button.classList.contains('is-inspected'))));
  updateOutput();updatePackingChecks();renderStock();

  $('#motion-button').addEventListener('click', () => {
    const reduced = document.documentElement.dataset.motion !== 'reduced';
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'system';
    document.documentElement.dataset.cb206Motion = reduced ? 'reduced' : 'system';
    $('#motion-button').textContent = 'Motion: ' + (reduced ? 'reduced' : 'system');
    $('#motion-button').setAttribute('aria-pressed', String(reduced));
    $('#motion-button').title = reduced ? 'Use your device motion preference' : 'Use reduced motion';
    notify(reduced ? 'Reduced motion: selection keeps its shape change with a gentle fade.' : 'Motion now follows your device preference.');
  });

  function restoreDraft() {
    if (isPreview) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (!saved || !Array.isArray(saved.lines) || !saved.data) return;
      const validLines = saved.lines.filter(item => catalog[item.key] && Number.isInteger(item.qty) && item.qty > 0 && item.qty <= 99999 && Number.isInteger(item.price) && item.price >= 0 && item.price <= 999999999);
      if (!validLines.length) return;
      const keys = new Set();
      lines = validLines.filter(item => !keys.has(item.key) && keys.add(item.key));
      ['customer', 'address', 'reference', 'payment', 'site', 'notes'].forEach(id => { if (typeof saved.data[id] === 'string') $('#' + id).value = saved.data[id]; });
      if (typeof saved.data.orderDate === 'string') $('#order-date').value = saved.data.orderDate;
      if (typeof saved.data.deliveryDate === 'string') $('#delivery-date').value = saved.data.deliveryDate;
      if (Array.isArray(saved.preferences)) saved.preferences.forEach(item => {
        const input = $$('.preference-grid input').find(element => element.id === item.id);
        if (input) input.checked = item.checked === true;
      });
      $('#draft-status').innerHTML = '<span></span> Saved locally';
      $('#save-note').textContent = 'Your local draft has been restored.';
    } catch (_) { /* A clean fictional sample is available if storage cannot be read. */ }
  }
  restoreDraft();
  renderLines();
  updateDispatch();
  window.ERP = Object.freeze({
    validateOrder, saveDraft, inspectStock, notify, persistProduction,
    applyStockBalances(balances) {
      if (!Array.isArray(balances) || !balances.length) return false;
      for (const balance of balances) {
        const item = stock.find(row => row.id === balance.id);
        if (!item || !Number.isFinite(balance.qty) || balance.qty < 0 || balance.qty > 999999 || (item.unit === 'pcs' && !Number.isInteger(balance.qty))) { notify('Check the material balance before saving.'); return false; }
      }
      const previous = stock.map(item => item.qty);
      balances.forEach(balance => { stock.find(item => item.id === balance.id).qty = balance.qty; });
      if (!persistProduction()) { stock.forEach((item, index) => { item.qty = previous[index]; }); renderStock(); return false; }
      renderStock(); emit('productionchange'); return true;
    },
    openOutput() { $('#update-output').click(); },
    snapshot() {
      return {
        order: { id: 'SO-261116-042', data: Object.fromEntries(new FormData(form)),
          lines: lines.map(line => ({ ...line, ...catalog[line.key], price: line.price })),
          totals: totals(), preferences: $$('.preference-grid input').map(input => ({ id: input.id, label: input.closest('label').textContent.trim(), checked: input.checked })) },
        batch: { id: 'PB-261116-03', output: packedOutput, target: 120,
          checks: $$('.packing-checks input').map(input => ({ id: input.id, checked: input.checked })),
          stock: stock.map(item => ({ ...item })) }
      };
    }
  });
  window.TerminalRouter.start();
})();
