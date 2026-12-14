/* Purchasing and receivables. Every write belongs to the shared local ERP store. */
(function () {
  'use strict';
  const S = window.SuiteStore, U = window.SuiteUI;
  if (!S || !U || !document.getElementById('view-purchasing')) return;
  const $ = id => document.getElementById(id);
  const e = U.esc, money = U.money, num = U.number, date = U.date;
  const PAGE = 8;
  const p = { search: '', supplier: [], status: [], sort: 'expected', mode: 'table', page: 1 };
  const f = { search: '', status: [], from: '', to: '', sort: 'due', mode: 'invoices', age: '', page: 1 };
  // An empty filter means every option; values within a field are ORed,
  // while supplier/status/search/date filters combine with AND.
  const filterValues = select => [...select.selectedOptions].map(option => option.value).filter(Boolean);
  const filterList = value => [...new Set((Array.isArray(value) ? value : [value]).filter(Boolean))];
  function syncFilter(id, values) {
    const chosen = new Set(values);
    [...$(id).options].forEach(option => { option.selected = option.value ? chosen.has(option.value) : chosen.size === 0; });
  }
  const stages = [{ id: 'draft', label: 'Draft' }, { id: 'ordered', label: 'Awaiting receipt' }, { id: 'received', label: 'Received' }];
  const ages = [{ id: 'current', label: 'Not yet due' }, { id: '1-30', label: '1–30 days overdue' }, { id: '31-60', label: '31–60 days overdue' }, { id: '61+', label: '61+ days overdue' }];
  const unitPrices = { tempeh: 28000, seasoning: 72000, pouch: 1400, label: 350, carton: 8000, oil: 19000 };
  let lineSequence = 0;
  const sum = (rows, field) => rows.reduce((n, row) => n + Number(typeof field === 'function' ? field(row) : row[field] || 0), 0);
  const balance = inv => Math.max(0, Math.round(Number(inv.amount) - Number(inv.paid || 0)));
  const invoiceStatus = inv => balance(inv) === 0 ? 'paid' : Number(inv.paid || 0) > 0 ? 'partial' : 'open';
  const overdueDays = inv => Math.max(0, Math.floor((Date.parse(S.today + 'T00:00:00Z') - Date.parse(inv.due + 'T00:00:00Z')) / 86400000));
  const aging = inv => overdueDays(inv) === 0 ? 'current' : overdueDays(inv) <= 30 ? '1-30' : overdueDays(inv) <= 60 ? '31-60' : '61+';
  const active = name => !$('view-' + name).hidden;
  const validDate = raw => /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw + 'T00:00:00Z')) && new Date(raw + 'T00:00:00Z').toISOString().slice(0, 10) === raw;
  const purchaseTotal = lines => sum(lines, line => Math.round(line.qty * line.price));
  const status = value => U.status(value === 'ordered' ? 'Ordered' : value);
  function invoiceLines(inv) {
    if (Array.isArray(inv.lines) && purchaseTotal(inv.lines) === Number(inv.amount)) return inv.lines;
    const order = S.orderRecords().find(row => row.id === inv.orderId);
    if (order && purchaseTotal(order.lines) === Number(inv.amount)) return order.lines;
    return [{ name: 'Sales order ' + inv.orderId, qty: 1, price: inv.amount, summary: true }];
  }
  function update(el, html, kind) {
    if (!el || el.innerHTML === html) return;
    U.refresh(el, () => { el.innerHTML = html; }, { kind: kind || 'filter' });
  }
  function kpi(key, label, value, note, emphasis) {
    return '<div class="suite-kpi' + (emphasis ? ' is-emphasis' : '') + '" data-key="' + key + '"><span>' + e(label) + '</span><strong>' + e(value) + '</strong><small>' + e(note) + '</small></div>';
  }
  function stateError(dialog, message) {
    const box = dialog.querySelector('[data-cm-error]');
    if (box) { box.hidden = false; box.textContent = message; box.setAttribute('tabindex', '-1'); box.focus(); }
  }
  function formErrorHTML() { return '<p class="cm-form-error" role="alert" data-cm-error hidden></p>'; }
  function noopRecord(title, description) { U.open({ title, eyebrow: 'RECORD UNAVAILABLE', html: '<p class="cm-form-note">' + e(description) + '</p>', actions: [{ label: 'Close', primary: true, run: () => U.close() }] }); }
  function jump(path) { U.close(); window.TerminalRouter.go(path); }
  function poRecords() {
    const query = p.search.trim().toLowerCase();
    return S.state.purchases.filter(po => (!p.supplier.length || p.supplier.includes(po.supplierId)) && (!p.status.length || p.status.includes(po.status)) && (!query || [po.id, po.supplier, po.reference, ...po.lines.map(line => line.name)].join(' ').toLowerCase().includes(query))).sort((a, b) => {
      if (p.sort === 'value') return b.total - a.total || a.id.localeCompare(b.id);
      if (p.sort === 'supplier') return a.supplier.localeCompare(b.supplier) || a.id.localeCompare(b.id);
      if (p.sort === 'date') return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
      return a.expected.localeCompare(b.expected) || a.id.localeCompare(b.id);
    });
  }
  function renderPurchasing() {
    const all = S.state.purchases;
    const ordered = all.filter(po => po.status === 'ordered');
    const cutoff = new Date(S.today + 'T00:00:00Z'); cutoff.setUTCDate(cutoff.getUTCDate() + 7);
    const upcoming = ordered.filter(po => po.expected <= cutoff.toISOString().slice(0, 10));
    update($('cm-po-kpis'), kpi('commitments', 'Open commitments', money(sum(ordered, 'total')), 'All ordered purchases', true) + kpi('awaiting', 'Awaiting receipt', num(ordered.length), 'Orders ready for material intake') + kpi('due', 'Due within 7 days', num(upcoming.length), 'Includes overdue deliveries') + kpi('received', 'Received value', money(sum(all.filter(po => po.status === 'received'), 'total')), 'All recorded material receipts'));
    const options = '<option value="">All suppliers</option>' + S.state.contacts.filter(c => c.type === 'supplier').sort((a, b) => a.name.localeCompare(b.name)).map(c => '<option value="' + e(c.id) + '">' + e(c.name) + '</option>').join('');
    if ($('cm-po-supplier').innerHTML !== options) $('cm-po-supplier').innerHTML = options;
    syncFilter('cm-po-supplier', p.supplier);
    syncFilter('cm-po-status', p.status);
    const rows = poRecords();
    const pages = Math.max(1, Math.ceil(rows.length / PAGE)); p.page = Math.min(p.page, pages);
    $('cm-po-count').textContent = rows.length + ' purchase order' + (rows.length === 1 ? '' : 's') + ' · ' + money(sum(rows, 'total')) + ' total';
    $('cm-po-table-wrap').hidden = p.mode !== 'table' || rows.length === 0;
    $('cm-po-board').hidden = p.mode !== 'board' || rows.length === 0;
    $('cm-po-pagination').hidden = p.mode !== 'table' || rows.length <= PAGE;
    $('cm-po-page').textContent = p.page + ' / ' + pages;
    $('cm-po-prev').disabled = p.page <= 1;
    $('cm-po-next').disabled = p.page >= pages;
    $('cm-po-empty').hidden = rows.length > 0;
    if (!rows.length) update($('cm-po-empty'), U.empty('No purchase orders match', 'Change the search, supplier, or stage to see more orders.') + '<div class="cm-empty-action"><button type="button" class="suite-button" data-cm-action="reset-po">Clear filters</button></div>');
    if (p.mode === 'table') {
      update($('cm-po-rows'), rows.slice((p.page - 1) * PAGE, p.page * PAGE).map(po => '<tr data-key="' + e(po.id) + '"><td><button type="button" class="cm-record-button" data-cm-purchase="' + e(po.id) + '">' + e(po.id) + '</button><small>' + po.lines.length + ' material line' + (po.lines.length === 1 ? '' : 's') + '</small></td><td>' + e(po.supplier) + '<small>' + e(po.reference || 'No supplier reference') + '</small></td><td>' + e(date(po.expected)) + (po.status === 'ordered' && po.expected < S.today ? '<small class="cm-due-note">Delivery overdue</small>' : '<small>Created ' + e(date(po.date)) + '</small>') + '</td><td>' + status(po.status) + '</td><td class="cm-numeric cm-money">' + e(money(po.total)) + '</td><td><button type="button" class="cm-row-action" aria-label="Inspect ' + e(po.id) + '" data-cm-purchase="' + e(po.id) + '">↗</button></td></tr>').join(''), 'sort');
    } else {
      if (!$('cm-po-board').children.length) $('cm-po-board').innerHTML = stages.map(stage => '<section class="cm-board-column" data-stage="' + stage.id + '"><header><h3>' + stage.label + '</h3><span data-cm-stage-count="' + stage.id + '"></span></header><div class="cm-board-items" id="cm-board-' + stage.id + '"></div></section>').join('');
      stages.forEach(stage => {
        const list = rows.filter(po => po.status === stage.id);
        document.querySelector('[data-cm-stage-count="' + stage.id + '"]').textContent = list.length + ' orders';
        update($('cm-board-' + stage.id), list.length ? list.map(po => '<button type="button" class="cm-po-card" data-key="' + e(po.id) + '" data-cm-purchase="' + e(po.id) + '"><span>' + e(po.id) + '<span aria-hidden="true">↗</span></span><strong>' + e(po.supplier) + '</strong><small>' + po.lines.length + ' material lines · Due ' + e(date(po.expected)) + '</small><p>' + e(money(po.total)) + '</p></button>').join('') : '<p class="cm-board-blank" data-key="empty">No orders in this stage.</p>', 'sort');
      });
    }
    document.querySelectorAll('[data-cm-po-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cmPoMode === p.mode)));
    $('cm-po-footer').textContent = p.mode === 'board' ? 'Select a card to inspect the order and its next action.' : 'Showing ' + (rows.length ? ((p.page - 1) * PAGE + 1) + '–' + Math.min(p.page * PAGE, rows.length) : '0') + ' of ' + rows.length + ' · Browser-local purchase register';
    window.SearchSelect?.refresh();
  }
  function resetPurchasing() {
    Object.assign(p, { search: '', supplier: [], status: [], sort: 'expected', page: 1 });
    $('cm-po-search').value = '';
    syncFilter('cm-po-supplier', p.supplier);
    syncFilter('cm-po-status', p.status);
    $('cm-po-sort').value = p.sort;
    renderPurchasing();
  }
  function createPurchase() {
    const suppliers = S.state.contacts.filter(c => c.type === 'supplier' && c.status === 'active');
    const materials = S.materials();
    if (!suppliers.length || !materials.length) { noopRecord('Supply records needed', 'Create an active supplier and at least one material before creating a purchase order.'); return; }
    const expected = new Date(S.today + 'T00:00:00Z'); expected.setUTCDate(expected.getUTCDate() + 3);
    U.open({ title: 'Create purchase order', eyebrow: 'PROCUREMENT / NEW DRAFT', wide: true,
      html: '<form id="cm-purchase-form"><p class="cm-form-note">Prepare a purchase draft, then review it before placing the order. Values are in Indonesian rupiah.</p><div class="suite-form-grid"><label class="suite-field"><span>Supplier</span><select name="supplierId" required>' + suppliers.map(c => '<option value="' + e(c.id) + '">' + e(c.name) + '</option>').join('') + '</select></label><label class="suite-field"><span>Order date</span><input type="date" name="date" value="' + S.today + '" max="' + S.today + '" required></label><label class="suite-field"><span>Expected delivery</span><input type="date" name="expected" value="' + expected.toISOString().slice(0, 10) + '" min="' + S.today + '" required></label><label class="suite-field"><span>Supplier reference <small>optional</small></span><input name="reference" maxlength="60" placeholder="Quotation or reference number"></label></div><div class="cm-lines-heading"><h3>Material lines</h3><button class="suite-button" type="button" data-cm-add-line>Add material ＋</button></div><div id="cm-purchase-lines"></div><div class="cm-form-total"><span>Purchase total</span><output id="cm-purchase-total">' + e(money(0)) + '</output></div>' + formErrorHTML() + '</form>',
      actions: [{ label: 'Cancel', run: () => U.close() }, { label: 'Save draft', primary: true, run: dialog => savePurchase(dialog) }],
      onOpen(dialog) {
        const form = dialog.querySelector('form');
        function addLine() {
          const current = Array.from(form.querySelectorAll('[data-cm-material]')).map(select => select.value);
          const next = materials.find(m => !current.includes(m.id));
          if (!next) { stateError(dialog, 'All available materials are already included. Adjust the quantities in the existing lines.'); return; }
          const key = ++lineSequence;
          const row = document.createElement('div'); row.className = 'cm-form-line'; row.dataset.key = String(key);
          row.innerHTML = '<label class="suite-field"><span>Material</span><select data-cm-material aria-label="Material for line ' + key + '" required>' + materials.map(m => '<option value="' + e(m.id) + '"' + (m.id === next.id ? ' selected' : '') + '>' + e(m.name) + '</option>').join('') + '</select></label><label class="suite-field"><span>Quantity <small data-cm-unit>' + e(next.unit) + '</small></span><input data-cm-qty type="number" inputmode="decimal" value="1" min="' + (next.unit === 'pcs' ? '1' : '0.01') + '" max="999999" step="' + (next.unit === 'pcs' ? '1' : '0.01') + '" aria-label="Quantity for line ' + key + '" required></label><label class="suite-field"><span>Unit price · IDR</span><input data-cm-price type="number" inputmode="numeric" value="' + (unitPrices[next.id] || 0) + '" min="0" max="999999999" step="1" aria-label="Unit price for line ' + key + '" required></label><div class="cm-line-total"><span>Line total</span><output data-cm-line-total></output></div><button type="button" class="cm-remove-line" data-cm-remove-line aria-label="Remove material line ' + key + '">×</button>';
          U.refresh($('cm-purchase-lines'), () => $('cm-purchase-lines').appendChild(row));
          refreshPurchaseForm(dialog);
          if (current.length) row.querySelector('select').focus();
        }
        form.querySelector('[data-cm-add-line]').addEventListener('click', addLine);
        form.addEventListener('click', event => {
          const button = event.target.closest('[data-cm-remove-line]');
          if (!button) return;
          const rows = form.querySelectorAll('.cm-form-line');
          if (rows.length === 1) { stateError(dialog, 'Keep at least one material line in the purchase order.'); return; }
          const row = button.closest('.cm-form-line');
          const focus = row.nextElementSibling || row.previousElementSibling;
          U.refresh($('cm-purchase-lines'), () => row.remove());
          refreshPurchaseForm(dialog); focus.querySelector('select').focus();
        });
        form.addEventListener('input', () => refreshPurchaseForm(dialog));
        form.addEventListener('change', event => {
          if (event.target.matches('[data-cm-material]')) {
            const material = materials.find(m => m.id === event.target.value);
            const row = event.target.closest('.cm-form-line'), qty = row.querySelector('[data-cm-qty]');
            row.querySelector('[data-cm-unit]').textContent = material.unit;
            qty.step = material.unit === 'pcs' ? '1' : '0.01'; qty.min = material.unit === 'pcs' ? '1' : '0.01';
            if (material.unit === 'pcs') qty.value = String(Math.max(1, Math.ceil(Number(qty.value))));
            row.querySelector('[data-cm-price]').value = unitPrices[material.id] || 0;
          }
          refreshPurchaseForm(dialog);
        });
        addLine();
      }
    });
  }
  function purchaseFormLines(dialog) {
    return Array.from(dialog.querySelectorAll('.cm-form-line')).map(row => {
      const material = S.materials().find(m => m.id === row.querySelector('[data-cm-material]').value);
      return { materialId: material ? material.id : '', name: material ? material.name : '', unit: material ? material.unit : '', qty: Number(row.querySelector('[data-cm-qty]').value), price: Number(row.querySelector('[data-cm-price]').value) };
    });
  }
  function refreshPurchaseForm(dialog) {
    const form = dialog.querySelector('form');
    const orderDate = form.elements.date, expected = form.elements.expected;
    expected.min = orderDate.value;
    expected.setCustomValidity(expected.value && expected.value < orderDate.value ? 'Expected delivery cannot be before the order date.' : '');
    const lines = purchaseFormLines(dialog);
    const seen = new Set();
    dialog.querySelectorAll('.cm-form-line').forEach((row, index) => {
      const line = lines[index], select = row.querySelector('[data-cm-material]');
      select.setCustomValidity(seen.has(line.materialId) ? 'This material is already in the order. Combine its quantity in one line.' : ''); seen.add(line.materialId);
      row.querySelector('[data-cm-line-total]').textContent = money(Number.isFinite(line.qty * line.price) ? Math.round(line.qty * line.price) : 0);
    });
    $('cm-purchase-total').textContent = money(purchaseTotal(lines));
  }
  function savePurchase(dialog) {
    refreshPurchaseForm(dialog);
    const form = dialog.querySelector('form');
    if (!form.reportValidity()) return;
    const values = new FormData(form), lines = purchaseFormLines(dialog);
    const supplier = S.state.contacts.find(c => c.id === values.get('supplierId') && c.type === 'supplier' && c.status === 'active');
    const orderDate = String(values.get('date')), expected = String(values.get('expected')), total = purchaseTotal(lines);
    if (!supplier || !validDate(orderDate) || !validDate(expected) || orderDate > S.today || expected < orderDate || !lines.length || lines.some(line => !line.materialId || !Number.isFinite(line.qty) || line.qty <= 0 || line.qty > 999999 || !Number.isInteger(line.price) || line.price < 0 || line.price > 999999999 || (line.unit === 'pcs' && !Number.isInteger(line.qty))) || !Number.isSafeInteger(total) || total <= 0 || new Set(lines.map(line => line.materialId)).size !== lines.length) {
      stateError(dialog, 'Check the supplier, dates, and material values. The order total must be greater than zero, and each material can appear once.'); return;
    }
    const id = 'PO-' + S.today.replaceAll('-', '').slice(2) + '-' + String(S.state.purchases.length + 1).padStart(3, '0');
    if (S.state.purchases.some(po => po.id === id)) { stateError(dialog, 'The purchase register changed. Close this form and try again.'); return; }
    const ok = S.commit('Purchase draft created', supplier.name + ' · ' + money(total), next => { next.purchases.unshift({ id, supplierId: supplier.id, supplier: supplier.name, date: orderDate, expected, status: 'draft', lines, total, reference: String(values.get('reference') || '').trim() }); }, { record: id, path: '/purchasing' });
    if (!ok) { stateError(dialog, 'The draft could not be saved. Your entries remain here; try saving again.'); return; }
    U.close(); U.saved('Purchase draft saved', supplier.name + ' · Ready for review', id);
    openPurchase(id);
  }
  function purchaseLinesHTML(po) {
    return '<div class="suite-scroll"><table class="cm-detail-lines"><thead><tr><th scope="col">Material</th><th scope="col">Quantity</th><th scope="col">Amount</th></tr></thead><tbody>' + po.lines.map(line => '<tr><td>' + e(line.name) + '<small>' + e(money(line.price)) + ' / ' + e(line.unit) + '</small></td><td>' + e(num(line.qty)) + ' ' + e(line.unit) + '</td><td>' + e(money(Math.round(line.qty * line.price))) + '</td></tr>').join('') + '</tbody></table></div><div class="cm-form-total"><span>Purchase total</span><strong>' + e(money(po.total)) + '</strong></div>';
  }
  function openPurchase(id) {
    const po = S.state.purchases.find(row => row.id === id);
    if (!po) { noopRecord('Purchase order unavailable', 'This purchase order is no longer in the current register.'); return; }
    const current = stages.findIndex(stage => stage.id === po.status);
    const actions = [{ label: 'Close', run: () => U.close() }];
    if (po.status === 'draft') actions.push({ label: 'Place order', primary: true, run: dialog => confirmPurchase(po.id, dialog) });
    if (po.status === 'ordered') actions.push({ label: 'Receive materials', primary: true, run: () => receivePurchase(po.id) });
    if (po.status === 'received') actions.push({ label: 'View inventory', primary: true, run: () => jump('/inventory') });
    U.open({ title: po.id, eyebrow: 'PROCUREMENT / PURCHASE DETAIL', drawer: true,
      html: '<div class="cm-detail-lead"><div><h3>' + e(po.supplier) + '</h3><p>' + po.lines.length + ' material lines · Main kitchen</p></div>' + status(po.status) + '</div><dl class="cm-detail-grid"><div><dt>Order date</dt><dd>' + e(date(po.date)) + '</dd></div><div><dt>Expected delivery</dt><dd>' + e(date(po.expected)) + '</dd></div><div><dt>Supplier reference</dt><dd>' + e(po.reference || 'Not specified') + '</dd></div><div><dt>Destination</dt><dd>Main kitchen · material storage</dd></div></dl>' + purchaseLinesHTML(po) + '<ol class="cm-detail-phase" aria-label="Purchase progress">' + stages.map((stage, index) => '<li class="' + (index < current ? 'is-done' : index === current ? 'is-current' : '') + '"' + (index === current ? ' aria-current="step"' : '') + '>' + (index + 1) + ' / ' + e(stage.label) + '</li>').join('') + '</ol><p class="cm-form-note" style="margin-top:20px">' + (po.status === 'draft' ? 'Placing this order records the commitment and makes it available for receipt in this demo.' : po.status === 'ordered' ? 'Verify all material quantities at delivery before recording the receipt.' : 'This order has been received. Its quantities were added to the material balances.') + '</p>' + formErrorHTML(), actions
    });
  }
  function confirmPurchase(id, dialog) {
    const po = S.state.purchases.find(row => row.id === id);
    if (!po || po.status !== 'draft') { stateError(dialog, 'This order has already changed. Reopen it to see the current stage.'); return; }
    const ok = S.commit('Purchase order placed', po.supplier + ' · Expected ' + date(po.expected), next => {
      const row = next.purchases.find(item => item.id === id);
      if (!row || row.status !== 'draft') throw new Error('Purchase order is no longer a draft.');
      row.status = 'ordered';
    }, { record: id, path: '/purchasing' });
    if (!ok) { stateError(dialog, 'The order could not be placed. Its draft remains available; try again.'); return; }
    U.complete({ eyebrow: 'PROCUREMENT / COMMITMENT RECORDED', title: 'Purchase order placed', record: id, description: po.supplier + ' · Awaiting delivery to the main kitchen.', metrics: [{ label: 'Order value', value: money(po.total) }, { label: 'Material lines', value: String(po.lines.length) }, { label: 'Expected', value: date(po.expected) }], primary: { label: 'Inspect order', run: () => openPurchase(id) }, secondary: { label: 'Back to purchasing', run: () => window.TerminalRouter.go('/purchasing') } });
  }
  function receivePurchase(id) {
    const po = S.state.purchases.find(row => row.id === id);
    if (!po || po.status !== 'ordered') { openPurchase(id); return; }
    U.open({ title: 'Receive materials', eyebrow: id + ' / INTAKE CHECK', wide: true,
      html: '<form><p class="cm-form-note">Confirm the full delivery from ' + e(po.supplier) + '. The quantities below will be added to the current stock balance.</p>' + purchaseLinesHTML(po) + '<div class="cm-receipt-checks"><div class="check-host" data-check="cm-receipt-quantities" data-label="All quantities counted and matched"></div><div class="check-host" data-check="cm-receipt-condition" data-label="Materials and packaging inspected"></div><div class="check-host" data-check="cm-receipt-reference" data-label="Delivery reference verified"></div></div><p class="cm-form-note">This receipt records the complete order. If the delivery is incomplete, leave this order awaiting receipt.</p>' + formErrorHTML() + '</form>',
      actions: [{ label: 'Back to order', run: () => openPurchase(id) }, { label: 'Confirm receipt', primary: true, run: dialog => {
        const form = dialog.querySelector('form');
        if (!form.reportValidity()) return;
        const fresh = S.state.purchases.find(row => row.id === id);
        if (!fresh || fresh.status !== 'ordered') { stateError(dialog, 'This purchase is no longer awaiting receipt. Reopen the order to check its state.'); return; }
        if (!S.receivePurchase(id)) { stateError(dialog, 'The receipt could not be recorded. No confirmation has been issued; check the order and try again.'); return; }
        U.complete({ eyebrow: 'MATERIAL INTAKE / COMPLETE', title: 'Materials received', record: id, description: 'Stock balances and material movements now include this delivery from ' + po.supplier + '.', metrics: [{ label: 'Material lines', value: String(po.lines.length) }, { label: 'Receipt value', value: money(po.total) }, { label: 'Received on', value: date(S.today) }], primary: { label: 'View inventory', run: () => window.TerminalRouter.go('/inventory') }, secondary: { label: 'Inspect receipt', run: () => openPurchase(id) } });
      } }],
      onOpen(dialog) { U.mountChecks(dialog); dialog.querySelectorAll('input[type="checkbox"]').forEach(input => { input.required = true; }); }
    });
  }
  function exportPurchases() {
    const rows = poRecords();
    U.downloadCSV('sweet-times-purchases-' + S.today + '.csv', ['Purchase order', 'Supplier', 'Order date', 'Expected delivery', 'Status', 'Material lines', 'Value IDR', 'Reference'], rows.map(po => [po.id, po.supplier, po.date, po.expected, po.status, po.lines.length, po.total, po.reference]));
  }
  function matchesInvoice(inv) {
    const query = f.search.trim().toLowerCase();
    return (!query || [inv.id, inv.customer, inv.orderId, ...(inv.payments || []).map(pay => pay.reference || '')].join(' ').toLowerCase().includes(query)) && (!f.status.length || f.status.some(value => value === 'overdue' ? balance(inv) > 0 && overdueDays(inv) > 0 : invoiceStatus(inv) === value)) && (!f.age || balance(inv) > 0 && aging(inv) === f.age);
  }
  function financeRecords() {
    if (f.from && f.to && f.from > f.to) return [];
    const rows = f.mode === 'invoices' ? S.state.invoices.filter(matchesInvoice).filter(inv => (!f.from || inv.date >= f.from) && (!f.to || inv.date <= f.to)) : S.state.invoices.filter(matchesInvoice).flatMap(inv => (inv.payments || []).map((pay, index) => ({ ...pay, invoice: inv, key: inv.id + '-payment-' + index }))).filter(pay => (!f.from || pay.date >= f.from) && (!f.to || pay.date <= f.to));
    return rows.sort((a, b) => {
      const ai = f.mode === 'invoices' ? a : a.invoice, bi = f.mode === 'invoices' ? b : b.invoice;
      if (f.sort === 'amount') return b.amount - a.amount || ai.id.localeCompare(bi.id);
      if (f.sort === 'balance') return balance(bi) - balance(ai) || ai.due.localeCompare(bi.due);
      if (f.sort === 'customer') return ai.customer.localeCompare(bi.customer) || ai.id.localeCompare(bi.id);
      if (f.sort === 'date') return b.date.localeCompare(a.date) || bi.id.localeCompare(ai.id);
      return ai.due.localeCompare(bi.due) || ai.id.localeCompare(bi.id);
    });
  }
  function renderFinance() {
    syncFilter('cm-inv-status', f.status);
    const all = S.state.invoices;
    const outstanding = sum(all, balance), collected = sum(all, inv => Number(inv.paid || 0));
    const overdue = all.filter(inv => balance(inv) > 0 && overdueDays(inv) > 0);
    update($('cm-inv-kpis'), kpi('outstanding', 'Outstanding balance', money(outstanding), 'All unpaid and partial invoices', true) + kpi('collected', 'Collected to date', money(collected), 'All recorded invoice payments') + kpi('overdue', 'Overdue balance', money(sum(overdue, balance)), overdue.length + ' invoices past their due date') + kpi('invoices', 'Open invoices', num(all.filter(inv => balance(inv) > 0).length), all.length + ' invoices in the register'));
    update($('cm-aging-buckets'), ages.map(bucket => {
      const list = all.filter(inv => balance(inv) > 0 && aging(inv) === bucket.id), value = sum(list, balance);
      return '<button type="button" class="cm-aging-bucket" id="cm-age-' + bucket.id + '" data-key="' + bucket.id + '" data-cm-aging="' + bucket.id + '" aria-pressed="' + (f.age === bucket.id) + '" aria-label="' + e(bucket.label + ', ' + list.length + ' invoices, ' + money(value)) + '"><span>' + bucket.label + ' · ' + list.length + '</span><strong>' + e(money(value)) + '</strong><i aria-hidden="true" style="--cm-share:' + (outstanding ? Math.max(value ? 2 : 0, value / outstanding * 100) : 0) + '%"></i></button>';
    }).join(''));
    const rows = financeRecords(), ledger = f.mode === 'payments';
    const pages = Math.max(1, Math.ceil(rows.length / PAGE)); f.page = Math.min(f.page, pages);
    $('cm-inv-register-title').textContent = ledger ? 'Payment ledger' : 'Invoice register';
    $('cm-fin-from-label').textContent = ledger ? 'Payment date from' : 'Invoice date from';
    $('cm-fin-to-label').textContent = ledger ? 'Payment date to' : 'Invoice date to';
    $('cm-fin-caption').textContent = ledger ? 'Recorded payments matching the current filters' : 'Invoices matching the current filters';
    $('cm-inv-range-error').hidden = !(f.from && f.to && f.from > f.to);
    $('cm-inv-count').textContent = rows.length + (ledger ? ' payment' : ' invoice') + (rows.length === 1 ? '' : 's') + ' · ' + (ledger ? money(sum(rows, 'amount')) + ' received' : money(sum(rows, balance)) + ' outstanding');
    $('cm-aging-clear').hidden = !f.age;
    if (f.age) $('cm-aging-clear').textContent = ages.find(age => age.id === f.age).label + ' · Clear ×';
    $('cm-inv-page').textContent = f.page + ' / ' + pages;
    $('cm-inv-prev').disabled = f.page <= 1; $('cm-inv-next').disabled = f.page >= pages;
    $('cm-inv-table-wrap').hidden = !rows.length; $('cm-inv-empty').hidden = !!rows.length;
    if (!rows.length) update($('cm-inv-empty'), U.empty(ledger ? 'No payments match' : 'No invoices match', 'Adjust the search, dates, status, or aging filter to see more records.') + '<div class="cm-empty-action"><button type="button" class="suite-button" data-cm-action="reset-fin">Clear filters</button></div>');
    const heading = ledger ? '<tr><th scope="col">Payment date</th><th scope="col">Invoice / Customer</th><th scope="col">Method</th><th scope="col">Reference</th><th scope="col" class="cm-numeric">Amount</th><th scope="col"><span class="cm-sr-only">Actions</span></th></tr>' : '<tr><th scope="col">Invoice / Customer</th><th scope="col">Due date</th><th scope="col">Status</th><th scope="col" class="cm-numeric">Invoice amount</th><th scope="col" class="cm-numeric">Outstanding</th><th scope="col"><span class="cm-sr-only">Actions</span></th></tr>';
    $('cm-inv-head').innerHTML = heading;
    update($('cm-inv-rows'), rows.slice((f.page - 1) * PAGE, f.page * PAGE).map(row => {
      if (ledger) return '<tr data-key="' + e(row.key) + '"><td>' + e(date(row.date)) + '</td><td><button type="button" class="cm-record-button" data-cm-invoice="' + e(row.invoice.id) + '">' + e(row.invoice.id) + '</button><small>' + e(row.invoice.customer) + '</small></td><td>' + e(row.method) + '</td><td>' + e(row.reference || '—') + '</td><td class="cm-numeric cm-money">' + e(money(row.amount)) + '</td><td><button class="cm-row-action" type="button" data-cm-invoice="' + e(row.invoice.id) + '" aria-label="Inspect invoice ' + e(row.invoice.id) + '">↗</button></td></tr>';
      const late = balance(row) > 0 && overdueDays(row) > 0;
      return '<tr data-key="' + e(row.id) + '"><td><button type="button" class="cm-record-button" data-cm-invoice="' + e(row.id) + '">' + e(row.id) + '</button><small>' + e(row.customer) + '</small></td><td>' + e(date(row.due)) + '<small' + (late ? ' class="cm-due-note"' : '') + '>' + (late ? overdueDays(row) + ' days overdue' : 'Issued ' + e(date(row.date))) + '</small></td><td>' + status(invoiceStatus(row)) + '</td><td class="cm-numeric">' + e(money(row.amount)) + '</td><td class="cm-numeric cm-money">' + e(money(balance(row))) + '</td><td><button class="cm-row-action" type="button" data-cm-invoice="' + e(row.id) + '" aria-label="Inspect invoice ' + e(row.id) + '">↗</button></td></tr>';
    }).join(''), 'sort');
    $('cm-inv-footer').textContent = 'Showing ' + (rows.length ? ((f.page - 1) * PAGE + 1) + '–' + Math.min(f.page * PAGE, rows.length) : '0') + ' of ' + rows.length + ' · ' + (ledger ? 'Recorded payments · browser-local demo' : 'Amounts include recorded payments');
    document.querySelectorAll('[data-cm-fin-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cmFinMode === f.mode)));
    window.SearchSelect?.refresh();
  }
  function resetFinance() {
    Object.assign(f, { search: '', status: [], from: '', to: '', sort: f.mode === 'invoices' ? 'due' : 'date', age: '', page: 1 });
    ['search', 'from', 'to'].forEach(key => { $('cm-inv-' + key).value = ''; });
    syncFilter('cm-inv-status', f.status);
    $('cm-inv-sort').value = f.sort; renderFinance();
  }
  function openInvoice(id) {
    const inv = S.state.invoices.find(row => row.id === id);
    if (!inv) { noopRecord('Invoice unavailable', 'This invoice is no longer in the current register.'); return; }
    const remaining = balance(inv), paid = Number(inv.paid || 0), percent = inv.amount ? Math.min(100, paid / inv.amount * 100) : 100;
    const lines = invoiceLines(inv);
    const actions = [{ label: 'Close', run: () => U.close() }];
    if (remaining > 0) actions.push({ label: 'Record payment', primary: true, run: () => recordPayment(id) });
    else actions.push({ label: 'Print invoice', primary: true, run: () => printInvoice(id) });
    U.open({ title: inv.id, eyebrow: 'FINANCE / INVOICE DETAIL', drawer: true,
      html: '<div class="cm-detail-lead"><div><h3>' + e(inv.customer) + '</h3><p>Sales order ' + e(inv.orderId) + '</p></div>' + status(invoiceStatus(inv)) + '</div><dl class="cm-detail-grid"><div><dt>Invoice date</dt><dd>' + e(date(inv.date)) + '</dd></div><div><dt>Payment due</dt><dd>' + e(date(inv.due)) + (remaining > 0 && overdueDays(inv) > 0 ? ' · ' + overdueDays(inv) + ' days overdue' : '') + '</dd></div></dl><div class="cm-settlement"><div class="cm-settlement-head"><span>OUTSTANDING</span><strong>' + e(money(remaining)) + '</strong></div><progress value="' + percent + '" max="100" aria-label="Invoice amount collected">' + Math.round(percent) + '% collected</progress><div class="cm-settlement-foot"><span>Collected ' + e(money(paid)) + '</span><span>of ' + e(money(inv.amount)) + '</span></div></div>' + (lines.length ? '<div class="suite-scroll"><table class="cm-detail-lines"><thead><tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Amount</th></tr></thead><tbody>' + lines.map(line => '<tr><td>' + e(line.name) + '<small>' + e(money(line.price)) + (line.summary ? ' · Invoice amount' : ' / pack') + '</small></td><td>' + e(num(line.qty)) + '</td><td>' + e(money(line.qty * line.price)) + '</td></tr>').join('') + '</tbody></table></div>' : '') + '<h3 class="cm-history-heading">Payment history</h3>' + paymentHistoryHTML(inv) + '<div class="cm-detail-actions"><button type="button" class="suite-button" data-cm-print>Print / save PDF ↗</button><button type="button" class="suite-button" data-cm-linked-order>View sales order ↗</button></div>', actions,
      onOpen(dialog) {
        dialog.querySelector('[data-cm-print]').addEventListener('click', () => printInvoice(id));
        dialog.querySelector('[data-cm-linked-order]').addEventListener('click', () => {
          U.close();
          if (inv.orderId === 'SO-261116-042') window.TerminalRouter.go('/sales/SO-261116-042');
          else { window.dispatchEvent(new CustomEvent('suite:sales-filter', { detail: { customer: inv.customer } })); window.TerminalRouter.go('/sales'); if (window.SuiteSales && window.SuiteSales.openOrder) window.SuiteSales.openOrder(inv.orderId); }
        });
      }
    });
  }
  function paymentHistoryHTML(inv) {
    if (!(inv.payments || []).length) return '<p class="cm-form-note">No payment has been recorded for this invoice.</p>';
    return '<ol class="cm-payment-history">' + inv.payments.slice().reverse().map(pay => '<li><span>' + e(date(pay.date)) + ' · ' + e(pay.method) + '</span><strong>' + e(money(pay.amount)) + '</strong><small>' + e(pay.reference || 'No payment reference') + '</small></li>').join('') + '</ol>';
  }
  function recordPayment(id) {
    const inv = S.state.invoices.find(row => row.id === id);
    if (!inv || balance(inv) <= 0) { openInvoice(id); return; }
    const remaining = balance(inv);
    U.open({ title: 'Record payment', eyebrow: id + ' / COLLECTION ENTRY',
      html: '<form><p class="cm-form-note">Record a payment already received from ' + e(inv.customer) + '. This adds a local ledger entry; it does not move funds.</p><div class="cm-settlement"><div class="cm-settlement-head"><span>AVAILABLE TO SETTLE</span><strong>' + e(money(remaining)) + '</strong></div></div><div class="suite-form-grid"><label class="suite-field"><span>Payment amount · IDR</span><input name="amount" type="number" inputmode="numeric" min="1" max="' + remaining + '" step="1" value="' + remaining + '" required></label><label class="suite-field"><span>Payment date</span><input name="date" type="date" min="' + e(inv.date) + '" max="' + S.today + '" value="' + S.today + '" required></label><label class="suite-field"><span>Method</span><select name="method"><option>Bank transfer</option><option>Cash</option><option>Marketplace settlement</option><option>Card settlement</option></select></label><label class="suite-field"><span>Payment reference <small>optional</small></span><input name="reference" maxlength="80" placeholder="Transfer or receipt reference"></label></div><button type="button" class="cm-text-button cm-payment-fill" data-cm-full-payment>Use full outstanding balance</button><div class="cm-payment-preview" aria-live="polite" data-cm-payment-preview></div>' + formErrorHTML() + '</form>',
      actions: [{ label: 'Back to invoice', run: () => openInvoice(id) }, { label: 'Record payment', primary: true, run: dialog => savePayment(id, dialog) }],
      onOpen(dialog) {
        const form = dialog.querySelector('form');
        const preview = () => { const raw = Number(form.elements.amount.value), left = Math.max(0, remaining - (Number.isFinite(raw) && raw > 0 ? raw : 0)); dialog.querySelector('[data-cm-payment-preview]').innerHTML = raw > remaining ? 'The payment exceeds the outstanding balance.' : 'Balance after this payment: <strong>' + e(money(left)) + '</strong>' + (left === 0 ? '<br>This payment will mark the invoice as paid.' : '<br>The invoice will remain open for the remaining amount.'); };
        form.elements.amount.addEventListener('input', preview);
        form.querySelector('[data-cm-full-payment]').addEventListener('click', () => { form.elements.amount.value = remaining; preview(); form.elements.amount.focus(); }); preview();
      }
    });
  }
  function savePayment(id, dialog) {
    const form = dialog.querySelector('form');
    if (!form.reportValidity()) return;
    const values = new FormData(form), amount = Number(values.get('amount')), paymentDate = String(values.get('date')), method = String(values.get('method')), reference = String(values.get('reference') || '').trim();
    const inv = S.state.invoices.find(row => row.id === id);
    if (!inv || !Number.isSafeInteger(amount) || amount < 1 || amount > balance(inv) || !validDate(paymentDate) || paymentDate < inv.date || paymentDate > S.today || !['Bank transfer', 'Cash', 'Marketplace settlement', 'Card settlement'].includes(method)) { stateError(dialog, 'Check the amount and payment date. Payments must be within the current outstanding balance and between the invoice date and today.'); return; }
    const ok = S.commit('Invoice payment recorded', inv.customer + ' · ' + money(amount) + ' · ' + method, next => {
      const row = next.invoices.find(item => item.id === id);
      if (!row || amount > balance(row)) throw new Error('The outstanding balance has changed.');
      row.paid = Math.round(Number(row.paid || 0) + amount);
      row.payments = [...(row.payments || []), { date: paymentDate, amount, method, reference }];
      row.status = invoiceStatus(row);
    }, { record: id, path: '/finance' });
    if (!ok) { stateError(dialog, 'The payment could not be recorded. Check the invoice balance and try again.'); return; }
    const fresh = S.state.invoices.find(row => row.id === id), remaining = balance(fresh);
    U.complete({ eyebrow: 'COLLECTION / PAYMENT RECORDED', title: remaining === 0 ? 'Invoice settled' : 'Payment recorded', record: id, description: inv.customer + ' · ' + (remaining === 0 ? 'The invoice is now fully paid.' : 'A partial payment has been added to the invoice history.'), metrics: [{ label: 'Payment', value: money(amount) }, { label: 'Remaining', value: money(remaining) }, { label: 'Method', value: method }], primary: { label: 'View invoice', run: () => openInvoice(id) }, secondary: { label: 'Payment ledger', run: () => { f.mode = 'payments'; resetFinance(); window.TerminalRouter.go('/finance'); } } });
  }
  function createInvoice() {
    const eligible = S.orderRecords().filter(order => ['confirmed', 'packing', 'completed'].includes(order.status) && !S.state.invoices.some(inv => inv.orderId === order.id));
    if (!eligible.length) { U.open({ title: 'All eligible orders are invoiced', eyebrow: 'FINANCE / CREATE INVOICE', html: '<p class="cm-form-note">Confirm a sales order to make it available for invoicing. Every currently confirmed, packing, or completed order already has an invoice.</p>', actions: [{ label: 'Close', run: () => U.close() }, { label: 'View sales orders', primary: true, run: () => jump('/sales') }] }); return; }
    U.open({ title: 'Create invoice', eyebrow: 'FINANCE / FROM SALES ORDER',
      html: '<form><p class="cm-form-note">Create an invoice from a confirmed order. The full order amount is copied and payment is due in 14 days.</p><label class="suite-field"><span>Sales order</span><select name="orderId" required>' + eligible.map(order => '<option value="' + e(order.id) + '">' + e(order.id + ' · ' + order.customer) + '</option>').join('') + '</select></label><div class="cm-invoice-order-preview" data-cm-order-preview></div>' + formErrorHTML() + '</form>',
      actions: [{ label: 'Cancel', run: () => U.close() }, { label: 'Create invoice', primary: true, run: dialog => {
        const form = dialog.querySelector('form'); if (!form.reportValidity()) return;
        const orderId = form.elements.orderId.value;
        const order = S.orderRecords().find(row => row.id === orderId);
        if (!order || !['confirmed', 'packing', 'completed'].includes(order.status) || !Number.isSafeInteger(order.total) || order.total <= 0) { stateError(dialog, 'The selected order is not ready for invoicing. Check its stage and amount in Sales.'); return; }
        if (S.state.invoices.some(inv => inv.orderId === orderId)) { stateError(dialog, 'This order already has an invoice. Open it from the invoice register.'); return; }
        const id = S.invoiceOrder(orderId);
        if (!id) { stateError(dialog, 'The invoice could not be created. The order remains available; try again.'); return; }
        U.close(); U.saved('Invoice created', order.customer + ' · ' + money(order.total), id); openInvoice(id);
      } }],
      onOpen(dialog) { const select = dialog.querySelector('select'); const show = () => { const order = eligible.find(row => row.id === select.value); dialog.querySelector('[data-cm-order-preview]').innerHTML = '<p><strong>' + e(order.customer) + '</strong><br>' + order.lines.length + ' product lines · ' + e(money(order.total)) + '<br>Order date: ' + e(date(order.date)) + '</p>'; }; select.addEventListener('change', show); show(); }
    });
  }
  function printInvoice(id) {
    const inv = S.state.invoices.find(row => row.id === id); if (!inv) return;
    const lines = invoiceLines(inv);
    const contact = S.state.contacts.find(c => c.type === 'customer' && c.name === inv.customer);
    const old = $('cm-print-document'); if (old) old.remove();
    const paper = document.createElement('article'); paper.id = 'cm-print-document'; paper.className = 'cm-print-document';
    paper.innerHTML = '<header><div><strong>SWEET TIMES</strong><h1>Invoice</h1><p>Main kitchen · Jakarta Barat</p></div><div><h2>' + e(inv.id) + '</h2><p>Sales order: ' + e(inv.orderId) + '<br>Issued: ' + e(date(inv.date)) + '<br>Due: ' + e(date(inv.due)) + '</p></div></header><div class="cm-print-meta"><div><strong>Bill to</strong><p>' + e(inv.customer) + (contact ? '<br>' + e(contact.address) : '') + '</p></div><div><strong>Status</strong><p>' + e(invoiceStatus(inv).toUpperCase()) + '<br>Currency: Indonesian rupiah (IDR)</p></div></div><table><thead><tr><th>Item</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>' + lines.map(line => '<tr><td>' + e(line.name) + '</td><td>' + e(num(line.qty)) + '</td><td>' + e(money(line.price)) + '</td><td>' + e(money(line.qty * line.price)) + '</td></tr>').join('') + '</tbody></table><div class="cm-print-totals"><p><span>Invoice total</span><strong>' + e(money(inv.amount)) + '</strong></p><p><span>Payments recorded</span><strong>' + e(money(inv.paid || 0)) + '</strong></p><p><span>Balance due</span><strong>' + e(money(balance(inv))) + '</strong></p></div>' + ((inv.payments || []).length ? '<h3>Payment history</h3><table><thead><tr><th>Date</th><th>Method / Reference</th><th>Amount</th></tr></thead><tbody>' + inv.payments.map(pay => '<tr><td>' + e(date(pay.date)) + '</td><td>' + e(pay.method) + ' · ' + e(pay.reference || 'No reference') + '</td><td>' + e(money(pay.amount)) + '</td></tr>').join('') + '</tbody></table>' : '') + '<footer>Demo document · Browser-local sample data · Generated ' + e(date(S.today)) + '. This is a design prototype, not a tax invoice.</footer>';
    document.body.appendChild(paper); U.close();
    const cleanup = () => { paper.remove(); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    requestAnimationFrame(() => window.print());
  }
  function exportFinance() {
    const rows = financeRecords();
    if (f.mode === 'payments') U.downloadCSV('sweet-times-payments-' + S.today + '.csv', ['Payment date', 'Invoice', 'Customer', 'Method', 'Reference', 'Amount IDR'], rows.map(pay => [pay.date, pay.invoice.id, pay.invoice.customer, pay.method, pay.reference, pay.amount]));
    else U.downloadCSV('sweet-times-invoices-' + S.today + '.csv', ['Invoice', 'Sales order', 'Customer', 'Invoice date', 'Due date', 'Status', 'Amount IDR', 'Paid IDR', 'Outstanding IDR', 'Days overdue'], rows.map(inv => [inv.id, inv.orderId, inv.customer, inv.date, inv.due, invoiceStatus(inv), inv.amount, inv.paid, balance(inv), balance(inv) > 0 ? overdueDays(inv) : 0]));
  }
  ['search', 'supplier', 'status', 'sort'].forEach(key => $('cm-po-' + key).addEventListener(key === 'search' ? 'input' : 'change', event => { p[key] = key === 'supplier' || key === 'status' ? filterValues(event.target) : event.target.value; p.page = 1; renderPurchasing(); }));
  ['search', 'status', 'from', 'to', 'sort'].forEach(key => $('cm-inv-' + key).addEventListener(key === 'search' ? 'input' : 'change', event => { f[key] = key === 'status' ? filterValues(event.target) : event.target.value; f.page = 1; renderFinance(); }));
  $('cm-po-new').addEventListener('click', createPurchase); $('cm-po-export').addEventListener('click', exportPurchases); $('cm-po-reset').addEventListener('click', resetPurchasing);
  $('cm-inv-new').addEventListener('click', createInvoice); $('cm-inv-export').addEventListener('click', exportFinance); $('cm-inv-reset').addEventListener('click', resetFinance);
  $('cm-po-prev').addEventListener('click', () => { p.page--; renderPurchasing(); }); $('cm-po-next').addEventListener('click', () => { p.page++; renderPurchasing(); });
  $('cm-inv-prev').addEventListener('click', () => { f.page--; renderFinance(); }); $('cm-inv-next').addEventListener('click', () => { f.page++; renderFinance(); });
  $('cm-aging-clear').addEventListener('click', () => { f.age = ''; f.page = 1; renderFinance(); });
  $('view-purchasing').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.cmPurchase) openPurchase(button.dataset.cmPurchase);
    if (button.dataset.cmPoMode && button.dataset.cmPoMode !== p.mode) { p.mode = button.dataset.cmPoMode; renderPurchasing(); U.enter($('cm-po-' + (p.mode === 'table' ? 'table-wrap' : 'board'))); }
    if (button.dataset.cmAction === 'reset-po') resetPurchasing();
  });
  $('view-finance').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.cmInvoice) openInvoice(button.dataset.cmInvoice);
    if (button.dataset.cmFinMode && button.dataset.cmFinMode !== f.mode) { f.mode = button.dataset.cmFinMode; f.sort = f.mode === 'invoices' ? 'due' : 'date'; f.page = 1; $('cm-inv-sort').value = f.sort; renderFinance(); U.enter($('cm-inv-table-wrap')); }
    if (button.dataset.cmAging) { f.age = f.age === button.dataset.cmAging ? '' : button.dataset.cmAging; f.status = []; syncFilter('cm-inv-status', f.status); f.mode = 'invoices'; f.page = 1; renderFinance(); }
    if (button.dataset.cmAction === 'reset-fin') resetFinance();
  });
  window.addEventListener('suite:purchasing-filter', event => {
    const detail = event.detail || {};
    Object.assign(p, { search: detail.supplierId ? '' : detail.supplier || '', supplier: filterList(detail.supplierId), status: [], page: 1 });
    $('cm-po-search').value = p.search; syncFilter('cm-po-supplier', p.supplier); syncFilter('cm-po-status', p.status);
    if (active('purchasing')) renderPurchasing(); else window.SearchSelect?.refresh();
  });
  window.addEventListener('suite:finance-filter', event => {
    const detail = event.detail || {};
    Object.assign(f, { search: detail.customer || '', status: filterList(detail.status), from: '', to: '', age: '', page: 1, mode: 'invoices' });
    $('cm-inv-search').value = f.search; syncFilter('cm-inv-status', f.status); $('cm-inv-from').value = ''; $('cm-inv-to').value = '';
    if (active('finance')) renderFinance(); else window.SearchSelect?.refresh();
  });
  function renderActive() { if (active('purchasing')) renderPurchasing(); if (active('finance')) renderFinance(); }
  window.addEventListener('terminal:route', renderActive); S.subscribe(renderActive);
  window.SuiteCommerce = Object.freeze({ openPurchase, openInvoice, createPurchase, createInvoice, render: renderActive });
  renderActive();
})();
