/* Backdrop activation follows the modal's existing header Close button.
   No independent close(), submit(), confirmation, or business mutation path. */
(function () {
  'use strict';
  const bound = new WeakSet();

  function bind(dialog, options) {
    if (bound.has(dialog)) return;
    bound.add(dialog);
    let press = null;
    let releasedOutside = false;
    const panel = () => typeof options.panel === 'function' ? options.panel() : options.panel || dialog;
    const reset = () => { press = null; releasedOutside = false; };

    function outside(event) {
      if (!dialog.open || event.target !== dialog) return false;
      const surface = panel();
      if (!surface) return false;
      const rect = surface.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX >= rect.right ||
        event.clientY < rect.top || event.clientY >= rect.bottom;
    }

    dialog.addEventListener('pointerdown', event => {
      reset();
      if (event.isPrimary && event.button === 0 && outside(event)) {
        press = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    });
    dialog.addEventListener('pointermove', event => {
      if (press && event.pointerId === press.id &&
          Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) reset();
    });
    dialog.addEventListener('pointerup', event => {
      releasedOutside = !!press && event.pointerId === press.id &&
        event.button === 0 && outside(event) &&
        Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 8;
      press = null;
    });
    dialog.addEventListener('pointercancel', reset);
    dialog.addEventListener('close', reset);
    dialog.addEventListener('click', event => {
      const dismiss = releasedOutside && event.button === 0 && event.detail > 0 && outside(event);
      reset();
      if (!dismiss) return;
      event.preventDefault();
      event.stopPropagation();
      const button = typeof options.closeButton === 'function' ? options.closeButton() : options.closeButton;
      // Native .click() honors disabled buttons and runs the exact same handler,
      // including any close guard, cleanup, return value and focus restoration.
      if (button && !button.disabled && button.getAttribute('aria-disabled') !== 'true') button.click();
    });
  }

  window.ModalBackdrop = Object.freeze({ bind });
})();
