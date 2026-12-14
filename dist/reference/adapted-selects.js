import {PopupBoundary} from './adapted-popup-boundary.js';
import {mountReservedScrollbar} from './reserved-scrollbar.js';
import {dropdownStyleFor} from './dropdown-context.js';
import {SORT_MENU_SOURCE, placeSortMenu, nativeSelectorWidth} from './sort-menu-geometry.js';
import {DEFAULT_SEARCH_THRESHOLD,dropdownSearchPolicy,visibleDropdownOptions,searchPresentation,nextInitialMatch} from './dropdown-search-policy.js';
/* Searchable selection. Native selects remain the form/value source; the
 * shared popup owns search, option navigation and outside-interaction rules.
 * Single-select faces retain the source element's responsive layout and text,
 * so programmatic .value updates cannot leave a stale visual mirror.
 */
export function installAdaptedSelects({searchMode='auto',searchThreshold=DEFAULT_SEARCH_THRESHOLD}={}) {
  const lifetime=new AbortController();
  let disposed=false;
  const pendingFrames=new Set();
  const scheduleRefresh=()=>{if(disposed)return;const frame=requestAnimationFrame(()=>{pendingFrames.delete(frame);if(!disposed)refreshAll();});pendingFrames.add(frame);};
  const listen=(node,type,handler,options={})=>node?.addEventListener(type,handler,{...(typeof options==='boolean'?{capture:options}:options),signal:lifetime.signal});
  if (!HTMLElement.prototype.showPopover) return {refresh(){},close(){},configure(){},searchPolicy:select=>dropdownSearchPolicy(select,{mode:searchMode,threshold:searchThreshold}),dispose(){}};
  const widgets = new WeakMap(), live = new Set();
  const textMeasure=document.createElement('canvas').getContext('2d');
  let serial = 0, active = null, closing = null, queued = false;
  const create = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  };
  const reduced = () => document.documentElement.dataset.motion ? document.documentElement.dataset.motion === 'reduced' : matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  // Native menus and their live capsule share one top-layer owner. The select
  // and wrapper stay in their original form/layout so labels, submission,
  // contextual styling and popup boundaries continue to use the true owner.
  const nativeOwner = create('div', 'ef-select-native-owner');
  nativeOwner.popover = 'manual'; nativeOwner.hidden = true;
  const nativeMenu = create('div', 'ef-select-native-menu');
  const nativeBackground = create('i', 'ef-select-native-menu-background ef-sort-menu-background');
  nativeBackground.setAttribute('aria-hidden', 'true');
  const nativeFace = create('span', 'ef-select ef-select-floating-face');
  nativeFace.dataset.dropdown = 'native';
  nativeMenu.append(nativeBackground); nativeOwner.append(nativeMenu, nativeFace);
  document.body.append(nativeOwner);
  function returnNativeFace(state) {
    if (!state.nativeMode) return;
    const focused = document.activeElement === state.widget.trigger;
    state.widget.wrapper.append(state.widget.trigger);
    if (focused && state.widget.wrapper.isConnected) state.widget.trigger.focus({preventScroll:true});
    // Restore the single reusable panel to its approved top-layer role. Never
    // leave it inside a replaced or closed dialog's detached subtree.
    document.body.append(panel); panel.popover = 'manual';
  }


  const scrollbars=[mountReservedScrollbar(selectedTray,{host:selectedRegion,signal:lifetime.signal,idle:'hidden'}),mountReservedScrollbar(list,{host:optionRegion,signal:lifetime.signal,idle:'hidden'})];
  // A short sheet uses one outer scroll owner instead of its inner regions.
  // That single owner's scrollbar and gutter exist only when its sheet
  // actually scrolls, just as for a one-section menu.
  const compactScrollbar=mountReservedScrollbar(panel,{host:panel,signal:lifetime.signal,idle:'hidden'});
  function syncScrollbars() {
    const compact=panel.dataset.compact==='true';
    const sections=compact?1:[selectedRegion,optionRegion].filter(region=>!region.hidden).length;
    const idle=sections>1?'line':'hidden';
    panel.dataset.scrollSections=String(sections);
    scrollbars.forEach(scrollbar=>{scrollbar.setIdle(idle);scrollbar.refresh();});
    compactScrollbar.refresh();
  }
  const dropdownMode=select=>dropdownStyleFor(select,select.closest('.adapted-stage,.a-dialog,.a-source-confirmation')&&!select.closest('#preview-settings-host')?document.documentElement.dataset.dropdown:'context');
  function policyFor(widget) {
    return dropdownSearchPolicy(widget.select,{mode:searchMode,threshold:searchThreshold},widget.searchOptions);
  }
  function configure(select,options={}) {
    enhance(select);const widget=widgets.get(select);if(!widget)return null;
    widget.searchOptions={...widget.searchOptions};
    for(const key of ['searchMode','searchThreshold'])if(Object.hasOwn(options,key)){
      if(options[key]==null)delete widget.searchOptions[key];else widget.searchOptions[key]=options[key];
    }
    refresh(widget);if(active?.widget===widget)renderOptions();
    return policyFor(widget);
  }
  function syncSearchPolicy(state) {
    const policy=policyFor(state.widget),focused=searchRow.contains(document.activeElement)?'search':'other';
    const presentation=searchPresentation(policy,{query:search.value,focus:focused});
    state.searchPolicy=policy;state.searchable=presentation.searchable;
    // Transfer focus while its former search field is still visible.
    if(presentation.focus==='list')list.focus({preventScroll:true});
    search.value=presentation.query;search.disabled=!state.searchable;searchRow.hidden=!state.searchable;
    search.setAttribute('aria-expanded',String(state.searchable));
    panel.dataset.searchable=String(state.searchable);panel.dataset.searchMode=policy.mode;
    panel.dataset.searchThreshold=String(policy.threshold);panel.dataset.optionCount=String(policy.count);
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
    if(disposed)return;
    if (!widget.select.isConnected) { live.delete(widget); if (active?.widget === widget) close(); return; }
    const { select, trigger, error, wrapper } = widget;
    wrapper.dataset.dropdown=dropdownMode(select);
    const searchPolicy=policyFor(widget);wrapper.dataset.searchable=String(searchPolicy.searchable);wrapper.dataset.searchMode=searchPolicy.mode;
    const name = fieldName(select), values = selected(select);
    const summary = select.multiple ? (values.length ? values.map(option => option.label).join(', ') : (select.dataset.emptyLabel || 'All options')) : (select.selectedOptions[0]?.label || 'Choose an option');
    trigger.disabled = select.disabled;
    if (select.disabled && active?.widget === widget) close();
    trigger.setAttribute('aria-label', name + ': ' + summary);
    trigger.title = summary;
    trigger.setAttribute('aria-required', String(select.required));
    if (select.getAttribute('aria-describedby')) trigger.setAttribute('aria-describedby', select.getAttribute('aria-describedby'));
    if (select.validity.valid) { error.hidden = true; trigger.removeAttribute('aria-invalid'); }
    widget.faceLabel.textContent = !select.multiple?summary:select.dataset.selectionDisplay === 'names' ? summary :
      values.length === 0 ? (select.dataset.emptyLabel || 'All options') : values.length === 1 ? values[0].label : values.length + ' ' + (select.dataset.selectionNoun || 'items') + ' selected';
    // Compact semantic selectors (units, etc.) can size their owning column
    // from the longest actual option plus the component-owned label/arrow
    // insets. The selected option must not make that column jump in width.
    const face=wrapper.dataset.dropdown==='native'||select.multiple?trigger:select;
    const style=getComputedStyle(face);
    const textWidth=(text,font)=>{if(!textMeasure)return widget.faceLabel.scrollWidth;textMeasure.font=font;return textMeasure.measureText(text).width;};
    const faceFont=style.font||`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const labels=visibleDropdownOptions(select).map(option=>option.label);
    const labelWidth=[summary,...labels].reduce((width,label)=>Math.max(width,textWidth(label,faceFont)),0);
    const insets=['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((width,key)=>width+(parseFloat(style[key])||0),0);
    let requiredWidth=Math.ceil(labelWidth+insets);
    if(wrapper.dataset.dropdown==='native'){
      const unit=parseFloat(style.fontSize)/SORT_MENU_SOURCE.captionFontSize;
      const optionFont=`${style.fontWeight} ${SORT_MENU_SOURCE.optionFontSize*unit}px ${style.fontFamily}`;
      const optionWidth=labels.reduce((width,label)=>Math.max(width,textWidth(label,optionFont)),0);
      const horizontalBox=element=>{const css=getComputedStyle(element);return ['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((width,key)=>width+(parseFloat(css[key])||0),0);};
      // Header/footer are ERP additions. Measure their actual text and existing
      // box insets rather than forcing every capsule to a generic290px width.
      const searchWidth=searchPolicy.searchable?textWidth(search.placeholder,optionFont)+horizontalBox(search)+horizontalBox(searchRow):0;
      const count=visibleDropdownOptions(select).length;
      const statusLabel=select.multiple?`${count} selected`:'';
      const statusStyle=getComputedStyle(status),footerStyle=getComputedStyle(footer);
      const statusWidth=textWidth(statusLabel,statusStyle.font||`${statusStyle.fontSize} ${style.fontFamily}`);
      const actionWidth=select.multiple?[clear,done].reduce((width,button)=>width+textWidth(button.textContent,optionFont)+horizontalBox(button),0)+2*(parseFloat(footerStyle.columnGap)||0):0;
      // The CSS rail token is not necessarily the platform's actual gutter
      // (for example forced colors or the non-WebKit fallback). Measure an
      // invisible native scroller before opening so no row or capsule shifts
      // when its real menu first acquires a reserved scrollbar gutter.
      const railWidth=widget.gutterProbe.offsetWidth>0
        ?Math.max(0,widget.gutterProbe.offsetWidth-widget.gutterProbe.clientWidth)
        :parseFloat(getComputedStyle(list).getPropertyValue('--rs-track'))||0;
      requiredWidth=nativeSelectorWidth({unit,captionWidth:labelWidth,captionInsets:insets,optionWidth,
        railWidth,
        searchWidth,footerWidth:select.multiple?statusWidth+actionWidth+horizontalBox(footer):0});
    }
    wrapper.style.setProperty('--ef-select-required-width',requiredWidth+'px');
  }
  function emit(widget) {
    widget.select.dispatchEvent(new Event('input', { bubbles: true }));
    widget.select.dispatchEvent(new Event('change', { bubbles: true }));
    refresh(widget);
  }
  function enhance(select) {
    if(disposed)return;
    if (widgets.has(select) || select.closest('#ef-select-popup') || select.dataset.searchable === 'false') return;
    const wasFocused = document.activeElement === select;
    const wrapper = create('span', 'ef-select' + (select.multiple ? ' is-multiple is-summary' : ''));
    wrapper.dataset.focusSurface = '';
    const trigger = create('button', 'ef-select-trigger'); trigger.type = 'button'; trigger.id = (select.id || 'ef-select-' + (++serial)) + '-trigger';
    trigger.setAttribute('aria-haspopup', 'dialog'); trigger.setAttribute('aria-expanded', 'false'); trigger.setAttribute('aria-controls', panel.id);
    const error = create('span', 'ef-select-error'); error.hidden = true; error.id = trigger.id + '-error'; error.setAttribute('role', 'alert');
    const faceLabel=create('span','ef-select-face-label');
    const shadow=create('span','ef-select-native-shadow');shadow.setAttribute('data-shadow-layer','');shadow.setAttribute('aria-hidden','true');
    const surface=create('span','ef-select-native-bg');surface.setAttribute('aria-hidden','true');
    const arrow=create('span','ef-select-native-arrow');arrow.setAttribute('aria-hidden','true');
    const approvedArrow=create('span','ef-select-approved-arrow');approvedArrow.setAttribute('aria-hidden','true');
    const widthProbe=create('span','ef-select-native-width');widthProbe.setAttribute('aria-hidden','true');
    const gutterProbe=create('span','ef-select-gutter-probe rs-scroller');
    // This invisible measurement owner deliberately keeps a stable rail even
    // though live single-section menus release their idle gutter. Intrinsic
    // width is based on every option, so filtering never resizes the popup.
    gutterProbe.dataset.scrollbarIdle='line';gutterProbe.dataset.scrollable='true';widthProbe.append(gutterProbe);
    trigger.append(shadow,surface,faceLabel,arrow,approvedArrow);
    const widget = { select, wrapper, trigger, error, faceLabel, gutterProbe, originalTabIndex:select.getAttribute('tabindex'), originalAriaHidden:select.getAttribute('aria-hidden') };
    widgets.set(select, widget); live.add(widget);
    select.before(wrapper); wrapper.append(select,widthProbe);
    select.classList.add('ef-select-source'); select.tabIndex = -1; select.setAttribute('aria-hidden', 'true');
    wrapper.append(trigger); wrapper.after(error);
    listen(trigger,'click', event => { event.preventDefault(); active?.widget === widget ? close({ restore: true }) : open(widget); });
    listen(trigger,'focus', () => refresh(widget));
    listen(trigger,'keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); open(widget); if (event.key === 'ArrowUp') move(-1, true); }
      else if (isSearchKey(event)) { event.preventDefault(); open(widget, event.key); }
    });
    listen(select,'focus', () => trigger.focus({ preventScroll: true }));
    listen(select,'pointerdown', event => event.preventDefault());
    listen(select,'click', event => { event.preventDefault(); open(widget); });
    listen(select,'change', () => refresh(widget));
    listen(select,'invalid', event => {
      event.preventDefault(); refresh(widget); error.textContent = select.validationMessage;
      error.hidden = false; trigger.setAttribute('aria-invalid', 'true'); trigger.setAttribute('aria-describedby', error.id);
      if (!document.querySelector('.ef-select-trigger[aria-invalid="true"]:focus')) trigger.focus({ preventScroll: true });
      
    });
    [...(select.labels || [])].forEach(label => listen(label,'click', event => {
      if (event.target.closest('button,input,textarea,select,a,.ef-select-chip')) return;
      event.preventDefault(); if (!select.disabled) { trigger.focus({ preventScroll: true }); open(widget); }
    }));
    refresh(widget); if (wasFocused) trigger.focus({ preventScroll: true });
  }
  function enhanceAll(scope = document) {
    if(disposed)return;
    if (scope instanceof HTMLSelectElement) enhance(scope);
    scope.querySelectorAll?.('select').forEach(enhance);
  }
  function finishClose(record) {
    if (closing !== record) return;
    closing = null;
    record.state.stopBoundaryWatch?.();
    record.animation?.cancel();
    // Restore a focused live trigger before hiding its top-layer parent.
    // Otherwise hidePopover may send focus to body before it can be returned.
    if (record.state.nativeMode) { panel.hidden = true; returnNativeFace(record.state); }
    if (record.state.surface.matches(':popover-open')) record.state.surface.hidePopover();
    record.state.surface.hidden = true;
    panel.hidden = true; panel.inert = false; panel.removeAttribute('aria-hidden');
    delete panel.dataset.closing;
  }
  function close(options = {}) {
    if (!active) return;
    const state = active, widget = state.widget; active = null;
    const visual = getComputedStyle(state.visual), from = { opacity: visual.opacity, transform: visual.transform };
    state.visual.getAnimations().forEach(animation => animation.cancel());
    search.removeAttribute('aria-activedescendant'); list.removeAttribute('aria-activedescendant'); search.setAttribute('aria-expanded', 'false');
    widget.trigger.setAttribute('aria-expanded', 'false');
    // Release focus before removing the top-layer surface, so a completed
    // animation cannot restore focus (and scroll) after an outside action.
    if (options.restore && widget.wrapper.isConnected && widget.select.isConnected && !widget.trigger.disabled && !widget.select.closest('[hidden]')) widget.trigger.focus({ preventScroll: true });
    else if (panel.contains(document.activeElement)) document.activeElement.blur();
    panel.inert = true; panel.setAttribute('aria-hidden', 'true'); panel.dataset.closing = 'true';
    const record = { state }; closing = record;
    if (!state.surface.matches(':popover-open') || !state.visual.animate) { finishClose(record); return; }
    const sourceMode=state.nativeMode;
    record.animation = state.visual.animate([from, { opacity: 0, transform: reduced()||sourceMode ? 'none' : 'translateY(' + (panel.dataset.direction === 'above' ? '-3' : '3') + 'px)' }], { duration: reduced() ? 80 : sourceMode?133.00000131130219:140, easing: sourceMode?'cubic-bezier(.3333333333333333,.6666666666666666,.6666666666666666,1)':'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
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
    const bounds = PopupBoundary.measure(state.widget.wrapper);
    // A fully collapsed owner cannot host an interactive popup. Release it
    // immediately rather than drawing a two-pixel border outside a zero box.
    if (bounds.width < 2 || bounds.height < 2 || rect.width < 1 || rect.height < 1) {
      if (state === active) close({ restore: true });
      if (closing?.state === state) finishClose(closing);
      return;
    }
    const previousScroll = panel.scrollTop;
    panel.dataset.compact = 'false';
    panel.dataset.popupOwner = bounds.kind;
    const nativeUnit = rect.height / SORT_MENU_SOURCE.controlHeight;
    const popupWidth = Math.min(state.nativeMode ? rect.width : Math.max(rect.width, 290), bounds.width);
    if (state.nativeMode) {
      panel.style.setProperty('--ef-native-unit', nativeUnit + 'px');
      panel.style.fontSize = (30 * nativeUnit) + 'px';
      nativeFace.style.setProperty('--ef-select-unit', nativeUnit + 'px');
      nativeFace.style.height = rect.height + 'px';
      nativeFace.style.width = popupWidth + 'px';
    }
    panel.style.width = (state.nativeMode ? popupWidth - 2 * SORT_MENU_SOURCE.listInset * nativeUnit : popupWidth) + 'px';
    // Width is applied before measuring: wrapped chip/option labels and group
    // headings determine their true height; option-count estimates do not.
    const header = searchRow.getBoundingClientRect().height + footer.getBoundingClientRect().height + 2;
    const trayStyle = getComputedStyle(selectedRegion);
    const trayNatural = selectedRegion.hidden ? 0 : contentHeight(selectedTray) + (parseFloat(trayStyle.borderBlockStartWidth) || 0) + (parseFloat(trayStyle.borderBlockEndWidth) || 0);
    const measuredOptions=state.options.length?contentHeight(list):64;
    // Gear DropDown caps its source viewport at250 units. Its web select
    // adaptation keeps that ratio to the30-unit option font, then lets the
    // native scroller expose additional choices. Approved mode remains fitted
    // to all options and available owner space as before.
    const optionsNatural=state.nativeMode?Math.min(measuredOptions,250*nativeUnit):measuredOptions;
    const natural = header + trayNatural + optionsNatural;
    const required = header + Math.min(optionsNatural, 88) + Math.min(trayNatural, 44);
    const requested = document.documentElement.dataset.popupDirection || 'auto';
    const placement = state.nativeMode
      ? placeSortMenu(bounds, rect, popupWidth / nativeUnit, nativeUnit, natural / nativeUnit, requested, required / nativeUnit)
      : PopupBoundary.place(bounds, rect, popupWidth, natural, required, 8, requested);
    const popupHeight = state.nativeMode ? placement.viewportHeight * nativeUnit : placement.height;
    const body = Math.max(0, popupHeight - header);
    const trayHeight = trayNatural + optionsNatural <= body ? trayNatural : Math.min(trayNatural, Math.max(0, body - Math.min(optionsNatural, Math.max(44, body * .62))));
    panel.style.setProperty('--ef-tray-height', trayHeight + 'px');
    panel.style.height = popupHeight + 'px';
    if (state.nativeMode) {
      Object.assign(nativeOwner.style, {left:placement.left+'px',top:placement.top+'px',width:placement.width+'px',height:placement.height+'px'});
      nativeOwner.dataset.direction = placement.direction;
      nativeOwner.dataset.sheet = String(placement.sheet);
      nativeFace.style.top = (placement.controlTop * nativeUnit) + 'px';
      const inset = SORT_MENU_SOURCE.listInset * nativeUnit;
      Object.assign(nativeMenu.style, {left:inset+'px',width:(placement.width-2*inset)+'px',height:placement.height+'px'});
      Object.assign(nativeBackground.style, {
        left:(-SORT_MENU_SOURCE.backgroundExtraWidth/2*nativeUnit)+'px',
        top:(placement.backgroundTop*nativeUnit)+'px',
        width:`calc(100% + ${SORT_MENU_SOURCE.backgroundExtraWidth*nativeUnit}px)`,
        height:`calc(100% + ${placement.backgroundExtraHeight*nativeUnit}px)`,
        borderImageWidth:(SORT_MENU_SOURCE.backgroundSlice*nativeUnit)+'px',
      });
      panel.style.left = '0px'; panel.style.top = (placement.viewportTop * nativeUnit) + 'px';
    } else {
      panel.style.left = placement.left + 'px'; panel.style.top = placement.top + 'px';
    }
    panel.dataset.direction = placement.direction;
    // Below one useful option row, fixed search/footer tracks would overflow
    // the grid. The entire popup becomes one scrollable surface instead.
    panel.dataset.compact = String(popupHeight < header + Math.min(optionsNatural, 44));
    panel.scrollTop = previousScroll;
    syncScrollbars();
  }
  function open(widget, query = '') {
    if(disposed)return;
    if (widget.select.disabled || !widget.select.isConnected) return;
    close(); if (closing) finishClose(closing); refresh(widget);
    document.dispatchEvent(new CustomEvent('reference:popup-open', { detail: { owner: panel } }));
    const host = widget.select.closest('dialog[open]') || document.body;
    panel.toggleAttribute('data-preview-settings-popup', !!widget.select.closest('#preview-settings-host'));
    panel.dataset.adapted=String(!!widget.select.closest('.adapted-stage,.a-dialog,.a-source-confirmation'));
    const nativeMode = dropdownMode(widget.select) === 'native';
    const state = {widget,options:[],index:-1,nativeMode,searchable:false,surface:nativeMode?nativeOwner:panel,visual:nativeMode?nativeMenu:panel};
    active = state;
    if (nativeMode) {
      host.append(nativeOwner); panel.removeAttribute('popover'); nativeMenu.append(panel); nativeFace.append(widget.trigger);
      nativeOwner.hidden = false;
    } else {
      host.append(panel); panel.popover = 'manual';
      panel.style.removeProperty('--ef-native-unit'); panel.style.removeProperty('font-size');
    }
    panel.hidden = false; panel.inert = false; panel.removeAttribute('aria-hidden');
    // The recorded SortNode menu keeps pale rows and a dark selected row in
    // either shell theme. Form and multi-select pickers remain separate ERP
    // controls; they do not inherit a game filter or sort family by accident.
    panel.dataset.dropdown=nativeMode?'native':'approved';
    panel.dataset.sourceFamily = panel.dataset.dropdown==='native'?'native-sort':'selection';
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
    state.surface.showPopover();
    renderOptions();
    if (active !== state) return;
    state.stopBoundaryWatch = PopupBoundary.watch(widget.wrapper, () => fit(state));
    // Opening a picker is not a request to type. A non-editable focus target
    // enables keyboard option navigation without summoning a touch keyboard.
    // Search receives focus only after an explicit typing/search interaction.
    (query && state.searchable ? search : list).focus({ preventScroll: true });
    if(query&&!state.searchable)moveByInitial(query);
    const sourceMode=panel.dataset.dropdown==='native';
    state.visual.animate?.(reduced()||sourceMode ? [{opacity:0,transform:'none'},{opacity:1,transform:'none'}] : [{opacity:0,transform:'translateY('+(panel.dataset.direction==='below'?'4':'-4')+'px)'},{opacity:1,transform:'none'}], {duration:reduced()?100:sourceMode?133.00000131130219:180,easing:sourceMode?'cubic-bezier(.3333333333333333,.6666666666666666,.6666666666666666,1)':'cubic-bezier(.16,1,.3,1)'});
  }
  function renderOptions() {
    if (!active) return;
    syncSearchPolicy(active);
    const { select } = active.widget, query = active.searchable?normalized(search.value).trim():'';
    const previous = active.options[active.index]?.option;
    const all = visibleDropdownOptions(select);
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
      const mark = create('span', 'ef-select-option-mark'); mark.setAttribute('aria-hidden', 'true'); row.append(mark);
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
        listen(remove,'click',()=>{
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
    if(active?.options[active.index])PopupBoundary.reveal(panel.dataset.compact==='true'?panel:list,active.options[active.index].row);
  }
  function setActive(index, scroll = true) {
    if (!active) return;
    active.options.forEach((item,i) => item.row.classList.toggle('is-active', i === index));
    active.index = index;
    const item = active.options[index];
    if (!item) { search.removeAttribute('aria-activedescendant'); list.removeAttribute('aria-activedescendant'); return; }
    if(active.searchable)search.setAttribute('aria-activedescendant', item.row.id);else search.removeAttribute('aria-activedescendant');
    list.setAttribute('aria-activedescendant', item.row.id);
    if (scroll) {
      PopupBoundary.reveal(panel.dataset.compact === 'true' ? panel : list, item.row);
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
  function moveByInitial(key) {
    if(!active)return;
    const index=nextInitialMatch(active.options.map(item=>({label:item.option.label,disabled:item.disabled})),active.index,key);
    if(index>=0)setActive(index);
  }
  function isSearchKey(event) {
    return event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing;
  }
  listen(search,'input', renderOptions);
  listen(search,'keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1); }
    else if ((event.key === 'Home' || event.key === 'End') && event.ctrlKey) { event.preventDefault(); move(event.key === 'Home' ? 1 : -1, true); }
    else if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); choose(active?.index); }
  });
  listen(list,'keydown', event => {
    if (!active) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1); }
    else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); move(event.key === 'Home' ? 1 : -1, true); }
    else if ((event.key === 'Enter' || event.key === ' ') && !event.isComposing) { event.preventDefault(); choose(active.index); }
    else if (isSearchKey(event)) {
      event.preventDefault();
      if(active.searchable){search.value += event.key;renderOptions();search.focus({preventScroll:true});search.setSelectionRange(search.value.length,search.value.length);}
      else moveByInitial(event.key);
    }
  });
  listen(panel,'keydown', event => {
    if (event.key !== 'Tab' || !active) return;
    const stops=[...panel.querySelectorAll('input,button,[tabindex]')].filter(node=>!node.disabled&&node.tabIndex>=0&&!node.closest('[hidden]')&&node.getClientRects().length);
    if((event.shiftKey&&event.target===stops[0])||(!event.shiftKey&&event.target===stops.at(-1)))close({restore:true});
  });
  listen(list,'pointerdown', event => { if (event.target.closest('.ef-select-option')) event.preventDefault(); });
  listen(list,'pointermove', event => { const row = event.target.closest('.ef-select-option'); if (row && row.getAttribute('aria-disabled') !== 'true') setActive(Number(row.dataset.index),false); });
  listen(list,'click', event => { const row = event.target.closest('.ef-select-option'); if (row) choose(Number(row.dataset.index)); });
  listen(clearSearch,'pointerdown', event => { if (document.activeElement === search) event.preventDefault(); });
  listen(clearSearch,'click', () => {
    const wasSearching = document.activeElement === search;
    search.value = ''; renderOptions();
    if (active && !wasSearching) list.focus({preventScroll:true});
  });
  listen(clear,'click', () => {
    if (!active) return;
    const widget = active.widget;
    [...widget.select.options].forEach(option => {if(!option.disabled && !option.closest('optgroup')?.disabled) option.selected = false;});
    emit(widget);
    if (active?.widget === widget) { renderOptions(); if (document.activeElement !== search) list.focus({preventScroll:true}); }
  });
  listen(done,'click', () => close({restore:true}));
  listen(document,'keydown', event => {
    if (active && event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close({restore:true}); }
  },true);
  listen(document,'pointerdown', event => {
    if (active && !active.surface.contains(event.target) && !active.widget.trigger.contains(event.target)) close();
  },true);
  listen(document,'focusin', event => {
    if (active && !panel.contains(event.target) && event.target !== active.widget.trigger) close();
  },true);
  ['wheel','touchmove'].forEach(type => listen(document,type, event => {
    if (active && !panel.contains(event.target)) close();
  },{capture:true,passive:true}));
  listen(document,'scroll', event => {
    if (!active || panel.contains(event.target)) return;
    // A keyboard can reveal its focused input by scrolling the page. It is
    // geometry, not an outside gesture. Outside pointer/wheel/touch/focus
    // handlers above still dismiss immediately through the shared exit path.
    if (panel.contains(document.activeElement)) fit(); else close();
  },{capture:true,passive:true});
  listen(document,'keydown', event => {
    if (active && event.target !== active.widget.trigger && !panel.contains(event.target) && !event.target.closest?.('input,textarea,[contenteditable="true"]') && ['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)) close();
  },true);
  listen(document,'reference:popup-open', event => { if (event.detail?.owner !== panel) close(); });
  listen(document,'close', event => { if (active && event.target.contains(active.widget.select)) close(); },true);
  listen(document,'reset',event=>{if(active&&event.target.contains(active.widget.select))search.value='';scheduleRefresh();},true);
  listen(window,'referencefamilychange', () => { close(); refreshAll(); });
  listen(window,'referencepreferenceschange', scheduleRefresh);
  listen(window,'resize', fit);
  listen(window.visualViewport,'resize', fit);
  listen(window.visualViewport,'scroll', fit);
  listen(window,'blur', () => close());
  listen(document,'visibilitychange', () => { if (document.hidden) close(); });
  function refreshAll() {
    if(disposed)return;
    // A mode switch changes owner hierarchy; finish that lifetime before the
    // original wrapper is restyled. Keeping an open panel half-native would
    // detach its capsule and leave the trigger in the wrong document subtree.
    if (active && (dropdownMode(active.widget.select)==='native') !== active.nativeMode) {
      close(); if(closing)finishClose(closing);
    }
    enhanceAll(); live.forEach(refresh); if(active)renderOptions();
  }
  const observer = new MutationObserver(records => {
    let dirty = false;
    records.forEach(record => {
      if (panel.contains(record.target) || nativeOwner.contains(record.target)) return;
      if (record.type === 'childList') {
        record.addedNodes.forEach(node => { if (node.nodeType === 1 && !node.classList.contains('ef-select')) enhanceAll(node); });
        if (record.target.closest?.('select')) dirty = true;
      } else if (record.target instanceof HTMLSelectElement || record.target instanceof HTMLOptionElement || record.target instanceof HTMLOptGroupElement) dirty = true;
    });
    if (active && (!active.widget.select.isConnected || active.widget.select.closest('[hidden]'))) close();
    if (dirty && !queued) { queued = true; queueMicrotask(() => { queued = false;if(disposed)return; live.forEach(refresh); if (active) renderOptions(); }); }
  });
  enhanceAll();
  document.fonts?.ready.then(scheduleRefresh);
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','required','selected','label','value','aria-label','aria-labelledby','hidden','data-search-mode','data-search-threshold']});
  return {enhance:enhanceAll,refresh:refreshAll,close,configure,searchPolicy:select=>policyFor(widgets.get(select)||{select}),dispose(){
    if(disposed)return;disposed=true;pendingFrames.forEach(cancelAnimationFrame);pendingFrames.clear();
    close(); if(closing)finishClose(closing); lifetime.abort();observer.disconnect();
    for(const widget of live){const {select,wrapper,error,originalTabIndex,originalAriaHidden}=widget; if(select.isConnected){wrapper.before(select);select.classList.remove('ef-select-source');for(const [name,value] of [['tabindex',originalTabIndex],['aria-hidden',originalAriaHidden]]){if(value===null)select.removeAttribute(name);else select.setAttribute(name,value);}wrapper.remove();error.remove();}}
    live.clear();panel.remove();nativeOwner.remove();
  }};
}
