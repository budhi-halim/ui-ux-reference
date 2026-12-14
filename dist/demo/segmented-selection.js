/* Selection decoration only. Existing buttons/links own state and keyboard
   semantics; this module never changes their ARIA or dispatches fake clicks. */
(function () {
  'use strict';
  const root = document.documentElement;
  if (root.dataset.stVersion !== 'revised') return;
  const groupSelector = '.suite-tabs,.an-view-tabs,.an-chart-types,.suite-subnav,.stage-track';
  const selectedSelector = '[aria-pressed="true"],[aria-selected="true"],[aria-current="page"]';
  const states = new Map();
  const pending = new Map();
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => root.dataset.motion === 'reduced' || systemMotion.matches;
  let frame = 0;

  function controls(group) {
    return Array.from(group.children).filter(node => node.matches('button,a'));
  }
  function key(node) {
    return node.dataset.route || node.id || String(Array.from(node.parentElement.children).indexOf(node));
  }
  function geometry(state, target) {
    if (state.group.classList.contains('stage-track')) {
      const label = target.querySelector('strong');
      if (!label) return null;
      return { x:target.offsetLeft + label.offsetLeft, y:target.offsetTop + label.offsetTop + label.offsetHeight + 2, width:label.offsetWidth, height:1.5 };
    }
    return { x:target.offsetLeft, y:target.offsetTop, width:target.offsetWidth, height:target.offsetHeight };
  }
  function place(state, rect, moving) {
    const plane = state.plane;
    plane.dataset.moving = String(moving && !reduced());
    plane.style.width = rect.width + 'px';
    plane.style.height = rect.height + 'px';
    plane.style.transform = 'translate(' + rect.x + 'px,' + rect.y + 'px)';
    state.rect = rect;
  }
  function fadeEndpoint(state) {
    state.fade?.cancel();
    if (!state.plane.animate) return;
    const animation = state.plane.animate([{ opacity:.55 },{ opacity:1 }], { duration:130,easing:'ease-out' });
    state.fade = animation;
    animation.finished.then(() => { if (state.fade === animation) state.fade = null; }, () => {});
  }
  function schedule(state, reason) {
    if (!state) return;
    // A route/selection update takes precedence over a simultaneous layout read.
    const previous = pending.get(state);
    const priority = { layout:0,state:1,route:2 };
    if (!previous || priority[reason] > priority[previous]) pending.set(state, reason);
    if (!frame) frame = requestAnimationFrame(flush);
  }
  const resize = 'ResizeObserver' in window ? new ResizeObserver(entries => {
    entries.forEach(entry => {
      const group = entry.target.matches(groupSelector) ? entry.target : entry.target.parentElement;
      schedule(states.get(group), 'layout');
    });
  }) : null;
  function refreshControls(state) {
    const next = controls(state.group);
    state.items.forEach(node => { if (!next.includes(node)) resize?.unobserve(node); });
    next.forEach(node => { if (!state.items.includes(node)) resize?.observe(node); });
    state.items = next;
  }
  function update(state, reason) {
    const group = state.group;
    if (!group.isConnected) {
      resize?.unobserve(group);
      state.items.forEach(node => resize?.unobserve(node));
      state.fade?.cancel();
      states.delete(group);
      return;
    }
    refreshControls(state);
    if (!group.offsetWidth || !group.offsetHeight || group.closest('[hidden]')) {
      state.visible = false;
      state.plane.hidden = true;
      return;
    }
    const target = state.items.find(node => node.matches(selectedSelector));
    if (!target || !target.offsetWidth || !target.offsetHeight) {
      state.plane.hidden = true;
      state.visible = false;
      state.selected = null;
      return;
    }
    const nextKey = key(target);
    const nextRect = geometry(state, target);
    if (!nextRect) return;
    const changed = state.selected !== nextKey;
    const sameGeometry = state.rect && ['x','y','width','height'].every(name => Math.abs(state.rect[name] - nextRect[name]) < .1);
    // ResizeObserver also reports a newly visible group after its route update.
    // An unchanged measurement must not cancel a plane already in flight.
    if (state.visible && !changed && sameGeometry) return;
    state.plane.hidden = false;
    if (!state.visible) {
      place(state, nextRect, false);
    } else {
      // Routed workspace selectors now persist outside their changing panels.
      // Re-target the same element directly: the browser continues from its
      // interpolated position even when another tab is chosen mid-transition.
      place(state, nextRect, changed && reason !== 'layout');
      if (changed && reduced()) fadeEndpoint(state);
    }
    state.visible = true;
    state.selected = nextKey;
  }
  function flush() {
    frame = 0;
    const work = Array.from(pending);
    pending.clear();
    work.forEach(([state,reason]) => update(state,reason));
  }
  function register(group) {
    if (states.has(group)) return;
    const items = controls(group);
    if (items.length < 2) return;
    const plane = document.createElement('span');
    plane.className = 'st-selection-plaque';
    plane.setAttribute('aria-hidden','true');
    plane.hidden = true;
    const state = { group,plane,items:[],visible:false,selected:null,rect:null,fade:null };
    states.set(group,state);
    group.classList.add('st-segmented');
    group.append(plane);
    refreshControls(state);
    resize?.observe(group);
    schedule(state,'layout');
  }
  function scan(node) {
    if (!(node instanceof Element)) return;
    if (node.matches(groupSelector)) register(node);
    node.querySelectorAll(groupSelector).forEach(register);
  }
  scan(document.body);
  new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === 'attributes') {
        if (record.attributeName === 'hidden') {
          if (record.target.matches(groupSelector)) schedule(states.get(record.target),'state');
          record.target.querySelectorAll(groupSelector).forEach(group => schedule(states.get(group),'state'));
          return;
        }
        schedule(states.get(record.target.closest(groupSelector)),'state');
      } else {
        record.addedNodes.forEach(scan);
        const target = record.target instanceof Element ? record.target : record.target.parentElement;
        const group = target?.closest(groupSelector);
        if (group && !states.has(group)) register(group);
        schedule(states.get(group),'layout');
        if (record.removedNodes.length) states.forEach(state => { if (!state.group.isConnected) schedule(state,'layout'); });
      }
    });
  }).observe(document.body, { childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-selected','aria-current','hidden'] });
  new MutationObserver(() => {
    states.forEach(state => { state.fade?.cancel(); schedule(state,'layout'); });
  }).observe(root, { attributes:true,attributeFilter:['data-motion'] });
  window.addEventListener('terminal:route', () => states.forEach(state => schedule(state,'route')));
  window.addEventListener('resize', () => states.forEach(state => schedule(state,'layout')));
  systemMotion.addEventListener('change', () => states.forEach(state => { state.fade?.cancel(); schedule(state,'layout'); }));
  document.fonts?.ready.then(() => states.forEach(state => schedule(state,'layout')));
})();
