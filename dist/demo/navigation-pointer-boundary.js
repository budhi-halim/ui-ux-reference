/* ERP pointer tolerance, derived from the already approved scrollbar track.
   This is a release boundary only: it does not expand the hover target or
   intercept events in the neighbouring workspace. */
(function () {
  'use strict';
  const trackFallback = 12; // scrollbars.css: approved 12px native drag rail.
  function releaseDistance(measuredTrack, styledTrack) {
    for (const value of [measuredTrack, styledTrack]) {
      if (Number.isFinite(value) && value > 0) return value;
    }
    return trackFallback;
  }
  function withinRelease(point, rect, distance) {
    if (!point || !rect || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
    return point.x >= rect.left - distance && point.x <= rect.right + distance &&
      point.y >= rect.top - distance && point.y <= rect.bottom + distance;
  }
  function unionBounds(rectangles) {
    const valid = rectangles.filter(rect => rect && ['left','right','top','bottom'].every(key => Number.isFinite(rect[key])) && rect.right > rect.left && rect.bottom > rect.top);
    if (!valid.length) return null;
    return {left:Math.min(...valid.map(r=>r.left)),right:Math.max(...valid.map(r=>r.right)),top:Math.min(...valid.map(r=>r.top)),bottom:Math.max(...valid.map(r=>r.bottom))};
  }
  function fromFrame(point, rect, layout = {}) {
    if (!point || !rect || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
    const scaleX = layout.width > 0 ? (rect.right - rect.left) / layout.width : 1;
    const scaleY = layout.height > 0 ? (rect.bottom - rect.top) / layout.height : 1;
    return {x:rect.left + (point.x + (layout.borderLeft || 0)) * scaleX,
      y:rect.top + (point.y + (layout.borderTop || 0)) * scaleY};
  }

  // Browser interaction policy, not a recovered game constant. Use the same
  // 8 CSS-pixel click/drag tolerance as the existing modal backdrop owner.
  // A rejected hover visit stays rejected until a real leave and re-entry;
  // finishing a selection or releasing a modifier cannot promote that visit.
  function createInteractionIntent() {
    const dragTolerance = 8;
    const keys = new Set();
    const presses = new Map();
    let visiting = false;
    let nativeDrag = false;
    let nativeDragFromPanel = false;
    const pointerKey = event => `${event.pointerType || 'mouse'}:${event.pointerId ?? 1}`;
    const keyName = event => event.code || event.key;
    const validPoint = point => point && Number.isFinite(point.x) && Number.isFinite(point.y);
    const updateDrag = (press, point) => {
      if (press && validPoint(press.start) && validPoint(point) &&
          Math.hypot(point.x - press.start.x, point.y - press.start.y) > dragTolerance) press.dragged = true;
    };
    function enter(event = {}) {
      if (visiting) return false;
      visiting = true;
      return !keys.size && !presses.size && !nativeDrag && !(event.buttons > 0) &&
        !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    }
    function press(event, point, fromPanel) {
      presses.set(pointerKey(event), {
        start:validPoint(point) ? {...point} : null,
        fromPanel:!!fromPanel,
        dragged:false,
      });
    }
    function move(event, point) {
      const id = pointerKey(event);
      const active = presses.get(id);
      updateDrag(active, point);
      // Recover from an OS/native-scrollbar release which did not deliver a
      // pointerup. Clearing the press does not promote an existing hover visit.
      if (event.buttons === 0) {
        presses.delete(id);
        // Native HTML dragging suppresses pointermove. A free pointer moving
        // again also recovers an external drag that ended outside the page.
        nativeDrag = false; nativeDragFromPanel = false;
      }
    }
    function adoptScrollbarDrag(event, point) {
      // Native scrollbar dragging can hide its pointerdown from the DOM. A
      // known outside-origin press must never acquire ownership by crossing
      // the rail; only an otherwise unobserved primary hold is adopted.
      const id = pointerKey(event);
      if (!(event.buttons & 1) || presses.has(id)) return;
      presses.set(id, {start:validPoint(point) ? {...point} : null, fromPanel:true, dragged:true});
    }
    function finish(event, point, insidePanel) {
      const id = pointerKey(event);
      const active = presses.get(id);
      updateDrag(active, point);
      presses.delete(id);
      const dragged = !!active?.dragged || nativeDrag;
      return {
        dragged,
        fromPanel:!!active?.fromPanel,
        dismiss:event.type !== 'pointercancel' && !dragged && !insidePanel,
      };
    }
    return Object.freeze({
      enter,
      leave() { visiting = false; },
      keyDown(event) { const key = keyName(event); if (key) keys.add(key); },
      keyUp(event) { keys.delete(keyName(event)); },
      press,
      move,
      finish,
      adoptScrollbarDrag,
      holdsPanel() { return nativeDragFromPanel || [...presses.values()].some(active => active.fromPanel); },
      dragStart() {
        nativeDrag = true;
        presses.forEach(active => { active.dragged = true; nativeDragFromPanel ||= active.fromPanel; });
      },
      dragEnd() { presses.clear(); nativeDrag = false; nativeDragFromPanel = false; },
      // Keep the visit latch on blur/cancel. Cleared input state is not fresh
      // hover intent; the next actual leave/re-entry or explicit control is.
      reset() { keys.clear(); presses.clear(); nativeDrag = false; nativeDragFromPanel = false; },
    });
  }
  globalThis.TerminalPointerBoundary = Object.freeze({ releaseDistance, withinRelease, unionBounds, fromFrame, createInteractionIntent });
})();
