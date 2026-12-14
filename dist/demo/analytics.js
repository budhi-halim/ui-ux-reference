/* Shared-data reporting. No chart library, network request, or separate data seed. */
(function () {
  'use strict';
  const DAY = 86400000;
  const stamp = value => Date.parse(String(value) + 'T00:00:00Z');
  const iso = value => new Date(value).toISOString().slice(0, 10);
  const addDays = (value, days) => iso(stamp(value) + days * DAY);
  const daysBetween = (from, to) => Math.round((stamp(to) - stamp(from)) / DAY);
  const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const CHANNELS = ['Wholesale', 'Online', 'Retail'];
  const STATUSES = ['confirmed', 'packing', 'completed'];
  const selectionList = value => [...new Set((Array.isArray(value) ? value : [value]).filter(item => item && item !== 'all'))];
  function validDate(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number.isFinite(stamp(value)) && iso(stamp(value)) === value;
  }
  function previousPeriod(from, to) {
    const length = daysBetween(from, to) + 1;
    return { from: addDays(from, -length), to: addDays(from, -1), days: length };
  }
  function filterOrders(orders, filters) {
    const allowed = filters.scope === 'completed' ? ['completed'] : STATUSES;
    // Categorical selections are unions within their field, intersected with
    // the other filters. Keep scalar inputs usable by existing math consumers.
    const channels = selectionList(filters.channels ?? filters.channel);
    const productIds = selectionList(filters.productIds ?? filters.productId);
    return orders.filter(order => allowed.includes(order.status) && order.date >= filters.from && order.date <= filters.to && (!channels.length || channels.includes(order.channel)))
      .map(order => {
        const lines = (order.lines || []).filter(line => !productIds.length || productIds.includes(line.productId));
        return { ...order, lines, quantity: lines.reduce((n, line) => n + finite(line.qty), 0), total: lines.reduce((n, line) => n + finite(line.qty) * finite(line.price), 0) };
      }).filter(order => order.lines.length > 0);
  }
  function summarize(orders) {
    const result = orders.reduce((sum, order) => ({ revenue: sum.revenue + order.total, units: sum.units + order.quantity, orders: sum.orders + 1 }), { revenue: 0, units: 0, orders: 0 });
    result.average = result.orders ? result.revenue / result.orders : 0;
    return result;
  }
  function buckets(from, to, requested) {
    const length = daysBetween(from, to) + 1;
    const grouping = requested === 'auto' || !requested ? (length <= 31 ? 'day' : length <= 100 ? 'week' : 'month') : requested;
    const result = [];
    for (let cursor = from; cursor <= to;) {
      let end;
      if (grouping === 'month') {
        const d = new Date(stamp(cursor));
        end = iso(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
      } else end = addDays(cursor, grouping === 'week' ? 6 : 0);
      if (end > to) end = to;
      result.push({ from: cursor, to: end, grouping });
      cursor = addDays(end, 1);
    }
    return result;
  }
  function trend(current, previous, from, to, requested) {
    const prev = previousPeriod(from, to);
    return buckets(from, to, requested).map(bucket => {
      const previousFrom = addDays(prev.from, daysBetween(from, bucket.from));
      const previousTo = addDays(prev.from, daysBetween(from, bucket.to));
      return { ...bucket, previousFrom, previousTo, current: summarize(current.filter(order => order.date >= bucket.from && order.date <= bucket.to)), previous: summarize(previous.filter(order => order.date >= previousFrom && order.date <= previousTo)) };
    });
  }
  function channelValues(orders, metric) {
    return CHANNELS.map(channel => ({ id: channel, label: channel, ...summarize(orders.filter(order => order.channel === channel)) })).map(row => ({ ...row, value: row[metric] }));
  }
  function rank(orders, dimension, metric) {
    const groups = new Map();
    for (const order of orders) {
      if (dimension === 'customer') {
        const key = order.customerId || order.customer;
        const entry = groups.get(key) || { id: key, label: order.customer || 'Unnamed customer', revenue: 0, units: 0, orders: 0 };
        entry.revenue += order.total; entry.units += order.quantity; entry.orders++;
        groups.set(key, entry);
      } else {
        const seen = new Set();
        for (const line of order.lines) {
          const key = line.productId;
          const entry = groups.get(key) || { id: key, label: line.name || key, revenue: 0, units: 0, orders: 0 };
          entry.revenue += finite(line.qty) * finite(line.price); entry.units += finite(line.qty);
          if (!seen.has(key)) entry.orders++;
          seen.add(key); groups.set(key, entry);
        }
      }
    }
    return Array.from(groups.values()).map(entry => ({ ...entry, value: entry[metric] })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  }
  function daily(orders, from, to) {
    const byDate = new Map();
    orders.forEach(order => {
      const entry = byDate.get(order.date) || { revenue: 0, units: 0, orders: 0 };
      entry.revenue += order.total; entry.units += order.quantity; entry.orders++;
      byDate.set(order.date, entry);
    });
    const result = [];
    for (let date = from; date <= to; date = addDays(date, 1)) result.push({ date, ...(byDate.get(date) || { revenue: 0, units: 0, orders: 0 }) });
    return result;
  }
  function aging(invoices, orders, today) {
    const ids = new Set(orders.map(order => order.id));
    const groups = [
      { id: 'current', label: 'Not overdue', value: 0, count: 0 },
      { id: '1-7', label: '1–7 days', value: 0, count: 0 },
      { id: '8-30', label: '8–30 days', value: 0, count: 0 },
      { id: '31+', label: '31+ days', value: 0, count: 0 }
    ];
    invoices.forEach(invoice => {
      if (!ids.has(invoice.orderId)) return;
      const balance = Math.max(0, finite(invoice.amount) - finite(invoice.paid));
      if (!balance) return;
      const late = validDate(invoice.due) ? daysBetween(invoice.due, today) : 0;
      const index = late <= 0 ? 0 : late <= 7 ? 1 : late <= 30 ? 2 : 3;
      groups[index].value += balance; groups[index].count++;
    });
    return { groups, total: groups.reduce((sum, group) => sum + group.value, 0), count: groups.reduce((sum, group) => sum + group.count, 0) };
  }
  const math = Object.freeze({ validDate, addDays, daysBetween, previousPeriod, filterOrders, summarize, buckets, trend, channelValues, rank, daily, aging });
  if (typeof module === 'object' && module.exports) module.exports = math;
  if (typeof window !== 'undefined') window.SuiteAnalyticsMath = math;
  if (typeof document === 'undefined') return;

  const view = document.getElementById('view-insights');
  const S = window.SuiteStore, U = window.SuiteUI;
  if (!view || !S || !U) return;
  const $ = id => document.getElementById(id);
  const el = {
    period: $('an-period'), from: $('an-from'), to: $('an-to'), channel: $('an-channel'), product: $('an-product'), scope: $('an-scope'), metric: $('an-metric'), grouping: $('an-group'), rank: $('an-rank'), error: $('an-filter-error'), svg: $('an-trend-svg'), plot: $('an-plot'), tooltip: $('an-tooltip')
  };
  const selectedValues = select => selectionList([...select.selectedOptions].map(option => option.value));
  function setSelectedValues(select, values) {
    const chosen = new Set(values);
    [...select.options].forEach(option => { option.selected = chosen.has(option.value); });
    window.SearchSelect?.refresh();
  }
  const svgNS = 'http://www.w3.org/2000/svg';
  const shortDate = value => new Date(stamp(value)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const shortMonth = value => new Date(stamp(value)).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const compact = value => {
    const n = finite(value), size = Math.abs(n);
    if (size >= 1000000) return (n / 1000000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'm';
    if (size >= 1000) return (n / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'k';
    return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  };
  const metricLabel = metric => metric === 'revenue' ? 'sales value' : metric === 'units' ? 'units' : 'orders';
  const fullValue = (value, metric) => metric === 'revenue' ? U.money(value) : U.number(value);
  const shortValue = (value, metric) => (metric === 'revenue' ? 'Rp' : '') + compact(value);
  const reduced = () => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const active = () => !view.hidden;
  const state = { filters: null, rows: [], previous: [], summary: null, metric: 'revenue', chart: 'area', panel: 'overview', sort: 'date', direction: -1, page: 0, pageSize: 10, buckets: [], animation: 0, points: [], previousPoints: [], bars: [], initialized: false, hovered: -1 };
  const numericAnimations = new Map();
  const uiAnimations = new Set();
  let announceTimer = 0;

  function makeSVG(tag, attrs) {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }
  function fade(node) {
    if (!active() || !node.animate || node.closest('[hidden]')) return;
    const animation = node.animate([{ opacity: .62 }, { opacity: 1 }], { duration: reduced() ? 130 : 180, easing: 'ease-out' });
    uiAnimations.add(animation);
    animation.finished.then(() => { animation.cancel(); uiAnimations.delete(animation); }).catch(() => uiAnimations.delete(animation));
  }
  function numberTo(id, target, metric, label) {
    const node = $(id), running = numericAnimations.get(id);
    if (running) cancelAnimationFrame(running.frame);
    const start = running ? running.value : finite(node.dataset.value);
    node.dataset.value = target;
    node.setAttribute('aria-label', label + ': ' + fullValue(target, metric));
    if (Math.abs(target - start) < .5 || reduced() || !active()) { node.textContent = shortValue(target, metric); numericAnimations.delete(id); return; }
    const animation = { value: start, frame: 0, target, metric, node };
    const started = performance.now();
    function step(now) {
      const t = Math.min(1, (now - started) / 360), ease = 1 - Math.pow(1 - t, 3);
      animation.value = start + (target - start) * ease;
      node.textContent = shortValue(animation.value, metric);
      if (t < 1 && active() && !reduced()) animation.frame = requestAnimationFrame(step);
      else { node.textContent = shortValue(target, metric); numericAnimations.delete(id); }
    }
    numericAnimations.set(id, animation); animation.frame = requestAnimationFrame(step);
  }
  function finishAnimations() {
    cancelAnimationFrame(state.animation); state.animation = 0;
    numericAnimations.forEach(animation => { cancelAnimationFrame(animation.frame); animation.node.textContent = shortValue(animation.target, animation.metric); });
    numericAnimations.clear();
    uiAnimations.forEach(animation => animation.cancel()); uiAnimations.clear();
    hideTooltip();
  }
  function readFilters() {
    return { from: el.from.value, to: el.to.value, channels: selectedValues(el.channel), productIds: selectedValues(el.product), scope: el.scope.value };
  }
  function validate(filters) {
    let error = '';
    if (!validDate(filters.from) || !validDate(filters.to)) error = 'Choose valid start and end dates.';
    else if (filters.from > filters.to) error = 'The end date must be on or after the start date.';
    else if (daysBetween(filters.from, filters.to) > 365) error = 'Choose a range of up to 366 days.';
    el.error.textContent = error; el.error.hidden = !error;
    el.from.setAttribute('aria-invalid', error ? 'true' : 'false'); el.to.setAttribute('aria-invalid', error ? 'true' : 'false');
    return !error;
  }
  function preset(days) { el.to.value = S.today; el.from.value = addDays(S.today, 1 - days); }
  function drill(extra) {
    const changes = extra || {};
    const filters = { from: state.filters.from, to: state.filters.to, channels: [...state.filters.channels], productIds: [...state.filters.productIds], scope: state.filters.scope, ...changes };
    filters.channels = selectionList(Object.hasOwn(changes, 'channel') ? changes.channel : filters.channels);
    filters.productIds = selectionList(Object.hasOwn(changes, 'productId') ? changes.productId : filters.productIds);
    delete filters.channel; delete filters.productId;
    filters.valueMode = filters.productIds.length ? 'matching-lines' : 'orders';
    window.dispatchEvent(new CustomEvent('suite:sales-filter', { detail: filters }));
    window.TerminalRouter.go('/sales');
  }
  function announce() {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      if (active()) $('an-live-update').textContent = U.number(state.summary.orders) + ' orders. ' + U.money(state.summary.revenue) + ' booked sales. ' + U.date(state.filters.from) + ' to ' + U.date(state.filters.to) + '.';
    }, 180);
  }
  function render(resetPage) {
    if (!active()) return;
    const filters = readFilters();
    if (!validate(filters)) return;
    if (resetPage) state.page = 0;
    const source = S.orderRecords(), prev = previousPeriod(filters.from, filters.to);
    state.filters = filters;
    state.metric = el.metric.value;
    state.rows = filterOrders(source, filters);
    state.previous = filterOrders(source, { ...filters, from: prev.from, to: prev.to });
    state.summary = summarize(state.rows);
    state.buckets = trend(state.rows, state.previous, filters.from, filters.to, el.grouping.value);
    $('an-period-label').textContent = shortDate(filters.from) + ' — ' + U.date(filters.to);
    $('an-record-count').textContent = U.number(state.rows.length);
    $('an-data-note').textContent = 'Sample data · booked order value, before tax and shipping. ' + (filters.scope === 'completed' ? 'Completed orders only.' : 'Drafts and cancelled orders are excluded.') + (filters.productIds.length ? ' Values and units include matching product lines only; order count includes each matching order once.' : '');
    renderKPIs(); renderTrend(); renderChannels(); renderRanking(); renderHeatmap(); renderStatus(); renderAging(); renderRecords();
    state.initialized = true; announce(); window.SearchSelect?.refresh();
  }
  function renderKPIs() {
    const summary = state.summary, previous = summarize(state.previous), compare = $('an-compare').checked;
    [['sales', 'revenue', 'Booked sales'], ['units', 'units', 'Units ordered'], ['orders', 'orders', 'Orders'], ['average', 'average', 'Average order value']].forEach(([id, key, label]) => {
      numberTo('an-kpi-' + id, summary[key], key === 'average' ? 'revenue' : key, label);
      const delta = $('an-delta-' + id), change = previous[key] ? ((summary[key] - previous[key]) / previous[key]) * 100 : null;
      delta.textContent = !compare ? 'Selected period' : change === null ? (summary[key] ? 'No previous baseline' : 'No change') : (change > 0 ? '↑ ' : change < 0 ? '↓ ' : '') + Math.abs(change).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '% vs previous';
      delta.title = compare ? 'Previous period: ' + fullValue(previous[key], key === 'average' ? 'revenue' : key) : '';
    });
    const values = state.buckets.map(bucket => bucket.current.revenue), max = Math.max(1, ...values);
    $('an-spark-sales').innerHTML = '<path d="' + values.map((value, i) => (i ? 'L' : 'M') + (2 + i / Math.max(1, values.length - 1) * 106).toFixed(2) + ',' + (22 - value / max * 20).toFixed(2)).join(' ') + '"/>';
  }

  function niceScale(max, integer) {
    const rough = Math.max(integer ? 1 : .01, max / 4);
    const power = Math.pow(10, Math.floor(Math.log10(rough)));
    const fraction = rough / power;
    let step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * power;
    if (integer) step = Math.max(1, step);
    return { step, max: Math.max(step * 4, Math.ceil(max / step) * step) };
  }
  function resample(points, count, targets) {
    if (!points.length) return targets.map(point => ({ x: point.x, y: 254 }));
    if (points.length === count) return points.map(point => ({ ...point }));
    return Array.from({ length: count }, (_, index) => {
      const at = index / Math.max(1, count - 1) * (points.length - 1), floor = Math.floor(at), next = Math.min(points.length - 1, floor + 1), fraction = at - floor;
      return { x: points[floor].x + (points[next].x - points[floor].x) * fraction, y: points[floor].y + (points[next].y - points[floor].y) * fraction };
    });
  }
  function linePath(points) { return points.map((point, index) => (index ? 'L' : 'M') + point.x.toFixed(2) + ',' + point.y.toFixed(2)).join(' '); }
  function drawPlot(points, previous) {
    state.points = points; state.previousPoints = previous;
    const path = linePath(points);
    $('an-trend-line').setAttribute('d', path);
    $('an-trend-previous').setAttribute('d', linePath(previous));
    $('an-trend-area').setAttribute('d', points.length ? path + ' L' + points[points.length - 1].x.toFixed(2) + ',254 L' + points[0].x.toFixed(2) + ',254 Z' : '');
    const dot = $('an-trend-dot');
    if (dot && points.length) { dot.setAttribute('cx', points[0].x); dot.setAttribute('cy', points[0].y); }
    const width = 672 / Math.max(1, points.length) * .66;
    state.bars.forEach((bar, index) => {
      const point = points[index];
      bar.setAttribute('x', (point.x - width / 2).toFixed(2)); bar.setAttribute('width', width.toFixed(2));
      bar.setAttribute('y', point.y.toFixed(2)); bar.setAttribute('height', Math.max(0, 254 - point.y).toFixed(2));
    });
  }
  function renderTrend() {
    cancelAnimationFrame(state.animation); state.animation = 0; hideTooltip();
    const entries = state.buckets, count = entries.length, metric = state.metric, compare = $('an-compare').checked;
    if (!$('an-trend-dot')) $('an-trend-line').after(makeSVG('circle', { id: 'an-trend-dot', r: 4, class: 'an-trend-dot', 'aria-hidden': 'true' }));
    $('an-trend-dot').style.display = count === 1 && state.chart !== 'bar' ? '' : 'none';
    const values = entries.map(entry => entry.current[metric]), previous = entries.map(entry => entry.previous[metric]);
    const scale = niceScale(Math.max(1, ...values, ...(compare ? previous : [])), metric !== 'revenue');
    const points = values.map((value, index) => ({ x: 68 + (index + .5) / count * 672, y: 254 - value / scale.max * 232 }));
    const previousPoints = previous.map((value, index) => ({ x: points[index].x, y: 254 - value / scale.max * 232 }));
    const oldPoints = resample(state.points, count, points), oldPrevious = resample(state.previousPoints, count, previousPoints);
    $('an-trend-title').textContent = metric === 'revenue' ? 'Sales over time' : metric === 'units' ? 'Units over time' : 'Orders over time';
    $('an-trend-empty').hidden = state.rows.length > 0;
    $('an-previous-legend').hidden = !compare;
    $('an-trend-previous').style.opacity = compare ? '.6' : '0';
    $('an-trend-line').style.opacity = state.chart === 'bar' ? '0' : '1';
    $('an-trend-area').style.opacity = state.chart === 'area' ? '1' : '0';
    $('an-trend-bars').style.opacity = state.chart === 'bar' ? '1' : '0';
    $('an-chart-instruction').textContent = 'Select a point to open its orders. Arrow keys move between points.';
    const grid = $('an-trend-grid'); grid.replaceChildren();
    for (let value = 0; value <= scale.max + .01; value += scale.step) {
      const y = 254 - value / scale.max * 232;
      grid.append(makeSVG('line', { x1: 68, x2: 740, y1: y, y2: y, class: 'an-grid-line' }));
      const label = makeSVG('text', { x: 58, y: y + 3, 'text-anchor': 'end' });
      label.textContent = shortValue(value, metric); grid.append(label);
    }
    const labelEvery = Math.max(1, Math.ceil(count / 6));
    entries.forEach((entry, index) => {
      if (index % labelEvery !== 0 && index !== count - 1) return;
      if (index === count - 1 && index % labelEvery !== 0 && count > 3 && count - 1 - Math.floor((count - 1) / labelEvery) * labelEvery < labelEvery / 2) return;
      const label = makeSVG('text', { x: points[index].x, y: 282, 'text-anchor': 'middle' });
      label.textContent = entry.grouping === 'month' ? shortMonth(entry.from) : shortDate(entry.from); grid.append(label);
    });
    const bars = $('an-trend-bars');
    while (state.bars.length > count) state.bars.pop().remove();
    while (state.bars.length < count) { const bar = makeSVG('rect', { class: 'an-trend-bar' }); bars.append(bar); state.bars.push(bar); }
    const hits = $('an-trend-hits'), focused = hits.contains(document.activeElement) ? Number(document.activeElement.dataset.index) : -1;
    hits.replaceChildren();
    entries.forEach((entry, index) => {
      const hit = makeSVG('rect', { class: 'an-trend-hit', x: 68 + index / count * 672, y: 22, width: 672 / count, height: 232, role: 'button', tabindex: (focused < 0 ? index === 0 : index === Math.min(focused, count - 1)) ? 0 : -1, 'data-index': index, 'aria-label': (entry.from === entry.to ? U.date(entry.from) : U.date(entry.from) + ' to ' + U.date(entry.to)) + ': ' + fullValue(entry.current[metric], metric) + ' ' + metricLabel(metric) + '. Open matching sales orders.' });
      hit.addEventListener('pointerenter', () => showTooltip(index));
      hit.addEventListener('pointerleave', () => { if (document.activeElement !== hit) hideTooltip(); });
      hit.addEventListener('focus', () => { Array.from(hits.children).forEach(node => node.setAttribute('tabindex', node === hit ? '0' : '-1')); showTooltip(index); });
      hit.addEventListener('blur', hideTooltip);
      hit.addEventListener('click', () => drill({ from: entry.from, to: entry.to }));
      hit.addEventListener('keydown', event => {
        const target = event.key === 'ArrowRight' ? Math.min(count - 1, index + 1) : event.key === 'ArrowLeft' ? Math.max(0, index - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1;
        if (target >= 0) { event.preventDefault(); hits.children[target].focus(); }
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); drill({ from: entry.from, to: entry.to }); }
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); hideTooltip(); }
      });
      hits.append(hit);
    });
    if (focused >= 0 && hits.children.length) hits.children[Math.min(focused, count - 1)].focus({ preventScroll: true });
    if (reduced() || state.panel !== 'overview') { drawPlot(points, previousPoints); if (state.panel === 'overview') fade(el.svg); return; }
    const started = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - started) / 540), ease = 1 - Math.pow(1 - t, 3);
      const current = points.map((point, index) => ({ x: oldPoints[index].x + (point.x - oldPoints[index].x) * ease, y: oldPoints[index].y + (point.y - oldPoints[index].y) * ease }));
      const prior = previousPoints.map((point, index) => ({ x: oldPrevious[index].x + (point.x - oldPrevious[index].x) * ease, y: oldPrevious[index].y + (point.y - oldPrevious[index].y) * ease }));
      drawPlot(current, prior);
      if (t < 1 && active() && !reduced()) state.animation = requestAnimationFrame(frame);
      else { drawPlot(points, previousPoints); state.animation = 0; }
    }
    state.animation = requestAnimationFrame(frame);
  }
  function showTooltip(index) {
    const entry = state.buckets[index];
    if (!entry) return;
    state.hovered = index;
    const title = entry.from === entry.to ? U.date(entry.from) : shortDate(entry.from) + ' – ' + U.date(entry.to);
    el.tooltip.innerHTML = '<strong>' + U.esc(title) + '</strong><span>Selected: ' + U.esc(fullValue(entry.current[state.metric], state.metric)) + ' ' + U.esc(metricLabel(state.metric)) + '</span>' + ($('an-compare').checked ? '<span>Previous: ' + U.esc(fullValue(entry.previous[state.metric], state.metric)) + '</span><span>' + U.esc(shortDate(entry.previousFrom) + (entry.previousFrom === entry.previousTo ? '' : ' – ' + shortDate(entry.previousTo))) + '</span>' : '') + '<small>Open ' + U.esc(U.number(entry.current.orders)) + ' matching orders ↗</small>';
    el.tooltip.hidden = false;
    const x = 68 + (index + .5) / state.buckets.length * 672;
    $('an-trend-cursor').setAttribute('x1', x); $('an-trend-cursor').setAttribute('x2', x); el.svg.classList.add('is-inspecting');
    const rect = el.plot.getBoundingClientRect(), matrix = el.svg.getScreenCTM();
    const point = el.svg.createSVGPoint(); point.x = x; point.y = 35;
    const screen = matrix ? point.matrixTransform(matrix) : { x: rect.left + rect.width / 2, y: rect.top + 20 };
    el.tooltip.style.left = Math.max(8, Math.min(rect.width - el.tooltip.offsetWidth - 8, screen.x - rect.left + 13)) + 'px';
    el.tooltip.style.top = Math.max(8, screen.y - rect.top) + 'px';
  }
  function hideTooltip() { el.tooltip.hidden = true; el.svg.classList.remove('is-inspecting'); state.hovered = -1; }

  const channelNodes = new Map();
  function channelCaption(row) {
    const total = channelValues(state.rows, state.metric).reduce((sum, item) => sum + item.value, 0);
    const channels = state.filters.channels;
    $('an-donut-label').textContent = row ? row.label.toUpperCase() : channels.length === 1 ? channels[0].toUpperCase() : channels.length ? 'SELECTED CHANNELS' : 'ALL CHANNELS';
    $('an-donut-value').textContent = shortValue(row ? row.value : total, state.metric);
    $('an-donut-value').setAttribute('aria-label', fullValue(row ? row.value : total, state.metric));
    $('an-donut-hint').textContent = row ? (total ? (row.value / total * 100).toLocaleString('en-US', { maximumFractionDigits: 1 }) : '0') + '% of ' + metricLabel(state.metric) : metricLabel(state.metric);
  }
  function renderChannels() {
    const rows = channelValues(state.rows, state.metric), total = rows.reduce((sum, row) => sum + row.value, 0), circle = Math.PI * 2 * 82;
    let offset = 0;
    $('an-channel-unit').textContent = state.metric === 'revenue' ? 'VALUE' : state.metric.toUpperCase();
    rows.forEach((row, index) => {
      let nodes = channelNodes.get(row.id);
      if (!nodes) {
        const segment = makeSVG('circle', { cx: 110, cy: 110, r: 82, class: 'an-donut-segment', 'stroke-dasharray': '0 ' + circle, 'stroke-dashoffset': 0 });
        segment.style.stroke = 'var(--an-series-' + (index + 1) + ')';
        const button = document.createElement('button'); button.type = 'button'; button.className = 'an-channel-row';
        button.innerHTML = '<i aria-hidden="true"></i><span><span></span><small></small></span><strong></strong>';
        button.firstElementChild.style.background = 'var(--an-series-' + (index + 1) + ')';
        $('an-donut-segments').append(segment); $('an-channel-legend').append(button);
        nodes = { segment, button, row };
        const choose = () => {
          const chosen = selectedValues(el.channel);
          setSelectedValues(el.channel, chosen.includes(row.id) ? chosen.filter(value => value !== row.id) : [...chosen, row.id]);
          render(true);
        };
        button.addEventListener('click', choose); segment.addEventListener('click', choose);
        button.addEventListener('pointerenter', () => channelCaption(nodes.row));
        button.addEventListener('pointerleave', () => { if (document.activeElement !== button) channelCaption(null); });
        button.addEventListener('focus', () => channelCaption(nodes.row)); button.addEventListener('blur', () => channelCaption(null));
        segment.addEventListener('pointerenter', () => channelCaption(nodes.row)); segment.addEventListener('pointerleave', () => channelCaption(null));
        channelNodes.set(row.id, nodes);
      }
      nodes.row = row;
      const share = total ? row.value / total : 0, length = Math.max(0, share * circle - (share > 0 && share < 1 ? 3 : 0));
      nodes.segment.style.strokeDasharray = length + ' ' + (circle - length);
      nodes.segment.style.strokeDashoffset = -offset;
      nodes.segment.style.opacity = row.value ? '1' : '0';
      offset += share * circle;
      const selected = state.filters.channels.includes(row.id);
      nodes.button.setAttribute('aria-pressed', String(selected));
      nodes.button.setAttribute('aria-label', row.label + ': ' + fullValue(row.value, state.metric) + ' ' + metricLabel(state.metric) + ', ' + Math.round(share * 100) + ' percent. ' + (selected ? (state.filters.channels.length === 1 ? 'Clear channel filter.' : 'Remove this channel from the filter.') : 'Add this channel to the filter.'));
      nodes.button.querySelector('span > span').textContent = row.label;
      nodes.button.querySelector('small').textContent = shortValue(row.value, state.metric);
      nodes.button.querySelector('strong').textContent = Math.round(share * 100) + '%';
      nodes.button.title = fullValue(row.value, state.metric);
    });
    channelCaption(null);
  }
  const rankingNodes = new Map();
  function renderRanking() {
    const dimension = el.rank.value, rows = rank(state.rows, dimension, state.metric).slice(0, 6), list = $('an-rank-list'), max = rows.length ? rows[0].value : 1;
    $('an-ranking-title').textContent = dimension === 'customer' ? 'Customer contribution' : 'Product performance';
    U.refresh(list, () => {
      const keep = new Set();
      if (!rows.length) { list.innerHTML = '<p class="an-empty-inline">No matching orders. Adjust the filters above.</p>'; rankingNodes.clear(); return; }
      list.querySelectorAll('.an-empty-inline').forEach(node => node.remove());
      rows.forEach((row, index) => {
        const key = dimension + '-' + row.id; keep.add(key);
        let button = rankingNodes.get(key);
        if (!button) {
          button = document.createElement('button'); button.type = 'button'; button.className = 'an-rank-row'; button.dataset.key = key; button.id = 'an-rank-' + encodeURIComponent(key).replaceAll('%', '_');
          button.innerHTML = '<span class="an-rank-index"></span><span class="an-rank-name"></span><strong class="an-rank-value"></strong><i class="an-rank-fill" aria-hidden="true"></i>';
          button.addEventListener('click', () => {
            const customer = button.dataset.customer;
            const detail = dimension === 'customer'
              ? { customer, ...(S.state.contacts.some(contact => contact.id === row.id) ? { customerId: row.id } : {}) }
              : { productIds: [row.id] };
            drill(detail);
          });
          rankingNodes.set(key, button);
        }
        button.querySelector('.an-rank-index').textContent = String(index + 1).padStart(2, '0');
        button.querySelector('.an-rank-name').textContent = row.label;
        button.dataset.customer = row.label;
        button.querySelector('.an-rank-value').textContent = shortValue(row.value, state.metric);
        const percent = max ? row.value / max * 100 : 0;
        button.querySelector('.an-rank-fill').style.width = 'calc(' + percent + '% - ' + (percent / 100 * 32) + 'px)';
        button.setAttribute('aria-label', row.label + ': ' + fullValue(row.value, state.metric) + ' ' + metricLabel(state.metric) + '. Open matching orders.');
        button.title = row.label + ' · ' + fullValue(row.value, state.metric);
        list.append(button);
      });
      rankingNodes.forEach((button, key) => { if (!keep.has(key)) { button.remove(); rankingNodes.delete(key); } });
    });
  }
  const heatNodes = new Map();
  function renderHeatmap() {
    const rows = daily(state.rows, state.filters.from, state.filters.to), map = $('an-heatmap'), max = Math.max(1, ...rows.map(row => row.revenue));
    const firstDate = new Date(stamp(state.filters.from)), weekday = (firstDate.getUTCDay() + 6) % 7;
    const gridStart = addDays(state.filters.from, -weekday), weeks = Math.ceil((rows.length + weekday) / 7);
    map.style.setProperty('--an-weeks', weeks);
    $('an-heat-note').textContent = 'Select a day to inspect its orders. Arrow keys move through the calendar.';
    U.refresh(map, () => {
      map.querySelectorAll('.an-heat-daylabel,.an-heat-month').forEach(node => node.remove());
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((label, index) => {
        const node = document.createElement('span'); node.className = 'an-heat-daylabel'; node.textContent = label; node.style.gridColumn = '1'; node.style.gridRow = index + 2; node.setAttribute('aria-hidden', 'true'); map.append(node);
      });
      const keep = new Set(); let lastMonth = '', previousMonthColumn = -2;
      rows.forEach((row, index) => {
        const offset = daysBetween(gridStart, row.date), column = Math.floor(offset / 7) + 2, weekDay = offset % 7;
        const month = row.date.slice(0, 7);
        if (month !== lastMonth && column - previousMonthColumn >= 2) {
          const label = document.createElement('span'); label.className = 'an-heat-month'; label.textContent = shortMonth(row.date); label.style.gridColumn = column; label.style.gridRow = '1'; label.setAttribute('aria-hidden', 'true'); map.append(label); previousMonthColumn = column;
        }
        lastMonth = month; keep.add(row.date);
        let button = heatNodes.get(row.date);
        if (!button) {
          button = document.createElement('button'); button.type = 'button'; button.className = 'an-heat-cell'; button.id = 'an-day-' + row.date; button.dataset.key = row.date;
          button.addEventListener('click', () => drill({ from: row.date, to: row.date }));
          const describe = () => { $('an-heat-note').textContent = button.dataset.description; };
          button.addEventListener('pointerenter', describe); button.addEventListener('focus', describe);
          button.addEventListener('keydown', event => {
            const delta = event.key === 'ArrowRight' ? 7 : event.key === 'ArrowLeft' ? -7 : event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : null;
            let date = delta === null ? null : addDays(row.date, delta);
            if (event.key === 'Home') date = state.filters.from;
            if (event.key === 'End') date = state.filters.to;
            if (date) { event.preventDefault(); const target = heatNodes.get(date); if (target) { heatNodes.forEach(node => { node.tabIndex = node === target ? 0 : -1; }); target.focus(); } }
          });
          button.addEventListener('focus', () => heatNodes.forEach(node => { node.tabIndex = node === button ? 0 : -1; }));
          heatNodes.set(row.date, button);
        }
        button.style.gridColumn = column; button.style.gridRow = weekDay + 2;
        button.dataset.level = row.revenue ? Math.max(1, Math.ceil(row.revenue / max * 4)) : 0;
        button.dataset.description = U.date(row.date) + ' · ' + U.money(row.revenue) + ' · ' + U.number(row.orders) + ' orders';
        button.setAttribute('aria-label', button.dataset.description + '. Open matching sales orders.');
        button.title = button.dataset.description;
        button.classList.toggle('is-today', row.date === S.today);
        if (!map.contains(document.activeElement)) button.tabIndex = index === 0 ? 0 : -1;
        map.append(button);
      });
      heatNodes.forEach((button, key) => { if (!keep.has(key)) { button.remove(); heatNodes.delete(key); } });
    });
    if (!Array.from(heatNodes.values()).some(button => button.tabIndex === 0) && rows.length) heatNodes.get(rows[0].date).tabIndex = 0;
  }
  function renderStatus() {
    const band = $('an-status-band'), legend = $('an-status-legend');
    if (!band.children.length) {
      STATUSES.forEach(status => { const segment = document.createElement('span'); segment.dataset.status = status; band.append(segment); });
      legend.innerHTML = STATUSES.map(status => '<div><dt>' + status.charAt(0).toUpperCase() + status.slice(1) + '</dt><dd><span></span><small></small></dd></div>').join('');
    }
    STATUSES.forEach((status, index) => {
      const count = state.rows.filter(order => order.status === status).length, share = state.rows.length ? count / state.rows.length * 100 : 0;
      band.children[index].style.width = share + '%';
      band.children[index].style.borderWidth = count ? '1px' : '0';
      legend.children[index].querySelector('dd > span').textContent = U.number(count);
      legend.children[index].querySelector('small').textContent = share.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '% of orders';
    });
  }
  function renderAging() {
    const result = aging(S.state.invoices || [], state.rows, S.today), max = Math.max(1, ...result.groups.map(group => group.value)), bars = $('an-aging-bars');
    $('an-aging-total').textContent = U.money(result.total);
    $('an-aging-count').textContent = U.number(result.count) + (result.count === 1 ? ' invoice' : ' invoices');
    if (!bars.children.length) bars.innerHTML = result.groups.map(() => '<div class="an-aging-column"><span></span><i class="an-aging-bar" aria-hidden="true"></i><small></small></div>').join('');
    result.groups.forEach((group, index) => {
      const column = bars.children[index];
      column.querySelector('span').textContent = shortValue(group.value, 'revenue');
      column.querySelector('small').textContent = group.label;
      column.querySelector('i').style.setProperty('--an-height', (group.value / max * 68) + 'px');
      column.setAttribute('role', 'img');
      column.setAttribute('aria-label', group.label + ': ' + U.money(group.value) + ' across ' + group.count + ' invoices');
      column.title = group.label + ': ' + U.money(group.value) + ' · ' + group.count + ' invoices';
      column.tabIndex = 0;
    });
  }

  function sortedRows() {
    return [...state.rows].sort((a, b) => {
      const left = a[state.sort], right = b[state.sort];
      const result = typeof left === 'number' ? left - right : String(left).localeCompare(String(right));
      return result * state.direction || a.id.localeCompare(b.id);
    });
  }
  function renderRecords() {
    const rows = sortedRows(), pages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(state.page, pages - 1);
    const first = state.page * state.pageSize, visible = rows.slice(first, first + state.pageSize), body = $('an-record-rows');
    U.refresh(body, () => {
      body.innerHTML = visible.map(order => '<tr data-key="' + U.esc(order.id) + '"><td>' + U.esc(shortDate(order.date)) + '</td><td><button type="button" class="an-record-button" id="an-order-' + U.esc(order.id) + '" data-an-order="' + U.esc(order.id) + '">' + U.esc(order.id) + '<small>' + U.esc(order.customer) + '</small></button></td><td>' + U.esc(order.channel) + '</td><td>' + U.number(order.quantity) + '</td><td>' + U.money(order.total) + '</td><td>' + U.status(order.status) + '</td></tr>').join('');
    });
    $('an-record-empty').hidden = rows.length > 0;
    if (!rows.length) $('an-record-empty').innerHTML = U.empty('No matching orders', 'Try a different period, channel, product, or order scope.');
    $('an-page-label').textContent = rows.length ? U.number(first + 1) + '–' + U.number(Math.min(first + state.pageSize, rows.length)) + ' of ' + U.number(rows.length) + ' orders · ' + U.money(state.summary.revenue) + ' total' : '0 matching orders';
    $('an-page-prev').disabled = state.page === 0; $('an-page-next').disabled = state.page >= pages - 1;
    view.querySelectorAll('[data-an-sort]').forEach(button => {
      const chosen = button.dataset.anSort === state.sort;
      // One shared CSS indicator follows this semantic state; do not render a
      // second arrow inside the button. The reserved slot stays the same size.
      button.parentElement.setAttribute('aria-sort', chosen ? (state.direction < 0 ? 'descending' : 'ascending') : 'none');
    });
  }
  function openRecord(id) {
    const order = state.rows.find(row => row.id === id);
    if (!order) return;
    const filtered = state.filters.productIds.length > 0;
    U.open({
      title: order.id, eyebrow: 'REPORT SOURCE / SALES ORDER', drawer: true,
      html: '<dl class="suite-detail-list"><div><dt>Customer</dt><dd>' + U.esc(order.customer) + '</dd></div><div><dt>Order date</dt><dd>' + U.esc(U.date(order.date)) + '</dd></div><div><dt>Channel</dt><dd>' + U.esc(order.channel) + '</dd></div><div><dt>Status</dt><dd>' + U.status(order.status) + '</dd></div><div><dt>Reference</dt><dd>' + U.esc(order.reference || '—') + '</dd></div></dl>' + (filtered ? '<p class="an-card-note">This report is filtered by product. Only the matching lines and their value are shown below.</p>' : '') + '<div class="suite-scroll table-detail-scroll"><table class="an-record-detail-lines"><caption class="sr-only">Report order line items</caption><thead><tr><th scope="col">PRODUCT / QUANTITY</th><th scope="col">LINE VALUE</th></tr></thead><tbody>' + order.lines.map(line => '<tr><td>' + U.esc(line.name) + '<small>' + U.number(line.qty) + ' × ' + U.money(line.price) + '</small></td><td>' + U.money(line.qty * line.price) + '</td></tr>').join('') + '</tbody></table></div><div class="an-detail-total"><span>' + (filtered ? 'Filtered order value' : 'Order value') + '</span><strong>' + U.money(order.total) + '</strong></div>',
      actions: [{ label: 'Close', run: () => U.close() }, { label: 'Open in sales', primary: true, run: () => { U.close(); drill({ from: order.date, to: order.date, customer: order.customer, channels: [order.channel] }); } }]
    });
  }
  function panel(name, focus) {
    const intent = window.TerminalMotion?.direction.between($('an-' + state.panel + '-tab'), $('an-' + name + '-tab'), 'x');
    state.panel = name;
    ['overview', 'records'].forEach(key => {
      const selected = key === name, tab = $('an-' + key + '-tab');
      tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1;
      $('an-' + key).hidden = !selected;
      if (selected && focus) tab.focus();
    });
    if (name === 'overview' && state.initialized) renderTrend();
    else { cancelAnimationFrame(state.animation); state.animation = 0; hideTooltip(); renderRecords(); }
    if (!U.enter($('an-' + name), { intent })) fade($('an-' + name));
  }

  U.mountChecks(view);
  el.product.innerHTML = '<option value="all">All products</option>' + S.state.products.map(product => '<option value="' + U.esc(product.id) + '">' + U.esc(product.name) + '</option>').join('');
  preset(30);
  $('an-filters').addEventListener('submit', event => { event.preventDefault(); render(true); });
  $('an-filters').addEventListener('change', event => {
    if (event.target === el.period && el.period.value !== 'custom') preset(Number(el.period.value));
    else if (event.target === el.from || event.target === el.to) el.period.value = 'custom';
    render(event.target.id !== 'an-compare');
  });
  $('an-reset').addEventListener('click', () => {
    el.period.value = '30'; preset(30); setSelectedValues(el.channel, []); setSelectedValues(el.product, []); el.scope.value = 'committed'; $('an-compare').checked = true;
    render(true);
  });
  el.metric.addEventListener('change', () => render(false));
  el.grouping.addEventListener('change', () => render(false));
  el.rank.addEventListener('change', renderRanking);
  view.querySelectorAll('[data-an-chart]').forEach(button => button.addEventListener('click', () => {
    state.chart = button.dataset.anChart;
    view.querySelectorAll('[data-an-chart]').forEach(node => node.setAttribute('aria-pressed', String(node === button)));
    renderTrend();
  }));
  ['overview', 'records'].forEach(name => {
    const tab = $('an-' + name + '-tab');
    tab.addEventListener('click', () => panel(name, false));
    tab.addEventListener('keydown', event => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); panel(event.key === 'Home' ? 'overview' : event.key === 'End' ? 'records' : name === 'overview' ? 'records' : 'overview', true); }
    });
  });
  view.querySelectorAll('[data-an-sort]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.anSort; state.direction = key === state.sort ? -state.direction : -1; state.sort = key; state.page = 0; renderRecords();
  }));
  $('an-page-size').addEventListener('change', event => { state.pageSize = Number(event.target.value); state.page = 0; renderRecords(); });
  $('an-page-prev').addEventListener('click', () => { state.page--; renderRecords(); });
  $('an-page-next').addEventListener('click', () => { state.page++; renderRecords(); });
  $('an-record-rows').addEventListener('click', event => { const button = event.target.closest('[data-an-order]'); if (button) openRecord(button.dataset.anOrder); });
  $('an-open-orders').addEventListener('click', () => drill());
  $('an-export').addEventListener('click', () => {
    if (!state.filters) return;
    const productNames = state.filters.productIds.map(id => S.state.products.find(product => product.id === id)?.name || id).join('; ') || 'All products';
    U.downloadCSV('sweet-times-sales-' + state.filters.from + '-to-' + state.filters.to + '.csv', ['Order date', 'Order ID', 'Customer', 'Channel', 'Status', 'Matching units', 'Booked value IDR', 'Product filters'], sortedRows().map(order => [order.date, order.id, order.customer, order.channel, order.status, order.quantity, order.total, productNames]));
    $('an-live-update').textContent = 'CSV export prepared with ' + U.number(state.rows.length) + ' matching orders.';
  });
  window.addEventListener('terminal:route', () => { if (active()) render(false); else finishAnimations(); });
  S.subscribe(() => { if (active()) render(false); });
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const updateMotion = () => { if (reduced()) { finishAnimations(); if (active() && state.initialized) renderTrend(); } };
  motionPreference.addEventListener('change', updateMotion);
  new MutationObserver(updateMotion).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  if (active()) render(false);
})();
