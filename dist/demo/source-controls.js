/* Endfield source controls, adapted to native ERP forms.
 * Source: UI/Widgets/NumberSelector.lua + UIConst.lua; CommonHoverTipCtrl.lua.
 * Integer acceleration and hover timing follow decoded source. DOM/focus,
 * cancellation, editable inputs and safe popup bounds are web adaptations. */
(function (global) {
  'use strict';

  function profile(repeat) {
    if (repeat <= 0) return { interval: 0, amount: 1, snap: false };
    if (repeat <= 3) return { interval: 500, amount: 10, snap: true };
    if (repeat <= 6) return { interval: 500, amount: 100, snap: false };
    if (repeat <= 9) return { interval: 500, amount: 500, snap: false };
    return { interval: repeat <= 12 ? 500 : 250, amount: 1000, snap: false };
  }

  function advance(value, direction, repeat, min, max) {
    if (!Number.isSafeInteger(value) || !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max) || min > max || ![1, -1].includes(direction)) return value;
    const gear = profile(repeat);
    const next = gear.snap
      ? (direction > 0 ? Math.floor(value / gear.amount) + 1 : Math.ceil(value / gear.amount) - 1) * gear.amount
      : value + direction * gear.amount;
    return Math.max(min, Math.min(max, next));
  }

  const math = Object.freeze({ profile, advance });
  // Enables checks against the shipped arithmetic without loading a fake DOM.
  if (!global.document) { global.SourceControlMath = math; return; }

  const doc = global.document;
  const selector = '#new-quantity, #output-input, #signal-quantity, input[data-source-quantity], form.ops-form input[name="quantity"]';
  const records = new Set();
  const byInput = new WeakMap();
  const hoverMedia = matchMedia('(hover: hover) and (pointer: fine)');
  const motionMedia = matchMedia('(prefers-reduced-motion: reduce)');
  let serial = 0;
  let held = null;
  let holdTimer = 0;
  let mutationQueued = false;

  function limits(input) {
    const min = input.min === '' ? Number.MIN_SAFE_INTEGER : Number(input.min);
    const max = input.max === '' ? Number.MAX_SAFE_INTEGER : Number(input.max);
    const step = input.step === '' ? 1 : Number(input.step);
    if (input.type !== 'number' || step !== 1 || !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max) || min > max) return null;
    return { min, max };
  }

  function available(record) {
    const input = record.input;
    const dialog = input.closest('dialog');
    return input.isConnected && !input.matches(':disabled') && !input.readOnly &&
      !input.closest('[hidden], [inert]') && (!dialog || dialog.open) && limits(input);
  }

  function stop() {
    clearTimeout(holdTimer);
    holdTimer = 0;
    if (!held) return;
    const old = held;
    held = null;
    old.button.classList.remove('is-source-held');
    if (old.pointer != null && old.button.hasPointerCapture?.(old.pointer)) {
      try { old.button.releasePointerCapture(old.pointer); } catch (_) {}
    }
  }

  function sync(record) {
    const range = available(record);
    const value = record.input.valueAsNumber;
    const editable = range && Number.isSafeInteger(value);
    const previousDisabled = !editable || value <= range.min;
    const nextDisabled = !editable || value >= range.max;
    if (record.minus.disabled !== previousDisabled) record.minus.disabled = previousDisabled;
    if (record.plus.disabled !== nextDisabled) record.plus.disabled = nextDisabled;
    record.group.classList.toggle('is-source-unavailable', !range);
    if (held?.record === record && (!editable || held.button.disabled)) stop();
  }

  function apply(record, direction, repeat) {
    const range = available(record);
    const value = record.input.valueAsNumber;
    if (!range || !Number.isSafeInteger(value)) { stop(); return false; }
    const next = advance(value, direction, repeat, range.min, range.max);
    if (next === value) { sync(record); return false; }
    record.input.value = String(next);
    // Preserve every existing native input/form listener and validation path.
    record.input.dispatchEvent(new Event('input', { bubbles: true }));
    record.input.dispatchEvent(new Event('change', { bubbles: true }));
    sync(record);
    return true;
  }

  function schedule() {
    if (!held) return;
    const token = held;
    holdTimer = setTimeout(() => {
      if (held !== token) return;
      if (!available(token.record) || token.button.disabled || doc.hidden) { stop(); return; }
      const changed = apply(token.record, token.direction, token.repeat);
      if (held !== token) return;
      if (!changed) { stop(); return; }
      token.repeat += 1;
      schedule();
    }, profile(token.repeat).interval);
  }

  function start(record, button, direction, pointer, key) {
    stop();
    sync(record);
    if (button.disabled || !available(record)) return;
    held = { record, button, direction, pointer, key, repeat: 1 };
    button.classList.add('is-source-held');
    if (pointer != null) {
      try { button.setPointerCapture(pointer); } catch (_) {}
    }
    apply(record, direction, 0);
    if (held) schedule();
  }

  function bindButton(record, button, direction) {
    let suppressSyntheticClick = false;
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.isPrimary === false || button.disabled) return;
      event.preventDefault();
      suppressSyntheticClick = true;
      button.focus({ preventScroll: true });
      start(record, button, direction, event.pointerId, null);
    });
    const releasePointer = event => {
      if (held?.button === button && held.pointer === event.pointerId) stop();
      setTimeout(() => { suppressSyntheticClick = false; }, 0);
    };
    button.addEventListener('pointerup', releasePointer);
    button.addEventListener('pointercancel', releasePointer);
    button.addEventListener('lostpointercapture', event => {
      if (held?.button === button && held.pointer === event.pointerId) stop();
      setTimeout(() => { suppressSyntheticClick = false; }, 0);
    });
    button.addEventListener('keydown', event => {
      if (![' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (event.repeat || button.disabled) return;
      suppressSyntheticClick = true;
      start(record, button, direction, null, event.key);
    });
    button.addEventListener('keyup', event => {
      if (![' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (held?.button === button && held.key === event.key) stop();
      setTimeout(() => { suppressSyntheticClick = false; }, 0);
    });
    button.addEventListener('blur', () => {
      if (held?.button === button) stop();
      suppressSyntheticClick = false;
    });
    // Assistive technology may activate a native button without pointer/key events.
    button.addEventListener('click', event => {
      if (event.detail !== 0 || suppressSyntheticClick || button.disabled) return;
      apply(record, direction, 0);
    });
  }

  function enhance(input) {
    if (byInput.has(input) || !limits(input)) return;
    const label = input.closest('label');
    // Do not restructure an unknown nested custom control.
    if (label && input.parentElement !== label) return;
    if (!input.id) input.id = 'source-quantity-' + (++serial);
    let labelText = input.getAttribute('aria-label') || input.labels?.[0]?.textContent.trim() || 'quantity';
    labelText = labelText.replace(/\s+/g, ' ').slice(0, 100);
    const group = doc.createElement('div');
    group.className = 'source-quantity-track';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', labelText);
    if (label) {
      // Keep the original label and input nodes/listeners. Put end buttons outside
      // the label: nesting three labelable controls in one label is invalid HTML.
      const field = doc.createElement('div');
      field.className = label.className + ' source-quantity-field';
      label.replaceWith(field);
      field.append(label, group);
      label.className = 'source-quantity-label';
      label.htmlFor = input.id;
    } else {
      input.before(group);
    }
    function button(direction) {
      const node = doc.createElement('button');
      node.type = 'button';
      node.className = 'source-quantity-button';
      node.setAttribute('aria-label', (direction > 0 ? 'Increase ' : 'Decrease ') + labelText);
      // The source icons are centered 28×4 / 28×28 geometry, not font
      // characters. A shared 28×28 viewport keeps both axes exactly aligned.
      const glyph = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      glyph.setAttribute('aria-hidden', 'true');
      glyph.setAttribute('focusable', 'false');
      glyph.setAttribute('viewBox', '0 0 28 28');
      const horizontal = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      horizontal.setAttribute('d', direction > 0
        ? 'M0 12H12V0H16V12H28V16H16V28H12V16H0Z'
        : 'M0 12H28V16H0Z');
      glyph.append(horizontal);
      node.append(glyph);
      return node;
    }
    const minus = button(-1), plus = button(1);
    input.classList.add('source-quantity-input');
    group.append(minus, input, plus);
    const record = { input, group, minus, plus };
    records.add(record);
    byInput.set(input, record);
    bindButton(record, minus, -1);
    bindButton(record, plus, 1);
    sync(record);
  }

  function refresh() {
    doc.querySelectorAll(selector).forEach(enhance);
    records.forEach(record => {
      if (!record.input.isConnected) {
        if (held?.record === record) stop();
        records.delete(record);
      } else sync(record);
    });
  }

  const tooltip = doc.createElement('div');
  tooltip.className = 'source-hover-tip';
  tooltip.id = 'source-hover-tip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  const canPopover = typeof tooltip.showPopover === 'function';
  if (canPopover) tooltip.setAttribute('popover', 'manual');
  let tipOwner = null, pendingOwner = null;
  let tipTimer = 0, exitTimer = 0, positionFrame = 0;
  let pointer = null, tipKeyboard = false;
  const reduced = () => { const mode = doc.documentElement.dataset.motion; return mode ? mode === 'reduced' : motionMedia.matches; };

  function ownerVisible(owner) {
    const dialog = owner?.closest('dialog');
    return owner?.isConnected && !owner.closest('[hidden], [inert]') && (!dialog || dialog.open);
  }

  function describe(owner, add) {
    const ids = new Set((owner.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    if (add) ids.add(tooltip.id); else ids.delete(tooltip.id);
    if (ids.size) owner.setAttribute('aria-describedby', [...ids].join(' '));
    else owner.removeAttribute('aria-describedby');
  }

  function positionTip() {
    positionFrame = 0;
    if (!ownerVisible(tipOwner) || tooltip.hidden) return;
    const vv = global.visualViewport;
    const left = (vv?.offsetLeft || 0) + 12, top = (vv?.offsetTop || 0) + 12;
    const right = (vv?.offsetLeft || 0) + (vv?.width || global.innerWidth) - 12;
    const bottom = (vv?.offsetTop || 0) + (vv?.height || global.innerHeight) - 12;
    tooltip.style.maxWidth = Math.max(1, Math.min(352, right - left)) + 'px';
    tooltip.style.maxHeight = Math.max(1, bottom - top) + 'px';
    const bounds = tipOwner.getBoundingClientRect();
    const size = tooltip.getBoundingClientRect();
    // CommonHoverTip DEFAULT_OFFSET_X=40 native units; RightTop has no added Y offset.
    const offset = 40 * (Number(tipOwner.dataset.sourceTipUnit) || .5);
    let x = tipKeyboard || !pointer ? bounds.right + offset : pointer.x + offset;
    let y = tipKeyboard || !pointer ? bounds.top : pointer.y;
    if (x + size.width > right) x = (tipKeyboard || !pointer ? bounds.left : pointer.x) - size.width - offset;
    if (y + size.height > bottom) y = (tipKeyboard || !pointer ? bounds.bottom : pointer.y) - size.height;
    x = Math.max(left, Math.min(x, right - size.width));
    y = Math.max(top, Math.min(y, bottom - size.height));
    // Native top-layer popovers use the visual viewport despite ancestor transforms.
    // The fallback is mounted in the owning dialog, whose resting plane is untransformed.
    if (!canPopover && tooltip.parentElement?.tagName === 'DIALOG') {
      const host = tooltip.parentElement;
      if (getComputedStyle(host).transform !== 'none') {
        const hostBounds = host.getBoundingClientRect();
        x -= hostBounds.left; y -= hostBounds.top;
      }
    }
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
  }

  function hideTip(immediate = false) {
    clearTimeout(tipTimer); pendingOwner = null;
    clearTimeout(exitTimer);
    if (tipOwner) describe(tipOwner, false);
    tipOwner = null;
    tooltip.dataset.visible = 'false';
    const finish = () => {
      if (tipOwner) return;
      if (canPopover && tooltip.matches(':popover-open')) tooltip.hidePopover();
      tooltip.hidden = true;
      tooltip.remove();
    };
    if (immediate) finish();
    else exitTimer = setTimeout(finish, reduced() ? 0 : 333.333333);
  }

  function showTip(owner, keyboard) {
    if (!ownerVisible(owner) || !owner.dataset.sourceTip) return;
    clearTimeout(tipTimer); pendingOwner = null;
    clearTimeout(exitTimer);
    if (tipOwner && tipOwner !== owner) describe(tipOwner, false);
    tipOwner = owner; tipKeyboard = keyboard;
    const host = owner.closest('dialog[open]') || doc.body;
    if (tooltip.parentElement !== host) {
      if (canPopover && tooltip.matches(':popover-open')) tooltip.hidePopover();
      host.append(tooltip);
    }
    tooltip.replaceChildren();
    tooltip.style.setProperty('--tip-unit', (Number(owner.dataset.sourceTipUnit) || .5) + 'px');
    if (owner.hasAttribute('data-source-tip-rarity')) {
      const rarity = doc.createElement('i'); rarity.className = 'source-tip-rarity'; rarity.setAttribute('aria-hidden','true'); tooltip.append(rarity);
    }
    const title = doc.createElement('strong');
    title.textContent = owner.dataset.sourceTip;
    tooltip.append(title);
    if (owner.dataset.sourceTipDetail) {
      const detail = doc.createElement('span');
      detail.textContent = owner.dataset.sourceTipDetail;
      tooltip.append(detail);
    }
    tooltip.dataset.visible = 'false';
    tooltip.hidden = false;
    if (canPopover && !tooltip.matches(':popover-open')) {
      try { tooltip.showPopover(); } catch (_) { hideTip(true); return; }
    }
    positionTip();
    void tooltip.offsetWidth;
    tooltip.dataset.visible = 'true';
    describe(owner, true);
  }

  doc.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || !hoverMedia.matches) return;
    const owner = event.target.closest('[data-source-tip]');
    if (!owner || owner.contains(event.relatedTarget) || tipOwner === owner) return;
    hideTip(true);
    pointer = { x: event.clientX, y: event.clientY };
    pendingOwner = owner;
    tipTimer = setTimeout(() => { if (pendingOwner === owner) showTip(owner, false); }, 300);
  });
  doc.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (tipOwner && !tipKeyboard && !positionFrame) positionFrame = requestAnimationFrame(positionTip);
  }, { passive: true });
  doc.addEventListener('pointerout', event => {
    const owner = event.target.closest('[data-source-tip]');
    if (owner && !owner.contains(event.relatedTarget) && (owner === tipOwner || owner === pendingOwner) &&
        (!tipKeyboard || !owner.contains(doc.activeElement))) hideTip();
  });
  doc.addEventListener('focusin', event => {
    const owner = event.target.closest('[data-source-tip]');
    if (owner && event.target.matches(':focus-visible')) showTip(owner, true);
    else if (tipOwner && !tipOwner.contains(event.target)) hideTip();
  });
  doc.addEventListener('focusout', event => {
    if (tipKeyboard && tipOwner?.contains(event.target) && !tipOwner.contains(event.relatedTarget)) hideTip();
  });
  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (held) stop();
    if (tipOwner || pendingOwner) {
      hideTip(); event.preventDefault(); event.stopPropagation();
    }
  }, true);
  doc.addEventListener('pointerdown', event => {
    hideTip(true);
    if (held && !held.button.contains(event.target)) stop();
  }, true);
  doc.addEventListener('input', event => { const r = byInput.get(event.target); if (r) sync(r); });
  doc.addEventListener('change', event => { const r = byInput.get(event.target); if (r) sync(r); });
  doc.addEventListener('scroll', () => hideTip(true), true);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) { stop(); hideTip(true); } });
  global.addEventListener('blur', () => { stop(); hideTip(true); });
  global.addEventListener('pagehide', () => { stop(); hideTip(true); });
  global.addEventListener('terminal:route', () => { stop(); hideTip(true); refresh(); });
  global.addEventListener('resize', () => { stop(); if (tipOwner) positionTip(); });
  global.visualViewport?.addEventListener('resize', () => { if (tipOwner) positionTip(); });
  motionMedia.addEventListener('change', () => { if (reduced()) hideTip(true); });
  hoverMedia.addEventListener('change', () => hideTip(true));
  new MutationObserver(() => {
    if (held && !available(held.record)) stop();
    if (tipOwner && !ownerVisible(tipOwner)) hideTip(true);
    if (mutationQueued) return;
    mutationQueued = true;
    queueMicrotask(() => { mutationQueued = false; refresh(); });
  }).observe(doc.documentElement, { subtree: true, childList: true, attributes: true,
    attributeFilter: ['min', 'max', 'step', 'disabled', 'readonly', 'value', 'hidden', 'open', 'inert'] });

  global.SourceControls = Object.freeze({ refresh, stop, hideTooltip: () => hideTip(true), math });
  refresh();
})(typeof window === 'undefined' ? globalThis : window);
