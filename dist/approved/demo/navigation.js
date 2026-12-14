(function () {
  'use strict';
  const routes = {
    '/home': { view: 'home', title: 'Operations terminal', module: 'home', parent: null, crumbs: [['Terminal', '/home']] },
    '/sales': { view: 'sales', title: 'Sales orders', module: 'sales', parent: '/home', crumbs: [['Terminal', '/home'], ['Sales', '/sales']] },
    '/sales/SO-261116-042': { view: 'orders', title: 'Sales order', module: 'sales', parent: '/sales', crumbs: [['Sales', '/sales'], ['SO-261116-042', '/sales/SO-261116-042']] },
    '/sales/SO-261116-042/review': { view: 'review', title: 'Review order', module: 'sales', parent: '/sales/SO-261116-042', crumbs: [['Sales', '/sales'], ['SO-261116-042', '/sales/SO-261116-042'], ['Review', '/sales/SO-261116-042/review']] },
    '/production': { view: 'batches', title: 'Production batches', module: 'production', parent: '/home', crumbs: [['Terminal', '/home'], ['Production', '/production']] },
    '/production/PB-261116-03': { view: 'production', title: 'Batch workspace', module: 'production', parent: '/production', crumbs: [['Production', '/production'], ['PB-261116-03', '/production/PB-261116-03']] },
    '/inventory': { view: 'inventory', title: 'Inventory', module: 'inventory', parent: '/home', crumbs: [['Terminal', '/home'], ['Inventory', '/inventory']] },
    '/purchasing': { view: 'purchasing', title: 'Purchasing', module: 'purchasing', parent: '/home', crumbs: [['Terminal', '/home'], ['Purchasing', '/purchasing']] },
    '/finance': { view: 'finance', title: 'Finance', module: 'finance', parent: '/home', crumbs: [['Terminal', '/home'], ['Finance', '/finance']] },
    '/insights': { view: 'insights', title: 'Sales intelligence', module: 'insights', parent: '/home', crumbs: [['Terminal', '/home'], ['Reports', '/insights']] },
    '/planning': { view: 'planning', title: 'Production planning', module: 'production', parent: '/production', crumbs: [['Production', '/production'], ['Planning', '/planning']] },
    '/recipes': { view: 'recipes', title: 'Recipes and BOM', module: 'production', parent: '/production', crumbs: [['Production', '/production'], ['Recipes', '/recipes']] },
    '/contacts': { view: 'contacts', title: 'Customers and suppliers', module: 'contacts', parent: '/home', crumbs: [['Terminal', '/home'], ['Contacts', '/contacts']] },
    '/team': { view: 'team', title: 'Team and capacity', module: 'team', parent: '/home', crumbs: [['Terminal', '/home'], ['Team', '/team']] },
    '/movements': { view: 'movements', title: 'Stock movements', module: 'inventory', parent: '/inventory', crumbs: [['Inventory', '/inventory'], ['Stock movements', '/movements']] },
    '/activity': { view: 'activity', title: 'Activity', module: 'activity', parent: '/home', crumbs: [['Terminal', '/home'], ['Activity', '/activity']] }
  };
  const legacy = { production: '/production/PB-261116-03', orders: '/sales/SO-261116-042', inventory: '/inventory' };
  const positions = new Map();
  let current = null;
  let index = 0;
  let started = false;
  function pathFromURL() {
    const raw = decodeURIComponent(location.hash.slice(1));
    return routes[raw] ? raw : legacy[raw] || '/home';
  }
  function remember() {
    if (!current) return;
    positions.set(current, { y: window.scrollY, focus: document.activeElement, focusId: document.activeElement.id || null });
  }
  function render(path, options) {
    const route = routes[path];
    document.querySelectorAll('dialog[open]:not(.terminal-mobile-menu)').forEach(dialog => dialog.close());
    const previous = current;
    current = path;
    document.querySelectorAll('.view').forEach(view => {
      const active = view.id === 'view-' + route.view;
      view.hidden = !active;
      view.classList.remove('is-entering', 'erp-initial-entry');
    });
    document.querySelectorAll('.terminal-nav-link[data-module]').forEach(link => {
      const active = link.dataset.module === route.module;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    const context = document.getElementById('current-module');
    if (context) context.textContent = route.module === 'home' ? 'TERMINAL' : route.module === 'insights' ? 'REPORTS' : route.module.toUpperCase();
    const crumbs = document.getElementById('breadcrumbs');
    if (crumbs) {
      crumbs.replaceChildren();
      route.crumbs.forEach((item, i) => {
        const node = document.createElement(i === route.crumbs.length - 1 ? 'span' : 'a');
        node.textContent = item[0];
        if (node.tagName === 'A') { node.href = '#' + item[1]; node.dataset.route = item[1]; }
        else node.setAttribute('aria-current', 'page');
        crumbs.append(node);
      });
    }
    const back = document.getElementById('route-back');
    if (back) { back.disabled = !route.parent && index === 0; back.setAttribute('aria-label', route.parent ? 'Back to previous page' : 'Back'); }
    document.title = route.title + ' · Sweet Times';
    document.documentElement.dataset.route = route.view;
    const activeView = document.getElementById('view-' + route.view);
    if (options.animate && window.TerminalMotion) window.TerminalMotion.transition(activeView, { direction: options.direction || 'forward' });
    window.dispatchEvent(new CustomEvent('terminal:route', { detail: { path, previous, route, direction: options.direction } }));
    if (current !== path) return;
    const remembered = options.restore ? positions.get(path) : null;
    const heading = activeView.querySelector('h1');
    if (options.focus && heading) {
      const freshTarget = remembered && remembered.focusId ? document.getElementById(remembered.focusId) : null;
      const target = freshTarget && activeView.contains(freshTarget) ? freshTarget : remembered && remembered.focus && activeView.contains(remembered.focus) ? remembered.focus : heading;
      if (!target.matches('a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    window.scrollTo({ top: remembered ? remembered.y : 0, behavior: 'instant' });
    window.ControlFocus?.schedule();
  }
  function go(path, options) {
    options = options || {};
    if (!routes[path]) path = '/home';
    if (path === current && !options.replace) return;
    remember();
    const url = new URL(location.href);
    url.hash = path;
    if (!options.replace) index++;
    history[options.replace ? 'replaceState' : 'pushState']({ terminalIndex: index, route: path }, '', url);
    render(path, { animate: started, focus: started, restore: options.restore, direction: options.direction || 'forward' });
  }
  function back() {
    if (index > 0) history.back();
    else go(routes[current].parent || '/home', { replace: true, direction: 'back', restore: true });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-route], button[data-route], a[data-view], button[data-view], [data-back]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.matches('[disabled]')) return;
    event.preventDefault();
    if (link.hasAttribute('data-back')) back();
    else go(link.dataset.route || legacy[link.dataset.view] || '/home');
  });
  window.addEventListener('popstate', event => {
    if (!started) return;
    remember();
    const nextIndex = event.state && Number.isInteger(event.state.terminalIndex) ? event.state.terminalIndex : 0;
    const direction = nextIndex < index ? 'back' : 'forward';
    index = nextIndex;
    render(pathFromURL(), { animate: true, focus: true, restore: true, direction });
  });
  window.addEventListener('hashchange', () => {
    const path = pathFromURL();
    if (started && path !== current) { remember(); render(path, { animate: true, focus: true, direction: 'forward' }); }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open], details[open]')) return;
    if (event.target.matches('input,textarea,select,[contenteditable]')) return;
    if (current !== '/home') { event.preventDefault(); back(); }
  });
  window.TerminalRouter = Object.freeze({
    go, back,
    get current() { return current; },
    start() { if (started) return; index = history.state && Number.isInteger(history.state.terminalIndex) ? history.state.terminalIndex : 0; go(pathFromURL(), { replace: true }); started = true; },
    refresh() { if (current) window.dispatchEvent(new CustomEvent('terminal:route', { detail: { path: current, route: routes[current] } })); }
  });
})();
