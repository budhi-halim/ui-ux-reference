(function () {
  'use strict';
  const routes = {
    '/home': { view: 'home', title: 'Operations terminal', module: 'home', parent: null, crumbs: [['Terminal', '/home']] },
    '/sales': { view: 'sales', title: 'Sales orders', module: 'sales', parent: '/home', crumbs: [['Terminal', '/home'], ['Sales', '/sales']] },
    '/sales/SO-261116-042': { view: 'orders', title: 'Sales order', module: 'sales', parent: '/sales', crumbs: [['Sales', '/sales'], ['SO-261116-042', '/sales/SO-261116-042']] },
    '/sales/SO-261116-042/review': { view: 'review', title: 'Review order', module: 'sales', parent: '/sales/SO-261116-042', crumbs: [['Sales', '/sales'], ['SO-261116-042', '/sales/SO-261116-042'], ['Review', '/sales/SO-261116-042/review']] },
    '/production': { view: 'batches', title: 'Production batches', module: 'production', family: 'production', parent: '/home', crumbs: [['Terminal', '/home'], ['Production', '/production']] },
    '/production/PB-261116-03': { view: 'production', title: 'Batch workspace', module: 'production', parent: '/production', crumbs: [['Production', '/production'], ['PB-261116-03', '/production/PB-261116-03']] },
    '/inventory': { view: 'inventory', title: 'Inventory', module: 'inventory', family: 'inventory', parent: '/home', crumbs: [['Terminal', '/home'], ['Inventory', '/inventory']] },
    '/purchasing': { view: 'purchasing', title: 'Purchasing', module: 'purchasing', parent: '/home', crumbs: [['Terminal', '/home'], ['Purchasing', '/purchasing']] },
    '/finance': { view: 'finance', title: 'Finance', module: 'finance', parent: '/home', crumbs: [['Terminal', '/home'], ['Finance', '/finance']] },
    '/insights': { view: 'insights', title: 'Sales intelligence', module: 'insights', parent: '/home', crumbs: [['Terminal', '/home'], ['Reports', '/insights']] },
    '/planning': { view: 'planning', title: 'Production planning', module: 'production', family: 'production', parent: '/production', crumbs: [['Production', '/production'], ['Planning', '/planning']] },
    '/recipes': { view: 'recipes', title: 'Recipes and BOM', module: 'production', family: 'production', parent: '/production', crumbs: [['Production', '/production'], ['Recipes', '/recipes']] },
    '/contacts': { view: 'contacts', title: 'Customers and suppliers', module: 'contacts', parent: '/home', crumbs: [['Terminal', '/home'], ['Contacts', '/contacts']] },
    '/team': { view: 'team', title: 'Team and capacity', module: 'team', parent: '/home', crumbs: [['Terminal', '/home'], ['Team', '/team']] },
    '/movements': { view: 'movements', title: 'Stock movements', module: 'inventory', family: 'inventory', parent: '/inventory', crumbs: [['Inventory', '/inventory'], ['Stock movements', '/movements']] },
    '/endfield': { view: 'endfield', title: 'Endfield UI / UX reference', module: 'endfield', parent: '/home', crumbs: [['Terminal', '/home'], ['Endfield UI / UX', '/endfield']] },
    '/notifications': { view: 'notifications', title: 'Notification testing', module: 'notifications', parent: '/home', crumbs: [['Terminal', '/home'], ['Notifications', '/notifications']] },
    '/activity': { view: 'activity', title: 'Activity', module: 'activity', parent: '/home', crumbs: [['Terminal', '/home'], ['Activity', '/activity']] }
  };
  const legacy = { production: '/production/PB-261116-03', orders: '/sales/SO-261116-042', inventory: '/inventory' };
  const positions = new Map();
  const historyPositions = new Map();
  let current = null;
  let index = 0;
  let started = false;
  let positionTimer = 0;
  // The router owns restoration. Browser restoration must not compete with
  // the remembered route position after a Back/Forward render.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function pathFromURL() {
    const raw = decodeURIComponent(location.hash.slice(1));
    return routes[raw] ? raw : legacy[raw] || '/home';
  }
  function remember() {
    if (!current) return;
    let focus = document.activeElement;
    const workspace = focus.closest('[data-route-family]');
    // A clicked destination link may already own focus before click bubbles to
    // the router. Save the source tab, not the next route's link, for history.
    if (workspace) focus = workspace.querySelector('a[aria-current="page"]') || focus;
    const position = { x: window.scrollX, y: window.scrollY, focus, focusId: focus.id || null };
    positions.set(current, position);
    historyPositions.set(index, position);
    // Only persist into the entry that is still current in the browser. A
    // popstate handler remembers the source after the browser has already
    // activated the destination entry, so it must not overwrite that entry.
    if (history.state?.terminalIndex === index && history.state?.route === current) {
      const saved = { x: position.x, y: position.y, focusId: position.focusId };
      history.replaceState({ ...history.state, terminalPosition: saved }, '');
    }
  }
  function savedPosition(state) {
    const saved = state && state.terminalPosition;
    return saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)
      ? { x: saved.x, y: saved.y, focusId: typeof saved.focusId === 'string' ? saved.focusId : null }
      : null;
  }
  function syncWorkspaceNavigation(route, path) {
    document.querySelectorAll('[data-route-family]').forEach(nav => {
      const active = nav.dataset.routeFamily === route.family;
      nav.hidden = !active;
      nav.querySelectorAll('a[data-route]').forEach(link => {
        if (active && link.dataset.route === path) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    });
    if (route.family) document.documentElement.dataset.workspaceFamily = route.family;
    else delete document.documentElement.dataset.workspaceFamily;
  }
  function render(path, options) {
    const route = routes[path];
    const previous = current;
    const vector = window.TerminalMotion?.direction.forRoute({ from:previous, to:path, family:route.family && routes[previous]?.family === route.family ? route.family : null, fromModule:routes[previous]?.module, toModule:route.module, origin:options.origin, fallback:options.direction });
    const sameFamily = route.family && routes[previous]?.family === route.family;
    const workspace = route.family && document.querySelector('[data-route-family="' + route.family + '"]');
    // Workspace tabs are one persistent selector above all contextual titles.
    // Capture its viewport anchor before changing the content. This also covers
    // responsive breadcrumb wrapping without hard-coded header heights.
    const local = Boolean(options.workspace && sameFamily && workspace && !workspace.hidden);
    const anchor = local ? { top: workspace.getBoundingClientRect().top, x: window.scrollX } : null;
    document.querySelectorAll('dialog[open]:not(.terminal-mobile-menu)').forEach(dialog => dialog.close());
    current = path;
    syncWorkspaceNavigation(route, path);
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
    const direction = local ? 'section' : options.direction || 'forward';
    if (options.animate && route.view !== 'endfield' && window.TerminalMotion) window.TerminalMotion.transition(activeView, { direction, vector });
    window.dispatchEvent(new CustomEvent('terminal:route', { detail: { path, previous, route, direction, vector, workspace: local } }));
    if (current !== path) return;
    const remembered = options.restore
      ? (options.history ? historyPositions.get(index) || options.position : positions.get(path) || options.position)
      : null;
    const heading = activeView.querySelector('h1');
    if (options.focus && heading) {
      const freshTarget = remembered && remembered.focusId ? document.getElementById(remembered.focusId) : null;
      const belongsToWorkspace = target => target && target.isConnected &&
        (activeView.contains(target) || (workspace && !workspace.hidden && workspace.contains(target)));
      const restoredTarget = belongsToWorkspace(freshTarget) ? freshTarget :
        remembered && belongsToWorkspace(remembered.focus) ? remembered.focus : null;
      const selectedLink = workspace && workspace.querySelector('a[aria-current="page"]');
      const target = restoredTarget || (local && selectedLink) || heading;
      if (!target.matches('a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    if (remembered) {
      window.scrollTo({ left: remembered.x || 0, top: remembered.y, behavior: 'instant' });
    } else if (anchor) {
      const top = window.scrollY + workspace.getBoundingClientRect().top - anchor.top;
      window.scrollTo({ left: anchor.x, top: Math.max(0, top), behavior: 'instant' });
    } else {
      window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    }
    const announcement = document.getElementById('workspace-announcement');
    if (announcement) announcement.textContent = local ? route.title : '';
    remember();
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
    render(path, { animate: started, focus: started, restore: options.restore, position: options.position, workspace: options.workspace, origin:options.origin, direction: options.direction || 'forward' });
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
    else go(link.dataset.route || legacy[link.dataset.view] || '/home', { workspace: Boolean(link.closest('[data-route-family]')), origin:link });
  });
  window.addEventListener('popstate', event => {
    if (!started) return;
    remember();
    const nextIndex = event.state && Number.isInteger(event.state.terminalIndex) ? event.state.terminalIndex : 0;
    const direction = nextIndex < index ? 'back' : 'forward';
    index = nextIndex;
    render(pathFromURL(), { animate: true, focus: true, restore: true, history: true, position: savedPosition(event.state), direction });
  });
  window.addEventListener('hashchange', () => {
    const path = pathFromURL();
    if (started && path !== current) { remember(); render(path, { animate: true, focus: true, direction: 'forward' }); }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open], details[open]')) return;
    // Native customizable selects focus option descendants while open.
    // Let the owning control consume Escape before considering route-back.
    if (event.target.closest('input,textarea,select,[contenteditable]')) return;
    if (current !== '/home') { event.preventDefault(); back(); }
  });
  // Persist settled manual scrolling as well as route changes. DOM references
  // remain in memory; only coordinates and the optional focus ID enter history.
  // This keeps Back/Forward restoration useful after the demo is reloaded.
  window.addEventListener('scroll', () => {
    clearTimeout(positionTimer);
    positionTimer = setTimeout(remember, 120);
  }, { passive: true });
  window.addEventListener('pagehide', remember);
  window.TerminalRouter = Object.freeze({
    go, back,
    get current() { return current; },
    start() {
      if (started) return;
      index = history.state && Number.isInteger(history.state.terminalIndex) ? history.state.terminalIndex : 0;
      const position = savedPosition(history.state);
      const path = pathFromURL();
      go(path, { replace: true, restore: Boolean(position), position });
      started = true;
      // Deferred modules populate the route after this bootstrap runs. Restore
      // once their initial render has finished, rather than clamping a saved
      // offset against an empty register or planning panel.
      if (position && document.readyState !== 'complete') {
        document.addEventListener('DOMContentLoaded', () => {
          if (current !== path) return;
          window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
          remember();
        }, { once: true });
      }
    },
    refresh() { if (current) window.dispatchEvent(new CustomEvent('terminal:route', { detail: { path: current, route: routes[current] } })); }
  });
})();
