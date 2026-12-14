/* Searchable selection. Native selects remain the form/value source; the
 * shared popup owns search, option navigation and outside-interaction rules.
 * Single-select faces retain the source element's responsive layout and text,
 * so programmatic .value updates cannot leave a stale visual mirror.
 */
(function () {
  'use strict';
  if (document.documentElement.dataset.stVersion !== 'revised') return;
  if (!HTMLElement.prototype.showPopover || !window.PopupBoundary) return;
  const widgets = new WeakMap(), live = new Set();
  let serial = 0, active = null, closing = null, queued = false;
  const create = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  };
  const reduced = () => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const normalized = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
  const panel = create('div', 'ef-select-popup');
  panel.id = 'ef-select-popup'; panel.popover = 'manual'; panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  const searchRow = create('div', 'ef-select-search-row');
  const searchLabel = create('label', 'sr-only', 'Search options');
  const search = create('input', 'ef-select-search');
  search.id = 'ef-select-search'; search.type = 'search'; search.autocomplete = 'off'; search.spellcheck = false;
  search.placeholder = 'Search options…'; searchLabel.htmlFor = search.id;
  search.setAttribute('aria-autocomplete', 'list'); search.setAttribute('aria-controls', 'ef-select-options');
  const clearSearch = create('button', 'ef-select-clear-search', '×');
  clearSearch.type = 'button'; clearSearch.setAttribute('aria-label', 'Clear search'); clearSearch.tabIndex = -1;
  const list = create('div', 'ef-select-options');
  list.id = 'ef-select-options'; list.setAttribute('role', 'listbox'); list.tabIndex = 0;
  const empty = create('p', 'ef-select-no-results', 'No matching options'); empty.hidden = true;
  const selectedTray = create('div', 'ef-select-selected-tray'); selectedTray.setAttribute('role','group'); selectedTray.setAttribute('aria-label','Selected options');
  const selectedRegion = create('div', 'ef-select-scroll-region ef-select-selected-region'); selectedRegion.hidden = true;
  const optionRegion = create('div', 'ef-select-scroll-region ef-select-option-region');
  selectedRegion.append(selectedTray); optionRegion.append(list, empty);
  const footer = create('div', 'ef-select-footer');
  const status = create('span', 'ef-select-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const clear = create('button', 'ef-select-action', 'Clear'); clear.type = 'button'; clear.setAttribute('aria-label', 'Clear selected options');
  const done = create('button', 'ef-select-action', 'Done'); done.type = 'button';
  searchRow.append(searchLabel, search, clearSearch); footer.append(status, clear, done); panel.append(searchRow, selectedRegion, optionRegion, footer);
  document.body.append(panel);

  // Keep native scrolling/keyboard behavior. Multiple visible scroll regions
  // retain an idle full-height line in each reserved gutter. A one-region menu
  // has neither an idle rail nor a gutter; native auto overflow allocates
  // both only when that region can scroll. The popup keeps its outer width.
  [selectedRegion, optionRegion].forEach(region => {
    const fullThumb = create('span', 'ef-select-full-thumb');
    fullThumb.setAttribute('aria-hidden', 'true'); region.append(fullThumb);
  });
  function syncScrollbars() {
    const compact=panel.dataset.compact==='true';
    const sections=compact?1:[selectedRegion,optionRegion].filter(region=>!region.hidden).length;
    const idle=sections>1?'line':'hidden';
    panel.dataset.scrollSections=String(sections);
    panel.dataset.scrollbarIdle='hidden';
    panel.dataset.scrollable=String(compact&&panel.scrollHeight>panel.clientHeight+1);
    [[selectedRegion, selectedTray], [optionRegion, list]].forEach(([region, scroller]) => {
      const scrollable=scroller.scrollHeight>scroller.clientHeight+1;
      region.classList.toggle('is-scrollable',scrollable);
      region.dataset.scrollbarIdle=idle;
      scroller.dataset.scrollbarIdle=idle;
      scroller.dataset.scrollable=String(scrollable);
    });
  }

  function fieldName(select) {
    if (select.getAttribute('aria-label')) return select.getAttribute('aria-label');
    const ids = select.getAttribute('aria-labelledby');
    if (ids) return ids.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
    const labels = [...(select.labels || [])];
    const names = labels.map(label => {
      const copy = label.cloneNode(true);
      copy.querySelectorAll('select,.ef-select,.ef-date-field,.ef-select-error').forEach(node => node.remove());
      return copy.textContent.replace(/\s+/g, ' ').trim();
    }).filter(Boolean);
    return names.join(' ') || select.name || 'Selection';
  }
  function selected(select) { return [...select.selectedOptions].filter(option => option.value !== '' && option.value !== 'all'); }
  function refresh(widget) {
    if (!widget.select.isConnected) { live.delete(widget); if (active?.widget === widget) close(); return; }
    const { select, trigger, error } = widget;
    const name = fieldName(select), values = selected(select);
    const summary = select.multiple ? (values.length ? values.map(option => option.label).join(', ') : (select.dataset.emptyLabel || 'All options')) : (select.selectedOptions[0]?.label || 'Choose an option');
    trigger.disabled = select.disabled;
    if (select.disabled && active?.widget === widget) close();
    trigger.setAttribute('aria-label', name + ': ' + summary);
    trigger.title = summary;
    trigger.setAttribute('aria-required', String(select.required));
    if (select.getAttribute('aria-describedby')) trigger.setAttribute('aria-describedby', select.getAttribute('aria-describedby'));
    if (select.validity.valid) { error.hidden = true; trigger.removeAttribute('aria-invalid'); }
    if (!select.multiple) return;
    trigger.textContent = select.dataset.selectionDisplay === 'names' ? summary :
      values.length === 0 ? (select.dataset.emptyLabel || 'All options') : values.length === 1 ? values[0].label : values.length + ' ' + (select.dataset.selectionNoun || 'items') + ' selected';
  }
  function emit(widget) {
    widget.select.dispatchEvent(new Event('input', { bubbles: true }));
    widget.select.dispatchEvent(new Event('change', { bubbles: true }));
    refresh(widget);
  }
  function enhance(select) {
    if (widgets.has(select) || select.closest('#ef-select-popup') || select.dataset.searchable === 'false') return;
    const wasFocused = document.activeElement === select;
    const wrapper = create('span', 'ef-select' + (select.multiple ? ' is-multiple is-summary' : ''));
    wrapper.dataset.focusSurface = '';
    const trigger = create('button', 'ef-select-trigger'); trigger.type = 'button'; trigger.id = (select.id || 'ef-select-' + (++serial)) + '-trigger';
    trigger.setAttribute('aria-haspopup', 'dialog'); trigger.setAttribute('aria-expanded', 'false'); trigger.setAttribute('aria-controls', panel.id);
    const error = create('span', 'ef-select-error'); error.hidden = true; error.id = trigger.id + '-error'; error.setAttribute('role', 'alert');
    const widget = { select, wrapper, trigger, error };
    widgets.set(select, widget); live.add(widget);
    select.before(wrapper); wrapper.append(select);
    select.classList.add('ef-select-source'); select.tabIndex = -1; select.setAttribute('aria-hidden', 'true');
    if (!select.multiple) trigger.append(create('span', 'sr-only', 'Choose an option'));
    wrapper.append(trigger); wrapper.after(error);
    trigger.addEventListener('click', event => { event.preventDefault(); active?.widget === widget ? close({ restore: true }) : open(widget); });
    trigger.addEventListener('focus', () => refresh(widget));
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); open(widget); if (event.key === 'ArrowUp') move(-1, true); }
      else if (isSearchKey(event)) { event.preventDefault(); open(widget, event.key); }
    });
    select.addEventListener('focus', () => trigger.focus({ preventScroll: true }));
    select.addEventListener('pointerdown', event => event.preventDefault());
    select.addEventListener('click', event => { event.preventDefault(); open(widget); });
    select.addEventListener('change', () => refresh(widget));
    select.addEventListener('invalid', event => {
      event.preventDefault(); refresh(widget); error.textContent = select.validationMessage;
      error.hidden = false; trigger.setAttribute('aria-invalid', 'true'); trigger.setAttribute('aria-describedby', error.id);
      if (!document.querySelector('.ef-select-trigger[aria-invalid="true"]:focus')) trigger.focus({ preventScroll: true });
      window.ControlFocus?.schedule();
    });
    [...(select.labels || [])].forEach(label => label.addEventListener('click', event => {
      if (event.target.closest('button,input,textarea,select,a,.ef-select-chip')) return;
      event.preventDefault(); if (!select.disabled) { trigger.focus({ preventScroll: true }); open(widget); }
    }));
    refresh(widget); if (wasFocused) trigger.focus({ preventScroll: true });
  }
  function enhanceAll(scope = document) {
    if (scope instanceof HTMLSelectElement) enhance(scope);
    scope.querySelectorAll?.('select').forEach(enhance);
  }
  function finishClose(record) {
    if (closing !== record) return;
    closing = null;
    record.state.stopBoundaryWatch?.();
    record.animation?.cancel();
    if (panel.matches(':popover-open')) panel.hidePopover();
    panel.hidden = true; panel.inert = false; panel.removeAttribute('aria-hidden');
    delete panel.dataset.closing;
  }
  function close(options = {}) {
    if (!active) return;
    const state = active, widget = state.widget; active = null;
    const visual = getComputedStyle(panel), from = { opacity: visual.opacity, transform: visual.transform };
    panel.getAnimations().forEach(animation => animation.cancel());
    search.removeAttribute('aria-activedescendant'); list.removeAttribute('aria-activedescendant'); search.setAttribute('aria-expanded', 'false');
    widget.trigger.setAttribute('aria-expanded', 'false');
    // Release focus before removing the top-layer surface, so a completed
    // animation cannot restore focus (and scroll) after an outside action.
    if (options.restore && widget.trigger.isConnected && !widget.trigger.disabled && !widget.trigger.closest('[hidden]')) widget.trigger.focus({ preventScroll: true });
    else if (panel.contains(document.activeElement)) document.activeElement.blur();
    panel.inert = true; panel.setAttribute('aria-hidden', 'true'); panel.dataset.closing = 'true';
    const record = { state }; closing = record;
    if (!panel.matches(':popover-open') || !panel.animate) { finishClose(record); return; }
    record.animation = panel.animate([from, { opacity: 0, transform: reduced() ? 'none' : 'translateY(' + (panel.dataset.direction === 'above' ? '-3' : '3') + 'px)' }], { duration: reduced() ? 80 : 140, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    record.animation.finished.then(() => finishClose(record), () => {});
  }
  function contentHeight(element) {
    const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
    const bottom = [...element.children].reduce((max, child) => Math.max(max, child.getBoundingClientRect().bottom - rect.top + element.scrollTop), parseFloat(style.paddingTop) || 0);
    return Math.ceil(bottom + (parseFloat(style.paddingBottom) || 0));
  }
  function fit(state = active) {
    if (!state || (state !== active && state !== closing?.state)) return;
    const rect = state.widget.wrapper.getBoundingClientRect();
    const bounds = window.PopupBoundary.measure(state.widget.wrapper);
    // A fully collapsed owner cannot host an interactive popup. Release it
    // immediately rather than drawing a two-pixel border outside a zero box.
    if (bounds.width < 2 || bounds.height < 2) {
      if (state === active) close({ restore: true });
      if (closing?.state === state) finishClose(closing);
      return;
    }
    const previousScroll = panel.scrollTop;
    panel.dataset.compact = 'false';
    panel.dataset.popupOwner = bounds.kind;
    const popupWidth = Math.min(Math.max(rect.width, 290), bounds.width);
    panel.style.width = popupWidth + 'px';
    // Width is applied before measuring: wrapped chip/option labels and group
    // headings determine their true height; option-count estimates do not.
    const header = searchRow.getBoundingClientRect().height + footer.getBoundingClientRect().height + 2;
    const trayStyle = getComputedStyle(selectedRegion);
    const trayNatural = selectedRegion.hidden ? 0 : contentHeight(selectedTray) + (parseFloat(trayStyle.borderBlockStartWidth) || 0) + (parseFloat(trayStyle.borderBlockEndWidth) || 0);
    const optionsNatural = state.options.length ? contentHeight(list) : 64;
    const natural = header + trayNatural + optionsNatural;
    const required = header + Math.min(optionsNatural, 88) + Math.min(trayNatural, 44);
    const placement = window.PopupBoundary.place(bounds, rect, popupWidth, natural, required);
    const popupHeight = placement.height, body = Math.max(0, popupHeight - header);
    const trayHeight = trayNatural + optionsNatural <= body ? trayNatural : Math.min(trayNatural, Math.max(0, body - Math.min(optionsNatural, Math.max(44, body * .62))));
    panel.style.setProperty('--ef-tray-height', trayHeight + 'px');
    panel.style.height = popupHeight + 'px';
    panel.style.left = placement.left + 'px';
    panel.style.top = placement.top + 'px';
    panel.dataset.direction = placement.direction;
    // Below one useful option row, fixed search/footer tracks would overflow
    // the grid. The entire popup becomes one scrollable surface instead.
    panel.dataset.compact = String(popupHeight < header + Math.min(optionsNatural, 44));
    panel.scrollTop = previousScroll;
    syncScrollbars();
  }
  function open(widget, query = '') {
    if (widget.select.disabled || !widget.select.isConnected) return;
    close(); if (closing) finishClose(closing); refresh(widget);
    document.dispatchEvent(new CustomEvent('erp:popup-open', { detail: { owner: panel } }));
    const host = widget.select.closest('dialog[open]') || document.body;
    host.append(panel); panel.hidden = false; panel.inert = false; panel.removeAttribute('aria-hidden');
    active = { widget, options: [], index: -1 };
    // The recorded SortNode menu keeps pale rows and a dark selected row in
    // either shell theme. Form and multi-select pickers remain separate ERP
    // controls; they do not inherit a game filter or sort family by accident.
    panel.dataset.sourceFamily = !widget.select.multiple && /(?:^|-)sort$/.test(widget.select.id) ? 'sort' : 'selection';
    const name = fieldName(widget.select);
    panel.setAttribute('aria-label', 'Choose ' + name);
    searchLabel.textContent = 'Search ' + name; search.value = query;
    search.setAttribute('role', 'combobox');
    search.setAttribute('aria-expanded', 'true'); list.setAttribute('aria-label', name);
    list.setAttribute('aria-multiselectable', String(widget.select.multiple));
    // Native single selection has no count/footer row. Multi-select keeps
    // its business actions and selected count, without an option inventory.
    footer.hidden = !widget.select.multiple;
    clear.hidden = done.hidden = !widget.select.multiple;
    selectedRegion.hidden = !widget.select.multiple;
    panel.classList.toggle('has-selected-tray', !selectedRegion.hidden);
    widget.trigger.setAttribute('aria-expanded', 'true');
    if (panel.showPopover) panel.showPopover();
    renderOptions();
    if (!active) return;
    const state = active;
    state.stopBoundaryWatch = window.PopupBoundary.watch(widget.wrapper, () => fit(state));
    // Opening a picker is not a request to type. A non-editable focus target
    // enables keyboard option navigation without summoning a touch keyboard.
    // Search receives focus only after an explicit typing/search interaction.
    (query ? search : list).focus({ preventScroll: true });
    panel.animate?.(reduced() ? [{opacity:0},{opacity:1}] : [{opacity:0,transform:'translateY('+(panel.dataset.direction==='below'?'4':'-4')+'px)'},{opacity:1,transform:'none'}], {duration:reduced()?100:180,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  function renderOptions() {
    if (!active) return;
    const { select } = active.widget, query = normalized(search.value).trim();
    const previous = active.options[active.index]?.option;
    const all = [...select.options].filter(option => !option.hidden && !(select.multiple && (option.value === '' || option.value === 'all')));
    const matches = all.filter(option => !query || normalized(option.label).includes(query));
    list.replaceChildren(); active.options = []; active.index = -1;
    let group = null;
    matches.forEach(option => {
      const parent = option.closest('optgroup');
      if (parent && parent !== group) { group = parent; const heading = create('div','ef-select-group',parent.label); heading.setAttribute('role','presentation'); list.append(heading); }
      const row = create('div', 'ef-select-option'); row.id = 'ef-select-option-' + option.index; row.dataset.index = String(active.options.length);
      row.setAttribute('role', 'option'); row.setAttribute('aria-selected', String(option.selected));
      const disabled = option.disabled || parent?.disabled;
      if (disabled) row.setAttribute('aria-disabled', 'true');
      row.append(create('span', 'ef-select-option-label', option.label));
      const mark = create('span', 'ef-select-option-mark', option.selected ? '✓' : ''); mark.setAttribute('aria-hidden', 'true'); row.append(mark);
      active.options.push({option,row,disabled}); list.append(row);
    });
    empty.hidden = matches.length > 0; clearSearch.hidden = !search.value;
    status.textContent = select.multiple ? selected(select).length + ' selected' : '';
    footer.hidden = !select.multiple;
    clear.disabled = !selected(select).some(option=>!option.disabled && !option.closest('optgroup')?.disabled);
    if(!selectedRegion.hidden) {
      selectedTray.replaceChildren();
      if(!selected(select).length) selectedTray.append(create('span','ef-select-placeholder',select.dataset.emptyLabel || 'No filter applied'));
      selected(select).forEach(option => {
        const chip=create('span','ef-select-chip'); chip.append(create('span','',option.label));
        const remove=create('button','ef-select-chip-remove','×'); remove.type='button'; remove.setAttribute('aria-label','Remove '+option.label);
        remove.disabled=option.disabled || !!option.closest('optgroup')?.disabled;
        remove.addEventListener('click',()=>{
          if (!active) return;
          const widget = active.widget, index = [...selectedTray.querySelectorAll('button:not(:disabled)')].indexOf(remove);
          const wasFocused = document.activeElement === remove;
          option.selected = false; emit(widget);
          if (active?.widget !== widget) return;
          renderOptions();
          if (wasFocused || !panel.contains(document.activeElement)) {
            const remaining = [...selectedTray.querySelectorAll('button:not(:disabled)')];
            (remaining[Math.min(Math.max(index, 0), remaining.length - 1)] || list).focus({preventScroll:true});
          }
        });
        chip.append(remove);selectedTray.append(chip);
      });
    }
    let index = active.options.findIndex(item => !item.disabled && item.option === previous);
    if (index < 0) index = active.options.findIndex(item => !item.disabled && item.option.selected);
    if (index < 0) index = active.options.findIndex(item => !item.disabled);
    setActive(index, false);
    fit();
  }
  function setActive(index, scroll = true) {
    if (!active) return;
    active.options.forEach((item,i) => item.row.classList.toggle('is-active', i === index));
    active.index = index;
    const item = active.options[index];
    if (!item) { search.removeAttribute('aria-activedescendant'); list.removeAttribute('aria-activedescendant'); return; }
    search.setAttribute('aria-activedescendant', item.row.id); list.setAttribute('aria-activedescendant', item.row.id);
    if (scroll) {
      window.PopupBoundary.reveal(panel.dataset.compact === 'true' ? panel : list, item.row);
    }
  }
  function move(delta, end = false) {
    if (!active) return;
    let index = end ? (delta > 0 ? 0 : active.options.length - 1) : active.index + delta;
    while (index >= 0 && index < active.options.length && active.options[index].disabled) index += delta;
    if (index >= 0 && index < active.options.length) setActive(index);
  }
  function choose(index) {
    if (!active || !active.options[index] || active.options[index].disabled) return;
    const widget = active.widget, option = active.options[index].option;
    if (widget.select.multiple) {
      option.selected = !option.selected; emit(widget);
      if (active?.widget === widget) { renderOptions(); setActive(index); }
    } else { widget.select.value = option.value; emit(widget); close({restore:true}); }
  }
  function isSearchKey(event) {
    return event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing;
  }
  search.addEventListener('input', renderOptions);
  search.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1); }
    else if ((event.key === 'Home' || event.key === 'End') && event.ctrlKey) { event.preventDefault(); move(event.key === 'Home' ? 1 : -1, true); }
    else if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); choose(active?.index); }
  });
  list.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1); }
    else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); move(event.key === 'Home' ? 1 : -1, true); }
    else if ((event.key === 'Enter' || event.key === ' ') && !event.isComposing) { event.preventDefault(); choose(active.index); }
    else if (isSearchKey(event)) {
      event.preventDefault(); search.value += event.key; renderOptions(); search.focus({preventScroll:true});
      search.setSelectionRange(search.value.length, search.value.length);
    }
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || !active) return;
    if ((event.shiftKey && event.target === search) || (!event.shiftKey && event.target === (active.widget.select.multiple ? done : list))) close({restore:true});
  });
  list.addEventListener('pointerdown', event => { if (event.target.closest('.ef-select-option')) event.preventDefault(); });
  list.addEventListener('pointermove', event => { const row = event.target.closest('.ef-select-option'); if (row && row.getAttribute('aria-disabled') !== 'true') setActive(Number(row.dataset.index),false); });
  list.addEventListener('click', event => { const row = event.target.closest('.ef-select-option'); if (row) choose(Number(row.dataset.index)); });
  clearSearch.addEventListener('pointerdown', event => { if (document.activeElement === search) event.preventDefault(); });
  clearSearch.addEventListener('click', () => {
    const wasSearching = document.activeElement === search;
    search.value = ''; renderOptions();
    if (active && !wasSearching) list.focus({preventScroll:true});
  });
  clear.addEventListener('click', () => {
    if (!active) return;
    const widget = active.widget;
    [...widget.select.options].forEach(option => {if(!option.disabled && !option.closest('optgroup')?.disabled) option.selected = false;});
    emit(widget);
    if (active?.widget === widget) { renderOptions(); if (document.activeElement !== search) list.focus({preventScroll:true}); }
  });
  done.addEventListener('click', () => close({restore:true}));
  document.addEventListener('keydown', event => {
    if (active && event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close({restore:true}); }
  },true);
  document.addEventListener('pointerdown', event => {
    if (active && !panel.contains(event.target) && !active.widget.trigger.contains(event.target)) close();
  },true);
  document.addEventListener('focusin', event => {
    if (active && !panel.contains(event.target) && event.target !== active.widget.trigger) close();
  },true);
  ['wheel','touchmove'].forEach(type => document.addEventListener(type, event => {
    if (active && !panel.contains(event.target)) close();
  },{capture:true,passive:true}));
  document.addEventListener('scroll', event => {
    if (!active || panel.contains(event.target)) return;
    // A keyboard can reveal its focused input by scrolling the page. It is
    // geometry, not an outside gesture. Outside pointer/wheel/touch/focus
    // handlers above still dismiss immediately through the shared exit path.
    if (panel.contains(document.activeElement)) fit(); else close();
  },{capture:true,passive:true});
  document.addEventListener('keydown', event => {
    if (active && event.target !== active.widget.trigger && !panel.contains(event.target) && !event.target.closest?.('input,textarea,[contenteditable="true"]') && ['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)) close();
  },true);
  document.addEventListener('erp:popup-open', event => { if (event.detail?.owner !== panel) close(); });
  document.addEventListener('close', event => { if (active && event.target.contains(active.widget.select)) close(); },true);
  document.addEventListener('reset', () => requestAnimationFrame(refreshAll),true);
  window.addEventListener('terminal:route', () => { close(); refreshAll(); });
  window.addEventListener('suite:change', () => requestAnimationFrame(refreshAll));
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  window.addEventListener('blur', () => close());
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  function refreshAll() { enhanceAll(); live.forEach(refresh); }
  const observer = new MutationObserver(records => {
    let dirty = false;
    records.forEach(record => {
      if (panel.contains(record.target)) return;
      if (record.type === 'childList') {
        record.addedNodes.forEach(node => { if (node.nodeType === 1 && !node.classList.contains('ef-select')) enhanceAll(node); });
        if (record.target.closest?.('select')) dirty = true;
      } else if (record.target instanceof HTMLSelectElement || record.target instanceof HTMLOptionElement || record.target instanceof HTMLOptGroupElement) dirty = true;
    });
    if (active && (!active.widget.select.isConnected || active.widget.select.closest('[hidden]'))) close();
    if (dirty && !queued) { queued = true; queueMicrotask(() => { queued = false; live.forEach(refresh); if (active) renderOptions(); }); }
  });
  enhanceAll();
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','required','selected','label','value','aria-label','aria-labelledby','hidden']});
  window.SearchSelect = Object.freeze({ enhance:enhanceAll, refresh:refreshAll, close });
})();
