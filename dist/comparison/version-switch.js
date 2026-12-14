/* Navigate between complete source editions. No data or form interception. */
(function () {
  'use strict';
  const script = document.currentScript;
  const edition = script?.dataset.version;
  if (!script || !['approved', 'revised'].includes(edition) || document.querySelector('.st-version-switch')) return;

  const root = document.documentElement;
  const siteRoot = new URL('../', script.src);
  const destinations = {
    approved: new URL('approved/', siteRoot),
    revised: new URL('./', siteRoot)
  };
  root.classList.add('st-version-enabled');
  // The comparison edition is independent of each frozen implementation's
  // style scope. Promoting a release must not disable its scoped components.
  root.dataset.stEdition = edition;
  if (!root.dataset.stVersion) root.dataset.stVersion = edition;

  const bar = document.createElement('nav');
  bar.className = 'st-version-switch';
  bar.setAttribute('aria-label', 'Demo version');
  bar.setAttribute('data-focus-occluder', 'top');
  const caption = document.createElement('span');
  caption.className = 'st-version-switch__caption';
  caption.textContent = 'Demo version';
  const group = document.createElement('div');
  group.className = 'st-version-switch__links';
  const links = [];

  [['approved', 'Previously approved'], ['revised', 'Revised']].forEach(([version, label]) => {
    const link = document.createElement('a');
    link.className = 'st-version-switch__link';
    link.dataset.stVersion = version;
    link.textContent = label;
    if (version === edition) link.setAttribute('aria-current', 'page');
    group.append(link);
    links.push(link);
  });
  bar.append(caption, group);
  document.body.prepend(bar);

  function updateLinks() {
    const route = window.TerminalRouter?.current;
    const hash = typeof route === 'string' && route.startsWith('/') ? route : location.hash || '/home';
    const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
    links.forEach(link => {
      const destination = new URL(destinations[link.dataset.stVersion]);
      destination.search = location.search;
      destination.searchParams.set('mode', theme);
      destination.hash = hash;
      link.href = destination.href;
    });
  }

  bar.addEventListener('click', event => {
    const link = event.target.closest('.st-version-switch__link');
    if (!link || !bar.contains(link)) return;
    updateLinks();
    // The selected edition should not reload and discard in-memory work.
    // All other activations retain normal browser navigation and unload guards.
    if (link.dataset.stVersion === edition && event.button === 0 &&
        !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
    }
  });
  window.addEventListener('terminal:route', updateLinks);
  window.addEventListener('hashchange', updateLinks);
  window.addEventListener('popstate', updateLinks);
  window.addEventListener('pageshow', updateLinks);
  new MutationObserver(updateLinks).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  updateLinks();
})();
