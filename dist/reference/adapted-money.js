/**
 * Exact decimal entry for the ERP adaptation.
 *
 * This is a browser/ERP component, not an asserted Endfield game component.
 * Amounts cross application/storage boundaries as canonical decimal strings.
 * BigInt coefficients are used internally; Number is never used for money.
 * There is no currency-imposed precision or whole-digit limit.
 */

const TEN = 10n;
const legacyMinorDigits = Object.freeze({ IDR: 0, USD: 2 });
const pow10 = n => TEN ** BigInt(n);
const fail = error => ({ ok: false, error });

function decimalString(coefficient, scale) {
  const negative = coefficient < 0n;
  const digits = (negative ? -coefficient : coefficient).toString().padStart(scale + 1, '0');
  return `${negative ? '-' : ''}${scale ? `${digits.slice(0, -scale)}.${digits.slice(-scale)}` : digits}`;
}

/** Read an exact canonical decimal. Fractions and trailing zeroes are retained. */
export function parseDecimal(input) {
  if (input && typeof input === 'object' && typeof input.coefficient === 'bigint') {
    if (!Number.isSafeInteger(input.scale) || input.scale < 0) return fail('Invalid decimal scale.');
    return { ok: true, value: decimalString(input.coefficient, input.scale), coefficient: input.coefficient, scale: input.scale };
  }
  if (typeof input === 'number' && !Number.isSafeInteger(input)) return fail('Pass an exact decimal string, not a floating-point number.');
  const raw = String(input ?? '').trim().replace(/^−/, '-');
  if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) return fail('Enter an ordinary decimal amount, without an exponent.');
  const negative = raw.startsWith('-'), unsigned = negative ? raw.slice(1) : raw;
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const coefficient = BigInt(`${whole || '0'}${fraction}`) * (negative ? -1n : 1n);
  const scale = fraction.length;
  return { ok: true, value: decimalString(coefficient, scale), coefficient, scale };
}

function requireDecimal(value) {
  const result = parseDecimal(value);
  if (!result.ok) throw new TypeError(result.error);
  return result;
}

function align(a, b) {
  a = requireDecimal(a); b = requireDecimal(b);
  const scale = Math.max(a.scale, b.scale);
  return { a: a.coefficient * pow10(scale - a.scale), b: b.coefficient * pow10(scale - b.scale), scale };
}

export function addDecimal(a, b) { const x = align(a, b); return decimalString(x.a + x.b, x.scale); }
export function subtractDecimal(a, b) { const x = align(a, b); return decimalString(x.a - x.b, x.scale); }
export function compareDecimal(a, b) { const x = align(a, b); return x.a < x.b ? -1 : x.a > x.b ? 1 : 0; }
export function multiplyDecimal(a, b) {
  a = requireDecimal(a); b = requireDecimal(b);
  return decimalString(a.coefficient * b.coefficient, a.scale + b.scale);
}

/** Move the decimal point; e.g. kg → g is shiftDecimal(value, 3). */
export function shiftDecimal(value, places) {
  const x = requireDecimal(value);
  if (!Number.isSafeInteger(places)) throw new TypeError('Decimal shift must be an integer.');
  const scale = x.scale - places;
  return decimalString(scale < 0 ? x.coefficient * pow10(-scale) : x.coefficient, Math.max(0, scale));
}

/**
 * Division requires an explicit output scale. Inexact division throws unless
 * the caller has explicitly supplied a rounding policy. No accounting policy
 * is silently selected by this visual reference component.
 */
export function divideDecimal(a, b, { scale, rounding = 'reject' } = {}) {
  if (!Number.isSafeInteger(scale) || scale < 0) throw new RangeError('Division requires an explicit nonnegative output scale.');
  a = requireDecimal(a); b = requireDecimal(b);
  if (b.coefficient === 0n) throw new RangeError('Cannot divide by zero.');
  if (!['reject', 'half-up', 'half-even', 'down', 'up', 'floor', 'ceil'].includes(rounding)) throw new RangeError('Unknown rounding policy.');
  const exponent = scale + b.scale - a.scale;
  let numerator = a.coefficient * (exponent >= 0 ? pow10(exponent) : 1n);
  let denominator = b.coefficient * (exponent < 0 ? pow10(-exponent) : 1n);
  if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder) {
    if (rounding === 'reject') throw new RangeError('The result is not exact at the requested scale; choose a rounding policy.');
    const sign = numerator < 0n ? -1n : 1n, absolute = remainder < 0n ? -remainder : remainder;
    const away = rounding === 'up' || rounding === 'floor' && sign < 0n || rounding === 'ceil' && sign > 0n
      || rounding === 'half-up' && absolute * 2n >= denominator
      || rounding === 'half-even' && (absolute * 2n > denominator || absolute * 2n === denominator && quotient % 2n !== 0n);
    if (away) quotient += sign;
  }
  return decimalString(quotient, scale);
}

function separators(locale) {
  const parts = new Intl.NumberFormat(locale).formatToParts(1000.5);
  return { group: parts.find(x => x.type === 'group')?.value || ',', decimal: parts.find(x => x.type === 'decimal')?.value || '.' };
}

/** Format every supplied fractional digit; never rounds or applies ISO minor-unit precision. */
export function formatDecimal(value, { locale = 'id-ID', currency, symbol = !!currency, minimumFractionDigits = 0, useGrouping = true } = {}) {
  const x = requireDecimal(value), { decimal } = separators(locale);
  if (!Number.isSafeInteger(minimumFractionDigits) || minimumFractionDigits < 0) throw new RangeError('Invalid minimum fraction digits.');
  const negative = x.coefficient < 0n, absolute = negative ? -x.coefficient : x.coefficient;
  const whole = new Intl.NumberFormat(locale, { useGrouping, maximumFractionDigits: 0 }).format(absolute / pow10(x.scale));
  const fractional = x.scale ? (absolute % pow10(x.scale)).toString().padStart(x.scale, '0') : '';
  const fraction = fractional.padEnd(minimumFractionDigits, '0');
  const mark = symbol ? (currency === 'IDR' ? 'Rp ' : currency === 'USD' ? '$ ' : `${currency || ''} `) : '';
  return `${negative ? '−' : ''}${mark}${whole}${fraction ? decimal + fraction : ''}`;
}

function normalizeDigits(value) {
  return String(value).normalize('NFKC').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6f0)).replace(/−/g, '-');
}

function groupedInteger(value, group) {
  if (!value) return false;
  const chunks = value.split(group);
  return chunks.length === 1 ? /^\d+$/.test(value) : /^\d{1,3}$/.test(chunks[0]) && chunks.slice(1).every(x => /^\d{3}$/.test(x));
}

/**
 * External text parser. `mode: 'display'` parses a known locale-formatted
 * value. Default paste mode accepts clearly formatted id/en amounts; a lone
 * separator followed by exactly three digits is ambiguous and is rejected.
 * Typed punctuation is handled separately and always means a decimal point.
 */
export function parseMoneyText(text, { locale = 'id-ID', currency = 'IDR', mode = 'paste', allowNegative = false } = {}) {
  let raw = normalizeDigits(text).trim().replace(/^(-?)\s*(?:Rp|IDR|USD|\$)\s*/i, '$1').replace(/[\s\u00a0\u202f]/g, '');
  if (!raw) return fail('Enter an amount.');
  const negative = raw.startsWith('-');
  if (negative) raw = raw.slice(1);
  if (negative && !allowNegative) return fail('Enter a nonnegative amount.');
  if (!/^[\d.,]+$/.test(raw)) return fail('Use digits and a decimal separator; exponent notation is not accepted.');
  let canonical;
  if (mode === 'display') {
    const { group, decimal } = separators(locale), pieces = raw.split(decimal);
    if (pieces.length > 2 || !groupedInteger(pieces[0] || '0', group) || !/^\d*$/.test(pieces[1] || '')) return fail('Check the number separators.');
    canonical = pieces[0].split(group).join('') || '0';
    if (pieces.length === 2) canonical += `.${pieces[1]}`;
  } else if (raw.includes('.') && raw.includes(',')) {
    const decimal = raw.lastIndexOf('.') > raw.lastIndexOf(',') ? '.' : ',', group = decimal === '.' ? ',' : '.';
    const pieces = raw.split(decimal);
    if (pieces.length !== 2 || !groupedInteger(pieces[0], group) || !/^\d+$/.test(pieces[1])) return fail('Check the pasted number separators.');
    canonical = `${pieces[0].split(group).join('')}.${pieces[1]}`;
  } else {
    const mark = raw.includes('.') ? '.' : raw.includes(',') ? ',' : '';
    if (!mark) canonical = raw;
    else {
      const pieces = raw.split(mark);
      if (pieces.length > 2) {
        if (!groupedInteger(raw, mark)) return fail('Check the pasted number separators.');
        canonical = pieces.join('');
      } else {
        const [whole, fraction] = pieces;
        if (!/^\d*$/.test(whole) || !/^\d*$/.test(fraction) || !whole && !fraction) return fail('Enter an amount.');
        if (mode !== 'typed' && /^[1-9]\d{0,2}$/.test(whole) && fraction.length === 3) return fail('This pasted separator could mean thousands or decimals. Paste an ungrouped amount, or include both separators.');
        canonical = `${whole || '0'}.${fraction}`;
      }
    }
  }
  const result = parseDecimal(`${negative ? '-' : ''}${canonical}`);
  if (!result.ok) return result;
  const legacyScale = legacyMinorDigits[currency];
  // Compatibility metadata only. Missing `minor` means conversion would lose
  // precision; consumers must use the canonical value, not coerce/round it.
  if (legacyScale !== undefined && result.scale <= legacyScale) result.minor = result.coefficient * pow10(legacyScale - result.scale);
  return result;
}

function editableValue(value, allowNegative) {
  let raw = normalizeDigits(value ?? '').replace(/,/g, '.');
  if (raw === '') return '';
  if (raw === '-' && allowNegative) return raw;
  const expression = allowNegative ? /^-?\d*(?:\.\d*)?$/ : /^\d*(?:\.\d*)?$/;
  if (!expression.test(raw)) return null;
  if (raw.startsWith('.')) raw = '0' + raw;
  if (raw.startsWith('-.')) raw = '-0' + raw.slice(1);
  return raw;
}

/** Pure formatting helper used by the controller and behavioral tests. */
export function formatMoneyEdit(raw, { locale = 'id-ID' } = {}) {
  const { group, decimal } = separators(locale), negative = raw.startsWith('-');
  let [whole, fraction] = (negative ? raw.slice(1) : raw).split('.');
  whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return `${negative ? '-' : ''}${whole}${fraction !== undefined ? decimal + fraction : ''}`;
}

export function moneyCaretToRaw(display, position, { locale = 'id-ID' } = {}) {
  const { decimal } = separators(locale);
  let count = 0;
  for (const c of display.slice(0, position)) if (/\d/.test(c) || c === decimal || c === '-') count++;
  return count;
}

export function moneyCaretToDisplay(display, position, { locale = 'id-ID' } = {}) {
  if (position <= 0) return 0;
  const { decimal } = separators(locale);
  let count = 0;
  for (let i = 0; i < display.length; i++) {
    if (/\d/.test(display[i]) || display[i] === decimal || display[i] === '-') count++;
    if (count >= position) return i + 1;
  }
  return display.length;
}

/**
 * Attach to input[type=text] (or an input without type), not type=number.
 * Callback receives the same result as get(): {ok,value,coefficient,scale,raw,
 * display,error?}. `value` is canonical and safe to serialize.
 */
export function attachMoneyInput(input, options = {}) {
  if (!input || typeof input.addEventListener !== 'function') throw new TypeError('A text input is required.');
  if (input.type === 'number') throw new TypeError('Use a text input with inputmode="decimal" so formatted text and exact values remain representable.');
  let locale = options.locale || 'id-ID', currency = options.currency || 'IDR';
  const allowNegative = options.allowNegative === true;
  let raw = '', invalid = '', validated = false, composing = false, dispatching = false, disposed = false;
  let nativeBefore = null, compositionBefore = null;
  const undo = [], redo = [], listeners = [];
  input.setAttribute('inputmode', 'decimal');
  input.setAttribute('autocomplete', input.getAttribute('autocomplete') || 'off');
  const config = () => ({ locale });
  const readRange = () => {
    const start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? input.value.length;
    const { group } = separators(locale);
    return {
      start: moneyCaretToRaw(input.value, start, config()), end: moneyCaretToRaw(input.value, end, config()),
      startAfterGroup: input.value.slice(Math.max(0, start - group.length), start) === group,
      endAfterGroup: input.value.slice(Math.max(0, end - group.length), end) === group,
      direction: input.selectionDirection || 'none',
    };
  };
  const snapshot = () => ({ raw, invalid, validated, range: readRange() });
  function get() {
    if (invalid) return { ok: false, raw, display: input.value, error: invalid };
    const parsed = parseDecimal(raw);
    if (!parsed.ok) return { ...fail(raw === '-' ? 'Complete the amount.' : 'Enter an amount.'), raw, display: input.value };
    if (!allowNegative && parsed.coefficient < 0n) return { ...fail('Enter a nonnegative amount.'), raw, display: input.value };
    if (options.maxFractionDigits !== undefined && parsed.scale > options.maxFractionDigits) return { ...fail(`This field permits ${options.maxFractionDigits} decimal places.`), raw, display: input.value };
    if (options.min !== undefined && compareDecimal(parsed, options.min) < 0) return { ...fail(`Enter at least ${formatDecimal(options.min, { locale })}.`), raw, display: input.value };
    if (options.max !== undefined && compareDecimal(parsed, options.max) > 0) return { ...fail(`Enter no more than ${formatDecimal(options.max, { locale })}.`), raw, display: input.value };
    return { ...parsed, raw, display: input.value, currency };
  }
  function validity(result, show = false) {
    const pristineEmpty = !raw && !invalid && !validated && !show;
    input.setCustomValidity?.(result.ok || pristineEmpty ? '' : result.error);
    if (result.ok || pristineEmpty) input.removeAttribute('aria-invalid');
    else input.setAttribute('aria-invalid', 'true');
  }
  function emit(dispatchInput = true) {
    const result = get(); validity(result);
    options.onChange?.(result);
    if (!dispatchInput) return;
    // beforeinput.preventDefault() suppresses the browser input event. Emit
    // one replacement so ordinary form bindings continue to receive edits.
    dispatching = true;
    try { input.dispatchEvent(new Event('input', { bubbles: true })); }
    finally { dispatching = false; }
  }
  function paint(range = null) {
    input.value = formatMoneyEdit(raw, config());
    if (range && typeof input.setSelectionRange === 'function') {
      const { group } = separators(locale);
      const locate = (position, afterGroup) => {
        const point = moneyCaretToDisplay(input.value, position, config());
        return point + (afterGroup && input.value.slice(point, point + group.length) === group ? group.length : 0);
      };
      input.setSelectionRange(locate(range.start, range.startAfterGroup), locate(range.end, range.endAfterGroup), range.direction || 'none');
    }
  }
  function reject(message, dispatchInput = true) {
    invalid = message; validity(get(), true); options.onInvalid?.(message, get()); emit(dispatchInput);
  }
  function change(next, range, { emitChange = true, history = true, dispatchInput = true } = {}) {
    const normalized = editableValue(next, allowNegative);
    if (normalized === null) { reject('Use digits and one decimal separator.', dispatchInput); return false; }
    if (history && (normalized !== raw || invalid)) { undo.push(snapshot()); redo.length = 0; }
    const offset = normalized.length - next.length;
    raw = normalized; invalid = ''; validated = false;
    paint(range ? { ...range, start: range.start + offset, end: range.end + offset } : null);
    validity(get());
    if (emitChange) emit(dispatchInput);
    return true;
  }
  function restore(stack, other) {
    if (!stack.length) return false;
    other.push(snapshot()); const entry = stack.pop();
    raw = entry.raw; invalid = entry.invalid; validated = Boolean(entry.validated); paint(entry.range); emit(); return true;
  }
  function replace(text, { pasted = false, canonical = false, before = null, dispatchInput = true } = {}) {
    const range = before?.range || readRange(), original = before?.raw ?? raw;
    let insert;
    if (pasted && !canonical) {
      const parsed = parseMoneyText(text, { locale, currency, allowNegative });
      if (!parsed.ok) { paint(range); reject(parsed.error, dispatchInput); return false; }
      insert = parsed.value;
    } else insert = normalizeDigits(text).replace(/,/g, '.');
    if (insert === '.' && original.includes('.') && !(range.start <= original.indexOf('.') && range.end > original.indexOf('.'))) {
      const rejected = !!invalid; invalid = ''; const caret = original.indexOf('.') + 1; paint({ start: caret, end: caret }); validity(get()); if (rejected) emit(dispatchInput); return true;
    }
    const next = original.slice(0, range.start) + insert + original.slice(range.end);
    const caret = range.start + insert.length;
    return change(next, { start: caret, end: caret }, { dispatchInput });
  }
  function erase(type) {
    const range = readRange(); let { start, end } = range;
    if (start === end) {
      if (type.includes('Backward')) start = type.includes('Word') || type.includes('SoftLine') || type.includes('HardLine') ? 0 : Math.max(0, start - 1);
      else end = type.includes('Word') || type.includes('SoftLine') || type.includes('HardLine') ? raw.length : Math.min(raw.length, end + 1);
    }
    change(raw.slice(0, start) + raw.slice(end), { start, end: start });
  }
  const on = (type, fn) => { input.addEventListener(type, fn); listeners.push([type, fn]); };
  on('beforeinput', event => {
    if (dispatching || disposed || composing || event.isComposing) return;
    nativeBefore = { ...snapshot(), display: input.value, inputType: event.inputType, data: event.data };
    if (!event.cancelable) return;
    const type = event.inputType || '';
    if (type === 'historyUndo' || type === 'historyRedo') { event.preventDefault(); restore(type === 'historyUndo' ? undo : redo, type === 'historyUndo' ? redo : undo); nativeBefore = null; return; }
    if (type.startsWith('delete')) { event.preventDefault(); erase(type); nativeBefore = null; return; }
    if (type.startsWith('insert') && typeof event.data === 'string') {
      event.preventDefault(); replace(event.data, { pasted: /Paste|Drop|Replacement/.test(type) }); nativeBefore = null;
    }
  });
  on('input', event => {
    if (dispatching || disposed || composing || event.isComposing) return;
    const display = input.value;
    if (display === formatMoneyEdit(raw, config())) { nativeBefore = null; return; }
    const before = nativeBefore || { ...snapshot(), display: formatMoneyEdit(raw, config()) }; nativeBefore = null;
    const old = before.display;
    let start = 0, oldEnd = old.length, newEnd = display.length;
    while (start < oldEnd && start < newEnd && old[start] === display[start]) start++;
    while (oldEnd > start && newEnd > start && old[oldEnd - 1] === display[newEnd - 1]) { oldEnd--; newEnd--; }
    const range = { start: moneyCaretToRaw(old, start, config()), end: moneyCaretToRaw(old, oldEnd, config()) };
    const inserted = display.slice(start, newEnd);
    // Restore the last accepted representation before applying the native edit.
    paint(range);
    if (!inserted) change(raw.slice(0, range.start) + raw.slice(range.end), { start: range.start, end: range.start }, { dispatchInput: false });
    else replace(inserted, { before: { ...before, range }, pasted: /Paste|Drop|Replacement/.test(before.inputType || ''), dispatchInput: false });
  });
  on('keydown', event => {
    if (composing || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'z' || key === 'y') {
      event.preventDefault(); const forward = key === 'y' || event.shiftKey;
      restore(forward ? redo : undo, forward ? undo : redo);
    }
  });
  on('paste', event => {
    if (!event.clipboardData) return;
    event.preventDefault(); nativeBefore = null;
    const exact = event.clipboardData.getData('application/x-endfield-decimal');
    if (exact && /^-?\d*(?:\.\d*)?$/.test(exact)) replace(exact, { canonical: true });
    else replace(event.clipboardData.getData('text/plain'), { pasted: true });
  });
  function copy(event, cutting) {
    if (!event.clipboardData) return;
    const range = readRange(); if (range.start === range.end) return;
    event.preventDefault();
    event.clipboardData.setData('text/plain', input.value.slice(input.selectionStart, input.selectionEnd));
    event.clipboardData.setData('application/x-endfield-decimal', raw.slice(range.start, range.end));
    if (cutting) change(raw.slice(0, range.start) + raw.slice(range.end), { start: range.start, end: range.start });
  }
  on('copy', event => copy(event, false)); on('cut', event => copy(event, true));
  on('drop', event => {
    if (!event.dataTransfer) return;
    const text = event.dataTransfer.getData('text/plain'); if (!text) return;
    event.preventDefault(); replace(text, { pasted: true });
  });
  on('compositionstart', () => { composing = true; compositionBefore = { ...snapshot(), display: input.value }; });
  on('compositionend', () => {
    composing = false;
    // The final native input handler observes only the replacement and uses
    // typed-decimal semantics. It does not parse grouping marks as new input.
    nativeBefore = { ...compositionBefore, inputType: 'insertCompositionText' }; compositionBefore = null;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  on('blur', () => {
    if (composing) return;
    const result = get(); validity(result, !!raw);
    if (result.ok && /\.$/.test(raw)) { raw = raw.slice(0, -1); paint(); }
  });
  function set(value, { emit: emitChange = false, preserveSelection = false } = {}) {
    const range = preserveSelection ? readRange() : null;
    if (value === '' || value === null || value === undefined) { raw = ''; invalid = ''; }
    else {
      const result = parseDecimal(value); if (!result.ok || !allowNegative && result.coefficient < 0n) throw new TypeError(result.error || 'Negative amounts are not permitted.');
      raw = result.value; invalid = '';
    }
    validated = false;
    paint(range || { start: raw.length, end: raw.length }); validity(get());
    undo.length = 0; redo.length = 0;
    if (emitChange) emit();
    return get();
  }
  const initial = options.value !== undefined ? options.value : input.value;
  if (options.value !== undefined || !initial) set(initial);
  else {
    const parsed = parseMoneyText(initial, { locale, currency, mode: 'display', allowNegative });
    if (parsed.ok) set(parsed.value);
    else { raw = ''; input.value = initial; invalid = parsed.error; validity(get(), true); }
  }
  return {
    get,
    getDraft() { return snapshot(); },
    restoreDraft(draft, { emit: emitChange = false } = {}) {
      const next = editableValue(draft?.raw ?? '', allowNegative);
      if (next === null) throw new TypeError('Invalid decimal draft.');
      raw = next; invalid = String(draft?.invalid || ''); validated = Boolean(draft?.validated);
      paint(draft?.range || { start: raw.length, end: raw.length }); validity(get(), !!invalid);
      undo.length = 0; redo.length = 0;
      if (emitChange) emit();
      return get();
    },
    set,
    clear({ emit: emitChange = true } = {}) { return set('', { emit: emitChange }); },
    validate() { validated = true; const result = get(); validity(result, true); return result; },
    setLocale(next) {
      // setSelectionRange preserves an inactive field's selection without
      // moving focus away from the setting that was just changed.
      const range = readRange(); locale = next; paint(range); validity(get()); return get();
    },
    setCurrency(next) { currency = next; return get(); },
    get locale() { return locale; },
    get currency() { return currency; },
    dispose() {
      if (disposed) return; disposed = true;
      for (const [type, fn] of listeners) input.removeEventListener(type, fn);
      listeners.length = 0; undo.length = 0; redo.length = 0;
      nativeBefore = null; compositionBefore = null;
    },
  };
}
