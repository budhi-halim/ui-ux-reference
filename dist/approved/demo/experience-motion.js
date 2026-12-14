/*
 * Sweet Times terminal experience — original ERP choreography.
 * Official interface captures establish stable navigation, local feedback,
 * and a centered milestone composition. The Control Nexus capture shows an
 * identity/rule, opening translucent plane, geometry, and reward-tile sequence.
 * Website easing families inform these independently authored transitions;
 * durations and ERP landmark grouping are not native game measurements.
 *
 * Root owns persistence, route visibility/history, and page focus. Call:
 *   TerminalMotion.transition(shownView, { direction: 'forward'|'back'|'section' })
 * immediately after showing the destination. It never changes app state.
 * Call saved/complete ONLY after persistence succeeds; neither simulates work.
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new Map();
  let routeView = null;
  let routeParts = [];
  let routeResolve = null;
  let routeTimer = 0;
  let scrollView = null;
  let scrollObserver = null;
  let scrollFrame = 0;
  const scrollPending = new Set();
  const scrollTimers = new Map();
  let receiptTimer = 0;
  let receiptGeneration = 0;
  let receiptMountedGeneration = 0;
  let receiptReturnFocus = null;
  let receiptInlineHost = null;
  let receiptInlineDialog = null;
  let receiptSurfaceObserver = null;
  let revealTimer = 0;
  let currentResult = null;
  let resultReturnFocus = null;
  let resultResolve = null;

  function reduced() {
    return preference.matches || root.dataset.motion === 'reduced' || root.dataset.preview === 'true';
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function icon(kind) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', kind === 'close' ? 'M6 6l12 12M6 18 18 6' : kind === 'check' ? 'm5 12 4 4L19 6' : 'M5 12h14m-6-6 6 6-6 6');
    svg.append(path);
    return svg;
  }

  const receipt = element('aside', 'tm-receipt');
  receipt.hidden = true;
  receipt.setAttribute('aria-label', 'Saved record');
  const receiptSymbol = element('span', 'tm-receipt-symbol');
  receiptSymbol.append(icon('check'));
  const receiptBody = element('div', 'tm-receipt-body');
  receiptBody.setAttribute('role', 'status');
  receiptBody.setAttribute('aria-live', 'polite');
  receiptBody.setAttribute('aria-atomic', 'true');
  const receiptClose = element('button', 'tm-receipt-close');
  receiptClose.type = 'button';
  receiptClose.setAttribute('aria-label', 'Dismiss saved confirmation');
  receiptClose.append(icon('close'));
  receipt.append(receiptSymbol, receiptBody, receiptClose);
  document.body.append(receipt);

  const result = element('dialog', 'tm-result');
  result.id = 'terminal-result-dialog';
  result.setAttribute('aria-labelledby', 'terminal-result-title');
  result.setAttribute('aria-describedby', 'terminal-result-description');
  const frame = element('div', 'tm-result-frame');
  const utility = element('div', 'tm-result-utility');
  const sequence = element('span', 'tm-result-sequence', 'SWEET TIMES / RECORD');
  const utilityActions = element('div', 'tm-result-utility-actions');
  const replay = element('button', 'tm-result-replay', 'Skip animation');
  replay.type = 'button';
  const close = element('button', 'tm-result-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close result');
  close.append(icon('close'));
  utilityActions.append(replay, close);
  utility.append(sequence, utilityActions);

  const hero = element('header', 'tm-result-hero');
  const emblem = element('div', 'tm-result-emblem');
  emblem.setAttribute('aria-hidden', 'true');
  emblem.innerHTML = '<i></i><i></i>';
  emblem.append(icon('check'));
  const heroCopy = element('div', 'tm-result-copy');
  const eyebrow = element('p', 'tm-result-eyebrow');
  const title = element('h2', 'tm-result-title');
  title.id = 'terminal-result-title';
  title.tabIndex = -1;
  const record = element('p', 'tm-result-record');
  heroCopy.append(eyebrow, title, record);
  hero.append(emblem, heroCopy);

  const body = element('div', 'tm-result-body');
  const description = element('p', 'tm-result-description');
  description.id = 'terminal-result-description';
  const metrics = element('dl', 'tm-result-metrics');
  const actions = element('div', 'tm-result-actions');
  const secondary = element('button', 'tm-result-action tm-result-secondary');
  secondary.type = 'button';
  const primary = element('button', 'tm-result-action tm-result-primary');
  primary.type = 'button';
  actions.append(secondary, primary);
  const footer = element('div', 'tm-result-footer');
  const status = element('span', 'tm-result-status', 'RECORDED');
  const keyHint = element('span', 'tm-result-keyhint', 'ESC / CLOSE');
  footer.append(status, keyHint);
  body.append(description, metrics, actions, footer);
  const panel = element('div', 'tm-result-panel');
  const resultPlane = element('div', 'tm-result-plane');
  const resultReticle = element('div', 'tm-result-reticle');
  resultPlane.setAttribute('aria-hidden', 'true');
  resultReticle.setAttribute('aria-hidden', 'true');
  // Independently drawn geometry; the SVG preserves circles at any result
  // aspect ratio and stays inside the decorative plane on short dialogs.
  resultReticle.innerHTML = '<svg viewBox="0 0 480 480" focusable="false" aria-hidden="true"><path d="M35 35l410 410M445 35 35 445"/><circle cx="240" cy="240" r="200"/><circle cx="240" cy="240" r="125"/></svg>';
  panel.append(resultPlane, resultReticle, hero, body);
  frame.append(utility, panel);
  result.append(frame);
  document.body.append(result);

  function stopRoute() {
    clearTimeout(routeTimer);
    if (routeView) {
      routeView.classList.remove('tm-route-enter');
      delete routeView.dataset.motionDirection;
      delete routeView.dataset.motionReduced;
    }
    routeParts.forEach(function (node) {
      node.classList.remove('tm-route-part');
      delete node.dataset.tmRouteRole;
      delete node.dataset.tmRouteStationary;
      node.style.removeProperty('--tm-route-order');
    });
    routeParts = [];
    routeView = null;
    const resolve = routeResolve;
    routeResolve = null;
    if (resolve) resolve();
  }

  const routeRoles = new Set(['heading', 'context', 'summary', 'primary', 'inspector', 'support']);
  const routeGroups = [
    ['heading', '.page-heading'],
    ['context', '.suite-subnav, .workspace-tabs, .workflow, .review-sequence, .an-report-bar'],
    ['summary', '.suite-kpis, .an-kpis, .register-summary'],
    ['inspector', '.hub-priority, .batch-panel, .inspector, .ops-recipe-index'],
    ['primary', '.hub-focus, .output-panel, .batch-register-card, .document, .inventory-document, .review-content, .activity-surface, .an-primary-grid, .ops-recipe-main, .ops-team-grid'],
    ['support', '.operations-grid, .batch-completion-bar, .hub-modules, .hub-suite-links, .an-secondary-grid, .an-tertiary-grid, .ops-team-lower, .cm-aging, .cm-context-banner, .movement-explanations'],
    ['primary', '.suite-card']
  ];

  function routeLandmarks(view) {
    const landmarks = [];
    function add(node, role) {
      if (!(node instanceof HTMLElement) || !routeRoles.has(role) ||
          node.closest('[hidden]') || node.classList.contains('sr-only') ||
          landmarks.some(part => part.node.contains(node) || node.contains(part.node))) return;
      landmarks.push({ node, role });
    }
    // Explicit roles let new compositions participate without DOM-position
    // assumptions. Existing semantic components supply the default grouping.
    view.querySelectorAll('[data-motion-role]').forEach(node => add(node, node.dataset.motionRole));
    routeGroups.forEach(([role, selector]) => view.querySelectorAll(selector).forEach(node => add(node, role)));
    return landmarks;
  }

  function finishScrollHeading(node) {
    clearTimeout(scrollTimers.get(node));
    scrollTimers.delete(node);
    node.classList.remove('tm-scroll-heading');
    delete node.dataset.tmScrollReduced;
  }

  function settleScrollHeadings(disconnect = false) {
    scrollTimers.forEach((timer, node) => finishScrollHeading(node));
    if (disconnect) {
      cancelAnimationFrame(scrollFrame);
      scrollObserver?.disconnect();
      scrollObserver = null;
      scrollPending.clear();
      scrollView = null;
    }
  }

  function watchScrollHeadings(view) {
    settleScrollHeadings(true);
    if (!('IntersectionObserver' in window) || root.dataset.preview === 'true') return;
    scrollView = view;
    // Routing restores its scroll position and populates charts synchronously.
    // Measure afterward, so only genuinely below-fold text is observed.
    scrollFrame = requestAnimationFrame(() => {
      if (scrollView !== view || view.hidden) return;
      const viewport = window.visualViewport;
      const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const observer = new IntersectionObserver(entries => {
        if (scrollObserver !== observer || scrollView !== view || view.hidden) return;
        entries.forEach(entry => {
          const node = entry.target;
          if (!entry.isIntersecting || !scrollPending.has(node) || node.closest('[hidden]')) return;
          observer.unobserve(node);
          scrollPending.delete(node);
          if (node.contains(document.activeElement)) return;
          // A rapid scroll during route entry must not stack two translations.
          if (routeView === view) stopRoute();
          const gentle = reduced();
          node.dataset.tmScrollReduced = String(gentle);
          node.classList.add('tm-scroll-heading');
          scrollTimers.set(node, setTimeout(() => finishScrollHeading(node), gentle ? 140 : 300));
        });
        if (!scrollPending.size) {
          observer.disconnect();
          if (scrollObserver === observer) scrollObserver = null;
        }
      }, { threshold: .15 });
      scrollObserver = observer;
      view.querySelectorAll('.an-card-heading > div').forEach(node => {
        if (node.closest('[hidden]') || node.querySelector(interactive) ||
            !node.getClientRects().length || node.getBoundingClientRect().top < bottom) return;
        scrollPending.add(node);
        scrollObserver.observe(node);
      });
      if (!scrollPending.size) {
        scrollObserver.disconnect();
        scrollObserver = null;
      }
    });
  }

  function transition(view, options) {
    const destination = typeof view === 'string' ? document.querySelector(view) : view;
    if (!(destination instanceof HTMLElement)) return Promise.resolve();
    stopRoute();
    watchScrollHeadings(destination);
    routeView = destination;
    const direction = options && ['forward', 'back', 'section'].includes(options.direction) ? options.direction : 'section';
    destination.dataset.motionDirection = direction;
    const gentle = reduced();
    destination.dataset.motionReduced = String(gentle);
    const landmarks = routeLandmarks(destination);
    routeParts = landmarks.map(part => part.node);
    const roleCounts = new Map();
    landmarks.forEach(function ({ node, role }) {
      node.classList.add('tm-route-part');
      node.dataset.tmRouteRole = role;
      const order = roleCounts.get(role) || 0;
      roleCounts.set(role, order + 1);
      node.style.setProperty('--tm-route-order', String(Math.min(order, 3)));
      // Fields keep their coordinates. Their plane still participates through
      // opacity on route entry; typing/filter changes do not call transition().
      // A focus or pointer interaction settles the entrance before editing.
      node.dataset.tmRouteStationary = String(node.matches('form') ||
        !!node.querySelector('input, select, textarea, [contenteditable="true"]'));
    });
    void destination.offsetWidth;
    destination.classList.add('tm-route-enter');
    return new Promise(function (resolve) {
      routeResolve = resolve;
      routeTimer = setTimeout(function () {
        if (routeView === destination) stopRoute();
      }, gentle ? 150 : 740);
    });
  }

  function cue(target) {
    const node = typeof target === 'string' ? document.querySelector(target) : target;
    if (!(node instanceof HTMLElement)) return;
    clearTimeout(timers.get(node));
    node.classList.remove('tm-state-cue');
    void node.offsetWidth;
    node.classList.add('tm-state-cue');
    timers.set(node, setTimeout(function () {
      node.classList.remove('tm-state-cue');
      timers.delete(node);
    }, reduced() ? 160 : 660));
  }

  function stopReceiptSurfaceWatch() {
    receiptSurfaceObserver?.disconnect();
    receiptSurfaceObserver = null;
    receiptInlineDialog?.removeEventListener('close', receiptSurfaceChanged);
    receiptInlineHost = null;
    receiptInlineDialog = null;
  }

  function receiptSurfaceChanged() {
    // A newly queued save owns the next host. An old surface's observer or
    // queued close event must not invalidate that newer acknowledgment.
    if (!receiptInlineHost || receiptMountedGeneration !== receiptGeneration) return;
    if (!receiptInlineDialog.open || !receiptInlineHost.isConnected ||
        receipt.parentElement !== receiptInlineHost) hideReceipt(false);
  }

  function hideReceipt(restoreFocus = true) {
    clearTimeout(receiptTimer);
    receiptGeneration++;
    const restore = restoreFocus && receipt.contains(document.activeElement);
    receipt.classList.remove('tm-receipt-open');
    receipt.hidden = true;
    stopReceiptSurfaceWatch();
    delete receipt.dataset.receiptInline;
    // A shared dialog replaces its body with innerHTML. Recover this singleton
    // while hidden so every later saved() call can attach it safely again.
    if (receipt.parentElement !== document.body) document.body.append(receipt);
    if (restore) {
      const activeDialog = document.querySelector('dialog[open]');
      const target = receiptReturnFocus instanceof HTMLElement && receiptReturnFocus.isConnected &&
        !receiptReturnFocus.closest('[hidden]') && (!activeDialog || activeDialog.contains(receiptReturnFocus))
        ? receiptReturnFocus : activeDialog?.querySelector('.suite-close');
      target?.focus({ preventScroll: true });
    }
    receiptReturnFocus = null;
  }

  function saved(info) {
    info = info || {};
    const generation = ++receiptGeneration;
    clearTimeout(receiptTimer);
    if (!receipt.contains(document.activeElement)) receiptReturnFocus = document.activeElement;
    // Workflows may close a form, report success, then synchronously open its
    // saved record. Choose the final native surface after that work completes.
    queueMicrotask(function () {
      if (generation !== receiptGeneration) return;
      stopReceiptSurfaceWatch();
      const host = document.querySelector('dialog.suite-modal[open] .suite-modal-body');
      const dialog = host?.closest('dialog');
      if (host) {
        receipt.dataset.receiptInline = 'true';
        if (receipt.parentElement !== host) host.prepend(receipt);
        receiptInlineHost = host;
        receiptInlineDialog = dialog;
        const focused = document.activeElement;
        if (!receipt.contains(focused) && dialog.contains(focused)) receiptReturnFocus = focused;
        if (!(receiptReturnFocus instanceof HTMLElement) || !receiptReturnFocus.isConnected ||
            !dialog.contains(receiptReturnFocus)) receiptReturnFocus = dialog.querySelector('.suite-close');
      } else {
        delete receipt.dataset.receiptInline;
        if (receipt.parentElement !== document.body) document.body.append(receipt);
      }
      receiptMountedGeneration = generation;
      receipt.dataset.motionReduced = String(reduced());
      receipt.classList.remove('tm-receipt-open');
      receipt.hidden = false;
      receiptBody.replaceChildren();
      receiptBody.append(element('strong', 'tm-receipt-title', info.title || 'Changes saved'));
      if (info.record) receiptBody.append(element('span', 'tm-receipt-record', info.record));
      if (info.detail) receiptBody.append(element('p', 'tm-receipt-detail', info.detail));
      if (Array.isArray(info.metrics) && info.metrics.length) {
        const values = element('div', 'tm-receipt-values');
        info.metrics.slice(0, 3).forEach(function (metric) {
          values.append(element('span', '', String(metric.label) + ' / ' + String(metric.value)));
        });
        receiptBody.append(values);
      }
      void receipt.offsetWidth;
      receipt.classList.add('tm-receipt-open');
      if (info.target) cue(info.target);
      if (host) {
        // Inline confirmation stays put until explicitly dismissed or this
        // surface ends. No timed removal can shift an active modal form.
        dialog.addEventListener('close', receiptSurfaceChanged);
        receiptSurfaceObserver = new MutationObserver(receiptSurfaceChanged);
        receiptSurfaceObserver.observe(dialog, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
      } else {
        receiptTimer = setTimeout(function () {
          // A global confirmation never disappears under its focused Close.
          if (generation === receiptGeneration && !receipt.contains(document.activeElement)) hideReceipt();
        }, 4800);
      }
    });
  }

  function settle() {
    clearTimeout(revealTimer);
    result.classList.remove('tm-result-revealing');
    replay.textContent = reduced() ? 'Replay fade' : 'Replay animation';
    result.dataset.revealing = 'false';
  }

  function reveal() {
    clearTimeout(revealTimer);
    result.classList.remove('tm-result-revealing');
    result.dataset.motionReduced = String(reduced());
    void result.offsetWidth;
    result.classList.add('tm-result-revealing');
    result.dataset.revealing = 'true';
    replay.textContent = 'Skip animation';
    revealTimer = setTimeout(settle, reduced() ? 150 : 980);
  }

  function finishResult(reason) {
    settle();
    root.classList.remove('tm-result-open');
    if (resultReturnFocus instanceof HTMLElement && resultReturnFocus.isConnected && !resultReturnFocus.closest('[hidden]')) {
      resultReturnFocus.focus({ preventScroll: true });
    }
    const resolve = resultResolve;
    resultResolve = null;
    if (resolve) resolve(reason || 'close');
    resultReturnFocus = null;
  }

  function dismiss(reason) {
    if (!result.open) return;
    settle();
    const value = typeof reason === 'string' ? reason : 'close';
    result.close(value);
    finishResult(value);
  }

  result.addEventListener('close', function () {
    // A queued native close event may belong to a replaced result; never close
    // or resolve a new result opened synchronously in the same interaction.
    if (!result.open && resultResolve) finishResult(result.returnValue || 'close');
  });
  result.addEventListener('cancel', function (event) {
    event.preventDefault();
    dismiss('close');
  });
  close.addEventListener('click', function () { dismiss('close'); });
  window.ModalBackdrop.bind(result, { panel: frame, closeButton: close });
  replay.addEventListener('click', function () {
    if (result.dataset.revealing === 'true') settle();
    else reveal();
  });
  receiptClose.addEventListener('click', function () { hideReceipt(); });
  // The Close control is usable from the first frame. Stop its small arrival
  // travel when focus or the pointer reaches it; never move an active target.
  receiptClose.addEventListener('pointerenter', function () { receipt.classList.remove('tm-receipt-open'); });
  receiptClose.addEventListener('focus', function () { receipt.classList.remove('tm-receipt-open'); });

  function action(button, config) {
    button.replaceChildren();
    button.hidden = !config;
    if (!config) return;
    button.append(element('span', '', config.label || 'Continue'), icon('arrow'));
  }

  function runAction(key) {
    if (!result.open) return;
    const config = currentResult && currentResult[key];
    dismiss(key);
    if (config && typeof config.run === 'function') config.run();
  }
  primary.addEventListener('click', function () { runAction('primary'); });
  secondary.addEventListener('click', function () { runAction('secondary'); });

  function complete(info) {
    info = info || {};
    if (result.open) dismiss('replaced');
    hideReceipt();
    currentResult = info;
    resultReturnFocus = document.activeElement;
    eyebrow.textContent = info.eyebrow || 'RECORD COMPLETE';
    title.textContent = info.title || 'Completed';
    record.textContent = info.record || '';
    record.hidden = !info.record;
    description.textContent = info.description || 'The record has been updated.';
    sequence.textContent = info.record ? 'SWEET TIMES / ' + String(info.record) : 'SWEET TIMES / RECORD';
    status.textContent = info.tone === 'submitted' ? 'CONFIRMED' : 'RECORDED';
    metrics.replaceChildren();
    (Array.isArray(info.metrics) ? info.metrics : []).slice(0, 4).forEach(function (metric, index) {
      const tile = element('div', 'tm-result-metric');
      tile.style.setProperty('--tm-metric-order', String(index));
      tile.append(element('dt', '', metric.label || ''), element('dd', '', metric.value === undefined ? '—' : metric.value));
      metrics.append(tile);
    });
    metrics.hidden = !metrics.children.length;
    action(primary, info.primary || { label: 'Continue' });
    action(secondary, info.secondary);
    result.returnValue = '';
    root.classList.add('tm-result-open');
    result.showModal();
    // Heading focus announces the actual result immediately; the visual reveal
    // never delays availability of the result or its actions.
    title.focus({ preventScroll: true });
    reveal();
    return new Promise(function (resolve) { resultResolve = resolve; });
  }

  function preferenceChanged() {
    if (reduced()) {
      stopRoute();
      settleScrollHeadings();
      if (result.open) settle();
      result.dataset.motionReduced = 'true';
      receipt.dataset.motionReduced = 'true';
      timers.forEach((timer, node) => {
        clearTimeout(timer);
        node.classList.remove('tm-state-cue');
      });
      timers.clear();
    }
  }
  // Keyboard and pointer interaction settle the route immediately. Focus
  // restoration to a page heading does not cancel the contextual entrance.
  const interactive = 'a[href], button, input, select, textarea, summary, [role="button"], [role="tab"], [tabindex="0"], [contenteditable="true"]';
  function settleInteractiveRoute(event) {
    if (!(event.target instanceof Element) || !event.target.closest(interactive)) return;
    if (routeView && routeView.contains(event.target)) {
      stopRoute();
      window.ControlFocus?.schedule();
    }
    if (scrollView && scrollView.contains(event.target)) {
      settleScrollHeadings();
      // A focused chart control may scroll its card into view before the
      // observer runs. Settle that heading without moving its focus frame.
      event.target.closest('.an-chart-card')?.querySelectorAll('.an-card-heading > div').forEach(node => {
        scrollObserver?.unobserve(node);
        scrollPending.delete(node);
        finishScrollHeading(node);
      });
    }
  }
  document.addEventListener('focusin', settleInteractiveRoute);
  document.addEventListener('pointerdown', settleInteractiveRoute, { passive: true });
  preference.addEventListener('change', preferenceChanged);
  new MutationObserver(preferenceChanged).observe(root, { attributes: true, attributeFilter: ['data-motion'] });

  window.TerminalMotion = Object.freeze({ transition: transition, saved: saved, complete: complete, dismiss: dismiss, cue: cue });
})();
