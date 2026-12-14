(function () {
  'use strict';

  // Keep the real buttons (and their IDs, listeners, and disabled states).
  // This component changes their presentation, not the paging logic.
  const svgNS = 'http://www.w3.org/2000/svg';

  function arrowButton(button, direction, label) {
    button.classList.add('ef-directional-button');
    button.dataset.direction = direction;
    button.setAttribute('aria-label', label);
    button.title = label;

    const icon = document.createElementNS(svgNS, 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', direction === 'previous' ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5');
    icon.append(path);
    button.replaceChildren(icon);
  }

  function pair(previousId, nextId, label, previousLabel, nextLabel) {
    const previous = document.getElementById(previousId);
    const next = document.getElementById(nextId);
    if (!previous || !next || previous.closest('.ef-directional-track')) return null;

    const host = previous.parentElement;
    if (next.parentElement !== host) return null;
    const track = document.createElement('div');
    track.className = 'ef-directional-track';
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', label);
    arrowButton(previous, 'previous', previousLabel);
    arrowButton(next, 'next', nextLabel);

    // Date/page context remains in the normal flow, outside the compact pair.
    // A wide stretched capsule would visually disconnect the two actions.
    track.append(previous, next);
    host.append(track);
    return { host, track };
  }

  function enhance() {
    const week = pair('ops-week-prev', 'ops-week-next', 'Change due date week', 'Previous due date week', 'Next due date week');
    if (week) {
      const context = document.getElementById('ops-week-label')?.parentElement;
      context?.classList.add('ef-week-context');
      if (context) context.after(week.track);
      const label = document.getElementById('ops-week-label');
      label?.setAttribute('aria-live', 'polite');
      label?.setAttribute('aria-atomic', 'true');
    }

    [
      ['sales-prev', 'sales-next', 'Sales order pages', 'Previous sales order page', 'Next sales order page'],
      ['cm-po-prev', 'cm-po-next', 'Purchase order pages', 'Previous purchase order page', 'Next purchase order page'],
      ['cm-inv-prev', 'cm-inv-next', 'Finance pages', 'Previous finance page', 'Next finance page'],
      ['an-page-prev', 'an-page-next', 'Report record pages', 'Previous report records page', 'Next report records page']
    ].forEach(config => {
      const group = pair(...config);
      group?.host.classList.add('ef-pager-controls');
    });

    // The official site's "More Intel" treatment is a secondary navigation
    // affordance. Forms keep the established in-game confirmation capsules.
    document.querySelectorAll('.suite-button[data-route]:not(.is-primary), .text-button[data-view]').forEach(button => {
      // This is a replacement presentation, not an extra layer on the legacy
      // text action. Its narrow-header padding must not erase the marker lane.
      button.classList.remove('text-button');
      button.classList.add('ef-intel-button');
      button.querySelectorAll(':scope > [aria-hidden="true"]').forEach(icon => { icon.hidden = true; });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance, { once: true });
  else enhance();
})();
