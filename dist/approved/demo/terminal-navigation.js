/* Source-matched pointer choreography with explicit keyboard/touch fallbacks.
   No stored expansion preference and no workspace reflow. Mobile uses a native
   dialog; every user dismissal goes through the same close function. */
(function () {
  'use strict';
  const root = document.documentElement;
  const rail = document.getElementById('terminal-navigation');
  const links = rail.querySelector('.terminal-nav-links');
  const selection = rail.querySelector('.terminal-nav-selection');
  const switcher = document.getElementById('desktop-navigation-toggle');
  const trigger = document.getElementById('mobile-navigation-toggle');
  const dialog = document.getElementById('terminal-mobile-menu');
  const mobileLinks = dialog.querySelector('.terminal-mobile-links');
  const closeButton = dialog.querySelector('[data-navigation-close]');
  const mobile = matchMedia('(orientation: portrait), (max-width: 760px)');
  const hover = matchMedia('(hover: hover)');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => root.dataset.motion === 'reduced' || systemMotion.matches;
  let expanded = false;
  let restoringCollapsedFocus = false;
  let closing = false;
  let closeTimer = 0;
  let openFrame = 0;
  let focusAfterClose = 'trigger';

  // One canonical module list, with a second presentation for the native modal.
  links.querySelectorAll('a[data-module]').forEach(link => mobileLinks.append(link.cloneNode(true)));

  function setExpanded(value) {
    expanded = !!value && !mobile.matches;
    rail.dataset.expanded = String(expanded);
    switcher.setAttribute('aria-expanded', String(expanded));
    const label = expanded ? 'Collapse navigation' : 'Expand navigation';
    switcher.setAttribute('aria-label', label);
    switcher.title = label;
    switcher.querySelector('span').textContent = label;
  }
  function positionSelection() {
    const active = links.querySelector('[aria-current="page"]');
    selection.hidden = !active;
    if (!active || mobile.matches || !active.offsetHeight) return;
    selection.style.transform = 'translateY(' + active.offsetTop + 'px)';
    selection.style.height = active.offsetHeight + 'px';
  }
  rail.addEventListener('pointerenter', event => {
    if (hover.matches && event.pointerType !== 'touch') setExpanded(true);
  });
  rail.addEventListener('pointerleave', event => {
    const keyboardFocus = rail.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    if (hover.matches && event.pointerType !== 'touch' && !keyboardFocus) setExpanded(false);
  });
  rail.addEventListener('focusin', event => {
    if (!restoringCollapsedFocus && event.target.matches(':focus-visible')) setExpanded(true);
  });
  rail.addEventListener('focusout', () => requestAnimationFrame(() => {
    if (!rail.contains(document.activeElement) && !rail.matches(':hover')) setExpanded(false);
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
