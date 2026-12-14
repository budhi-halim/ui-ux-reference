(function () {
  'use strict';
  const Store = window.SuiteStore;
  const UI = window.SuiteUI;
  if (!Store || !UI) return;
  const $ = id => document.getElementById(id);
  const esc = value => UI.esc(value == null ? '' : String(value));
  const fmt = value => UI.number(Number(value) || 0);
  const qtyFmt = value => new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(Number(value) || 0);
  const today = Store.today;
  const stages = ['planned', 'fermenting', 'packing', 'complete'];
  const stageNames = { planned: 'Planned', fermenting: 'Fermenting', packing: 'Packing', complete: 'Complete' };
  let plannerView = 'board';
  let weekStart = monday(today);
  let recipeId = null;
  let requestedRecipe = null;
  let rendering = false;
  const active = view => !$('view-' + view)?.hidden && !!$('view-' + view);
  const val = (id, fallback) => $(id)?.value || fallback;
  // Categorical filters combine OR within one field, AND across fields.
  // No selected options means every value; scalar form assignments stay scalar.
  const selectedValues = id => new Set([...($(id)?.selectedOptions || [])].map(option => option.value).filter(value => value && value !== 'all'));
  const matchesSelection = (selected, value) => !selected.size || selected.has(value);
  function setFilter(id, values = []) {
    const select = $(id); if (!select) return;
    const selected = new Set(values);
    [...select.options].forEach(option => { option.selected = selected.has(option.value); });
    if (!select.multiple && !selected.size) select.value = 'all';
    window.SearchSelect?.refresh();
  }
  const list = name => Array.isArray(Store.state[name]) ? Store.state[name] : [];
  const orders = () => Store.orderRecords();
  const status = value => UI.status(value);
  const action = (label, attrs = '', primary = false) => `<button type="button" class="suite-button${primary ? ' is-primary' : ''}" ${attrs}>${label}</button>`;
  const go = path => window.TerminalRouter.go(path);
  const amount = record => Number(record.total) || 0;
  const person = id => list('team').find(item => item.id === id || item.name === id);
  const personName = id => person(id)?.name || id || 'Unassigned';
  const validDate = value => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false; const date = new Date(value + 'T12:00:00Z'); return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value; };
  function addDays(value, days) { const date = new Date(value + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }
  function monday(value) { const day = new Date(value + 'T12:00:00Z').getUTCDay(); return addDays(value, -((day + 6) % 7)); }
  function shortDate(value) { return validDate(value) ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(value + 'T12:00:00Z')) : 'Not scheduled'; }
  function rangeText(from, to) { return from === to ? shortDate(from) : `${shortDate(from)} – ${shortDate(to)}`; }
  function kpi(label, value, note) { return `<div class="suite-kpi"><span class="micro">${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`; }
  function refresh(id, html, kind = 'filter') { const target = $(id); if (target) UI.refresh(target, () => { target.innerHTML = html; }, { kind }); }
  function formData(dialog) { const form = dialog.querySelector('form'); if (!form || !form.reportValidity()) return null; return { form, data: new FormData(form) }; }
  function fieldError(form, name, message) { const input = form.elements.namedItem(name); if (!input) return; input.setCustomValidity(message); input.reportValidity(); input.addEventListener('input', () => input.setCustomValidity(''), { once: true }); }
  function numeric(form, data, name, min, max, integer = false) { const value = Number(data.get(name)); if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) { fieldError(form, name, `Enter ${integer ? 'a whole number' : 'a number'} from ${min} to ${max}.`); return null; } return value; }
  function datesValid(form, data, fromName, toName) { const from = String(data.get(fromName) || ''); const to = String(data.get(toName) || ''); if (!validDate(from) || !validDate(to) || to < from) { fieldError(form, toName, 'Choose a valid end date on or after the start date.'); return false; } return true; }
  function newId(prefix, records) { const stamp = today.slice(2).replace(/-/g, ''); let suffix = 1; while (records.some(record => record.id === `${prefix}-${stamp}-${String(suffix).padStart(3, '0')}`)) suffix++; return `${prefix}-${stamp}-${String(suffix).padStart(3, '0')}`; }
  function save(title, detail, mutate, record, path) { return Store.commit(title, detail, mutate, { record, path }); }
  function options(items, selected, label = item => item.name) { return items.map(item => `<option value="${esc(item.id)}"${item.id === selected ? ' selected' : ''}>${esc(label(item))}</option>`).join(''); }
  function setOptions(id, items, first) {
    const select = $(id); if (!select) return;
    const selected = selectedValues(id);
    const entries = (select.multiple ? [] : [{ id: 'all', name: first }]).concat(items);
    // Preserve option nodes (and an open search panel) when only filtering.
    if (JSON.stringify([...select.options].map(option => [option.value, option.label])) === JSON.stringify(entries.map(item => [item.id, item.name]))) return;
    select.innerHTML = options(entries);
    [...select.options].forEach(option => { option.selected = selected.has(option.value); });
    if (!select.multiple && ![...select.options].some(option => option.selected)) select.value = 'all';
    window.SearchSelect?.refresh();
  }

  // Production planning. The established workspace remains the single source for its live batch.
  function allBatches() {
    const existing = list('batches').filter(batch => batch.id !== 'PB-261116-03');
    const snapshot = window.ERP?.snapshot();
    if (!snapshot?.batch) return existing;
    const batch = snapshot.batch;
    let completed = false;
    try { completed = Boolean(JSON.parse(localStorage.getItem('sweet-times-terminal-workflow-v4') || '{}').completedAt); } catch (_) {}
    return [{ id: batch.id || 'PB-261116-03', productId: 'original', product: list('products').find(product => product.id === 'original')?.name || 'Tempe Chips Original', date: today, due: today, quantity: batch.target || 120, stage: completed ? 'complete' : 'packing', orderId: 'SO-261116-042', assignee: '', note: 'Live production workspace', live: true, output: batch.output || 0 }, ...existing];
  }
  function filteredBatches() {
    const stageFilter = selectedValues('ops-stage'), assignees = selectedValues('ops-assignee');
    return allBatches().filter(batch => matchesSelection(stageFilter, batch.stage) && (!assignees.size || assignees.has(batch.assignee) || assignees.has(person(batch.assignee)?.id))).sort((a, b) => String(a.due).localeCompare(String(b.due)) || a.id.localeCompare(b.id));
  }
  function batchCard(batch, compact = false) {
    return `<button type="button" id="ops-batch-${esc(batch.id)}" class="ops-batch-card${batch.live ? ' is-live' : ''}${batch.due < today && batch.stage !== 'complete' ? ' is-overdue' : ''}" data-ops-batch="${esc(batch.id)}" data-key="${esc(batch.id)}"><span class="ops-card-top"><span class="ops-record-id">${esc(batch.id)}</span><span class="ops-live-label${batch.live ? '' : ' is-placeholder'}"${batch.live ? '' : ' aria-hidden="true"'}>LIVE</span></span><strong>${esc(batch.product)}</strong><span class="ops-batch-meta"><span><b>${fmt(batch.quantity)}</b> packs</span><span>${compact ? esc(stageNames[batch.stage] || batch.stage) : 'Due ' + esc(shortDate(batch.due))}</span></span>${compact ? '' : `<span class="ops-card-bottom"><span>${esc(batch.live ? 'Production workspace' : personName(batch.assignee))}</span><span aria-hidden="true">↗</span></span>`}</button>`;
  }
  function renderPlanning() {
    const batches = allBatches();
    const open = batches.filter(batch => batch.stage !== 'complete');
    const weekEnd = addDays(monday(today), 6);
    $('ops-planning-kpis').innerHTML = kpi('ACTIVE BATCHES', fmt(open.length), 'Across planned, fermenting & packing') + kpi('SCHEDULED OUTPUT', fmt(open.reduce((sum, batch) => sum + Number(batch.quantity), 0)), 'Packs in open batches') + kpi('IN FERMENTATION', fmt(batches.filter(batch => batch.stage === 'fermenting').length), 'Batches currently maturing') + kpi('DUE THIS WEEK', fmt(open.filter(batch => batch.due >= monday(today) && batch.due <= weekEnd).length), rangeText(monday(today), weekEnd));
    setOptions('ops-assignee', list('team'), 'Everyone');
    const shown = filteredBatches();
    const weekMode = plannerView === 'week';
    $('ops-week-nav').hidden = !weekMode;
    document.querySelectorAll('[data-ops-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.opsView === plannerView)));
    $('ops-planning-summary').textContent = `${shown.length} ${shown.length === 1 ? 'batch' : 'batches'} match the current filters${weekMode ? ' · grouped by due date' : ''}.`;
    const content = $('ops-planning-content');
    const changedView = content.dataset.mode !== plannerView;
    if (plannerView === 'board') {
      if (content.dataset.mode !== 'board') {
        content.innerHTML = `<div class="ops-board">${stages.map((stage, index) => `<section class="ops-board-column" aria-labelledby="ops-column-${stage}"><header><span class="ops-stage-index">0${index + 1}</span><h2 id="ops-column-${stage}">${stageNames[stage]}</h2><span id="ops-count-${stage}" class="ops-column-count"></span></header><div class="ops-board-stack" id="ops-stage-${stage}"></div></section>`).join('')}</div>`;
      }
      content.dataset.mode = 'board';
      stages.forEach(stage => {
        const records = shown.filter(batch => batch.stage === stage);
        $('ops-count-' + stage).textContent = records.length;
        refresh('ops-stage-' + stage, records.length ? records.map(batch => batchCard(batch)).join('') : '<p class="ops-column-empty">No batches in this stage.</p>');
      });
    } else if (weekMode) {
      $('ops-week-label').textContent = rangeText(weekStart, addDays(weekStart, 6));
      const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
      const visible = shown.filter(batch => days.includes(batch.due));
      $('ops-planning-summary').textContent = `${visible.length} ${visible.length === 1 ? 'batch' : 'batches'} due during this week · ${fmt(visible.reduce((sum, batch) => sum + Number(batch.quantity), 0))} packs.`;
      refresh('ops-planning-content', `<div class="ops-week-board">${days.map(day => `<section class="ops-day-column${day === today ? ' is-today' : ''}" data-key="${day}"><header><span>${new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))}</span><strong>${Number(day.slice(-2))}</strong>${day === today ? '<small>Today</small>' : ''}</header><div>${shown.filter(batch => batch.due === day).map(batch => batchCard(batch, true)).join('') || '<p class="ops-day-empty">No batches due</p>'}</div></section>`).join('')}</div>`);
      content.dataset.mode = 'week';
    } else {
      refresh('ops-planning-content', shown.length ? `<div class="suite-scroll"><table class="suite-table ops-batch-table"><thead><tr><th scope="col">Batch / product</th><th scope="col">Start → due</th><th scope="col">Packs</th><th scope="col">Assigned to</th><th scope="col">Stage</th><th scope="col"><span class="ops-visually-hidden">Open batch</span></th></tr></thead><tbody>${shown.map(batch => `<tr data-key="${esc(batch.id)}"><td><button class="ops-record-link" type="button" data-ops-batch="${esc(batch.id)}"><strong>${esc(batch.product)}</strong><small>${esc(batch.id)}${batch.live ? ' · Live workspace' : ''}</small></button></td><td>${esc(rangeText(batch.date, batch.due))}</td><td class="ops-number">${fmt(batch.quantity)}</td><td>${esc(personName(batch.assignee))}</td><td>${status(batch.stage)}</td><td>${action('↗', `data-ops-batch="${esc(batch.id)}" aria-label="Inspect ${esc(batch.id)}"`)}</td></tr>`).join('')}</tbody></table></div>` : UI.empty('No batches match', 'Change the stage or assignee filter to show your schedule.'));
      content.dataset.mode = 'list';
    }
    if (changedView) UI.enter(content);
  }
  function openBatch(id) {
    const batch = allBatches().find(item => item.id === id);
    if (!batch) return;
    if (batch.live) { UI.close(); go('/production/PB-261116-03'); return; }
    const position = stages.indexOf(batch.stage);
    const nextStage = stages[position + 1];
    const linkedOrder = orders().find(order => order.id === batch.orderId);
    const recipe = list('recipes').find(item => item.productId === batch.productId);
    const html = `<div class="ops-detail-hero"><span class="micro">${esc(batch.id)}</span><h3>${esc(batch.product)}</h3><div class="ops-detail-quantity"><strong>${fmt(batch.quantity)}</strong><span>planned packs</span>${status(batch.stage)}</div></div><ol class="ops-stage-track">${stages.map((stage, index) => `<li class="${index <= position ? 'is-reached' : ''}${index === position ? ' is-current' : ''}"><span>${index < position ? '✓' : String(index + 1).padStart(2, '0')}</span>${stageNames[stage]}</li>`).join('')}</ol><dl class="suite-detail-list"><div><dt>Start date</dt><dd>${UI.date(batch.date)}</dd></div><div><dt>Due date</dt><dd>${UI.date(batch.due)}</dd></div><div><dt>Assigned to</dt><dd>${esc(personName(batch.assignee))}</dd></div><div><dt>Sales order</dt><dd>${batch.orderId ? esc(batch.orderId) : 'Stock replenishment'}</dd></div></dl>${batch.note ? `<div class="ops-note"><span class="micro">PRODUCTION NOTE</span><p>${esc(batch.note)}</p></div>` : ''}<div class="ops-detail-links">${linkedOrder ? action('View sales order ↗', `data-ops-order="${esc(linkedOrder.id)}"`) : ''}${recipe ? action('Open recipe ↗', `data-ops-recipe="${esc(recipe.id)}"`) : ''}</div>${nextStage ? `<p class="ops-help">${nextStage === 'complete' ? 'Complete this scheduled batch after its production work and quality checks are finished. This records the planning milestone; stock movements are recorded separately in Inventory.' : `Advance when the batch is ready to enter ${stageNames[nextStage].toLowerCase()}. The activity timeline will record the change.`}</p>` : '<p class="ops-help">This batch has completed all planned stages.</p>'}`;
    const actions = [{ label: 'Edit schedule', run: () => batchForm(batch.id) }];
    if (nextStage) actions.push({ label: nextStage === 'complete' ? 'Complete batch' : `Start ${stageNames[nextStage].toLowerCase()}`, primary: true, run: () => advanceBatch(batch.id, nextStage) });
    UI.open({ title: 'Batch details', eyebrow: 'PRODUCTION / SCHEDULE', html, drawer: true, actions, onOpen(dialog) { dialog.querySelector('[data-ops-order]')?.addEventListener('click', () => openOrder(linkedOrder)); dialog.querySelector('[data-ops-recipe]')?.addEventListener('click', () => { UI.close(); go('/recipes'); openRecipe(recipe.id); }); } });
  }
  function advanceBatch(id, stage) {
    const batch = list('batches').find(item => item.id === id);
    if (!batch || stages[stages.indexOf(batch.stage) + 1] !== stage) return;
    if (!save(stage === 'complete' ? 'Production batch completed' : 'Production stage advanced', `${id} · ${stageNames[batch.stage]} → ${stageNames[stage]}`, next => { next.batches.find(item => item.id === id).stage = stage; }, id, '/planning')) return;
    UI.close();
    if (stage === 'complete') UI.complete({ eyebrow: 'PRODUCTION / MILESTONE', title: 'Batch complete', record: id, description: `${batch.product} has finished its scheduled production stages.`, metrics: [{ label: 'Planned output', value: fmt(batch.quantity) + ' packs' }, { label: 'Stage', value: 'Complete' }], primary: { label: 'Back to planning', run: () => go('/planning') }, secondary: { label: 'Inspect inventory', run: () => go('/inventory') } });
    else UI.saved('Stage updated', `${id} is now ${stageNames[stage].toLowerCase()}.`, id);
  }
  function batchForm(id, preset = {}) {
    const batch = id ? list('batches').find(item => item.id === id) : null;
    if (id && !batch) return;
    const draft = batch || { productId: preset.productId || list('products')[0]?.id, quantity: preset.quantity || 120, date: today, due: addDays(today, 2), assignee: list('team')[0]?.id, orderId: '', note: '' };
    const eligibleOrders = orders().filter(order => ['confirmed', 'packing'].includes(order.status) || (batch && order.id === batch.orderId)).sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id.localeCompare(a.id));
    const html = `<form class="suite-form-grid ops-form"><label class="suite-field ops-full">Product<select name="productId" required>${options(list('products'), draft.productId)}</select></label><label class="suite-field">Planned output · packs<input name="quantity" type="number" required min="1" max="1000000" step="1" value="${esc(draft.quantity)}"></label><label class="suite-field">Assigned to<select name="assignee"><option value="">Unassigned</option>${options(list('team'), person(draft.assignee)?.id || draft.assignee)}</select></label><label class="suite-field">Start date<input type="date" name="date" required value="${esc(draft.date)}"></label><label class="suite-field">Due date<input type="date" name="due" required value="${esc(draft.due)}"></label><label class="suite-field ops-full">Sales order<select name="orderId"><option value="">Stock replenishment</option>${options(eligibleOrders, draft.orderId, order => `${order.id} · ${order.customer}`)}</select></label><label class="suite-field ops-full">Production note<textarea name="note" rows="3" maxlength="600" placeholder="Preparation, packaging, or handover details…">${esc(draft.note)}</textarea></label><p class="ops-help ops-full">${batch ? 'The current production stage is preserved.' : 'New batches begin in Planned. Advance the stage from the batch inspector.'}</p></form>`;
    UI.open({ title: batch ? 'Edit production schedule' : 'Plan a production batch', eyebrow: 'PRODUCTION / PLANNING', html, actions: [{ label: 'Cancel', run: () => UI.close() }, { label: batch ? 'Save schedule' : 'Create batch', primary: true, run(dialog) { const fields = formData(dialog); if (!fields) return; const { form, data } = fields; const quantity = numeric(form, data, 'quantity', 1, 1000000, true); if (quantity == null || !datesValid(form, data, 'date', 'due')) return; const product = list('products').find(item => item.id === data.get('productId')); if (!product) return; const recordId = batch?.id || newId('PB', allBatches()); const updated = { id: recordId, productId: product.id, product: product.name, quantity, date: data.get('date'), due: data.get('due'), assignee: data.get('assignee'), orderId: data.get('orderId'), note: String(data.get('note')).trim(), stage: batch?.stage || 'planned' }; if (!save(batch ? 'Production schedule updated' : 'Production batch planned', `${recordId} · ${product.name} · ${quantity} packs`, next => { if (batch) next.batches[next.batches.findIndex(item => item.id === recordId)] = updated; else next.batches.push(updated); }, recordId, '/planning')) return; UI.close(); UI.saved(batch ? 'Schedule updated' : 'Batch planned', `${product.name} · ${fmt(quantity)} packs · due ${shortDate(updated.due)}`, recordId); } }] });
  }

  // Versioned recipes and quantities. Whole packaging pieces round up; bulk ingredients retain precision.
  function selectedRecipe() { const recipes = list('recipes'); return recipes.find(recipe => recipe.id === recipeId) || recipes[0]; }
  function scaledQuantity(line, target, base) { const raw = Number(line.qty) * target / Math.max(1, Number(base)); return ['pcs', 'piece', 'pieces', 'pack', 'packs', 'cartons'].includes(String(line.unit).toLowerCase()) ? Math.ceil(raw - 1e-9) : Math.round(raw * 1000) / 1000; }
  function openRecipe(id) { requestedRecipe = id; recipeId = id; if (window.TerminalRouter.current !== '/recipes') go('/recipes'); else renderRecipes(); }
  function renderRecipes() {
    const recipes = list('recipes');
    if (requestedRecipe && recipes.some(recipe => recipe.id === requestedRecipe)) { recipeId = requestedRecipe; requestedRecipe = null; }
    const recipe = selectedRecipe();
    $('ops-recipe-count').textContent = `${recipes.length} RECIPES`;
    $('ops-edit-recipe').disabled = !recipe;
    $('ops-plan-recipe').disabled = !recipe;
    refresh('ops-recipe-list', recipes.map(item => `<button type="button" id="ops-recipe-${esc(item.id)}" class="ops-recipe-choice${item.id === recipe?.id ? ' is-active' : ''}" data-recipe-select="${esc(item.id)}" data-key="${esc(item.id)}" aria-pressed="${item.id === recipe?.id}"><span class="ops-recipe-number">${esc(item.id)}</span><strong>${esc(item.name)}</strong><small>Version ${fmt(item.version)} <span aria-hidden="true">·</span> ${fmt(item.yield)} ${esc(item.unit || 'packs')}</small><span class="ops-recipe-choice-arrow" aria-hidden="true">↗</span></button>`).join(''));
    if (!recipe) { $('ops-recipe-heading').innerHTML = UI.empty('No recipes available', 'Recipes become available here when a formulation is added.'); $('ops-recipe-body').innerHTML = ''; return; }
    recipeId = recipe.id;
    $('ops-recipe-heading').innerHTML = `<span class="micro">${esc(recipe.id)} <span class="ops-heading-separator">/</span> VERSION ${fmt(recipe.version)}</span><h2>${esc(recipe.name)}</h2><p>Base yield <strong>${fmt(recipe.yield)} ${esc(recipe.unit || 'packs')}</strong><span class="ops-heading-separator">·</span>${recipe.lines.length} materials</p>`;
    renderRecipeBody();
  }
  function renderRecipeBody() {
    const recipe = selectedRecipe(); if (!recipe) return;
    const input = $('ops-target-packs');
    const target = Number(input.value);
    if (!Number.isInteger(target) || target < 1 || target > 1000000) { input.setAttribute('aria-invalid', 'true'); $('ops-plan-recipe').disabled = true; return; }
    input.removeAttribute('aria-invalid'); $('ops-plan-recipe').disabled = false;
    const materials = Store.materials();
    let shortages = 0;
    const lines = recipe.lines.map(line => { const material = materials.find(item => item.id === line.materialId); const required = scaledQuantity(line, target, recipe.yield); const deficit = material ? Math.max(0, Math.round((required - Number(material.qty)) * 1000) / 1000) : null; if (deficit > 0) shortages++; return { line, material, required, deficit }; });
    const totalHours = recipe.stages.reduce((sum, stage) => sum + Number(stage.hours || 0), 0);
    const html = `<section class="suite-card ops-bom"><div class="ops-panel-heading"><div><span class="micro">SCALED REQUIREMENTS</span><h2>Bill of materials</h2></div><span class="suite-pill">${fmt(target)} packs <span aria-hidden="true">/</span> ${fmt(Math.round(target / recipe.yield * 100) / 100)}× base</span></div><div class="suite-scroll"><table class="suite-table ops-bom-table"><thead><tr><th scope="col">Material</th><th scope="col">Base quantity</th><th scope="col">Required</th><th scope="col">On hand</th><th scope="col">Coverage</th></tr></thead><tbody>${lines.map(({ line, material, required, deficit }) => `<tr data-key="${esc(line.materialId)}"><td><strong>${esc(line.name)}</strong>${material ? `<small>${esc(material.location)}</small>` : ''}</td><td class="ops-number">${qtyFmt(line.qty)} <small>${esc(line.unit)}</small></td><td class="ops-number ops-emphasis">${qtyFmt(required)} <small>${esc(line.unit)}</small></td><td class="ops-number">${material ? fmt(material.qty) : '—'} <small>${esc(line.unit)}</small></td><td>${material ? `<span class="ops-stock-state${deficit > 0 ? ' is-short' : ''}">${deficit > 0 ? 'Short ' + qtyFmt(deficit) + ' ' + esc(line.unit) : 'Available'}</span><div class="ops-coverage-track"><span style="width:${Math.max(0, Math.min(100, required ? material.qty / required * 100 : 100))}%"></span></div>` : '<span class="ops-muted">Not tracked</span>'}</td></tr>`).join('')}</tbody></table></div><footer class="ops-footnote"><span>Bulk materials rounded to 0.001 units; whole packaging pieces round up.</span><span>${shortages ? `${shortages} ${shortages === 1 ? 'material needs' : 'materials need'} replenishment.` : 'Stock covers this recipe’s requirements.'}</span></footer></section><section class="suite-card ops-recipe-process"><div class="ops-panel-heading"><div><span class="micro">PROCESS ROUTE</span><h2>From preparation to packing</h2></div><span class="ops-process-total"><strong>${fmt(totalHours)}</strong> estimated hours</span></div><ol class="ops-process-stages">${recipe.stages.map((stage, index) => `<li data-key="stage-${index}"><span class="ops-process-step">${String(index + 1).padStart(2, '0')}</span><div><strong>${esc(stage.name)}</strong><small>${fmt(stage.hours)} ${Number(stage.hours) === 1 ? 'hour' : 'hours'}</small></div></li>`).join('')}</ol>${recipe.notes ? `<div class="ops-note"><span class="micro">FORMULATION NOTES</span><p>${esc(recipe.notes)}</p></div>` : ''}<p class="ops-help">Stock is shown before reservations. Planning a batch does not consume ingredients; record material issues in Inventory when production begins.</p></section>`;
    refresh('ops-recipe-body', html);
  }
  function editRecipe() {
    const recipe = selectedRecipe(); if (!recipe) return;
    const html = `<form class="ops-form"><div class="suite-form-grid"><label class="suite-field ops-full">Recipe name<input name="name" required maxlength="100" value="${esc(recipe.name)}"></label><label class="suite-field">Base yield · packs<input name="yield" type="number" min="1" max="1000000" step="1" required value="${esc(recipe.yield)}"></label><div class="ops-version-note"><span class="micro">NEXT VERSION</span><strong>${fmt(recipe.version + 1)}</strong></div></div><h3 class="ops-form-heading">Ingredients &amp; packaging</h3><div class="ops-edit-lines">${recipe.lines.map((line, index) => `<label class="suite-field ops-edit-line"><span>${esc(line.name)} <small>${esc(line.unit)}</small></span><input aria-label="${esc(line.name)} quantity in ${esc(line.unit)}" name="qty-${index}" type="number" min="0.001" max="1000000" step="0.001" required value="${esc(line.qty)}"></label>`).join('')}</div><h3 class="ops-form-heading">Production stages</h3><div class="ops-edit-lines">${recipe.stages.map((stage, index) => `<div class="ops-stage-edit"><label class="suite-field">Stage ${index + 1}<input name="stage-${index}" required maxlength="70" value="${esc(stage.name)}"></label><label class="suite-field">Estimated hours<input name="hours-${index}" type="number" min="0.25" max="1000" step="0.25" required value="${esc(stage.hours)}"></label></div>`).join('')}</div><label class="suite-field ops-full">Formulation notes<textarea name="notes" rows="3" maxlength="1000">${esc(recipe.notes)}</textarea></label><p class="ops-help">Quantities describe the base yield above. Saving creates version ${fmt(recipe.version + 1)}; existing batch quantities are not changed.</p></form>`;
    UI.open({ title: 'Edit recipe', eyebrow: `${recipe.id} / VERSION ${recipe.version}`, html, wide: true, actions: [{ label: 'Cancel', run: () => UI.close() }, { label: 'Save new version', primary: true, run(dialog) { const fields = formData(dialog); if (!fields) return; const { form, data } = fields; const base = numeric(form, data, 'yield', 1, 1000000, true); if (base == null) return; if (!String(data.get('name')).trim()) { fieldError(form, 'name', 'Enter a recipe name.'); return; } const emptyStage = recipe.stages.findIndex((stage, index) => !String(data.get(`stage-${index}`)).trim()); if (emptyStage >= 0) { fieldError(form, `stage-${emptyStage}`, 'Enter a stage name.'); return; } const quantities = recipe.lines.map((line, index) => numeric(form, data, `qty-${index}`, 0.001, 1000000)); const hours = recipe.stages.map((stage, index) => numeric(form, data, `hours-${index}`, 0.25, 1000)); if (quantities.includes(null) || hours.includes(null)) return; const version = Number(recipe.version) + 1; if (!save('Recipe version published', `${recipe.name} · version ${version}`, next => { const updated = next.recipes.find(item => item.id === recipe.id); updated.name = String(data.get('name')).trim(); updated.yield = base; updated.version = version; updated.notes = String(data.get('notes')).trim(); updated.lines = recipe.lines.map((line, index) => ({ ...line, qty: quantities[index] })); updated.stages = recipe.stages.map((stage, index) => ({ name: String(data.get(`stage-${index}`)).trim(), hours: hours[index] })); }, recipe.id, '/recipes')) return; UI.close(); UI.saved('Recipe updated', `Version ${version} is ready for future production plans.`, recipe.id); } }] });
  }

  // Contact register, with document relationships resolved by stable contact IDs.
  function linkedOrders(contact) { return orders().filter(order => order.customerId === contact.id || (!order.customerId && (order.customer === contact.name || order.customer === contact.company))); }
  function linkedPurchases(contact) { return list('purchases').filter(purchase => purchase.supplierId === contact.id || (!purchase.supplierId && (purchase.supplier === contact.name || purchase.supplier === contact.company))); }
  function linkedRecords(contact) { return contact.type === 'supplier' ? linkedPurchases(contact) : linkedOrders(contact); }
  function filteredContacts() {
    const query = val('ops-contact-search', '').trim().toLocaleLowerCase();
    const types = selectedValues('ops-contact-type'), statuses = selectedValues('ops-contact-status');
    const records = list('contacts').filter(contact => matchesSelection(types, contact.type) && matchesSelection(statuses, contact.status) && (!query || [contact.name, contact.company, contact.city, contact.email, contact.contact, contact.phone].join(' ').toLocaleLowerCase().includes(query)));
    const sort = val('ops-contact-sort', 'name');
    return records.sort((a, b) => sort === 'volume' ? linkedRecords(b).length - linkedRecords(a).length || a.name.localeCompare(b.name) : sort === 'city' ? String(a.city || '').localeCompare(String(b.city || '')) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name) * (sort === 'name-desc' ? -1 : 1));
  }
  function renderContacts() {
    const contacts = list('contacts'); const records = filteredContacts();
    $('ops-contact-kpis').innerHTML = kpi('CUSTOMERS', fmt(contacts.filter(contact => contact.type === 'customer').length), 'Sales relationships') + kpi('SUPPLIERS', fmt(contacts.filter(contact => contact.type === 'supplier').length), 'Material & packaging partners') + kpi('ACTIVE CONTACTS', fmt(contacts.filter(contact => contact.status === 'active').length), 'Available for new transactions');
    $('ops-contact-count').textContent = `${records.length} of ${contacts.length} contacts shown.`;
    refresh('ops-contact-rows', records.map(contact => `<tr data-key="${esc(contact.id)}"><td><button type="button" class="ops-record-link" data-ops-contact="${esc(contact.id)}"><strong>${esc(contact.name)}</strong><small>${esc(contact.company || contact.email || contact.id)}</small></button></td><td><span class="ops-contact-type">${contact.type === 'supplier' ? 'Supplier' : 'Customer'}</span><small>${linkedRecords(contact).length} linked ${contact.type === 'supplier' ? 'purchases' : 'orders'}</small></td><td>${esc(contact.city || '—')}</td><td>${esc(contact.terms || 'Not specified')}</td><td>${status(contact.status)}</td><td>${action('↗', `data-ops-contact="${esc(contact.id)}" aria-label="Inspect ${esc(contact.name)}"`)}</td></tr>`).join(''));
    $('ops-contact-empty').hidden = !!records.length;
    if (!records.length) $('ops-contact-empty').innerHTML = UI.empty('No contacts match', 'Try another name or change the relationship and status filters.');
  }
  function openOrder(order) {
    if (!order) return;
    UI.close();
    if (order.id === 'SO-261116-042') { go('/sales/SO-261116-042'); return; }
    window.dispatchEvent(new CustomEvent('suite:sales-filter', { detail: { customer: order.customer } }));
    go('/sales');
    if (window.SuiteSales?.openOrder) window.SuiteSales.openOrder(order.id);
  }
  function openContact(id) {
    const contact = list('contacts').find(item => item.id === id); if (!contact) return;
    const records = linkedRecords(contact).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const supplier = contact.type === 'supplier';
    const total = records.filter(record => record.status !== 'cancelled').reduce((sum, record) => sum + amount(record), 0);
    const html = `<div class="ops-detail-hero"><span class="micro">${esc(contact.id)} / ${supplier ? 'SUPPLIER' : 'CUSTOMER'}</span><h3>${esc(contact.name)}</h3><p>${esc(contact.company || contact.contact || contact.city || '')}</p>${status(contact.status)}</div><div class="ops-contact-stats"><div><strong>${records.length}</strong><span>linked ${supplier ? 'purchases' : 'orders'}</span></div><div><strong>${UI.money(total)}</strong><span>Document value · excludes cancelled</span></div></div><dl class="suite-detail-list">${[['Contact person', contact.contact], ['Email', contact.email], ['Phone', contact.phone], ['City', contact.city], ['Address', contact.address], ['Payment terms', contact.terms]].map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value || 'Not provided')}</dd></div>`).join('')}</dl><h3 class="ops-form-heading">Linked ${supplier ? 'purchases' : 'sales orders'}</h3><div class="ops-linked-records">${records.length ? records.map(record => `<button type="button" class="ops-linked-record" data-contact-record="${esc(record.id)}"><span><strong>${esc(record.id)}</strong><small>${UI.date(record.date)} · ${esc(record.status)}</small></span><span class="ops-number">${UI.money(amount(record))} <span aria-hidden="true">↗</span></span></button>`).join('') : `<p class="ops-help">No ${supplier ? 'purchase orders' : 'sales orders'} linked yet.</p>`}</div>`;
    UI.open({ title: supplier ? 'Supplier details' : 'Customer details', eyebrow: 'RELATIONSHIPS / CONTACT', html, drawer: true, actions: [{ label: 'Edit contact', primary: true, run: () => contactForm(id) }, { label: supplier ? 'View purchases' : 'View sales', run: () => { UI.close(); if (supplier) { window.dispatchEvent(new CustomEvent('suite:purchasing-filter', { detail: { supplierId: contact.id, supplier: contact.name } })); go('/purchasing'); } else { window.dispatchEvent(new CustomEvent('suite:sales-filter', { detail: { customerId: contact.id, customer: contact.name } })); go('/sales'); } } }], onOpen(dialog) { dialog.querySelectorAll('[data-contact-record]').forEach(button => button.addEventListener('click', () => { const record = records.find(item => item.id === button.dataset.contactRecord); if (!record) return; if (!supplier) openOrder(record); else { UI.close(); go('/purchasing'); if (window.SuiteCommerce?.openPurchase) window.SuiteCommerce.openPurchase(record.id); else window.dispatchEvent(new CustomEvent('suite:purchasing-filter', { detail: { supplierId: contact.id, supplier: contact.name } })); } })); } });
  }
  function contactForm(id) {
    const contact = id ? list('contacts').find(item => item.id === id) : null; if (id && !contact) return;
    const current = contact || { name: '', type: 'customer', company: '', email: '', phone: '', city: '', address: '', terms: 'Net 14', contact: '', status: 'active' };
    const html = `<form class="suite-form-grid ops-form"><label class="suite-field">Relationship<select name="type"${contact ? ' disabled' : ''}><option value="customer"${current.type === 'customer' ? ' selected' : ''}>Customer</option><option value="supplier"${current.type === 'supplier' ? ' selected' : ''}>Supplier</option></select></label><label class="suite-field">Status<select name="status"><option value="active"${current.status === 'active' ? ' selected' : ''}>Active</option><option value="inactive"${current.status === 'inactive' ? ' selected' : ''}>Inactive</option></select></label><label class="suite-field ops-full">Display name<input name="name" maxlength="100" required value="${esc(current.name)}"></label><label class="suite-field">Company<input name="company" maxlength="140" value="${esc(current.company)}"></label><label class="suite-field">Contact person<input name="contact" maxlength="100" value="${esc(current.contact)}"></label><label class="suite-field">Email<input name="email" type="email" maxlength="180" value="${esc(current.email)}"></label><label class="suite-field">Phone<input name="phone" type="tel" maxlength="40" value="${esc(current.phone)}"></label><label class="suite-field">City<input name="city" maxlength="80" value="${esc(current.city)}"></label><label class="suite-field">Payment terms<select name="terms">${[...new Set(['Due on receipt', 'Net 7', 'Net 14', 'Net 30', 'Net 60', current.terms].filter(Boolean))].map(term => `<option${term === current.terms ? ' selected' : ''}>${esc(term)}</option>`).join('')}</select></label><label class="suite-field ops-full">Address<textarea name="address" rows="3" maxlength="500">${esc(current.address)}</textarea></label>${contact ? '<p class="ops-help ops-full">Existing documents retain their recorded customer or supplier name. Relationships remain linked by contact ID.</p>' : ''}</form>`;
    UI.open({ title: contact ? 'Edit contact' : 'Add a contact', eyebrow: 'RELATIONSHIPS / MASTER DATA', html, wide: true, actions: [{ label: 'Cancel', run: () => UI.close() }, { label: contact ? 'Save contact' : 'Create contact', primary: true, run(dialog) { const fields = formData(dialog); if (!fields) return; const { form, data } = fields; const name = String(data.get('name')).trim(); if (!name) { fieldError(form, 'name', 'Enter a contact name.'); return; } const recordId = contact?.id || newId('CT', list('contacts')); const updated = { id: recordId, type: contact?.type || data.get('type'), name, company: String(data.get('company')).trim(), contact: String(data.get('contact')).trim(), email: String(data.get('email')).trim(), phone: String(data.get('phone')).trim(), city: String(data.get('city')).trim(), address: String(data.get('address')).trim(), terms: data.get('terms'), status: data.get('status') }; if (!save(contact ? 'Contact updated' : 'Contact added', `${name} · ${updated.type}`, next => { if (contact) next.contacts[next.contacts.findIndex(item => item.id === recordId)] = updated; else next.contacts.push(updated); }, recordId, '/contacts')) return; UI.close(); UI.saved(contact ? 'Contact updated' : 'Contact created', name, recordId); } }] });
  }

  // Team capacity is computed from base shifts and date-bounded approved requests.
  function approvedRequests(memberId, day) { return list('requests').filter(request => request.memberId === memberId && request.status === 'approved' && request.from <= day && request.to >= day); }
  function availability(member, day) { const requests = approvedRequests(member.id, day); return requests.some(request => request.type === 'leave') || (day === today && member.status === 'off') ? 'off' : 'available'; }
  function shiftFor(member, day) { const requests = approvedRequests(member.id, day).filter(request => request.type === 'shift' && request.requestedShift); return requests.at(-1)?.requestedShift || member.shift || '08:00–16:00'; }
  function shiftParts(shift) { const matches = String(shift || '').match(/(\d{1,2}:\d{2})/g); return matches?.length >= 2 ? matches.slice(0, 2).map(time => time.padStart(5, '0')) : ['08:00', '16:00']; }
  function shiftHours(shift) { const [from, to] = shiftParts(shift).map(time => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60); return Math.max(0, to - from); }
  function assignments(member) { return list('batches').filter(batch => (batch.assignee === member.id || batch.assignee === member.name) && batch.stage !== 'complete'); }
  function renderTeam() {
    const members = list('team');
    const available = members.filter(member => availability(member, today) === 'available');
    const hours = available.reduce((sum, member) => sum + shiftHours(shiftFor(member, today)), 0);
    const pending = list('requests').filter(request => request.status === 'pending');
    $('ops-team-kpis').innerHTML = kpi('AVAILABLE TODAY', `${available.length} / ${members.length}`, UI.date(today)) + kpi('SCHEDULED CAPACITY', fmt(hours) + ' h', 'Available team members · base shifts') + kpi('PENDING REQUESTS', fmt(pending.length), 'Awaiting a team decision') + kpi('ASSIGNED BATCHES', fmt(list('batches').filter(batch => batch.assignee && batch.stage !== 'complete').length), 'Open production plans');
    refresh('ops-team-cards', members.map(member => { const work = assignments(member); const assigned = work.reduce((sum, batch) => sum + Number(batch.quantity), 0); const availableToday = availability(member, today) === 'available'; return `<article class="suite-card ops-member-card" data-key="${esc(member.id)}"><div class="ops-member-top"><span class="ops-member-initials">${esc(member.initials || member.name.split(' ').map(part => part[0]).slice(0, 2).join(''))}</span><span class="ops-member-status${availableToday ? ' is-available' : ''}">${availableToday ? 'Available today' : 'Away today'}</span></div><h2>${esc(member.name)}</h2><p>${esc(member.role)}</p><div class="ops-member-details"><div><span class="micro">DEPARTMENT</span><strong>${esc(member.department)}</strong></div><div><span class="micro">TODAY’S SHIFT</span><strong>${availableToday ? esc(shiftFor(member, today)) : 'Off duty'}</strong></div></div><div class="ops-member-load"><span><strong>${work.length}</strong> open ${work.length === 1 ? 'batch' : 'batches'}</span><span>${fmt(assigned)} packs</span></div><div class="ops-member-actions">${action('View schedule', `data-member-edit="${esc(member.id)}"`)}${work.length ? action('Batches ↗', `data-member-batches="${esc(member.id)}"`) : ''}</div></article>`; }).join(''));
    const days = Array.from({ length: 5 }, (_, index) => addDays(monday(today), index));
    $('ops-capacity-head').innerHTML = `<tr><th scope="col">Team member</th>${days.map(day => `<th scope="col"${day === today ? ' class="is-today"' : ''}>${new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))}</th>`).join('')}</tr>`;
    refresh('ops-capacity-body', members.map(member => `<tr data-key="${esc(member.id)}"><th scope="row">${esc(member.name)}<small>${esc(member.department)}</small></th>${days.map(day => { const off = availability(member, day) === 'off'; return `<td${day === today ? ' class="is-today"' : ''}><span class="ops-shift-cell${off ? ' is-off' : ''}">${off ? 'Away' : esc(shiftFor(member, day))}</span></td>`; }).join('')}</tr>`).join(''));
    const requestStatuses = selectedValues('ops-request-filter');
    const requests = list('requests').filter(request => matchesSelection(requestStatuses, request.status)).sort((a, b) => String(a.from).localeCompare(String(b.from)));
    const requestEmptyTitle = requestStatuses.size === 1 ? 'No ' + [...requestStatuses][0] + ' requests' : requestStatuses.size ? 'No matching requests' : 'No requests';
    const pendingOnly = requestStatuses.size === 1 && requestStatuses.has('pending');
    refresh('ops-request-list', requests.length ? requests.map(request => `<article class="ops-request" data-key="${esc(request.id)}"><div class="ops-request-top"><span class="micro">${request.type === 'shift' ? 'SHIFT CHANGE' : 'TIME AWAY'}</span>${status(request.status)}</div><h3>${esc(person(request.memberId)?.name || request.member)}</h3><p class="ops-request-dates">${esc(rangeText(request.from, request.to))}${request.requestedShift ? ' · ' + esc(request.requestedShift) : ''}</p><p class="ops-request-reason">${esc(request.reason)}</p>${request.status === 'pending' ? `<div class="ops-request-actions">${action('Decline', `data-request-decision="declined" data-request-id="${esc(request.id)}"`)}${action('Approve', `data-request-decision="approved" data-request-id="${esc(request.id)}"`, true)}</div>` : `<small class="ops-muted">${request.status === 'approved' ? request.type === 'leave' ? 'Applied to availability during these dates.' : request.requestedShift ? 'Applied to the schedule during these dates.' : 'Approved as requested; shift details remain in the request note.' : 'Request declined; the schedule is unchanged.'}</small>`}</article>`).join('') : UI.empty(requestEmptyTitle, pendingOnly ? 'The team is up to date. New requests will appear here for review.' : 'Choose another status to review team requests.'));
  }
  function editMember(id) {
    const member = person(id); if (!member) return;
    const [start, end] = shiftParts(member.shift);
    const work = assignments(member);
    const html = `<div class="ops-detail-hero"><span class="micro">${esc(member.department)}</span><h3>${esc(member.name)}</h3><p>${esc(member.role)}</p></div><form class="suite-form-grid ops-form"><label class="suite-field">Base shift starts<input name="start" type="time" required value="${start}"></label><label class="suite-field">Base shift ends<input name="end" type="time" required value="${end}"></label><label class="suite-field ops-full">Availability today<select name="status"><option value="available"${member.status === 'available' ? ' selected' : ''}>Available</option><option value="off"${member.status === 'off' ? ' selected' : ''}>Off duty</option></select></label><p class="ops-help ops-full">Approved requests take priority during their scheduled dates. Base shifts apply on other weekdays.</p></form><h3 class="ops-form-heading">Production assignments</h3><div class="ops-linked-records">${work.length ? work.map(batch => `<button type="button" class="ops-linked-record" data-team-batch="${esc(batch.id)}"><span><strong>${esc(batch.product)}</strong><small>${esc(batch.id)} · Due ${esc(shortDate(batch.due))}</small></span><span>${fmt(batch.quantity)} packs ↗</span></button>`).join('') : '<p class="ops-help">No open batches assigned.</p>'}</div>`;
    UI.open({ title: 'Team schedule', eyebrow: 'PEOPLE / AVAILABILITY', html, drawer: true, actions: [{ label: 'Close', run: () => UI.close() }, { label: 'Save schedule', primary: true, run(dialog) { const fields = formData(dialog); if (!fields) return; const { form, data } = fields; if (String(data.get('end')) <= String(data.get('start'))) { fieldError(form, 'end', 'The shift must end after it starts.'); return; } const shift = `${data.get('start')}–${data.get('end')}`; if (!save('Team schedule updated', `${member.name} · ${shift}`, next => { const updated = next.team.find(item => item.id === id); updated.shift = shift; updated.status = data.get('status'); }, id, '/team')) return; UI.close(); UI.saved('Schedule updated', `${member.name} · ${shift}`, id); } }], onOpen(dialog) { dialog.querySelectorAll('[data-team-batch]').forEach(button => button.addEventListener('click', () => { UI.close(); go('/planning'); openBatch(button.dataset.teamBatch); })); } });
  }
  function requestForm() {
    const members = list('team'); if (!members.length) return;
    const html = `<form class="suite-form-grid ops-form"><label class="suite-field">Team member<select name="memberId" required>${options(members, members[0].id)}</select></label><label class="suite-field">Request type<select name="type" id="ops-new-request-type"><option value="leave">Time away</option><option value="shift">Shift change</option></select></label><label class="suite-field">From<input name="from" type="date" required value="${today}"></label><label class="suite-field">Through<input name="to" type="date" required value="${today}"></label><div class="ops-full suite-form-grid" id="ops-request-shift-fields" hidden><label class="suite-field">Requested shift starts<input name="shiftStart" type="time" value="09:00"></label><label class="suite-field">Requested shift ends<input name="shiftEnd" type="time" value="17:00"></label></div><label class="suite-field ops-full">Reason<textarea name="reason" required minlength="3" maxlength="600" rows="3" placeholder="Give the team the context they need to decide."></textarea></label><p class="ops-help ops-full">Requests remain pending until approved. Approved requests appear in availability for their scheduled dates.</p></form>`;
    UI.open({ title: 'New time or shift request', eyebrow: 'PEOPLE / REQUEST', html, actions: [{ label: 'Cancel', run: () => UI.close() }, { label: 'Submit request', primary: true, run(dialog) { const fields = formData(dialog); if (!fields) return; const { form, data } = fields; if (!datesValid(form, data, 'from', 'to')) return; const member = person(data.get('memberId')); if (!member) return; const shift = data.get('type') === 'shift'; if (shift && (!data.get('shiftStart') || !data.get('shiftEnd') || String(data.get('shiftEnd')) <= String(data.get('shiftStart')))) { fieldError(form, 'shiftEnd', 'Choose a shift end after the start.'); return; } const reason = String(data.get('reason')).trim(); if (reason.length < 3) { fieldError(form, 'reason', 'Enter a short reason for this request.'); return; } const id = newId('REQ', list('requests')); const request = { id, memberId: member.id, member: member.name, type: data.get('type'), from: data.get('from'), to: data.get('to'), reason, status: 'pending' }; if (shift) request.requestedShift = `${data.get('shiftStart')}–${data.get('shiftEnd')}`; if (!save('Team request submitted', `${member.name} · ${shift ? 'Shift change' : 'Time away'} · ${rangeText(request.from, request.to)}`, next => { next.requests.push(request); }, id, '/team')) return; UI.close(); setFilter('ops-request-filter', ['pending']); renderTeam(); UI.saved('Request submitted', `${member.name} · Awaiting review`, id); } }], onOpen(dialog) { dialog.querySelector('#ops-new-request-type').addEventListener('change', event => { const show = event.target.value === 'shift'; dialog.querySelector('#ops-request-shift-fields').hidden = !show; dialog.querySelectorAll('[name="shiftStart"],[name="shiftEnd"]').forEach(input => { input.required = show; }); }); } });
  }
  function decideRequest(id, decision) {
    const request = list('requests').find(item => item.id === id); if (!request || request.status !== 'pending' || !['approved', 'declined'].includes(decision)) return;
    const member = person(request.memberId);
    if (decision === 'approved') {
      const overlap = list('requests').find(item => item.id !== id && item.memberId === request.memberId && item.status === 'approved' && item.from <= request.to && item.to >= request.from && item.type === request.type);
      if (overlap) { UI.open({ title: 'A request overlaps these dates', eyebrow: 'PEOPLE / SCHEDULE CHECK', html: `<p class="ops-help">${esc(member?.name || request.member)} already has approved ${request.type === 'leave' ? 'time away' : 'a shift change'} for ${esc(rangeText(overlap.from, overlap.to))}. Review the dates before approving another request.</p>`, actions: [{ label: 'Close', primary: true, run: () => UI.close() }] }); return; }
    }
    if (!save(`Team request ${decision}`, `${member?.name || request.member} · ${rangeText(request.from, request.to)}`, next => { next.requests.find(item => item.id === id).status = decision; }, id, '/team')) return;
    $('ops-request-filter').focus({ preventScroll: true });
    UI.saved(`Request ${decision}`, `${member?.name || request.member} · ${rangeText(request.from, request.to)}`, id);
  }

  // Stable controls keep focus during chart-like data transitions and rapid filtering.
  function renderActive() {
    if (rendering) return;
    rendering = true;
    try { if (active('planning')) renderPlanning(); if (active('recipes')) renderRecipes(); if (active('contacts')) renderContacts(); if (active('team')) renderTeam(); } finally { rendering = false; }
  }
  function bind(id, event, run) { $(id)?.addEventListener(event, run); }
  bind('ops-new-batch', 'click', () => batchForm());
  bind('ops-stage', 'change', renderPlanning);
  bind('ops-assignee', 'change', renderPlanning);
  document.querySelectorAll('[data-ops-view]').forEach(button => button.addEventListener('click', () => { plannerView = button.dataset.opsView; renderPlanning(); }));
  bind('ops-week-prev', 'click', () => { weekStart = addDays(weekStart, -7); renderPlanning(); });
  bind('ops-week-next', 'click', () => { weekStart = addDays(weekStart, 7); renderPlanning(); });
  bind('ops-week-today', 'click', () => { weekStart = monday(today); renderPlanning(); });
  bind('ops-planning-content', 'click', event => { const button = event.target.closest('[data-ops-batch]'); if (button) openBatch(button.dataset.opsBatch); });
  bind('ops-recipe-list', 'click', event => { const button = event.target.closest('[data-recipe-select]'); if (button) { recipeId = button.dataset.recipeSelect; renderRecipes(); } });
  bind('ops-target-packs', 'input', renderRecipeBody);
  bind('ops-target-packs', 'change', () => { if (!$('ops-target-packs').checkValidity()) $('ops-target-packs').reportValidity(); });
  bind('ops-edit-recipe', 'click', editRecipe);
  bind('ops-plan-recipe', 'click', () => { if (!$('ops-target-packs').reportValidity()) return; const recipe = selectedRecipe(); if (recipe) batchForm(null, { productId: recipe.productId, quantity: Number($('ops-target-packs').value) }); });
  bind('ops-new-contact', 'click', () => contactForm());
  bind('ops-contact-search', 'input', renderContacts);
  ['ops-contact-type', 'ops-contact-status', 'ops-contact-sort'].forEach(id => bind(id, 'change', renderContacts));
  bind('ops-contact-rows', 'click', event => { const button = event.target.closest('[data-ops-contact]'); if (button) openContact(button.dataset.opsContact); });
  bind('ops-export-contacts', 'click', () => UI.downloadCSV('sweet-times-contacts.csv', ['ID', 'Name', 'Type', 'Company', 'Contact', 'Email', 'Phone', 'City', 'Address', 'Payment terms', 'Status'], filteredContacts().map(contact => [contact.id, contact.name, contact.type, contact.company, contact.contact, contact.email, contact.phone, contact.city, contact.address, contact.terms, contact.status])));
  bind('ops-team-cards', 'click', event => { const edit = event.target.closest('[data-member-edit]'); if (edit) editMember(edit.dataset.memberEdit); const batches = event.target.closest('[data-member-batches]'); if (batches) { go('/planning'); setFilter('ops-assignee', [batches.dataset.memberBatches]); setFilter('ops-stage'); renderPlanning(); } });
  bind('ops-request-filter', 'change', renderTeam);
  bind('ops-request-list', 'click', event => { const button = event.target.closest('[data-request-decision]'); if (button) decideRequest(button.dataset.requestId, button.dataset.requestDecision); });
  bind('ops-new-request', 'click', requestForm);
  window.addEventListener('terminal:route', renderActive);
  Store.subscribe(renderActive);
  window.SuiteOperations = Object.freeze({ openContact, openBatch, openRecipe });
  renderActive();
})();
