/* Native table scroll owners retain one accessible header/column grid. This
   module names keyboard-scroll regions and measures the real sticky header;
   it does not resize or scroll a table in response to data refreshes. */
(function () {
  'use strict';
  if (document.documentElement.dataset.stVersion !== 'revised') return;
  const selector = '.suite-scroll, .table-scroll';
  const headers = new Map();
  const shell = [...document.querySelectorAll('[data-focus-occluder="top"], .topbar')];
  let queued = false;
  function sizeHeader(header, owner) {
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (!height) return;
    const value = height + 'px';
    if (owner.style.getPropertyValue('--table-header-height') !== value) owner.style.setProperty('--table-header-height', value);
  }
  const sizes = new ResizeObserver(entries => entries.forEach(entry => {
    const owner = headers.get(entry.target);
    if (owner) sizeHeader(entry.target, owner);
    else measureShell();
  }));
  function measureShell() {
    const height = shell.reduce((total, element) => total + element.getBoundingClientRect().height, 0);
    const value = Math.ceil(height) + 'px';
    if (document.documentElement.style.getPropertyValue('--table-shell-height') !== value) document.documentElement.style.setProperty('--table-shell-height', value);
  }
  function enhance() {
    queued = false;
    for (const [header, owner] of headers) {
      if (!header.isConnected || !owner.contains(header)) { sizes.unobserve(header); headers.delete(header); }
    }
    document.querySelectorAll(selector).forEach(owner => {
      if (owner.closest('.suite-table-motion-layer')) return;
      const table = [...owner.children].find(child => child.tagName === 'TABLE');
      if (!table?.tHead) return;
      const caption = table.caption?.textContent.trim();
      const heading = owner.closest('section, dialog')?.querySelector('h2, h3')?.textContent.trim();
      if (!owner.hasAttribute('tabindex')) owner.tabIndex = 0;
      if (!owner.hasAttribute('role')) owner.setAttribute('role', 'region');
      if (!owner.hasAttribute('aria-labelledby')) owner.setAttribute('aria-label', caption || heading || 'Data table');
      if (!headers.has(table.tHead)) { headers.set(table.tHead, owner); sizes.observe(table.tHead); }
      sizeHeader(table.tHead, owner);
    });
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(enhance); } }
  new MutationObserver(records => {
    if (records.some(record => !record.target.closest?.('.suite-table-motion-layer') &&
        (record.target.closest?.(selector) || [...record.addedNodes].some(node => node.nodeType === 1 && (node.matches(selector) || node.querySelector(selector)))))) schedule();
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener('terminal:route', schedule);
  shell.forEach(element => sizes.observe(element));
  measureShell();
  enhance();
})();
