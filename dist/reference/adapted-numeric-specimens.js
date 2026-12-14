/** Exact business-number adaptations. Source controls remain source-owned. */
import {
  attachMoneyInput, formatDecimal, addDecimal, subtractDecimal,
  multiplyDecimal, shiftDecimal, compareDecimal, divideDecimal,
} from './adapted-money.js';
import { sourceToggleMarkup, mountSourceToggle } from './source-toggle.js';

const NUMERIC_FAMILIES = new Set(['price', 'quantity', 'percentage', 'allocation', 'exchange', 'lineitems', 'bom']);
const emptyDraft = value => ({ raw: value, invalid: '', range: { start: value.length, end: value.length } });
const errorMessage = result => result.ok ? '' : result.error;

export function mountNumericSpecimen(ctx, id) {
  if (!NUMERIC_FAMILIES.has(id)) return false;
  const { host, render, $, $$, on, act, opts, say, formatRefreshers, disposers, button, field, currencyIcon, esc, mountSourceControl } = ctx;
  const number = (value, extra = {}) => formatDecimal(value, { locale: opts().locale, ...extra });
  const money = (value, currency = opts().currency) => number(value, { currency });
  const bind = (input, settings) => {
    const controller = attachMoneyInput(input, { locale: opts().locale, ...settings });
    disposers.push(() => controller.dispose()); return controller;
  };
  const currencyMarkup = currency => sourceToggleMarkup({
    label: 'Currency', values: ['IDR', 'USD'], labels: ['Rp', '$'], value: currency,
    ariaLabels: ['Indonesian rupiah', 'US dollars'], className: 'a-currency-toggle',
  });

  if (id === 'price') {
    let currency = opts().currency;
    const drafts = new Map([
      ['IDR', { draft: emptyDraft('1250000'), committed: '1250000' }],
      ['USD', { draft: emptyDraft('1250.50'), committed: '1250.50' }],
    ]);
    render(`<div class="a-card a-stack a-numeric-price"><div class="a-numeric-heading"><h3>Unit price</h3>${currencyMarkup(currency)}</div><label class="a-field"><span data-price-label>Amount · ${currency}</span><div class="a-money"><span data-currency-icon>${currencyIcon(currency)}</span><input name="price" inputmode="decimal" autocomplete="off" aria-describedby="price-hint price-error"></div><small id="price-hint">Type . or , for decimals. Thousands separators appear as you type.</small></label><p id="price-error" class="a-error" role="alert"></p><div class="a-readout"><span>Saved unit price</span><strong data-price-saved></strong></div><div class="a-actions">${button('Save price', 'save', true)}${button('Clear', 'clear')}</div></div>`);
    const input = $('[name=price]');
    const controller = bind(input, {
      currency, value: drafts.get(currency).draft.raw,
      onChange: result => { $('#price-error').textContent = visiblePriceError(result); },
      onInvalid: message => { $('#price-error').textContent = message; say(message, 'error'); },
    });
    function visiblePriceError(result) {
      const draft = controller.getDraft();
      return result.raw || draft.invalid || draft.validated ? errorMessage(result) : '';
    }
    const paint = () => {
      $('[data-price-label]').textContent = `Amount · ${currency}`;
      $('[data-currency-icon]').innerHTML = currencyIcon(currency);
      $('[data-price-saved]').textContent = money(drafts.get(currency).committed, currency);
      $('#price-error').textContent = visiblePriceError(controller.get());
    };
    const switchCurrency = next => {
      if (next === currency) return;
      drafts.get(currency).draft = controller.getDraft(); currency = next;
      controller.setCurrency(currency); controller.restoreDraft(drafts.get(currency).draft);
      selector.setValue(currency); paint();
    };
    const selector = mountSourceToggle($('.a-currency-toggle'), { value: currency, onChange: switchCurrency });
    disposers.push(() => selector.dispose());
    act('save', () => {
      const result = controller.validate(); $('#price-error').textContent = errorMessage(result);
      if (!result.ok) { input.focus({ preventScroll: true }); say('Check the amount before saving.', 'error'); return; }
      drafts.get(currency).committed = result.value; drafts.get(currency).draft = controller.getDraft(); paint();
      say(`${money(result.value, currency)} saved.`, 'success');
    });
    act('clear', () => { controller.clear(); $('#price-error').textContent = ''; input.focus({ preventScroll: true }); });
    formatRefreshers.push(({ previous, current }) => {
      if (previous.locale !== current.locale) controller.setLocale(current.locale);
      if (previous.currency !== current.currency) switchCurrency(current.currency);
      paint();
    });
    paint();
  } else if (id === 'quantity') {
    render(`<div class="a-grid"><div class="a-card a-stack"><h3>Measured material</h3><div class="a-quantity-entry">${field('Amount', 'amount', '', 'inputmode="decimal"')}<label class="a-field"><span>Unit</span><select data-dropdown-context="form" name="unit"><option value="kg">kg</option><option value="g">g</option></select></label></div><div class="a-readout"><span>In grams</span><strong data-grams></strong></div>${button('Apply quantity', 'apply', true)}</div><div class="a-card a-stack"><h3>Discrete packs</h3><div class="a-field"><span>Number of packs</span><div data-source-packs></div></div><p class="a-muted">Whole packs · minimum 1 · hold either endpoint to repeat.</p></div></div>`);
    let committedGrams = '12500';
    const controller = bind($('[name=amount]'), { value: '12.5', onInvalid: message => say(message, 'error') });
    const paint = () => { $('[data-grams]').textContent = `${number(committedGrams)} g`; };
    const packs = mountSourceControl($('[data-source-packs]'), 'quantity', {
      variant: 'gear', min: 1n, max: null, value: 12n, label: 'Number of packs',
      onChange: value => say(`${number(value)} packs selected.`), onInvalid: () => say('Enter a positive whole number of packs.', 'error'),
    });
    disposers.push(() => packs.dispose());
    act('apply', () => {
      const result = controller.validate();
      if (!result.ok || compareDecimal(result.value, '0') <= 0) { say(result.ok ? 'Enter a positive material quantity.' : result.error, 'error'); $('[name=amount]').focus({ preventScroll: true }); return; }
      committedGrams = $('[name=unit]').value === 'kg' ? shiftDecimal(result.value, 3) : result.value;
      paint(); say('Measured quantity applied.', 'success');
    });
    formatRefreshers.push(({ previous, current }) => { if (previous.locale !== current.locale) controller.setLocale(current.locale); paint(); });
    paint();
  } else if (id === 'percentage') {
    render(`<div class="a-card a-stack"><h3>Document discount</h3>${field('Discount (%)', 'percentage', '', 'inputmode="decimal"')}<div class="a-readout"><span data-base></span><strong data-total></strong></div>${button('Apply discount', 'apply', true)}</div>`);
    let exact = '5';
    const paint = () => {
      $('[data-base]').textContent = `Payable from ${money('100000')}`;
      const result = controller.get();
      $('[data-total]').textContent = result.ok ? money(multiplyDecimal('100000', subtractDecimal('1', shiftDecimal(exact, -2)))) : 'Check entry';
    };
    const controller = bind($('[name=percentage]'), {
      value: exact, min: '0', max: '100',
      onChange: result => {
        if (result.ok) exact = result.value;
        paint();
      },
      onInvalid: message => say(message, 'error'),
    });
    act('apply', () => {
      const result = controller.validate();
      if (!result.ok) { $('[name=percentage]').focus({ preventScroll: true }); say(result.error, 'error'); return; }
      say(`Discount ${number(result.value)}% applied.`, 'success');
    });
    formatRefreshers.push(({ previous, current }) => { if (previous.locale !== current.locale) controller.setLocale(current.locale); paint(); });
    paint();
  } else if (id === 'allocation') {
    const available = 240; let reserved = 80, committed = 80;
    render(`<div class="a-card a-stack"><h3>Reserve finished packs</h3><p class="a-muted">Allocate available Tempe chips to the packing depot.</p><div class="a-field"><span>Packs to reserve</span><div data-source-allocation></div></div><div class="a-readout"><span>Reserved for packing</span><strong data-reserved></strong></div><div class="a-readout"><span>Remaining in the main store</span><strong data-remaining></strong></div><div class="a-actions">${button('Apply allocation', 'apply', true)}${button('Restore saved allocation', 'restore')}</div><p class="a-muted" data-saved-allocation></p></div>`);
    const paint = () => {
      $('[data-reserved]').textContent = `${number(reserved)} packs`;
      $('[data-remaining]').textContent = `${number(available - reserved)} packs`;
      $('[data-saved-allocation]').textContent = `Saved allocation · ${number(committed)} of ${number(available)} available packs`;
    };
    const slider = mountSourceControl($('[data-source-allocation]'), 'slider', {
      min: 0, max: available, value: reserved, label: 'Packs reserved for packing',
      formatValue: value => number(value), ariaValue: value => `${number(value)} of ${number(available)} available packs`,
      onChange: value => { reserved = value; paint(); },
    });
    disposers.push(() => slider.dispose());
    act('apply', () => { committed = reserved; paint(); say(`${number(committed)} packs reserved for packing.`, 'success'); });
    act('restore', () => { reserved = committed; slider.set(reserved); paint(); });
    formatRefreshers.push(paint); paint();
  } else if (id === 'exchange') {
    let direction = 'USD-IDR', converted = null;
    const amounts = new Map([['USD-IDR', emptyDraft('100.00')], ['IDR-USD', emptyDraft('1600000.125')]]);
    render(`<div class="a-card a-stack"><h3>Currency conversion</h3><label class="a-field"><span>Conversion</span><select data-dropdown-context="form" name="conversion"><option value="USD-IDR">USD to IDR</option><option value="IDR-USD">IDR to USD</option></select></label><label class="a-field"><span data-amount-label>USD amount</span><div class="a-money"><span data-exchange-icon>${currencyIcon('USD')}</span><input name="exchange-amount" inputmode="decimal" autocomplete="off"></div></label>${field('IDR per USD', 'exchange-rate', '', 'inputmode="decimal"')}<div class="a-grid a-exchange-rounding" hidden>${field('Result decimal places', 'result-scale', '10', 'inputmode="numeric"')}<label class="a-field"><span>Rounding</span><select data-dropdown-context="form" name="rounding"><option value="reject">Require an exact result</option><option value="half-up">Half up</option><option value="half-even">Half even</option><option value="down">Toward zero</option><option value="up">Away from zero</option><option value="floor">Toward negative infinity</option><option value="ceil">Toward positive infinity</option></select></label></div><div class="a-readout"><span data-converted-label>Converted IDR</span><strong data-converted></strong></div><p class="a-muted">Conversion uses the rate you enter. A booked transaction can supply its locked rate to this same component.</p>${button('Recalculate', 'convert', true)}</div>`);
    const outputCurrency = () => direction === 'USD-IDR' ? 'IDR' : 'USD';
    const paint = () => { $('[data-converted]').textContent = converted === null ? '—' : money(converted, outputCurrency()); };
    const changed = () => { converted = null; paint(); };
    const amount = bind($('[name=exchange-amount]'), { currency: 'USD', value: amounts.get(direction).raw, onChange: changed, onInvalid: message => say(message, 'error') });
    const rate = bind($('[name=exchange-rate]'), { value: '16000', onChange: changed, onInvalid: message => say(message, 'error') });
    on($('[name=conversion]'), 'change', event => {
      amounts.set(direction, amount.getDraft()); direction = event.target.value;
      const from = direction === 'USD-IDR' ? 'USD' : 'IDR'; amount.setCurrency(from); amount.restoreDraft(amounts.get(direction));
      $('[data-amount-label]').textContent = `${from} amount`; $('[data-exchange-icon]').innerHTML = currencyIcon(from);
      $('[data-converted-label]').textContent = `Converted ${outputCurrency()}`;
      $('.a-exchange-rounding').hidden = direction !== 'IDR-USD'; changed();
    });
    on($('[name=result-scale]'), 'input', changed); on($('[name=rounding]'), 'change', changed);
    const calculate = (announce = true) => {
      const a = amount.validate(), r = rate.validate();
      if (!a.ok || !r.ok || compareDecimal(r.value, '0') <= 0) {
        converted = null; paint(); if (announce) say(!a.ok ? a.error : !r.ok ? r.error : 'Enter a positive exchange rate.', 'error'); return false;
      }
      try {
        if (direction === 'USD-IDR') converted = multiplyDecimal(a.value, r.value);
        else {
          const text = $('[name=result-scale]').value.trim();
          if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) throw new RangeError('Enter a nonnegative whole number of result decimal places.');
          converted = divideDecimal(a.value, r.value, { scale: Number(text), rounding: $('[name=rounding]').value });
        }
        paint(); if (announce) say(`Converted using ${number(r.value)} IDR per USD.`, 'success'); return true;
      } catch (error) { converted = null; paint(); if (announce) say(error.message, 'error'); return false; }
    };
    act('convert', () => calculate());
    formatRefreshers.push(({ previous, current }) => { if (previous.locale !== current.locale) { amount.setLocale(current.locale); rate.setLocale(current.locale); } paint(); });
    calculate(false);
  } else if (id === 'lineitems') {
    let currency = opts().currency, serial = 2, controllers = new Map();
    let lines = [
      { id: 1, name: 'Tempe chips · Original', quantity: emptyDraft('120'), prices: new Map([['IDR', emptyDraft('20000')], ['USD', emptyDraft('200.00')]]) },
      { id: 2, name: 'Food pouch · 65 g', quantity: emptyDraft('120'), prices: new Map([['IDR', emptyDraft('1500')], ['USD', emptyDraft('15.00')]]) },
    ];
    render(`<div class="a-card a-stack a-numeric-lines"><div class="a-numeric-heading"><h3>Purchase line items</h3>${currencyMarkup(currency)}</div><div class="a-table-scroll"><table class="a-table"><thead><tr><th>Item</th><th>Quantity</th><th data-line-currency>Unit price · ${currency}</th><th>Line total</th><th></th></tr></thead><tbody></tbody></table></div><div class="a-row between">${button('Add line', 'add')}<div class="a-readout"><span>Document total</span><strong data-total></strong></div></div>${button('Save draft', 'save', true)}</div>`);
    function snapshotRows() {
      for (const line of lines) {
        const current = controllers.get(line.id); if (!current) continue;
        line.quantity = current.quantity.getDraft(); line.prices.set(currency, current.price.getDraft());
      }
    }
    function disposeRows() { for (const pair of controllers.values()) { pair.quantity.dispose(); pair.price.dispose(); } controllers.clear(); }
    function totals() {
      let total = '0', valid = lines.length > 0;
      for (const line of lines) {
        const current = controllers.get(line.id), quantity = current?.quantity.get(), price = current?.price.get();
        const good = quantity?.ok && price?.ok && compareDecimal(quantity.value, '0') > 0;
        const lineTotal = good ? multiplyDecimal(quantity.value, price.value) : null;
        if (good) total = addDecimal(total, lineTotal); else valid = false;
        const cell = $(`[data-total-line="${line.id}"]`); if (cell) cell.textContent = good ? money(lineTotal, currency) : 'Check entry';
      }
      $('[data-total]').textContent = valid ? money(total, currency) : 'Incomplete'; return valid;
    }
    function draw() {
      disposeRows();
      $('tbody').innerHTML = lines.map(line => `<tr data-line="${line.id}"><td><input name="item" value="${esc(line.name)}" aria-label="Item name for line ${line.id}"></td><td><input name="quantity" inputmode="decimal" aria-label="Quantity for line ${line.id}"></td><td><input name="price" inputmode="decimal" aria-label="Unit price for line ${line.id}"></td><td data-total-line="${line.id}"></td><td><button type="button" class="a-textbutton" data-remove-line="${line.id}" aria-label="Remove line ${line.id}">Remove</button></td></tr>`).join('');
      for (const line of lines) {
        const row = $(`[data-line="${line.id}"]`);
        const quantity = attachMoneyInput(row.querySelector('[name=quantity]'), { locale: opts().locale, value: '', onChange: totals, onInvalid: message => say(message, 'error') });
        const price = attachMoneyInput(row.querySelector('[name=price]'), { locale: opts().locale, currency, value: '', onChange: totals, onInvalid: message => say(message, 'error') });
        quantity.restoreDraft(line.quantity); price.restoreDraft(line.prices.get(currency) || emptyDraft(''));
        controllers.set(line.id, { quantity, price });
      }
      $('[data-line-currency]').textContent = `Unit price · ${currency}`; totals();
    }
    const switchCurrency = next => { if (next === currency) return; snapshotRows(); currency = next; selector.setValue(currency); draw(); };
    const selector = mountSourceToggle($('.a-currency-toggle'), { value: currency, onChange: switchCurrency });
    disposers.push(() => selector.dispose(), disposeRows);
    on(host, 'input', event => { if (event.target.name !== 'item') return; const id = Number(event.target.closest('[data-line]')?.dataset.line), line = lines.find(x => x.id === id); if (line) line.name = event.target.value; });
    on(host, 'click', event => {
      const node = event.target.closest('[data-remove-line]'); if (!node) return;
      const id = Number(node.dataset.removeLine), index = lines.findIndex(line => line.id === id);
      snapshotRows(); lines = lines.filter(line => line.id !== id); draw();
      const remaining = $$('[data-remove-line]');
      (remaining[index] || remaining.at(-1) || $('[data-action=add]'))?.focus({preventScroll:true});
    });
    act('add', () => { snapshotRows(); lines.push({ id: ++serial, name: '', quantity: emptyDraft('1'), prices: new Map() }); draw(); $(`[data-line="${serial}"] [name=item]`).focus({ preventScroll: true }); });
    act('save', () => {
      for (const pair of controllers.values()) { pair.quantity.validate(); pair.price.validate(); }
      if (!totals() || lines.some(line => !line.name.trim())) { say('Complete each item, positive quantity and valid unit price before saving.', 'error'); return; }
      snapshotRows(); say(`${lines.length} purchase lines saved.`, 'success');
    });
    formatRefreshers.push(({ previous, current }) => {
      if (previous.currency !== current.currency) switchCurrency(current.currency);
      if (previous.locale !== current.locale) for (const pair of controllers.values()) { pair.quantity.setLocale(current.locale); pair.price.setLocale(current.locale); }
      totals();
    });
    draw();
  } else if (id === 'bom') {
    const ingredients = [['Soybean', '2.5', '42', 'kg'], ['Culture', '0.02', '0.5', 'kg'], ['Food pouch', '20', '500', 'pc']];
    render(`<div class="a-card a-stack"><h3>Tempe chips · bill of materials</h3>${field('Batch multiplier', 'batches', '', 'inputmode="decimal"')}<div class="a-table-scroll"><table class="a-table"><thead><tr><th>Material</th><th>Required</th><th>Available</th><th>Readiness</th></tr></thead><tbody></tbody></table></div>${button('Prepare batch', 'prepare', true)}</div>`);
    const draw = () => {
      const result = controller.get(), valid = result.ok && compareDecimal(result.value, '0') > 0; let ready = valid;
      $('tbody').innerHTML = ingredients.map(([name, perBatch, available, unit]) => {
        const requirement = valid ? multiplyDecimal(perBatch, result.value) : null, enough = valid && compareDecimal(requirement, available) <= 0;
        ready &&= enough;
        return `<tr><td>${name}</td><td>${valid ? number(requirement) : '—'} ${unit}</td><td>${number(available)} ${unit}</td><td>${!valid ? 'Invalid batch size' : enough ? 'Available' : 'Shortage'}</td></tr>`;
      }).join('');
      $('[data-action=prepare]').disabled = !ready; return ready;
    };
    const controller = bind($('[name=batches]'), { value: '4', onChange: draw, onInvalid: message => say(message, 'error') });
    act('prepare', () => { if (draw()) say('Materials checked. The batch draft is ready.', 'success'); });
    formatRefreshers.push(({ previous, current }) => { if (previous.locale !== current.locale) controller.setLocale(current.locale); draw(); });
    draw();
  }
  return true;
}
