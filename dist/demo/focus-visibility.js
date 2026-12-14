/* Focus visibility belongs to the shared interaction layer.
   Physical clearance is provided by CSS layout; this module only reveals the
   complete focus footprint when focus, content or viewport geometry changes.
   It never paints a floating ring or reacts to ordinary manual scrolling. */
(function () {
  'use strict';
  const controls = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="tab"],[tabindex="0"]';
  let pending = 0;

  function owner(element) {
    if (element.matches('.cb206__input,.cbshape__input')) {
      return { surface: element.parentElement.querySelector('[data-focus-target]'), reserved: true };
    }
    return {
      surface: element.closest('[data-focus-surface]') ||
        (element.matches('.inventory-search input') ? element.closest('.inventory-search') : element),
      reserved: false
    };
  }

  function footprint(element) {
    const target = owner(element);
    if (!target.surface) return null;
    const rect = target.surface.getBoundingClientRect();
    const style = getComputedStyle(target.surface);
    const extra = target.reserved ? 0 :
      (parseFloat(style.getPropertyValue('--focus-ring-width')) || 2) +
      (parseFloat(style.getPropertyValue('--focus-ring-gap')) || 3) + 1;
    return { left: rect.left - extra, right: rect.right + extra,
      top: rect.top - extra, bottom: rect.bottom + extra };
  }

  function movement(start, end, low, high) {
    if (end - start > high - low) return start < low || start > high ? start - low : 0;
    return start < low ? start - low : end > high ? end - high : 0;
  }

  function reveal(element = document.activeElement) {
    if (!(element instanceof Element) || !element.matches(controls) ||
        !element.isConnected || element.closest('[hidden]') || !element.getClientRects().length) return;
    const target = owner(element).surface;
    if (!target) return;
    let fixed = getComputedStyle(target).position === 'fixed';
    for (let parent = target.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (style.position === 'fixed') fixed = true;
      const scrollX = /^(auto|scroll)$/.test(style.overflowX) && parent.scrollWidth > parent.clientWidth;
      const scrollY = /^(auto|scroll)$/.test(style.overflowY) && parent.scrollHeight > parent.clientHeight;
      if (!scrollX && !scrollY) continue;
      const rect = parent.getBoundingClientRect();
      const bounds = footprint(element);
      const left = rect.left + parent.clientLeft;
      let top = rect.top + parent.clientTop;
      // A table's sticky header belongs to the scrollport, but occludes its
      // body. Reveal the whole detached ring below the real visible header,
      // not merely somewhere inside the scroll container's outer rectangle.
      const table = parent.matches('.suite-scroll,.table-scroll') ? [...parent.children].find(child => child.tagName === 'TABLE') : null;
      const head = table?.tHead;
      if (head && !head.contains(element) && getComputedStyle(head).position === 'sticky') {
        const headerRect = head.getBoundingClientRect();
        if (headerRect.bottom > top && headerRect.top < top + parent.clientHeight) top = Math.min(headerRect.bottom, top + parent.clientHeight);
      }
      const dx = scrollX ? movement(bounds.left, bounds.right, left, left + parent.clientWidth) : 0;
      const dy = scrollY ? movement(bounds.top, bounds.bottom, top, rect.top + parent.clientTop + parent.clientHeight) : 0;
      if (Math.abs(dx) > .5 || Math.abs(dy) > .5) parent.scrollBy({ left: dx, top: dy, behavior: 'instant' });
    }

    // Native modal dialogs own their scroll region; scrolling the background
    // document must not be used to reveal a control in the top layer.
    // A fixed surface already lives in viewport coordinates. Scrolling the
    // document cannot reveal it and would move unrelated work underneath.
    if (fixed || element.closest('dialog[open]')) return;
    const viewport = window.visualViewport;
    const left = viewport ? viewport.offsetLeft : 0;
    let top = viewport ? viewport.offsetTop : 0;
    const right = left + (viewport ? viewport.width : document.documentElement.clientWidth);
    const bottom = top + (viewport ? viewport.height : window.innerHeight);
    // The optional comparison shell reserves a fixed strip above the app.
    // Include its actual visible edge before measuring a sticky ERP header.
    const topOccluder = document.querySelector('[data-focus-occluder="top"]');
    if (topOccluder && !topOccluder.contains(element)) {
      const rect = topOccluder.getBoundingClientRect();
      if (rect.top <= top + .5 && rect.bottom > top) top = rect.bottom;
    }
    const header = document.querySelector('.topbar');
    if (header && !header.contains(element) && getComputedStyle(header).position === 'sticky') {
      const rect = header.getBoundingClientRect();
      if (rect.top <= top && rect.bottom > top) top = rect.bottom;
    }
    const bounds = footprint(element);
    const dx = movement(bounds.left, bounds.right, left, right);
    const dy = movement(bounds.top, bounds.bottom, top, bottom);
    if (Math.abs(dx) > .5 || Math.abs(dy) > .5) window.scrollBy({ left: dx, top: dy, behavior: 'instant' });
  }

  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => { pending = 0; reveal(); });
  }
  document.addEventListener('focusin', schedule);
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  window.ControlFocus = Object.freeze({ reveal, schedule });
})();
