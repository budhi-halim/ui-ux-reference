/* Browser-local demonstration workflows. Persistence precedes all success choreography. */
(function () {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const money = value => 'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value);
  const count = value => new Intl.NumberFormat('en-US').format(value);
  const key = 'sweet-times-terminal-workflow-v4';
  const orderPath = '/sales/SO-261116-042';
  const batchPath = '/production/PB-261116-03';
  const form = $('#order-form');
  let dirty = false;
  let state = { status: 'draft', savedAt: null, confirmedAt: null, completedAt: null, events: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && Array.isArray(saved.events)) {
      state = { status: saved.status === 'confirmed' ? 'confirmed' : 'draft',
        savedAt: typeof saved.savedAt === 'string' ? saved.savedAt : null,
        confirmedAt: typeof saved.confirmedAt === 'string' ? saved.confirmedAt : null,
        completedAt: typeof saved.completedAt === 'string' ? saved.completedAt : null,
        events: saved.events.filter(event => event && typeof event.at === 'string' && typeof event.title === 'string').slice(0, 40) };
    }
  } catch (_) { /* Invalid local demo state starts clean. */ }
  function persist(next) {
    try { localStorage.setItem(key, JSON.stringify(next)); state = next; return true; }
    catch (_) { window.ERP.notify('The record could not be saved. Your changes remain open.'); return false; }
  }
  function record(title, detail, recordID, path, changes) {
    const now = new Date().toISOString();
    const event = { at: now, title, detail, record: recordID, path };
    return persist(Object.assign({}, state, changes || {}, { events: [event].concat(state.events).slice(0, 40) }));
  }
  function date(raw) {
    if (!raw) return 'Not scheduled';
    const value = new Date(raw + 'T12:00:00');
    return Number.isNaN(value.getTime()) ? 'Not scheduled' : value.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function time(raw) { return new Date(raw).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }); }
  function readiness(snapshot) {
    const batch = snapshot.batch;
    const shortage = batch.stock.filter(item => item.qty < item.required);
    const checks = batch.checks.filter(item => item.checked).length;
    return { shortage, checks, ready: batch.output === batch.target && checks === batch.checks.length && !shortage.length };
  }
  function renderOrder(snapshot) {
    const order = snapshot.order;
    const status = state.status === 'confirmed' ? 'Confirmed' : 'Draft';
    const customer = order.data.customer || 'Customer not set';
    const query = $('#order-search').value.trim().toLowerCase();
    const filter = $('#order-filter').value;
    const visible = (filter === 'all' || filter === state.status) && [order.id, customer, order.data.reference].join(' ').toLowerCase().includes(query);
    if (!document.getElementById('sales-kpis')) {
    $('#sales-count').textContent = '01';
    $('#sales-total').textContent = money(order.totals.amount);
    $('#order-empty').hidden = visible;
    $('#order-register-list').innerHTML = visible ? '<a id="order-record-042" class="register-record" href="#' + orderPath + '" data-route="' + orderPath + '"><div class="register-record-name"><span class="micro">' + order.id + '</span><strong>' + escape(customer) + '</strong><small>' + count(order.totals.quantity) + ' packs · ' + order.lines.length + ' products</small></div><span class="register-delivery">' + date(order.data.deliveryDate) + '</span><span class="register-status' + (state.status === 'confirmed' ? ' is-confirmed' : '') + '">' + status + '</span><strong class="register-amount">' + money(order.totals.amount) + '</strong><svg class="register-arrow" aria-hidden="true"><use href="#icon-arrow"/></svg></a>' : '';
    }
    $('#draft-status').innerHTML = '<span></span> ' + (state.status === 'confirmed' ? 'Confirmed' : dirty ? 'Draft · unsaved' : state.savedAt ? 'Draft saved' : 'Draft');
    const steps = $$('.workflow-step');
    steps.forEach((step, i) => { step.classList.toggle('is-current', i === (state.status === 'confirmed' ? 1 : 0)); step.classList.toggle('is-complete', state.status === 'confirmed' && i === 0); });
    $('.workflow').setAttribute('aria-label', 'Order workflow, currently ' + status);
    $('.step-note').textContent = state.status === 'confirmed' ? 'SAVED' : 'YOU ARE HERE';
    $('#review-order').querySelector('span').textContent = state.status === 'confirmed' ? 'View confirmation' : 'Review & confirm';
    $('#confirm-order').querySelector('span').textContent = state.status === 'confirmed' ? 'View confirmation' : 'Confirm order';
    $('#save-draft').disabled = state.status === 'confirmed' && !dirty;
    $('#save-draft').querySelector('span').textContent = state.status === 'confirmed' ? 'Changes saved' : 'Save draft';
    if (state.status === 'confirmed' && state.confirmedAt) $('#save-note').textContent = 'Confirmed at ' + time(state.confirmedAt) + ' WIB';
    if (window.SuiteShell) window.SuiteShell.renderHome(); else $('#home-pending').textContent = '1';
    const homeOrder = $('#view-home .priority-item[data-route="' + orderPath + '"]');
    if (homeOrder) { homeOrder.querySelector('strong').textContent = state.status === 'confirmed' ? 'Order confirmed' : 'Review ' + customer; homeOrder.querySelector('p').textContent = order.id; }
  }
  function renderReview(snapshot) {
    const order = snapshot.order;
    const preferences = order.preferences.filter(item => item.checked).map(item => '<span><svg aria-hidden="true"><use href="#icon-check"/></svg>' + escape(item.label) + '</span>').join('');
    $('#review-content').innerHTML = '<div class="review-metrics"><div><span class="micro">QUANTITY</span><strong>' + count(order.totals.quantity) + '<small> packs</small></strong></div><div><span class="micro">PRODUCTS</span><strong>' + String(order.lines.length).padStart(2, '0') + '</strong></div><div><span class="micro">STATUS</span><strong class="review-status">' + (state.status === 'confirmed' ? 'Confirmed' : 'Ready to review') + '</strong></div></div><div class="preview-meta"><div><span class="micro">CUSTOMER / DELIVERY</span><strong>' + escape(order.data.customer) + '</strong><p>' + escape(order.data.address || 'Address not provided') + '</p><p>Reference: ' + escape(order.data.reference || '—') + '</p></div><div><span class="micro">FULFILLMENT</span><strong>' + date(order.data.deliveryDate) + '</strong><p>' + escape(order.data.payment) + '</p><p>' + escape(order.data.site) + '</p></div></div><div class="suite-scroll table-detail-scroll"><table class="preview-lines"><caption class="sr-only">Order review line items</caption><thead><tr><th scope="col">PRODUCT</th><th scope="col">AMOUNT</th></tr></thead><tbody>' + order.lines.map(item => '<tr><td>' + escape(item.name) + '<span>' + count(item.qty) + ' packs × ' + money(item.price) + '</span></td><td>' + money(item.qty * item.price) + '</td></tr>').join('') + '</tbody></table></div><div class="preview-total"><span>Order total</span><strong>' + money(order.totals.amount) + '</strong></div><div class="review-preferences">' + preferences + '</div>' + (order.data.notes ? '<p class="preview-note">' + escape(order.data.notes) + '</p>' : '') + '<p class="review-demo-note">Demo confirmation · stored in this browser.</p>';
  }
  function renderBatch(snapshot) {
    const batch = snapshot.batch;
    const ready = readiness(snapshot);
    const completed = Boolean(state.completedAt);
    $('#home-output').textContent = batch.output;
    $('#home-progress').value = batch.output;
    $('#home-attention').textContent = ready.shortage.length;
    const label = batch.stock.find(item => item.id === 'label');
    $('#home-shortage-description').textContent = count(label.qty) + ' available · ' + count(label.required) + ' required';
    $('#view-home .priority-attention').classList.toggle('is-resolved', label.qty >= label.required);
    $('#view-home .priority-attention strong').textContent = label.qty >= label.required ? 'Product labels ready' : 'Check product labels';
    $('#view-home .hub-operation-link span').textContent = completed ? 'View completed batch' : 'Continue production';
    const homeBatch = $('#view-home .priority-item[data-route="' + batchPath + '"]');
    homeBatch.querySelector('strong').textContent = completed ? 'Ready for dispatch' : ready.checks === 4 ? 'Packing checks complete' : 'Prepare for dispatch';
    homeBatch.querySelector('p').textContent = completed ? 'Completion recorded · ' + time(state.completedAt) + ' WIB' : ready.checks + ' of 4 packing checks verified';
    $('#batch-register-status').textContent = completed ? 'Complete' : batch.output === 120 ? 'Quality checks' : 'Packing';
    $('#batch-register-status').classList.toggle('is-confirmed', completed);
    $('#batch-register-output').textContent = batch.output;
    $('#batch-register-progress').value = batch.output;
    $('.batch-register-stages > span:last-child').classList.toggle('is-current', !completed);
    $('.batch-register-stages > span:last-child i').textContent = completed ? '✓' : '04';
    $('#completion-readiness').innerHTML = '<div class="readiness-row' + (batch.output === 120 ? ' is-ready' : '') + '"><span class="readiness-marker" aria-hidden="true">' + (batch.output === 120 ? '✓' : '01') + '</span><span>Production output</span><strong>' + batch.output + ' / 120</strong><button type="button" data-open-output>Update</button></div><div class="readiness-row' + (ready.checks === 4 ? ' is-ready' : '') + '"><span class="readiness-marker" aria-hidden="true">' + (ready.checks === 4 ? '✓' : '02') + '</span><span>Packing checks</span><strong>' + ready.checks + ' / 4</strong><button type="button" data-focus-checks>Review</button></div><div class="readiness-row' + (!ready.shortage.length ? ' is-ready' : '') + '"><span class="readiness-marker" aria-hidden="true">' + (!ready.shortage.length ? '✓' : '03') + '</span><span>Material readiness</span><strong>' + (!ready.shortage.length ? 'Ready' : ready.shortage.length + ' to resolve') + '</strong>' + (ready.shortage.length ? '<button type="button" data-stock="' + ready.shortage[0].id + '">Resolve</button>' : '<span class="readiness-done">Verified</span>') + '</div>';
    $('#complete-batch').disabled = !ready.ready && !completed;
    $('#complete-batch').querySelector('span').textContent = completed ? 'View completion' : 'Complete batch';
    $('#completion-note').textContent = completed ? 'Completion recorded · ' + time(state.completedAt) + ' WIB' : ready.ready ? 'All requirements met. This batch is ready to complete.' : 'Complete the three requirements to release this batch.';
    $('#completion-title').textContent = completed ? 'Batch completed' : 'Release batch';
  }
  function renderActivity() {
    if (window.SuiteShell) { window.SuiteShell.renderActivity(); return; }
    $('#activity-empty').hidden = state.events.length > 0;
    $('#activity-list').innerHTML = state.events.map(event => '<li><time datetime="' + escape(event.at) + '">' + time(event.at) + '<br>WIB</time><div class="activity-body"><strong>' + escape(event.title) + '</strong><p>' + escape(event.detail) + '</p><a href="#' + escape(event.path || '/home') + '" data-route="' + escape(event.path || '/home') + '">' + escape(event.record || 'Terminal') + '<span aria-hidden="true">↗</span></a></div></li>').join('');
    $('#home-last-event').textContent = state.events.length ? state.events[0].title + ' · ' + time(state.events[0].at) + ' WIB' : 'No changes recorded yet.';
  }
  function renderAll() {
    const snapshot = window.ERP.snapshot();
    if (state.completedAt && !readiness(snapshot).ready) {
      const next = Object.assign({}, state, { completedAt: null });
      if (!persist(next)) state = next;
    }
    renderOrder(snapshot); renderReview(snapshot); renderBatch(snapshot); renderActivity();
  }
  function confirmationResult() {
    const order = window.ERP.snapshot().order;
    window.TerminalSound && window.TerminalSound.play('complete');
    window.TerminalMotion.complete({ eyebrow: 'SALES / CONFIRMATION', title: 'Order confirmed', record: order.id,
      description: (order.data.customer || 'Customer order') + ' · Delivery ' + date(order.data.deliveryDate),
      metrics: [{ label: 'Packs', value: count(order.totals.quantity) }, { label: 'Products', value: String(order.lines.length).padStart(2, '0') }, { label: 'Order value', value: money(order.totals.amount) }],
      primary: { label: 'Open linked batch', run: () => window.TerminalRouter.go(batchPath) },
      secondary: { label: 'Back to orders', run: () => window.TerminalRouter.go('/sales', { direction: 'back' }) } });
  }
  function completionResult() {
    const batch = window.ERP.snapshot().batch;
    window.TerminalSound && window.TerminalSound.play('complete');
    window.TerminalMotion.complete({ eyebrow: 'PRODUCTION / COMPLETION', title: 'Batch complete', record: batch.id,
      description: 'Tempe Chips · Original + Rendang · Ready for dispatch',
      metrics: [{ label: 'Packed', value: count(batch.output) }, { label: 'Quality checks', value: '4 / 4' }, { label: 'Materials', value: 'Verified' }],
      primary: { label: 'View activity', run: () => window.TerminalRouter.go('/activity') },
      secondary: { label: 'Back to batches', run: () => window.TerminalRouter.go('/production', { direction: 'back' }) } });
  }
  $('#review-order').addEventListener('click', () => {
    if (!window.ERP.validateOrder()) return;
    if (state.status === 'confirmed') { confirmationResult(); return; }
    window.TerminalRouter.go(orderPath + '/review');
  });
  $('#confirm-order').addEventListener('click', () => {
    if (state.status === 'confirmed') { confirmationResult(); return; }
    // The form is in another route. Return there before native validation if invalid.
    if (Array.from(form.elements).some(input => input.willValidate && !input.validity.valid) || !window.ERP.snapshot().order.lines.length) {
      window.TerminalRouter.go(orderPath, { direction: 'back' }); window.ERP.validateOrder(); return;
    }
    const saved = window.ERP.saveDraft({ silent: true });
    if (!saved) return;
    const snapshot = window.ERP.snapshot();
    const confirmedAt = new Date().toISOString();
    if (!record('Order confirmed', snapshot.order.data.customer + ' · ' + count(snapshot.order.totals.quantity) + ' packs · ' + money(snapshot.order.totals.amount), snapshot.order.id, orderPath, { status: 'confirmed', confirmedAt, savedAt: saved.savedAt })) return;
    dirty = false; $('#save-note').textContent = 'Confirmed at ' + time(confirmedAt) + ' WIB';
    renderAll(); confirmationResult();
  });
  $('#complete-batch').addEventListener('click', () => {
    if (state.completedAt) { completionResult(); return; }
    const snapshot = window.ERP.snapshot();
    if (!readiness(snapshot).ready || !window.ERP.persistProduction()) return;
    const completedAt = new Date().toISOString();
    if (!record('Batch completed', '120 packs · four packing checks passed · ready for dispatch', snapshot.batch.id, batchPath, { completedAt })) return;
    renderAll(); completionResult();
  });
  $('#order-search').addEventListener('input', () => renderOrder(window.ERP.snapshot()));
  $('#order-filter').addEventListener('change', () => renderOrder(window.ERP.snapshot()));
  document.addEventListener('click', event => {
    const stockButton = event.target.closest('[data-stock]');
    if (stockButton && !stockButton.closest('#stock-rows,.material-table')) window.ERP.inspectStock(stockButton.dataset.stock);
    if (event.target.closest('[data-open-output]')) window.ERP.openOutput();
    if (event.target.closest('[data-focus-checks]')) { $('#packing-title').scrollIntoView({ behavior: 'instant', block: 'center' }); $('#pack-weight').focus({ preventScroll: true }); }
  });
  window.addEventListener('terminal:route', event => {
    renderAll();
    if (event.detail.path === orderPath + '/review' && (Array.from(form.elements).some(input => input.willValidate && !input.validity.valid) || !window.ERP.snapshot().order.lines.length)) {
      window.TerminalRouter.go(orderPath, { replace: true, direction: 'back' }); window.ERP.validateOrder();
    }
  });
  window.addEventListener('erp:orderchange', () => {
    dirty = true;
    if (state.status === 'confirmed') {
      const next = Object.assign({}, state, { status: 'draft', confirmedAt: null });
      persist(next);
      state = next;
    }
    if ($('#order-validation')) $('#order-validation').hidden = true;
    renderAll();
  });
  window.addEventListener('erp:draftsaved', event => {
    dirty = false;
    const order = window.ERP.snapshot().order;
    record('Draft saved', order.data.customer + ' · ' + count(order.totals.quantity) + ' packs', order.id, orderPath, { savedAt: event.detail.savedAt });
    renderAll();
    window.TerminalMotion.saved({ title: 'Draft saved', detail: order.data.customer, record: order.id, metrics: [{ label: 'Packs', value: order.totals.quantity }, { label: 'Total', value: money(order.totals.amount) }], target: '#save-draft' });
    window.TerminalSound && window.TerminalSound.play('save');
  });
  window.addEventListener('erp:orderreset', () => {
    dirty = false;
    persist(Object.assign({}, state, { status: 'draft', confirmedAt: null, savedAt: null }));
    renderAll();
  });
  window.addEventListener('erp:stockupdated', event => {
    const data = event.detail;
    if (data.persisted) {
      record('Material balance updated', data.name + ': ' + count(data.previous) + ' → ' + count(data.qty) + ' ' + data.unit, 'MATERIAL / ' + data.id.toUpperCase(), '/inventory');
      window.TerminalMotion.saved({ title: 'Balance updated', detail: data.name, record: 'MATERIAL / ' + data.id.toUpperCase(), metrics: [{ label: 'On hand', value: count(data.qty) + ' ' + data.unit }] });
      window.TerminalSound && window.TerminalSound.play('save');
    }
    if (!readiness(window.ERP.snapshot()).ready && state.completedAt) persist(Object.assign({}, state, { completedAt: null }));
    renderAll();
  });
  window.addEventListener('erp:outputupdated', event => {
    if (event.detail.persisted) {
      record('Packing output saved', event.detail.output + ' / 120 packs', 'PB-261116-03', batchPath);
      window.TerminalMotion.saved({ title: 'Output saved', record: 'PB-261116-03', detail: event.detail.output === 120 ? 'Target reached. Review the release requirements.' : event.detail.output + ' of 120 packs', target: '#output-value' });
      window.TerminalSound && window.TerminalSound.play('save');
    }
    if (event.detail.output < 120 && state.completedAt) persist(Object.assign({}, state, { completedAt: null }));
    renderAll();
  });
  window.addEventListener('erp:productionchange', event => {
    if ((event.detail.reset || !readiness(window.ERP.snapshot()).ready) && state.completedAt) persist(Object.assign({}, state, { completedAt: null }));
    renderAll();
  });
  form.addEventListener('invalid', () => {
    const invalid = Array.from(form.elements).filter(input => input.willValidate && !input.validity.valid);
    $('#order-validation').hidden = false;
    $('#order-validation').textContent = 'Check ' + invalid.length + (invalid.length === 1 ? ' field' : ' fields') + ' before continuing. Your changes are preserved.';
  }, true);
  window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  renderAll();
  window.TerminalMotion.transition($('.view:not([hidden])'), { direction: 'section' });
})();
