import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDecimal, parseMoneyText, formatDecimal, addDecimal, subtractDecimal,
  multiplyDecimal, shiftDecimal, compareDecimal, divideDecimal, attachMoneyInput,
} from '../dist/reference/adapted-money.js';

class TextInput extends EventTarget {
  constructor(value = '') {
    super(); this.type = 'text'; this.value = value; this.selectionStart = this.selectionEnd = value.length;
    this.selectionDirection = 'none'; this.attrs = new Map(); this.validityMessage = ''; this.ownerDocument = { activeElement: this };
  }
  getAttribute(key) { return this.attrs.get(key) ?? null; }
  setAttribute(key, value) { this.attrs.set(key, String(value)); }
  removeAttribute(key) { this.attrs.delete(key); }
  setSelectionRange(start, end, direction = 'none') { this.selectionStart = Math.min(start, this.value.length); this.selectionEnd = Math.min(end, this.value.length); this.selectionDirection = direction; }
  setCustomValidity(value) { this.validityMessage = value; }
}
function event(type, fields = {}, cancelable = true) {
  const e = new Event(type, { cancelable, bubbles: true });
  for (const [key, value] of Object.entries(fields)) Object.defineProperty(e, key, { value });
  return e;
}
function edit(input, data, inputType = 'insertText') { input.dispatchEvent(event('beforeinput', { inputType, data })); }
function type(input, text) { for (const character of text) edit(input, character); }
function paste(input, text, exact = '') {
  input.dispatchEvent(event('paste', { clipboardData: { getData: type => type === 'application/x-endfield-decimal' ? exact : text } }));
}

test('exact decimals preserve large coefficients and every fractional digit', () => {
  const huge = '1234567890123456789012345678901234.00001';
  assert.equal(parseDecimal(huge).value, huge);
  assert.equal(formatDecimal(huge, { locale: 'id-ID', currency: 'IDR' }), 'Rp 1.234.567.890.123.456.789.012.345.678.901.234,00001');
  assert.equal(parseDecimal('00012.3400').value, '12.3400');
  assert.equal(parseDecimal(1.25).ok, false);
  assert.equal(parseDecimal('1e8').ok, false);
  assert.equal(parseMoneyText('1,25', { currency: 'IDR' }).value, '1.25');
  assert.equal(parseMoneyText('1,25', { currency: 'IDR' }).minor, undefined);
});

test('decimal arithmetic reconciles fractional quantities, high precision prices and totals', () => {
  const a = multiplyDecimal('12.5', '12345678901234567890.123456');
  const b = multiplyDecimal('0.25', '0.000004');
  assert.equal(addDecimal(a, b), '154320986265432098626.54320100');
  assert.equal(subtractDecimal('100000', shiftDecimal(multiplyDecimal('100000', '12.345678901'), -2)), '87654.32109900000');
  assert.equal(shiftDecimal('12.123456789', 3), '12123.456789');
  assert.equal(addDecimal('900719925474099312345', '1'), '900719925474099312346');
  assert.equal(compareDecimal('1.200', '1.2'), 0);
  assert.equal(compareDecimal('-0.00001', '0'), -1);
});

test('division requires explicit precision and explicit rounding for inexact results', () => {
  assert.equal(multiplyDecimal('123.456789', '16000.123456789'), '1975323.865578750190521');
  assert.equal(divideDecimal('1600000.125', '16000', { scale: 10 }), '100.0000078125');
  assert.throws(() => divideDecimal('1', '3'), /explicit/);
  assert.throws(() => divideDecimal('1', '3', { scale: 2 }), /rounding policy/);
  assert.equal(divideDecimal('1', '3', { scale: 2, rounding: 'half-up' }), '0.33');
  assert.equal(divideDecimal('1', '8', { scale: 2, rounding: 'half-even' }), '0.12');
  assert.equal(divideDecimal('3', '8', { scale: 2, rounding: 'half-even' }), '0.38');
  assert.equal(divideDecimal('-1', '8', { scale: 2, rounding: 'floor' }), '-0.13');
  assert.equal(divideDecimal('-1', '8', { scale: 2, rounding: 'ceil' }), '-0.12');
  assert.throws(() => divideDecimal('1', '0', { scale: 2 }), /zero/);
});

test('external paste accepts clear local formats and rejects ambiguous or malformed input', () => {
  assert.equal(parseMoneyText('$ 1,234.5600').value, '1234.5600');
  assert.equal(parseMoneyText('Rp 1.234,5600').value, '1234.5600');
  assert.equal(parseMoneyText('12.345.678').value, '12345678');
  assert.equal(parseMoneyText('0,125').value, '0.125');
  assert.equal(parseMoneyText('1,234').ok, false);
  assert.equal(parseMoneyText('1.234', { mode: 'display', locale: 'id-ID' }).value, '1234');
  for (const value of ['1.2.3', '12,34.00', '1e6', 'Infinity', '-12', 'NaN', '']) assert.equal(parseMoneyText(value).ok, false, value);
});

test('both typed punctuation keys mean decimals while grouping appears immediately', () => {
  for (const mark of ['.', ',']) {
    const input = new TextInput(), controller = attachMoneyInput(input);
    type(input, '1234'); assert.equal(input.value, '1.234'); assert.equal(input.selectionStart, 5);
    type(input, mark + '5600'); assert.equal(input.value, '1.234,5600'); assert.equal(controller.get().value, '1234.5600');
    assert.equal(input.selectionStart, 10); controller.dispose();
  }
  const input = new TextInput(), controller = attachMoneyInput(input, { locale: 'en-US' });
  type(input, '1234,1250'); assert.equal(input.value, '1,234.1250'); assert.equal(controller.get().value, '1234.1250');
});

test('middle selection replacement, grouping-boundary deletion and undo preserve numeric intent', () => {
  const input = new TextInput(), controller = attachMoneyInput(input, { value: '1234567.89' });
  input.setSelectionRange(2, 3); edit(input, '9');
  assert.equal(input.value, '1.934.567,89'); assert.equal(input.selectionStart, 3);
  controller.set('1234.5600'); input.setSelectionRange(2, 2); edit(input, null, 'deleteContentBackward');
  assert.equal(input.value, '234,5600'); assert.equal(controller.get().value, '234.5600');
  input.dispatchEvent(event('keydown', { key: 'z', ctrlKey: true }));
  assert.equal(input.value, '1.234,5600'); assert.equal(input.selectionStart, 2);
  input.dispatchEvent(event('keydown', { key: 'z', ctrlKey: true, shiftKey: true }));
  assert.equal(input.value, '234,5600');
});

test('bad paste preserves the entry but makes its rejected edit visible to form validation', () => {
  const input = new TextInput(); const changes = [];
  const controller = attachMoneyInput(input, { value: '1200.50', onChange: x => changes.push(x) });
  input.setSelectionRange(0, input.value.length); paste(input, '1,234');
  assert.equal(input.value, '1.200,50'); assert.equal(controller.get().ok, false); assert.match(controller.get().error, /could mean/);
  assert.equal(changes.at(-1).ok, false); assert.equal(input.getAttribute('aria-invalid'), 'true');
  input.setSelectionRange(0, input.value.length); paste(input, '$ 1,234.56');
  assert.equal(controller.get().value, '1234.56'); assert.equal(controller.validate().ok, true); assert.equal(input.getAttribute('aria-invalid'), null);
});

test('a rejected paste into an empty amount stays invalid across formatting and draft changes; clear recovers', () => {
  const input = new TextInput(), controller = attachMoneyInput(input, {value:''});
  assert.equal(input.getAttribute('aria-invalid'), null);
  paste(input, '1e6');
  assert.equal(controller.get().ok, false);
  assert.match(controller.get().error, /exponent notation/);
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.match(input.validityMessage, /exponent notation/);
  controller.setLocale('en-US');
  const rejected = controller.getDraft();
  controller.set('1.25'); controller.setCurrency('USD'); controller.restoreDraft(rejected);
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.match(input.validityMessage, /exponent notation/);
  controller.clear();
  assert.equal(input.getAttribute('aria-invalid'), null);
  assert.equal(input.validityMessage, '');
  assert.equal(controller.getDraft().invalid, '');
  assert.equal(controller.validate().ok, false);
  controller.setLocale('id-ID');
  const required = controller.getDraft();
  controller.set('50'); controller.restoreDraft(required);
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.match(input.validityMessage, /Enter an amount/);
  controller.clear(); type(input, '0,125');
  assert.equal(controller.get().value, '0.125');
  assert.equal(input.getAttribute('aria-invalid'), null);
  assert.equal(input.validityMessage, '');
  controller.dispose();
});

test('copy and cut retain exact decimal data for a same-component paste', () => {
  const input = new TextInput(), controller = attachMoneyInput(input, { value: '1234.5600' });
  input.setSelectionRange(0, input.value.length);
  const clipboard = new Map();
  input.dispatchEvent(event('cut', { clipboardData: { setData: (key, value) => clipboard.set(key, value) } }));
  assert.equal(input.value, ''); assert.equal(clipboard.get('text/plain'), '1.234,5600');
  paste(input, clipboard.get('text/plain'), clipboard.get('application/x-endfield-decimal'));
  assert.equal(controller.get().value, '1234.5600');
});

test('locale and currency changes preserve exact value, selection and external focus', () => {
  const input = new TextInput(), controller = attachMoneyInput(input, { value: '1234567.8900' });
  input.setSelectionRange(2, 6, 'backward'); const elsewhere = {}; input.ownerDocument.activeElement = elsewhere;
  controller.setLocale('en-US'); controller.setCurrency('USD');
  assert.equal(input.value, '1,234,567.8900'); assert.equal(controller.get().value, '1234567.8900');
  assert.equal(input.ownerDocument.activeElement, elsewhere); assert.equal(input.selectionDirection, 'backward');
  assert.equal(input.selectionStart, 2); assert.equal(input.selectionEnd, 6);
});

test('composition and uncancelable native edits retain decimal semantics without duplicate inserts', () => {
  const input = new TextInput(), controller = attachMoneyInput(input, { value: '1234' });
  input.dispatchEvent(event('compositionstart'));
  input.value = '1.234５'; input.setSelectionRange(6, 6); input.dispatchEvent(event('input', { isComposing: true }));
  input.dispatchEvent(event('compositionend'));
  assert.equal(input.value, '12.345'); assert.equal(controller.get().value, '12345');
  input.dispatchEvent(event('beforeinput', { inputType: 'insertText', data: ',' }, false));
  input.value += ','; input.setSelectionRange(input.value.length, input.value.length); input.dispatchEvent(event('input'));
  type(input, '25'); assert.equal(controller.get().value, '12345.25');
});

test('native fallback emits a single input event and keeps a rejected draft across currency changes', () => {
  const input = new TextInput(), controller = attachMoneyInput(input, { value: '1200.25' });
  let inputEvents = 0; input.addEventListener('input', () => inputEvents++);
  input.dispatchEvent(event('beforeinput', { inputType: 'insertText', data: '0' }, false));
  input.value += '0'; input.setSelectionRange(input.value.length, input.value.length); input.dispatchEvent(event('input'));
  assert.equal(controller.get().value, '1200.250'); assert.equal(inputEvents, 1);
  input.setSelectionRange(0, input.value.length); paste(input, '1,234');
  const draft = controller.getDraft();
  controller.setCurrency('USD'); controller.set('5.12345');
  controller.setCurrency('IDR'); controller.restoreDraft(draft);
  assert.equal(input.value, '1.200,250'); assert.equal(controller.get().ok, false); assert.match(controller.get().error, /could mean/);
});

test('leading decimal, a selected decimal, and forward delete preserve editable text', () => {
  const input = new TextInput(), controller = attachMoneyInput(input);
  type(input, '.1250'); assert.equal(input.value, '0,1250'); assert.equal(controller.get().value, '0.1250');
  controller.set('1234.56'); input.setSelectionRange(5, 6); edit(input, '.');
  assert.equal(input.value, '1.234,56');
  input.setSelectionRange(1, 1); edit(input, null, 'deleteContentForward');
  assert.equal(input.value, '134,56'); assert.equal(controller.get().value, '134.56');
});

test('explicit domain constraints reject instead of silently rounding; defaults are uncapped', () => {
  const input = new TextInput(), controller = attachMoneyInput(input);
  type(input, '1234567890123456789012345678901234.00001');
  assert.equal(controller.validate().ok, true);
  const limited = attachMoneyInput(new TextInput(), { value: '1.234', maxFractionDigits: 2 });
  assert.equal(limited.validate().ok, false); assert.match(limited.get().error, /2 decimal/);
  const bounded = attachMoneyInput(new TextInput(), { value: '101', min: '0', max: '100' });
  assert.equal(bounded.get().ok, false);
});

test('clearing and disposal release callbacks and do not manufacture a zero amount', () => {
  const input = new TextInput(); let calls = 0;
  const controller = attachMoneyInput(input, { value: '12.50', onChange: () => calls++ });
  controller.clear(); assert.equal(controller.get().ok, false); assert.equal(input.value, ''); assert.equal(calls, 1);
  controller.dispose(); edit(input, '9'); assert.equal(calls, 1); assert.equal(input.value, '');
});
