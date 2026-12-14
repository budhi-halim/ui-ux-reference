(function () {
  'use strict';
  const Store = window.SuiteStore, UI = window.SuiteUI;
  if (!Store || !UI || !document.getElementById('view-movements')) return;
  const $ = id => document.getElementById(id);
  const esc = UI.esc;
  const qty = value => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(value) || 0);
  const value = (id, fallback = '') => $(id)?.value || fallback;
  const selectedValues = id => new Set([...($(id)?.selectedOptions || [])].map(option => option.value).filter(item => item && item !== 'all'));
  const matchesSelection = (selected, item) => !selected.size || selected.has(item);
  const isPiece = unit => ['pcs', 'piece', 'pieces'].includes(String(unit).toLowerCase());
  const validDate = input => { if (!/^\d{4}-\d{2}-\d{2}$/.test(input || '')) return false; const parsed = new Date(input + 'T12:00:00Z'); return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === input; };
  let currentRows = [];
  function validFilters() {
    const from = value('movement-from'), to = value('movement-to');
    if ((from && !validDate(from)) || (to && !validDate(to))) return 'Enter valid dates to update the movement register.';
    if (from && to && to < from) return 'The end date must be on or after the start date.';
    return '';
  }
  function filtered() {
    const term = value('movement-search').trim().toLocaleLowerCase(), materials = selectedValues('movement-material'), types = selectedValues('movement-type'), from = value('movement-from'), to = value('movement-to'), sort = value('movement-sort', 'date-desc');
    return Store.state.movements.filter(row => matchesSelection(materials, row.materialId) && matchesSelection(types, row.type) && (!from || row.date >= from) && (!to || row.date <= to) && (!term || [row.id, row.material, row.reference, row.location, row.type].join(' ').toLocaleLowerCase().includes(term))).sort((a, b) => sort === 'material' ? a.material.localeCompare(b.material) || b.date.localeCompare(a.date) : sort === 'type' ? a.type.localeCompare(b.type) || b.date.localeCompare(a.date) : sort === 'date-asc' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  }
  function kpi(label, count, detail) { return `<div class="suite-kpi"><span class="micro">${esc(label)}</span><strong>${qty(count)}</strong><small>${esc(detail)}</small></div>`; }
  function reference(row) {
    const purchase = Store.state.purchases.some(item => item.id === row.reference);
    const batch = row.reference === 'PB-261116-03' || Store.state.batches.some(item => item.id === row.reference);
    return purchase || batch ? `<button type="button" class="movement-reference" data-movement-reference="${esc(row.reference)}" data-reference-type="${purchase ? 'purchase' : 'batch'}">${esc(row.reference)} <span aria-hidden="true">↗</span></button>` : `<span class="movement-reference">${esc(row.reference || 'No reference')}</span>`;
  }
  function render() {
    if ($('view-movements').hidden) return;
    const materials = Store.materials(), selected = selectedValues('movement-material');
    const select = $('movement-material');
    const entries = (select.multiple ? [] : [{ id: 'all', name: 'All materials' }]).concat(materials);
    if (JSON.stringify([...select.options].map(option => [option.value, option.label])) !== JSON.stringify(entries.map(material => [material.id, material.name]))) {
      select.innerHTML = entries.map(material => `<option value="${esc(material.id)}">${esc(material.name)}</option>`).join('');
      [...select.options].forEach(option => { option.selected = selected.has(option.value); });
      if (!select.multiple && ![...select.options].some(option => option.selected)) select.value = 'all';
      window.SearchSelect?.refresh();
    }
    const error = validFilters();
    $('movement-filter-error').hidden = !error;
    $('movement-filter-error').textContent = error;
    $('movement-export').disabled = !!error;
    $('movement-from').max = value('movement-to');
    $('movement-to').min = value('movement-from');
    if (error) { $('movement-result-count').textContent = 'Previous results shown. Correct the date range to update.'; return; }
    currentRows = filtered();
    $('movement-result-count').textContent = `${currentRows.length} of ${Store.state.movements.length} movements shown.`;
    const selectedMaterials = selectedValues('movement-material');
    const material = selectedMaterials.size === 1 ? materials.find(item => selectedMaterials.has(item.id)) : null;
    $('movement-current-balance').innerHTML = material ? `Current balance · <strong>${qty(material.qty)} ${esc(material.unit)}</strong>` : selectedMaterials.size ? `${selectedMaterials.size} materials selected · quantities keep their original units` : 'Signed quantities · original material units';
    $('movement-kpis').innerHTML = kpi('MOVEMENTS SHOWN', currentRows.length, 'Matches the current filters') + kpi('RECEIPTS', currentRows.filter(row => row.type === 'receipt').length, 'Includes opening stock entries') + kpi('PRODUCTION ISSUES', currentRows.filter(row => row.type === 'issue').length, 'Materials taken into production') + kpi('ADJUSTMENTS', currentRows.filter(row => row.type === 'adjustment').length, 'Recorded balance corrections');
    UI.refresh($('movement-rows'), () => { $('movement-rows').innerHTML = currentRows.map(row => `<tr data-key="${esc(row.id)}"><td><span class="movement-date">${UI.date(row.date)}</span><small class="movement-record-id">${esc(row.id)}</small></td><td><strong>${esc(row.material)}</strong></td><td>${UI.status(row.type)}${row.reference === 'Opening stock' ? '<small>Opening balance</small>' : ''}</td><td class="numeric"><span class="movement-quantity ${Number(row.qty) >= 0 ? 'is-positive' : 'is-negative'}"><span class="movement-sign">${Number(row.qty) >= 0 ? '+' : '−'}</span>${qty(Math.abs(row.qty))}<small>${esc(row.unit)}</small></span></td><td>${reference(row)}</td><td>${esc(row.location || 'Not specified')}</td></tr>`).join(''); });
    $('movement-empty').hidden = !!currentRows.length;
    if (!currentRows.length) $('movement-empty').innerHTML = UI.empty('No movements match', 'Try another material, date range, or reference. Clear filters to see the full register.');
  }
  function openAdjustment(materialID) {
    const materials = Store.materials();
    if (!materials.length) return;
    const filterMaterials = selectedValues('movement-material');
    const selected = materials.find(material => material.id === materialID) || (filterMaterials.size === 1 ? materials.find(material => filterMaterials.has(material.id)) : null) || materials[0];
    const html = `<form class="suite-form-grid"><label class="suite-field span-2">Material<select name="materialId" id="movement-adjust-material" required>${materials.map(material => `<option value="${esc(material.id)}"${material.id === selected.id ? ' selected' : ''}>${esc(material.name)} · ${esc(material.unit)}</option>`).join('')}</select></label><div class="movement-adjust-balance"><div><span class="micro">CURRENT BALANCE</span><strong id="movement-adjust-current"></strong></div><span class="movement-adjust-arrow" aria-hidden="true">→</span><div><span class="micro">NEW BALANCE</span><strong id="movement-adjust-preview"></strong></div></div><label class="suite-field span-2">New physical count<input type="number" id="movement-adjust-quantity" name="quantity" min="0" max="999999" required value="${esc(selected.qty)}" step="${isPiece(selected.unit) ? '1' : '0.01'}"><span id="movement-adjust-unit-help"></span></label><p class="movement-adjust-delta" id="movement-adjust-delta" aria-live="polite"></p><label class="suite-field span-2">Reason for adjustment<textarea name="reason" required minlength="3" maxlength="280" rows="3" placeholder="For example: physical stock count, damaged packaging, or a weighing correction."></textarea></label><p class="span-2" id="movement-adjust-location"></p><p class="movement-adjust-note">Saving updates the material’s balance and records only the difference as an adjustment. Received purchases should be recorded from Purchasing.</p></form>`;
    UI.open({ title: 'Adjust a material balance', eyebrow: 'INVENTORY / STOCK COUNT', html, actions: [{ label: 'Cancel', run: () => UI.close() }, { label: 'Save stock adjustment', primary: true, run(dialog) {
      const form = dialog.querySelector('form');
      if (!form.reportValidity()) return;
      const data = new FormData(form), material = Store.materials().find(item => item.id === data.get('materialId'));
      if (!material) return;
      const quantity = Number(data.get('quantity')), reason = String(data.get('reason')).trim(), input = form.elements.namedItem('quantity');
      let error = !Number.isFinite(quantity) || quantity < 0 || quantity > 999999 ? 'Enter a balance from 0 to 999999.' : isPiece(material.unit) && !Number.isInteger(quantity) ? 'Piece quantities must be whole numbers.' : Math.abs(quantity * 100 - Math.round(quantity * 100)) > 1e-7 ? 'Use a maximum of two decimal places.' : Math.abs(quantity - Number(material.qty)) < 1e-9 ? 'Enter a different balance. No adjustment is needed for the current count.' : '';
      if (error) { input.setCustomValidity(error); input.reportValidity(); return; }
      if (reason.length < 3) { const field = form.elements.namedItem('reason'); field.setCustomValidity('Enter a meaningful reason for this stock adjustment.'); field.reportValidity(); field.addEventListener('input', () => field.setCustomValidity(''), { once: true }); return; }
      const previous = Number(material.qty);
      if (!Store.adjustMaterial(material.id, quantity, reason)) return;
      UI.close();
      UI.saved('Stock balance updated', `${material.name} · ${qty(previous)} → ${qty(quantity)} ${material.unit}`, material.code || material.id);
    } }], onOpen(dialog) {
      const materialSelect = dialog.querySelector('#movement-adjust-material'), input = dialog.querySelector('#movement-adjust-quantity');
      function preview(reset) {
        const material = Store.materials().find(item => item.id === materialSelect.value); if (!material) return;
        if (reset) { input.value = material.qty; input.step = isPiece(material.unit) ? '1' : '0.01'; }
        input.setCustomValidity('');
        const entered = input.value === '' ? null : Number(input.value), usable = entered != null && Number.isFinite(entered) && entered >= 0 && entered <= 999999 && Math.abs(entered * 100 - Math.round(entered * 100)) <= 1e-7 && (!isPiece(material.unit) || Number.isInteger(entered));
        const delta = usable ? Math.round((entered - Number(material.qty)) * 100) / 100 : 0;
        dialog.querySelector('#movement-adjust-current').innerHTML = `${qty(material.qty)}<small>${esc(material.unit)}</small>`;
        dialog.querySelector('#movement-adjust-preview').innerHTML = `${usable ? qty(entered) : '—'}<small>${esc(material.unit)}</small>`;
        dialog.querySelector('#movement-adjust-delta').textContent = !usable ? 'Enter a valid physical count to preview the adjustment.' : delta === 0 ? 'No balance change yet. Enter a different physical count to record an adjustment.' : `${delta > 0 ? 'Add' : 'Remove'} ${qty(Math.abs(delta))} ${material.unit} ${delta > 0 ? 'to' : 'from'} the current stock balance.`;
        dialog.querySelector('#movement-adjust-unit-help').textContent = isPiece(material.unit) ? 'Whole pieces only.' : `Enter ${material.unit} to a maximum of two decimal places.`;
        dialog.querySelector('#movement-adjust-location').textContent = `Storage location · ${material.location || 'Not specified'}`;
      }
      materialSelect.addEventListener('change', () => preview(true));
      input.addEventListener('input', () => preview(false));
      preview(false);
    } });
  }
  function bind(id, event, callback) { $(id)?.addEventListener(event, callback); }
  bind('movement-search', 'input', render);
  ['movement-material', 'movement-type', 'movement-sort', 'movement-from', 'movement-to'].forEach(id => bind(id, 'change', render));
  bind('movement-clear', 'click', () => {
    ['movement-search', 'movement-from', 'movement-to'].forEach(id => { $(id).value = ''; });
    ['movement-material', 'movement-type'].forEach(id => { const select = $(id); [...select.options].forEach(option => { option.selected = false; }); if (!select.multiple) select.value = 'all'; });
    $('movement-sort').value = 'date-desc'; render(); window.SearchSelect?.refresh();
  });
  bind('movement-adjust', 'click', () => openAdjustment());
  bind('movement-export', 'click', () => { if (validFilters()) return; UI.downloadCSV('sweet-times-stock-movements.csv', ['Movement ID', 'Date', 'Material', 'Type', 'Quantity change', 'Unit', 'Reference / reason', 'Location'], filtered().map(row => [row.id, row.date, row.material, row.type, row.qty, row.unit, row.reference, row.location])); });
  bind('movement-rows', 'click', event => { const button = event.target.closest('[data-movement-reference]'); if (!button) return; const id = button.dataset.movementReference; if (button.dataset.referenceType === 'purchase') { window.TerminalRouter.go('/purchasing'); window.SuiteCommerce?.openPurchase(id); } else if (id === 'PB-261116-03') window.TerminalRouter.go('/production/PB-261116-03'); else { window.TerminalRouter.go('/planning'); window.SuiteOperations?.openBatch(id); } });
  window.addEventListener('terminal:route', render);
  window.addEventListener('erp:productionchange', render);
  Store.subscribe(render);
  window.SuiteMovements = Object.freeze({ openAdjustment });
  render();
})();
