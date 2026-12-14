/* Floating controls have a logical layout owner even when the Popover API
 * paints them in the top layer. A modal's body is that owner: its title,
 * close control and action footer remain outside the popup's allowed area.
 * In the workspace, main (or an explicit data-popup-boundary region) owns
 * overlays; a field label, grid cell or table row is not an overlay boundary.
 * Geometry uses client boxes, excluding borders and reserved scrollbars, and
 * intersects them with the visual viewport (including keyboard/pinch offsets).
 */
/** Pure placement policy shared by searchable and source-sort menus. Forced
 * directions are a preview choice; auto prefers below when the menu fits.
 * A very short owner becomes a contained sheet rather than inaccessible rows. */
export function placePopup(bounds,anchor,width,naturalHeight,minSideHeight,gap=8,direction='auto') {
  const below=Math.max(0,Math.min(bounds.height,bounds.bottom-anchor.bottom-gap));
  const above=Math.max(0,Math.min(bounds.height,anchor.top-gap-bounds.top));
  const requested=['up','down'].includes(direction)?direction:'auto';
  const useBelow=requested==='down'||(requested==='auto'&&(naturalHeight<=below||(naturalHeight>above&&below>=above)));
  const side=useBelow?below:above;
  const sheet=anchor.bottom<bounds.top||anchor.top>bounds.bottom||(requested==='auto'?Math.max(below,above):side)<minSideHeight;
  const room=sheet?bounds.height:side;
  const fittedWidth=Math.max(0,Math.min(width,bounds.width)),height=Math.max(0,Math.min(naturalHeight,room));
  const desiredTop=sheet?bounds.top:useBelow?anchor.bottom+gap:anchor.top-gap-height;
  return {width:fittedWidth,height,left:Math.max(bounds.left,Math.min(anchor.left,bounds.right-fittedWidth)),top:Math.max(bounds.top,Math.min(desiredTop,bounds.bottom-height)),direction:sheet?'sheet':useBelow?'below':'above',requestedDirection:requested};
}
export const PopupBoundary = (() => {
  'use strict';
  const bodySelector = '[data-popup-boundary],.a-dialog-body,.suite-modal-body,.game-dialog-body';
  const headSelector = '[data-dialog-header],.suite-modal-head,.game-dialog-head,.dialog-header';
  const footSelector = '[data-dialog-footer],.suite-modal-actions,.game-dialog-actions,.dialog-actions';
  function clientBox(element) {
    const rect = element.getBoundingClientRect();
    // CSS dialog entrance animations may scale the client box. Popovers do
    // not inherit that transform, so use its rendered dimensions here.
    const sx = element.offsetWidth ? rect.width / element.offsetWidth : 1;
    const sy = element.offsetHeight ? rect.height / element.offsetHeight : 1;
    const left = rect.left + element.clientLeft * sx, top = rect.top + element.clientTop * sy;
    return { left, top, right: left + element.clientWidth * sx, bottom: top + element.clientHeight * sy };
  }
  function intersect(a, b) {
    const left = Math.max(a.left, b.left), top = Math.max(a.top, b.top);
    return { left, top, right: Math.max(left, Math.min(a.right, b.right)), bottom: Math.max(top, Math.min(a.bottom, b.bottom)) };
  }
  function ownerFor(anchor) {
    const modal = anchor.closest('dialog,[role="dialog"][aria-modal="true"]');
    if (modal) {
      const body = anchor.closest(bodySelector);
      return { kind: 'modal', modal, owner: body && modal.contains(body) ? body : modal };
    }
    return { kind: 'workspace', modal: null, owner: anchor.closest('[data-popup-boundary],main,[role="main"]') };
  }
  function measure(anchor, gutter = 10) {
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const width = viewport?.width ?? document.documentElement.clientWidth;
    const height = viewport?.height ?? innerHeight;
    const context = ownerFor(anchor);
    let box = { left, top, right: left + width, bottom: top + height };
    if (context.modal) box = intersect(box, clientBox(context.modal));
    if (context.owner) box = intersect(box, clientBox(context.owner));
    // Third-party dialogs without a body wrapper still reserve visible chrome.
    if (context.modal && context.modal === context.owner) {
      for (const head of context.modal.querySelectorAll(headSelector)) {
        if (head.contains(anchor) || !head.getClientRects().length) continue;
        box.top = Math.min(box.bottom, Math.max(box.top, head.getBoundingClientRect().bottom));
      }
      for (const foot of context.modal.querySelectorAll(footSelector)) {
        if (foot.contains(anchor) || !foot.getClientRects().length) continue;
        box.bottom = Math.max(box.top, Math.min(box.bottom, foot.getBoundingClientRect().top));
      }
    }
    const insetX = Math.min(gutter, (box.right - box.left) / 2), insetY = Math.min(gutter, (box.bottom - box.top) / 2);
    box = { left: box.left + insetX, top: box.top + insetY, right: box.right - insetX, bottom: box.bottom - insetY };
    return { ...context, ...box, width: Math.max(0, box.right - box.left), height: Math.max(0, box.bottom - box.top) };
  }
  const place = placePopup;
  function reveal(scroller, target, clearance = 6) {
    if (!scroller || !target) return;
    const box = clientBox(scroller), rect = target.getBoundingClientRect();
    if (rect.top - clearance < box.top) scroller.scrollTop -= box.top - rect.top + clearance;
    else if (rect.bottom + clearance > box.bottom) scroller.scrollTop += rect.bottom + clearance - box.bottom;
  }
  function watch(anchor, update) {
    const elements = [];
    for (let node = anchor; node instanceof Element; node = node.parentElement) elements.push(node);
    let frame = 0, disposed = false;
    function schedule() { if (!disposed && !frame) frame = requestAnimationFrame(tick); }
    function onScroll(event) { if (event.target === document || elements.includes(event.target)) schedule(); }
    function tick() {
      frame = 0;
      if (disposed) return;
      update();
      // ResizeObserver does not observe transforms. Follow an owner's active
      // entrance/exit movement, then stop sampling when it has settled.
      if (elements.some(node => node.getAnimations?.().some(animation => animation.playState === 'running'))) schedule();
    }
    const observer = new ResizeObserver(schedule);
    elements.forEach(node => { observer.observe(node); node.addEventListener('transitionrun', schedule); node.addEventListener('animationstart', schedule); });
    window.addEventListener('resize', schedule);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    schedule();
    return () => {
      disposed = true; if (frame) cancelAnimationFrame(frame); observer.disconnect();
      elements.forEach(node => { node.removeEventListener('transitionrun', schedule); node.removeEventListener('animationstart', schedule); });
      window.removeEventListener('resize', schedule); document.removeEventListener('scroll', onScroll, true);
      window.visualViewport?.removeEventListener('resize', schedule); window.visualViewport?.removeEventListener('scroll', schedule);
    };
  }
  return Object.freeze({ measure, place, reveal, watch });
})();
