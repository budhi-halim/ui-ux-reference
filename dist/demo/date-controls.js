/* Editable, themed dates for the revised ERP.
 * The native date input remains the ISO value / constraint / FormData source.
 * The visible editor uses an explicit DD/MM/YYYY format and an owned calendar.
 * Keyboard model: WAI-ARIA APG date-picker combobox/grid, adapted as a
 * nonmodal popover so outside interaction dismisses without blocking the ERP.
 */
(function () {
  'use strict';
  if (document.documentElement.dataset.stVersion !== 'revised') return;
  if (!HTMLElement.prototype.showPopover || !window.PopupBoundary) return;

  const registry = new WeakMap(), controls = new Set();
  const inputPrototype = HTMLInputElement.prototype;
  const descriptors = ['value', 'valueAsDate', 'valueAsNumber'].map(key => [key, Object.getOwnPropertyDescriptor(inputPrototype, key)]);
  const nativeSetValidity = inputPrototype.setCustomValidity;
  const dayMS = 86400000;
  let sequence = 0, active = null, scanQueued = false, positionFrame = 0;
  const isoPattern = /^(\d{4})-(\d{2})-(\d{2})$/;
  const humanPattern = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/;
  const monthNames = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const spokenDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const calendarIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v15H4zM4 10h16M8 2v6m8-6v6"/></svg>';
  const chevron = next => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (next ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7') + '"/></svg>';

  function dateAt(year, month, day) {
    const date = new Date(0);
    date.setUTCFullYear(year, month, day);
    date.setUTCHours(12, 0, 0, 0);
    return date;
  }
  function iso(date) {
    if (!date || !Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return '';
    return String(date.getUTCFullYear()).padStart(4, '0') + '-' + String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0');
  }
  function parseISO(value) {
    const parts = String(value || '').match(isoPattern);
    if (!parts) return null;
    const date = dateAt(+parts[1], +parts[2] - 1, +parts[3]);
    return iso(date) === value ? date : null;
  }
  function parseEditor(value) {
    value = value.trim();
    if (!value) return '';
    if (parseISO(value)) return value;
    const parts = value.match(humanPattern);
    if (!parts) return null;
    const candidate = parts[3] + '-' + parts[2].padStart(2, '0') + '-' + parts[1].padStart(2, '0');
    return parseISO(candidate) ? candidate : null;
  }
  function display(value) { return parseISO(value) ? value.slice(8, 10) + '/' + value.slice(5, 7) + '/' + value.slice(0, 4) : ''; }
  function today() {
    return window.SuiteStore?.today || new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date());
  }
  function shiftMonth(date, amount) {
    const next = dateAt(date.getUTCFullYear(), date.getUTCMonth() + amount, 1);
    const last = dateAt(next.getUTCFullYear(), next.getUTCMonth() + 1, 0).getUTCDate();
    return dateAt(next.getUTCFullYear(), next.getUTCMonth(), Math.min(date.getUTCDate(), last));
  }
  function reduced() { return document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function labelFor(source) {
    const labelled = source.getAttribute('aria-labelledby');
    if (labelled) return labelled.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
    return source.getAttribute('aria-label') || Array.from(source.labels || []).map(label => {
      const copy = label.cloneNode(true);
      copy.querySelectorAll('.ef-date-field,input,select,textarea,button').forEach(node => node.remove());
      return copy.textContent;
    }).join(' ').replace(/\s+/g, ' ').trim() || source.name || 'Date';
  }
  function bounded(source, candidate) {
    let value = iso(candidate) || source.min || source.max || today();
    if (parseISO(source.min) && value < source.min) value = source.min;
    if (parseISO(source.max) && value > source.max) value = source.max;
    return parseISO(value) || parseISO(today());
  }
  function validity(control) {
    const source = control.source, editor = control.editor;
    const message = source.disabled || source.readOnly ? '' : source.validationMessage;
    editor.setCustomValidity(message);
    if (control.attempted || control.manualError) editor.setAttribute('aria-invalid', String(!!message));
    else editor.removeAttribute('aria-invalid');
    control.frame.dataset.invalid = String(!!message && (control.attempted || !!control.manualError));
  }
  function sync(control, preserveTyping = false) {
    const { source, editor, button, frame } = control;
    if (!preserveTyping) editor.value = display(source.value);
    editor.disabled = source.disabled;
    editor.readOnly = source.readOnly;
    editor.required = source.required;
    button.disabled = source.disabled || source.readOnly;
    frame.dataset.disabled = String(source.disabled);
    const label = labelFor(source);
    editor.setAttribute('aria-label', label);
    button.setAttribute('aria-label', 'Choose ' + label.toLowerCase());
    const described = [source.getAttribute('aria-describedby'), control.hint.id].filter(Boolean).join(' ');
    editor.setAttribute('aria-describedby', described);
    control.probe.min = source.min;
    control.probe.max = source.max;
    control.probe.step = source.step;
    control.probe.defaultValue = source.defaultValue;
    validity(control);
    if (active === control && (source.disabled || source.readOnly || source.closest('[hidden]') || (control.modal && !control.modal.open))) close(control);
  }
  function allowed(control, value) {
    if (!parseISO(value)) return false;
    control.probe.value = value;
    return control.probe.validity.valid;
  }
  function dispatch(control, eventType) {
    control.dispatching = true;
    control.source.dispatchEvent(new Event(eventType, { bubbles: true }));
    control.dispatching = false;
    validity(control);
  }
  function write(control, value, notify = true) {
    control.manualError = '';
    control.externalError = '';
    nativeSetValidity.call(control.source, '');
    control.setting = true;
    descriptors[0][1].set.call(control.source, value);
    control.setting = false;
    sync(control);
    if (notify) { dispatch(control, 'input'); dispatch(control, 'change'); }
  }
  function edit(control, commit) {
    const value = parseEditor(control.editor.value);
    control.manualError = value === null ? 'Enter a real date in DD/MM/YYYY format.' : '';
    control.externalError = '';
    nativeSetValidity.call(control.source, control.manualError);
    descriptors[0][1].set.call(control.source, value || '');
    validity(control);
    dispatch(control, commit ? 'change' : 'input');
    if (commit && value !== null) control.editor.value = display(value);
  }
  function cancelTransition(control) {
    control.motionToken = (control.motionToken || 0) + 1;
    control.transition?.cancel();
    control.transition = null;
    control.monthAnimation?.cancel();
    control.monthAnimation = null;
    return control.motionToken;
  }
  function close(control = active, restore = false) {
    if (!control || active !== control) return;
    const panel = control.panel, style = getComputedStyle(panel);
    const opacity = style.opacity, transform = style.transform;
    active = null;
    const token = cancelTransition(control);
    control.phase = 'closing';
    control.editor.setAttribute('aria-expanded', 'false');
    control.button.setAttribute('aria-expanded', 'false');
    // Dismiss logically now, but leave a noninteractive top-layer visual for
    // the exit. Outside clicks must reach their destination immediately.
    const focus = document.activeElement;
    const returnTo = control.returnFocus || control.button;
    if (restore && returnTo.isConnected && !control.source.disabled && !control.source.closest('[hidden]') && (!control.modal || control.modal.open)) returnTo.focus({ preventScroll: true });
    else if (panel.contains(focus)) focus.blur();
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    panel.style.pointerEvents = 'none';
    const finish = () => {
      if (control.motionToken !== token || control.phase !== 'closing') return;
      if (panel.matches(':popover-open')) panel.hidePopover();
      control.phase = 'closed';
      control.stopBoundaryWatch?.(); control.stopBoundaryWatch = null;
      control.transition?.cancel();
      control.transition = null;
    };
    if (!panel.isConnected || !panel.matches(':popover-open')) { finish(); return; }
    const quiet = reduced();
    const frames = quiet ? [{ opacity }, { opacity: 0 }] :
      [{ opacity, transform }, { opacity: 0, transform: 'translateY(' + (panel.dataset.direction === 'above' ? '-4' : '4') + 'px)' }];
    control.transition = panel.animate(frames, { duration: quiet ? 80 : 140, easing: 'cubic-bezier(.4,0,1,1)', fill: 'both' });
    control.transition.finished.then(finish, () => {});
  }
  function position(control) {
    const anchor = control.frame.getBoundingClientRect(), bounds = window.PopupBoundary.measure(control.frame);
    const panel = control.panel, previousScroll = panel.scrollTop;
    if (bounds.width < 2 || bounds.height < 2) {
      if (active === control) close(control, true);
      panel.style.visibility = 'hidden';
      return;
    }
    panel.style.visibility = '';
    panel.dataset.compact = 'false'; panel.dataset.popupOwner = bounds.kind;
    panel.style.width = Math.min(340, bounds.width) + 'px';
    panel.style.maxWidth = bounds.width + 'px';
    panel.style.height = 'auto'; panel.style.maxHeight = 'none';
    // Measure at the final width before deciding whether the body needs to
    // scroll. Arbitrary height caps waste room; minimum-height floors escape
    // short modal bodies when the mobile keyboard is visible.
    const natural = panel.getBoundingClientRect().height;
    const chrome = panel.querySelector('.ef-date-header').getBoundingClientRect().height + panel.querySelector('.ef-date-footer').getBoundingClientRect().height + 2;
    const placement = window.PopupBoundary.place(bounds, anchor, Math.min(340, bounds.width), natural, chrome + Math.min(88, Math.max(0, natural - chrome)));
    panel.dataset.compact = String(placement.height < chrome + Math.min(72, Math.max(0, natural - chrome)));
    panel.style.height = panel.style.maxHeight = placement.height + 'px';
    panel.style.left = placement.left + 'px'; panel.style.top = placement.top + 'px';
    panel.dataset.direction = placement.direction;
    panel.scrollTop = previousScroll;
  }
  function schedulePosition() {
    if (!active || positionFrame) return;
    positionFrame = requestAnimationFrame(() => {
      positionFrame = 0;
      if (!active) return;
      position(active);
      const focus = document.activeElement;
      if (active.grid.contains(focus) && focus.matches('.ef-date-day')) revealDay(active, focus);
    });
  }
  function revealDay(control, button) {
    if (!button) return;
    button.focus({ preventScroll: true });
    window.PopupBoundary.reveal(control.panel.dataset.compact === 'true' ? control.panel : control.body, button);
  }
  function render(control, focus = false) {
    const { source, month, grid, title } = control;
    title.textContent = monthNames.format(month);
    const monthStart = dateAt(month.getUTCFullYear(), month.getUTCMonth(), 1);
    const offset = (monthStart.getUTCDay() + 6) % 7;
    const start = new Date(monthStart.getTime() - offset * dayMS);
    const fragment = document.createDocumentFragment();
    let tabStop = null;
    for (let week = 0; week < 6; week++) {
      const row = document.createElement('div'); row.setAttribute('role', 'row');
      for (let day = 0; day < 7; day++) {
        const date = new Date(start.getTime() + (week * 7 + day) * dayMS), value = iso(date);
        const cell = document.createElement('div'); cell.setAttribute('role', 'gridcell');
        const button = document.createElement('button'); button.type = 'button'; button.className = 'ef-date-day';
        button.dataset.date = value; button.textContent = String(date.getUTCDate());
        button.setAttribute('aria-label', spokenDate.format(date)); button.tabIndex = -1;
        button.disabled = !allowed(control, value);
        button.dataset.outside = String(date.getUTCMonth() !== month.getUTCMonth());
        button.dataset.selected = String(value === source.value);
        cell.setAttribute('aria-selected', String(value === source.value));
        if (value === today()) button.setAttribute('aria-current', 'date');
        if (value === control.cursor && !button.disabled) tabStop = button;
        cell.append(button); row.append(cell);
      }
      fragment.append(row);
    }
    grid.replaceChildren(fragment);
    if (!tabStop) tabStop = grid.querySelector('.ef-date-day:not(:disabled)[data-outside="false"]') || grid.querySelector('.ef-date-day:not(:disabled)');
    if (tabStop) { tabStop.tabIndex = 0; control.cursor = tabStop.dataset.date; }
    const previousEnd = iso(dateAt(month.getUTCFullYear(), month.getUTCMonth(), 0));
    const nextStart = iso(dateAt(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
    control.previous.disabled = !previousEnd || (!!parseISO(source.min) && previousEnd < source.min);
    control.next.disabled = !nextStart || (!!parseISO(source.max) && nextStart > source.max);
    control.todayButton.disabled = !allowed(control, today());
    control.clearButton.disabled = !source.value && !control.editor.value;
    if (focus) revealDay(control, tabStop);
  }
  function animateMonth(control, sign) {
    if (active !== control) return;
    control.monthAnimation?.cancel();
    const direction = window.TerminalMotion?.direction;
    const measured = direction?.between(control.previous, control.next, 'x') || { axis: 'x', sign: 1 };
    const vector = { axis: measured.axis, sign: measured.sign * sign };
    const transform = direction?.translation(vector, 12) || 'translate(' + (vector.axis === 'x' ? vector.sign * 12 : 0) + 'px,' + (vector.axis === 'y' ? vector.sign * 12 : 0) + 'px)';
    const quiet = reduced();
    control.grid.dataset.motionAxis = vector.axis;
    control.grid.dataset.motionSign = String(vector.sign);
    // Keep the month title and arrow hit areas stationary. Only the incoming
    // days follow the measured previous/next arrangement.
    const animation = control.grid.animate(quiet ? [{ opacity: .55 }, { opacity: 1 }] : [{ opacity: .25, transform }, { opacity: 1, transform: 'none' }], { duration: quiet ? 90 : 210, easing: 'cubic-bezier(.16,1,.3,1)' });
    control.monthAnimation = animation;
    animation.finished.then(() => { if (control.monthAnimation === animation) control.monthAnimation = null; }, () => {});
  }
  function move(control, target) {
    const previousMonth = control.month.getUTCFullYear() * 12 + control.month.getUTCMonth();
    let date = bounded(control.source, target), value = iso(date);
    if (!value) return;
    // Native date step constraints can exclude otherwise valid calendar days.
    // Advance to the next permitted day rather than snapping back to day one.
    const direction = target.getTime() >= (parseISO(control.cursor)?.getTime() || 0) ? 1 : -1;
    for (let attempt = 0; !allowed(control, value) && attempt < 3660; attempt++) {
      const next = new Date(date.getTime() + direction * dayMS), candidate = iso(next);
      if (!candidate || (control.source.min && candidate < control.source.min) || (control.source.max && candidate > control.source.max)) return;
      date = next; value = candidate;
    }
    if (!allowed(control, value)) return;
    control.cursor = value;
    control.month = dateAt(date.getUTCFullYear(), date.getUTCMonth(), 1);
    render(control, true);
    const changedMonth = control.month.getUTCFullYear() * 12 + control.month.getUTCMonth() - previousMonth;
    if (changedMonth) animateMonth(control, Math.sign(changedMonth));
  }
  function open(control, returnFocus = control.button) {
    if (control.source.disabled || control.source.readOnly) return;
    if (active === control) { close(control, true); return; }
    close(); sync(control);
    const token = cancelTransition(control);
    control.stopBoundaryWatch?.(); control.stopBoundaryWatch = null;
    control.returnFocus = returnFocus;
    control.phase = 'opening';
    control.panel.inert = false;
    control.panel.removeAttribute('aria-hidden');
    control.panel.style.pointerEvents = '';
    document.dispatchEvent(new CustomEvent('erp:popup-open', { detail: { owner: control.panel } }));
    control.modal = control.source.closest('dialog');
    (control.modal || document.body).append(control.panel);
    const candidate = bounded(control.source, parseISO(control.source.value) || parseISO(today()));
    control.cursor = iso(candidate);
    control.month = dateAt(candidate.getUTCFullYear(), candidate.getUTCMonth(), 1);
    render(control);
    active = control;
    if (!control.panel.matches(':popover-open')) control.panel.showPopover();
    position(control);
    if (active !== control) return;
    control.stopBoundaryWatch = window.PopupBoundary.watch(control.frame, () => position(control));
    control.editor.setAttribute('aria-expanded', 'true');
    control.button.setAttribute('aria-expanded', 'true');
    revealDay(control, control.grid.querySelector('[tabindex="0"]'));
    const quiet = reduced();
    control.transition = control.panel.animate(quiet ? [{ opacity: .6 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(' + (control.panel.dataset.direction === 'above' ? '-4' : '4') + 'px)' }, { opacity: 1, transform: 'none' }], { duration: quiet ? 100 : 170, easing: 'cubic-bezier(.16,1,.3,1)' });
    control.transition.finished.then(() => {
      if (control.motionToken === token && active === control) { control.phase = 'open'; control.transition = null; }
    }, () => {});
  }
  function enhance(source) {
    if (registry.has(source) || source.dataset.dateNative === 'true') return;
    const id = 'ef-date-' + ++sequence, label = labelFor(source);
    const frame = document.createElement('span'); frame.className = 'ef-date-field'; frame.setAttribute('data-focus-surface', '');
    const editor = document.createElement('input'); editor.type = 'text'; editor.className = source.className + ' ef-date-input'; editor.id = id + '-editor';
    editor.autocomplete = 'off'; editor.inputMode = 'numeric'; editor.placeholder = 'DD/MM/YYYY'; editor.maxLength = 10;
    editor.spellcheck = false; editor.setAttribute('role', 'combobox'); editor.setAttribute('aria-haspopup', 'dialog'); editor.setAttribute('aria-expanded', 'false'); editor.setAttribute('aria-controls', id + '-calendar');
    const hint = document.createElement('span'); hint.className = 'ef-date-sr-only'; hint.id = id + '-format'; hint.textContent = 'Date format: day, month, four-digit year. Use DD/MM/YYYY. Press Arrow Down to choose from the calendar.';
    const button = document.createElement('button'); button.type = 'button'; button.className = 'ef-date-open'; button.innerHTML = calendarIcon;
    button.setAttribute('aria-label', 'Choose ' + label.toLowerCase()); button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', id + '-calendar');
    const panel = document.createElement('div'); panel.id = id + '-calendar'; panel.className = 'ef-date-panel'; panel.setAttribute('popover', 'manual'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Choose ' + label.toLowerCase());
    panel.innerHTML = '<header class="ef-date-header"><h3 id="' + id + '-month" aria-live="polite" aria-atomic="true"></h3><div class="ef-date-navigation"><button type="button" data-date-prev aria-label="Previous month">' + chevron(false) + '</button><button type="button" data-date-next aria-label="Next month">' + chevron(true) + '</button></div></header><div class="ef-date-body"><div class="ef-date-weekdays" aria-hidden="true"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div><div class="ef-date-grid" role="grid" aria-labelledby="' + id + '-month"></div></div><footer class="ef-date-footer"><button type="button" data-date-clear>Clear</button><span>DD/MM/YYYY</span><button type="button" data-date-today>Today</button></footer><p class="ef-date-sr-only" id="' + id + '-help">Arrow keys move by day or week. Home and End move to the ends of the week. Page Up and Page Down change month; hold Shift to change year. Enter selects. Escape closes.</p>';
    panel.setAttribute('aria-describedby', id + '-help');
    const probe = document.createElement('input'); probe.type = 'date';
    const control = { source, editor, frame, hint, button, panel, probe, body: panel.querySelector('.ef-date-body'), grid: panel.querySelector('.ef-date-grid'), title: panel.querySelector('h3'), previous: panel.querySelector('[data-date-prev]'), next: panel.querySelector('[data-date-next]'), todayButton: panel.querySelector('[data-date-today]'), clearButton: panel.querySelector('[data-date-clear]'), manualError: '', externalError: source.validity.customError ? source.validationMessage : '', attempted: false, setting: false, dispatching: false, modal: null };
    registry.set(source, control); controls.add(control);
    source.before(frame); frame.append(source, editor, button, hint);
    source.classList.add('ef-date-native'); source.dataset.dateNative = 'true'; source.tabIndex = -1; source.setAttribute('aria-hidden', 'true');
    descriptors.forEach(([key, descriptor]) => {
      Object.defineProperty(source, key, { configurable: true, enumerable: descriptor.enumerable, get() { return descriptor.get.call(this); }, set(value) {
        descriptor.set.call(this, value);
        if (!control.setting) { control.manualError = ''; nativeSetValidity.call(this, control.externalError); sync(control); }
      } });
    });
    source.setCustomValidity = function (message) {
      control.externalError = String(message);
      nativeSetValidity.call(this, control.manualError || control.externalError);
      validity(control);
    };
    source.addEventListener('focus', () => editor.focus({ preventScroll: true }));
    source.addEventListener('click', event => event.preventDefault());
    source.addEventListener('invalid', event => { event.preventDefault(); control.attempted = true; validity(control); editor.focus({ preventScroll: true }); editor.reportValidity(); });
    source.addEventListener('input', () => { if (!control.dispatching) sync(control); });
    source.addEventListener('change', () => { if (!control.dispatching) sync(control); });
    editor.addEventListener('input', event => { event.stopPropagation(); edit(control, false); });
    editor.addEventListener('change', event => { event.stopPropagation(); edit(control, true); });
    editor.addEventListener('invalid', () => { control.attempted = true; validity(control); });
    editor.addEventListener('keydown', event => { if (event.key === 'ArrowDown' && !event.ctrlKey && !event.metaKey) { event.preventDefault(); open(control, editor); } });
    button.addEventListener('click', () => open(control));
    panel.addEventListener('click', event => {
      if (active !== control) return;
      const dateButton = event.target.closest('[data-date]');
      if (dateButton && !dateButton.disabled) { write(control, dateButton.dataset.date); close(control, true); return; }
      if (event.target.closest('[data-date-prev]')) { control.month = shiftMonth(control.month, -1); control.cursor = iso(control.month); render(control); animateMonth(control, -1); }
      if (event.target.closest('[data-date-next]')) { control.month = shiftMonth(control.month, 1); control.cursor = iso(control.month); render(control); animateMonth(control, 1); }
      if (event.target.closest('[data-date-today]')) { write(control, today()); close(control, true); }
      if (event.target.closest('[data-date-clear]')) { write(control, ''); close(control, true); }
    });
    panel.addEventListener('keydown', event => {
      if (active !== control) return;
      if (event.key === 'Tab') {
        const stops = [...panel.querySelectorAll('button:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter(node => node.tabIndex >= 0);
        const boundary = event.shiftKey ? stops[0] : stops[stops.length - 1];
        if (event.target === boundary) {
          close(control);
          (event.shiftKey ? editor : button).focus({ preventScroll: true });
          // The native Tab action now continues from the original form field,
          // rather than from a popover appended at the end of the document.
        }
        return;
      }
      if (!event.target.matches('.ef-date-day')) return;
      const current = parseISO(event.target.dataset.date); let target = null;
      if (event.key === 'ArrowLeft') target = new Date(current.getTime() - dayMS);
      if (event.key === 'ArrowRight') target = new Date(current.getTime() + dayMS);
      if (event.key === 'ArrowUp') target = new Date(current.getTime() - 7 * dayMS);
      if (event.key === 'ArrowDown') target = new Date(current.getTime() + 7 * dayMS);
      if (event.key === 'Home') target = new Date(current.getTime() - (current.getUTCDay() + 6) % 7 * dayMS);
      if (event.key === 'End') target = new Date(current.getTime() + (6 - (current.getUTCDay() + 6) % 7) * dayMS);
      if (event.key === 'PageUp') target = shiftMonth(current, event.shiftKey ? -12 : -1);
      if (event.key === 'PageDown') target = shiftMonth(current, event.shiftKey ? 12 : 1);
      if (target) { event.preventDefault(); move(control, target); }
    });
    sync(control);
  }
  function refresh(scope = document) {
    if (scope.matches?.('input[type="date"]')) enhance(scope);
    scope.querySelectorAll?.('input[type="date"]').forEach(enhance);
    for (const control of controls) {
      if (!control.source.isConnected) {
        close(control); cancelTransition(control); control.stopBoundaryWatch?.(); control.panel.remove(); controls.delete(control);
      }
    }
  }

  document.addEventListener('erp:popup-open', event => { if (active && event.detail?.owner !== active.panel) close(); });
  document.addEventListener('pointerdown', event => { if (active && !active.panel.contains(event.target) && !active.button.contains(event.target)) close(); }, true);
  document.addEventListener('focusin', event => { if (active && !active.panel.contains(event.target) && !active.button.contains(event.target)) close(); }, true);
  document.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(active, true); return; }
    const editing = event.target.matches?.('input,textarea,[contenteditable="true"]');
    if (!editing && !active.panel.contains(event.target) && !active.button.contains(event.target) && ['PageUp','PageDown','Home','End','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key)) close();
  }, true);
  // Explicit scroll gestures dismiss outside. Geometry-only events can be
  // caused by showing/hiding the mobile keyboard, so they only refit.
  for (const type of ['wheel', 'touchmove']) document.addEventListener(type, event => { if (active && !active.panel.contains(event.target)) close(); }, { capture: true, passive: true });
  document.addEventListener('scroll', event => {
    if (!active || active.panel.contains(event.target)) return;
    if (active.panel.contains(document.activeElement) || document.activeElement === active.button) schedulePosition();
    else close();
  }, { capture: true, passive: true });
  window.addEventListener('resize', schedulePosition);
  window.visualViewport?.addEventListener('resize', schedulePosition);
  window.visualViewport?.addEventListener('scroll', schedulePosition);
  window.addEventListener('hashchange', () => close());
  window.addEventListener('blur', () => close());
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  document.addEventListener('close', event => { if (active && event.target.contains?.(active.source)) close(); }, true);
  document.addEventListener('reset', event => queueMicrotask(() => {
    controls.forEach(control => { if (control.source.form !== event.target) return; control.manualError = ''; control.externalError = ''; control.attempted = false; nativeSetValidity.call(control.source, ''); sync(control); });
    close();
  }), true);
  const observer = new MutationObserver(records => {
    let added = false;
    for (const record of records) {
      if (record.type === 'childList' && (record.addedNodes.length || record.removedNodes.length)) added = true;
      if (record.type === 'attributes' && registry.has(record.target)) sync(registry.get(record.target), document.activeElement === registry.get(record.target).editor);
    }
    if (active && (!active.source.isConnected || active.source.closest('[hidden]') || (active.modal && !active.modal.open))) close();
    if (added && !scanQueued) { scanQueued = true; queueMicrotask(() => { scanQueued = false; refresh(); }); }
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['min', 'max', 'step', 'disabled', 'readonly', 'required', 'value', 'open', 'hidden', 'aria-label', 'aria-labelledby', 'aria-describedby'] });
  window.DateControls = Object.freeze({ refresh, close: () => close(), sync: source => { const control = registry.get(source); if (control) sync(control); } });
  refresh();
})();
