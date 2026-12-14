/* Official-site choreography with explicit browser intent and keyboard/touch
   adaptations. No stored expansion preference and no workspace reflow. Mobile
   uses a native dialog; every user dismissal uses the same close function. */
(function () {
  'use strict';
  const root = document.documentElement;
  const rail = document.getElementById('terminal-navigation');
  const links = rail.querySelector('.terminal-nav-links');
  const scrollOwner = rail.querySelector('.terminal-nav-scroll') || links;
  const pointerBoundary = window.TerminalPointerBoundary;
  const interaction = pointerBoundary.createInteractionIntent();
  const selection = rail.querySelector('.terminal-nav-selection');
  const switcher = document.getElementById('desktop-navigation-toggle');
  const trigger = document.getElementById('mobile-navigation-toggle');
  const dialog = document.getElementById('terminal-mobile-menu');
  const mobileLinks = dialog.querySelector('.terminal-mobile-links');
  const closeButton = dialog.querySelector('[data-navigation-close]');
  const mobile = matchMedia('(orientation: portrait), (max-width: 760px)');
  const hover = matchMedia('(hover: hover)');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => root.dataset.motion ? root.dataset.motion === 'reduced' : systemMotion.matches;
  let expanded = false;
  let restoringCollapsedFocus = false;
  let closing = false;
  let closeTimer = 0;
  let openFrame = 0;
  let focusAfterClose = 'trigger';
  let lastPointer = null;

  // One canonical module list, with a second presentation for the native modal.
  links.querySelectorAll('a[data-module]').forEach(link => mobileLinks.append(link.cloneNode(true)));

  function setExpanded(value) {
    expanded = !!value && !mobile.matches;
    rail.dataset.expanded = String(expanded);
    switcher.setAttribute('aria-expanded', String(expanded));
    const label = expanded ? 'Collapse navigation' : 'Expand navigation';
    switcher.setAttribute('aria-label', label);
    switcher.title = label;
  }
  function releaseDistance() {
    const style = getComputedStyle(scrollOwner);
    const measured = scrollOwner.offsetWidth - scrollOwner.clientWidth -
      (parseFloat(style.borderLeftWidth) || 0) - (parseFloat(style.borderRightWidth) || 0);
    const declared = parseFloat(getComputedStyle(scrollOwner, '::-webkit-scrollbar').width);
    return pointerBoundary.releaseDistance(measured, declared);
  }
  function panelBounds(includeOpeningTarget = false) {
    // The fixed rail keeps its compact footprint. Its scroll plane, brand and
    // footer overflow to the expanded width; those visible bounds own release.
    const base = rail.getBoundingClientRect();
    const rectangles = [base, ...[scrollOwner, rail.querySelector('.terminal-brand'), rail.querySelector('.terminal-nav-footer')].filter(Boolean).map(node=>node.getBoundingClientRect())];
    // During the opening transition the pointer may already be targeting the
    // final scrollbar. Reuse the existing expanded-plane width, not a new size.
    const targetWidth = parseFloat(getComputedStyle(rail).getPropertyValue('--terminal-nav-expanded'));
    if (includeOpeningTarget && expanded && Number.isFinite(targetWidth)) rectangles.push({left:base.left,right:base.left+targetWidth,top:base.top,bottom:base.bottom});
    return pointerBoundary.unionBounds(rectangles);
  }
  function insidePanel(point) {
    return pointerBoundary.withinRelease(point, panelBounds(), 0);
  }
  function shouldKeepExpanded() {
    const keyboardFocus = rail.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    return interaction.holdsPanel() || keyboardFocus || pointerBoundary.withinRelease(lastPointer, panelBounds(true), releaseDistance());
  }
  function releaseIfOutside() {
    if (expanded && hover.matches && !shouldKeepExpanded()) setExpanded(false);
  }
  function positionSelection() {
    const active = links.querySelector('[aria-current="page"]');
    selection.hidden = !active;
    if (!active || mobile.matches || !active.offsetHeight) return;
    selection.style.transform = 'translateY(' + active.offsetTop + 'px)';
    selection.style.height = active.offsetHeight + 'px';
  }
  function observeHoverVisit(event, point, mayOpen = false) {
    if (!hover.matches || event.pointerType === 'touch') return;
    const bounds = expanded ? panelBounds() : rail.getBoundingClientRect();
    if (!pointerBoundary.withinRelease(point, bounds, 0)) {
      interaction.leave();
      return;
    }
    // Track geometry even when a text input owns native pointer capture. Such
    // a drag may postpone the rail's pointerenter until after pointerup.
    const cleanEntry = interaction.enter(event);
    if (cleanEntry && mayOpen && !expanded) setExpanded(true);
  }
  rail.addEventListener('pointerenter', event => {
    if (hover.matches && event.pointerType !== 'touch') {
      lastPointer = { x:event.clientX, y:event.clientY };
      observeHoverVisit(event, lastPointer, true);
    }
  });
  rail.addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch') return;
    lastPointer = { x:event.clientX, y:event.clientY };
    observeHoverVisit(event, lastPointer);
    if (expanded && !insidePanel(lastPointer)) interaction.adoptScrollbarDrag(event, lastPointer);
    releaseIfOutside();
  });
  const localPoint = event => ({x:event.clientX, y:event.clientY});
  const startPointer = (event, point = localPoint(event)) => {
    interaction.press(event, point, expanded && insidePanel(point));
    observeHoverVisit(event, point);
    if (event.pointerType !== 'touch') lastPointer = point;
  };
  const trackPointer = (event, point = {x:event.clientX, y:event.clientY}) => {
    interaction.move(event, point);
    if (event.pointerType === 'touch') return;
    lastPointer = point;
    observeHoverVisit(event, point, rail.contains(event.target));
    releaseIfOutside();
  };
  const finishPointer = (event, point = localPoint(event)) => {
    // Observe the release position before clearing its press. If pointer
    // capture hid all intermediate events, release inside still consumes a
    // blocked visit instead of turning the delayed pointerenter into intent.
    observeHoverVisit(event, point);
    const result = interaction.finish(event, point, insidePanel(point));
    if (event.pointerType !== 'touch') lastPointer = point;
    // The spatial buffer is only pointer/scrollbar tolerance. An intentional
    // outside click dismisses against the visible panel, even within it.
    if (expanded && result.dismiss) setExpanded(false);
    else releaseIfOutside();
  };
  const keyDown = (event, inside = false) => {
    interaction.keyDown(event);
    if (expanded && !inside) setExpanded(false);
  };
  function observeDocument(doc, pointForEvent, inHost, signal) {
    const capture = {capture:true, signal};
    doc.addEventListener('pointerdown', event => startPointer(event, pointForEvent(event)), capture);
    doc.addEventListener('pointermove', event => trackPointer(event, pointForEvent(event)), {passive:true, capture:true, signal});
    doc.addEventListener('pointerup', event => finishPointer(event, pointForEvent(event)), capture);
    doc.addEventListener('pointercancel', event => finishPointer(event, pointForEvent(event)), capture);
    doc.addEventListener('keydown', event => keyDown(event, inHost && rail.contains(event.target)), capture);
    doc.addEventListener('keyup', event => interaction.keyUp(event), capture);
    doc.addEventListener('dragstart', () => interaction.dragStart(), capture);
    doc.addEventListener('dragover', event => {
      interaction.dragStart();
      const point = pointForEvent(event);
      lastPointer = point;
      observeHoverVisit(event, point);
      releaseIfOutside();
    }, capture);
    const finishDrag = event => {
      const point = pointForEvent(event);
      lastPointer = point;
      observeHoverVisit(event, point);
      interaction.dragEnd(); releaseIfOutside();
    };
    doc.addEventListener('dragend', finishDrag, capture);
    doc.addEventListener('drop', finishDrag, capture);
    // Assistive activation may emit click without a preceding pointer/key
    // event. Real pointer clicks were already classified at pointerup, so a
    // trailing click from text selection must not turn a drag into dismissal.
    doc.addEventListener('click', event => {
      if (event.detail === 0 && expanded && !(inHost && rail.contains(event.target))) setExpanded(false);
    }, capture);
  }
  observeDocument(document, localPoint, true);
  // Pointer events stop at a document boundary. The reference is a same-origin
  // iframe, so crossing into it while still inside the release buffer used to
  // leave the rail expanded forever. Continue observing in that document and
  // translate its coordinates back into the visible host viewport.
  document.querySelectorAll('iframe').forEach(frame => {
    let frameLife = null;
    const pointInHost = event => pointerBoundary.fromFrame(
      {x:event.clientX,y:event.clientY},frame.getBoundingClientRect(),
      {width:frame.offsetWidth,height:frame.offsetHeight,borderLeft:frame.clientLeft,borderTop:frame.clientTop});
    const connect = () => {
      frameLife?.abort(); frameLife = null;
      let doc;
      try { doc = frame.contentDocument; } catch { return; }
      if (!doc) return;
      frameLife = new AbortController();
      observeDocument(doc, pointInHost, false, frameLife.signal);
    };
    frame.addEventListener('load',connect);
    connect();
  });
  const clearInterruptedInput = () => {
    interaction.reset(); lastPointer = null; releaseIfOutside();
  };
  window.addEventListener('blur', () => queueMicrotask(() => {
    // Focusing the embedded reference does not leave the application. Its
    // document continues the same gesture/key state through the listeners above.
    if (!document.hasFocus()) clearInterruptedInput();
  }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInterruptedInput();
  });
  rail.addEventListener('focusin', event => {
    if (!restoringCollapsedFocus && event.target.matches(':focus-visible')) setExpanded(true);
  });
  rail.addEventListener('focusout', () => requestAnimationFrame(() => {
    if (!rail.contains(document.activeElement)) releaseIfOutside();
  }));
  rail.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !expanded) return;
    event.preventDefault(); event.stopPropagation();
    setExpanded(false);
    restoringCollapsedFocus = true;
    switcher.focus({ preventScroll:true });
    restoringCollapsedFocus = false;
  });
  switcher.addEventListener('click', () => setExpanded(!expanded));

  function finishClose() {
    clearTimeout(closeTimer); closeTimer = 0;
    cancelAnimationFrame(openFrame); openFrame = 0;
    if (dialog.open) dialog.close();
    cleanup();
  }
  function cleanup() {
    root.removeAttribute('data-mobile-menu-open');
    dialog.dataset.open = 'false';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.dataset.open = 'false';
    closeButton.dataset.open = 'false';
    closing = false;
    if (focusAfterClose === 'route') {
      const heading = document.querySelector('.view:not([hidden]) h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll:true }); }
    } else if (focusAfterClose === 'trigger' && mobile.matches) {
      trigger.focus({ preventScroll:true });
    }
    focusAfterClose = 'none';
    window.ControlFocus?.schedule();
  }
  function close(options = {}) {
    if (!dialog.open) return;
    focusAfterClose = options.route ? 'route' : options.restoreFocus === false ? 'none' : 'trigger';
    dialog.dataset.open = 'false';
    trigger.dataset.open = 'false';
    closeButton.dataset.open = 'false';
    if (options.instant || reduced()) { finishClose(); return; }
    if (closing) return;
    closing = true;
    // Fallback covers interrupted transitions; the normal path is transitionend.
    closeTimer = setTimeout(finishClose, 340);
  }
  function open() {
    if (!mobile.matches) return;
    if (dialog.open) {
      if (!closing) return;
      // A second tap reverses the outgoing plane from its current position.
      clearTimeout(closeTimer); closeTimer = 0;
      closing = false; focusAfterClose = 'trigger';
      dialog.dataset.open = 'true';
      trigger.dataset.open = 'true';
      closeButton.dataset.open = 'true';
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    closing = false; focusAfterClose = 'trigger';
    root.dataset.mobileMenuOpen = 'true';
    dialog.dataset.open = 'false';
    dialog.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    trigger.dataset.open = 'true';
    closeButton.dataset.open = 'true';
    closeButton.focus({ preventScroll:true });
    // Commit the closed endpoint before opening, including first invocation.
    dialog.querySelector('.terminal-mobile-panel').getBoundingClientRect();
    openFrame = requestAnimationFrame(() => { openFrame = 0; if (dialog.open && !closing) dialog.dataset.open = 'true'; });
  }
  trigger.addEventListener('click', open);
  closeButton.addEventListener('click', () => closing ? open() : close());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => { if (!dialog.open) cleanup(); });
  dialog.querySelector('.terminal-mobile-panel').addEventListener('transitionend', event => {
    if (closing && event.target === event.currentTarget && event.propertyName === 'transform') finishClose();
  });
  window.ModalBackdrop.bind(dialog, { closeButton });
  dialog.addEventListener('click', event => {
    const link = event.target.closest('a[data-route]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (closing) { event.preventDefault(); event.stopPropagation(); return; }
    // The router changes the workspace immediately; the menu's separate plane
    // then leaves over it. Routing deliberately excludes this dialog from its
    // generic immediate-dismiss loop.
    if (link.dataset.route === window.TerminalRouter.current) close();
    else close({ route:true });
  });
  window.addEventListener('terminal:route', event => {
    positionSelection();
    if (dialog.open && event.detail?.previous !== event.detail?.path) close({ route:true });
  });
  function breakpointChanged() {
    interaction.reset(); interaction.leave(); lastPointer = null;
    rail.dataset.ready = 'false';
    setExpanded(false);
    if (!mobile.matches) close({ instant:true, restoreFocus:false });
    positionSelection();
    requestAnimationFrame(() => { rail.dataset.ready = 'true'; });
  }
  mobile.addEventListener('change', breakpointChanged);
  window.addEventListener('resize', positionSelection);
  document.fonts?.ready.then(positionSelection);
  function motionChanged() { if (reduced() && closing) finishClose(); }
  systemMotion.addEventListener('change', motionChanged);
  new MutationObserver(motionChanged).observe(root, { attributes:true, attributeFilter:['data-motion'] });
  window.TerminalNavigation = Object.freeze({ close });
  setExpanded(false);
  positionSelection();
  requestAnimationFrame(() => { positionSelection(); rail.dataset.ready = 'true'; });
})();
