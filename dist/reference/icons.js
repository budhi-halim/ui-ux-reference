/** Curated ERP icon inspection. Finished SVG files are the only catalog source;
 * raw game inventory and on-demand raster tracing are deliberately not mounted.
 * The owning source identity stays attached to each reusable manifest entry. */
import {mountReservedScrollbar} from './reserved-scrollbar.js';

const base = new URL('.', import.meta.url);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const normalized = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const hashHex = buffer => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('');
const list = value => Array.isArray(value) ? value : value == null ? [] : [value];

/** Reject an incomplete collection instead of silently displaying missing icons. */
export function validateIconCollection(value) {
  if (value?.schemaVersion !== 1 || !Array.isArray(value.groups) || !Array.isArray(value.items)) throw new Error('The ERP icon collection has an unsupported format.');
  const groups = new Set(), ids = new Set();
  for (const group of value.groups) {
    if (!group.id || !group.label || groups.has(group.id)) throw new Error('An icon category is incomplete or duplicated.');
    groups.add(group.id);
  }
  for (const item of value.items) {
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(item.id ?? '') || ids.has(item.id)) throw new Error('An icon identity is invalid or duplicated.');
    if (!item.name || !groups.has(item.category) || !item.vector?.file || !item.vector?.sha256 || !(item.w > 0) || !(item.h > 0)) throw new Error(`The ${item.id} icon is missing its finished vector or usage category.`);
    ids.add(item.id);
  }
  for (const item of value.items) {
    if (item.counterparts && (!Array.isArray(item.counterparts) || item.counterparts.some(id => id === item.id || !ids.has(id)))) throw new Error(`The ${item.id} icon has an unresolved counterpart.`);
  }
  return value;
}

/** Search labels, ERP uses and aliases together; every search token must match. */
export function filterIconCollection(items, {query = '', category = 'all'} = {}) {
  const words = normalized(query).trim().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    if (category !== 'all' && item.category !== category) return false;
    const text = normalized([item.id, item.name, item.category, item.use, ...list(item.keywords), item.source?.path].filter(Boolean).join(' '));
    return words.every(word => text.includes(word));
  });
}

/** A filter change cannot leave the gallery on a nonexistent page. */
export function iconCollectionPage(items, requested = 0, size = 24) {
  const numericSize = Number(size);
  const pageSize = Number.isFinite(numericSize) ? Math.max(1, Math.floor(numericSize || 24)) : 24;
  const pages = Math.ceil(items.length / pageSize);
  const page = Math.max(0, Math.min(Math.max(0, pages - 1), Math.floor(Number(requested) || 0)));
  const start = page * pageSize;
  return {items: items.slice(start, start + pageSize), page, pages, total: items.length, start, end: Math.min(items.length, start + pageSize)};
}

async function readAsset(path, {signal, encoding, sha256} = {}) {
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error('Icon assets must belong to this reference.');
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error(`The icon asset could not be loaded (${response.status}).`);
  let buffer = await response.arrayBuffer();
  if (encoding === 'gzip') {
    if (!globalThis.DecompressionStream) throw new Error('This browser cannot unpack the source comparison. The SVG download remains available.');
    buffer = await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if (sha256 && globalThis.crypto?.subtle && hashHex(await crypto.subtle.digest('SHA-256', buffer)) !== sha256) throw new Error('The icon integrity check failed. Reload the collection to retry.');
  return buffer;
}

export function mountIconCatalog(host, {onStatus = () => {}} = {}) {
  const doc = host.ownerDocument, win = doc.defaultView, events = new AbortController();
  const signal = events.signal, assets = new Map(), urls = new Set(), timers = new Set(), frames = new Set();
  let disposed = false, collection = null, query = '', category = 'all', page = 0, selected = null;
  let generation = 0, loadGeneration = 0, previewObserver = null, rails = [], returnCard = null, returnScroll = null;
  const q = selector => host.querySelector(selector);
  const on = (node, type, listener) => node.addEventListener(type, listener, {signal});

  host.innerHTML = `<section class="ef-icons" aria-label="ERP icon collection">
    <header class="ef-icons-header"><div><p class="ef-icons-eyebrow">ERP reference</p><h2>Useful icons, ready to reuse</h2><p>Production, packaging, food and plants, utilities, logistics, finance and everyday controls. Inspect a finished SVG beside its source, then copy or download it.</p></div><a href="erp-icon-guide.md">Icon sources &amp; reuse</a></header>
    <p class="ef-icons-status" data-icon-status role="status">Loading ERP icons…</p>
    <button type="button" class="plain-action" data-icon-retry hidden>Retry loading</button>
    <div data-icon-gallery>
      <div class="ef-icons-tools" data-dropdown-context="form"><label>Find an icon<input type="search" data-icon-search placeholder="Search, save, stock, warning…" autocomplete="off" disabled></label><label>Category<select data-icon-category disabled><option value="all">All categories</option></select></label></div>
      <p class="ef-icons-count" data-icon-count></p>
      <div class="ef-icons-grid" data-icon-grid></div><p class="ef-icons-empty" data-icon-empty hidden>No icons match. Try another name or category.</p>
      <nav class="ef-icons-pagination" aria-label="Icon pages" data-icon-pagination hidden><button type="button" class="plain-action" data-icon-prev>Previous</button><span data-icon-page></span><button type="button" class="plain-action" data-icon-next>Next</button></nav>
    </div>
    <section class="ef-icon-detail" data-icon-detail hidden aria-labelledby="ef-icon-detail-heading"></section>
    <p class="ef-icons-footnote">Native sprite reconstructions, source-controlled direction states, and ERP adaptations retain their individual provenance. <a href="erp-icons.json" download>Download icon manifest</a>.</p>
  </section>`;

  function status(message) {
    if (disposed) return;
    q('[data-icon-status]').textContent = message;
    onStatus(message);
  }
  function visibleItems() { return filterIconCollection(collection?.items ?? [], {query, category}); }
  function asset(asset, type) {
    if (!asset?.file) return Promise.resolve(null);
    if (!assets.has(asset.file)) {
      const pending = readAsset(asset.file, {...asset, signal}).then(buffer => {
        if (disposed) throw new DOMException('The icon collection was closed.', 'AbortError');
        const url = win.URL.createObjectURL(new win.Blob([buffer], {type}));
        urls.add(url);
        return {buffer, url};
      }).catch(error => {assets.delete(asset.file); throw error;});
      assets.set(asset.file, pending);
    }
    return assets.get(asset.file);
  }
  function sourceType(item) { return item.original?.format === 'webp' ? 'image/webp' : 'image/png'; }
  function preview(img, item) {
    asset(item.vector, 'image/svg+xml').then(result => {
      if (disposed || !img.isConnected || !result) return;
      img.src = result.url;
      img.dataset.loaded = 'true';
    }).catch(error => {
      if (disposed || !img.isConnected || error.name === 'AbortError') return;
      img.alt = `${item.name}: preview unavailable`;
      img.closest('.ef-icon-thumb').dataset.error = 'true';
    });
  }
  function renderGallery() {
    if (!collection || disposed) return;
    previewObserver?.disconnect();
    const result = iconCollectionPage(visibleItems(), page);
    page = result.page;
    const groupNames = new Map(collection.groups.map(group => [group.id, group.label]));
    q('[data-icon-count]').textContent = result.total === collection.items.length ? `${result.total} finished SVG icons` : `${result.total} of ${collection.items.length} icons`;
    q('[data-icon-grid]').innerHTML = result.items.map(item => `<button type="button" class="ef-icon-card" data-icon-id="${esc(item.id)}" aria-label="Inspect ${esc(item.name)}"><span class="ef-icon-thumb" data-backdrop="${item.previewBackdrop === 'light' ? 'light' : 'dark'}"><img data-icon-preview="${esc(item.id)}" width="80" height="80" alt="" aria-hidden="true"></span><strong>${esc(item.name)}</strong><small>${esc(groupNames.get(item.category))}${item.adapted ? ' · ERP adaptation' : ''}</small></button>`).join('');
    q('[data-icon-empty]').hidden = result.total !== 0;
    q('[data-icon-pagination]').hidden = result.pages <= 1;
    q('[data-icon-prev]').disabled = page === 0;
    q('[data-icon-next]').disabled = page + 1 >= result.pages;
    q('[data-icon-page]').textContent = result.total ? `Page ${page + 1} of ${result.pages}` : '';
    if (win.IntersectionObserver) {
      previewObserver = new win.IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          previewObserver.unobserve(entry.target);
          preview(entry.target, collection.items.find(item => item.id === entry.target.dataset.iconPreview));
        }
      }, {rootMargin: '160px'});
    }
    for (const img of host.querySelectorAll('[data-icon-preview]')) {
      if (previewObserver) previewObserver.observe(img);
      else preview(img, collection.items.find(item => item.id === img.dataset.iconPreview));
    }
    onStatus();
  }
  function reveal(node) {
    const settings = doc.getElementById('preview-settings-host'), style = settings ? win.getComputedStyle(settings) : null;
    const inset = style && ['sticky', 'fixed'].includes(style.position) ? Math.max(0, parseFloat(style.top) || 0) + settings.getBoundingClientRect().height : 0;
    node.style.scrollMarginBlockStart = `${Math.ceil(inset)}px`;
    node.scrollIntoView({block: 'start', inline: 'nearest', behavior: 'instant'});
  }
  function afterLayout(callback) {
    // Parent iframe height is applied after the reference reports its new size.
    // Restore the destination once that layout has settled, not against the
    // temporary short inspector or long gallery height.
    const first = win.requestAnimationFrame(() => {
      frames.delete(first);
      if (disposed) return;
      const second = win.requestAnimationFrame(() => {frames.delete(second); if (!disposed) callback();});
      frames.add(second);
    });
    frames.add(first);
  }
  function releaseDetail() {
    generation++;
    rails.forEach(rail => rail.dispose());
    rails = [];
  }
  function closeDetail() {
    releaseDetail();
    selected = null;
    q('[data-icon-detail]').hidden = true;
    q('[data-icon-detail]').replaceChildren();
    q('[data-icon-gallery]').hidden = false;
    onStatus();
    const button = returnCard?.isConnected ? returnCard : q('[data-icon-search]');
    button.focus({preventScroll: true});
    const token = generation;
    afterLayout(() => {
      if (generation !== token || selected || !button.isConnected) return;
      if (returnScroll && win.parent === win) win.scrollTo({left: returnScroll.x, top: returnScroll.y, behavior: 'instant'});
      else button.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'});
    });
  }
  function showDetail(item, card) {
    if (!item || disposed) return;
    releaseDetail();
    selected = item;
    if (card) {returnCard = card; returnScroll = {x: win.scrollX, y: win.scrollY};}
    const token = generation, detail = q('[data-icon-detail]');
    const source = item.source ?? {}, backdrop = item.previewBackdrop === 'light' ? 'light' : 'dark';
    const current = () => !disposed && token === generation && selected?.id === item.id;
    const nativeState = source.type === 'native-runtime-state', directionVariant = source.type === 'erp-direction-variant';
    const sourceTransform = item.original?.displayTransform === 'flip-x' ? 'scaleX(-1)' : item.original?.displayTransform === 'flip-y' ? 'scaleY(-1)' : 'none';
    const originalCaption = nativeState ? 'Recovered pixels · native direction state' : directionVariant ? 'Source geometry · ERP direction reflection' : item.adapted ? 'Source frame reference' : 'Recovered source pixels';
    detail.innerHTML = `<header><div><p class="ef-icons-eyebrow">${nativeState ? 'Native runtime state' : item.adapted ? 'ERP adaptation' : 'Source reconstruction'}</p><h3 id="ef-icon-detail-heading" tabindex="-1">${esc(item.name)}</h3><p class="ef-icon-use">${esc(item.use)}</p></div><button type="button" class="plain-action" data-icon-close>Back to collection</button></header>
      <div class="ef-icon-detail-tools" data-dropdown-context="standalone"><label>Inspect at<select data-icon-scale aria-label="Icon inspection size"><option value="80">80 px</option><option value="160" selected>160 px</option><option value="320">320 px</option><option value="640">640 px</option></select></label><label>Backdrop<select data-icon-backdrop aria-label="Icon comparison backdrop"><option value="dark"${backdrop === 'dark' ? ' selected' : ''}>Dark</option><option value="light"${backdrop === 'light' ? ' selected' : ''}>Light</option><option value="checker">Checkerboard</option></select></label></div>
      <div class="ef-icon-comparison" data-icon-comparison data-backdrop="${backdrop}" style="--icon-inspect-size:160px">
        <figure><div class="ef-icon-inspect-host"><div class="ef-icon-inspect" data-icon-scroll tabindex="0" aria-label="${esc(item.name)} SVG preview"><div class="ef-icon-canvas"><img data-icon-vector alt="${esc(item.name)} SVG reconstruction"></div></div></div><figcaption>SVG reconstruction · scalable geometry</figcaption></figure>
        <figure><div class="ef-icon-inspect-host"><div class="ef-icon-inspect" data-icon-scroll tabindex="0" aria-label="${esc(item.name)} source comparison"><div class="ef-icon-canvas">${item.original?.file ? `<img data-icon-original style="transform:${sourceTransform}" alt="${esc(item.name)} source pixels">` : '<p class="ef-icon-no-source">ERP adaptation. No matching native symbol.</p>'}</div></div></div><figcaption>${item.original?.file ? originalCaption : 'ERP-only symbol'}</figcaption></figure>
      </div>
      <div class="ef-icon-export-actions"><button type="button" class="plain-action" data-icon-download>Download SVG</button><button type="button" class="plain-action" data-icon-copy>Copy SVG</button><button type="button" class="plain-action" data-icon-copy-source>Copy source &amp; usage</button></div>
      <p class="ef-icon-detail-status" role="status" data-icon-detail-status>${esc(item.vector.note || 'Rebuilt from the supplied source pixels. Original authoring SVGs were not supplied.')}</p>
      <pre class="ef-icon-copy-fallback" data-icon-copy-fallback hidden tabindex="0" aria-label="Icon content to copy"></pre>
      <details class="ef-icon-provenance"><summary>Source and reconstruction</summary><dl class="ef-icon-facts"><div><dt>Reusable identifier</dt><dd><code>${esc(item.id)}</code></dd></div><div><dt>Source bounds</dt><dd>${item.w} × ${item.h}</dd></div><div><dt>Source asset</dt><dd>${esc(source.path || 'ERP adaptation')}</dd></div><div><dt>Reconstruction method</dt><dd>${esc(item.vector.method || 'Measured vector geometry')}</dd></div><div><dt>Source object</dt><dd>${esc(source.cab || 'ERP adaptation')}<br>${esc(source.object || '')}</dd></div><div><dt>SVG file</dt><dd><code>${esc(item.vector.file)}</code></dd></div>${item.vector.sha256 ? `<div><dt>SVG SHA-256</dt><dd><code>${esc(item.vector.sha256)}</code></dd></div>` : ''}${item.original?.sha256 ? `<div><dt>Recovered pixels SHA-256</dt><dd><code>${esc(item.original.sha256)}</code></dd></div>` : ''}</dl></details>`;
    detail.hidden = false;
    q('[data-icon-gallery]').hidden = true;
    rails = [...detail.querySelectorAll('[data-icon-scroll]')].map(node => mountReservedScrollbar(node, {host: node.parentElement, signal}));
    const load = (record, type, selector) => asset(record, type).then(result => {
      if (current() && result) {detail.querySelector(selector).src = result.url; onStatus();}
    }).catch(error => {
      if (current() && error.name !== 'AbortError') detail.querySelector('[data-icon-detail-status]').textContent = error.message;
    });
    load(item.vector, 'image/svg+xml', '[data-icon-vector]');
    if (item.original?.file) load(item.original, sourceType(item), '[data-icon-original]');
    onStatus();
    q('#ef-icon-detail-heading').focus({preventScroll: true});
    afterLayout(() => {if (current()) reveal(detail);});
  }
  function download(buffer, name) {
    const url = win.URL.createObjectURL(new win.Blob([buffer], {type: 'image/svg+xml'}));
    urls.add(url);
    const link = doc.createElement('a'); link.href = url; link.download = name;
    doc.body.append(link); link.click(); link.remove();
    const timer = win.setTimeout(() => {timers.delete(timer); win.URL.revokeObjectURL(url); urls.delete(url);}, 30000);
    timers.add(timer);
  }
  async function copy(text, feedback) {
    try {await win.navigator.clipboard.writeText(text); if (!disposed && feedback.isConnected) feedback.textContent = 'Copied.';}
    catch {
      if (disposed || !feedback.isConnected) return;
      q('[data-icon-copy-fallback]').textContent = text;
      q('[data-icon-copy-fallback]').hidden = false;
      feedback.textContent = 'Select and copy the content below.';
    }
  }
  async function loadCollection() {
    const token = ++loadGeneration;
    status('Loading ERP icons…'); q('[data-icon-retry]').hidden = true;
    try {
      const buffer = await readAsset('erp-icons.json', {signal});
      const value = validateIconCollection(JSON.parse(new TextDecoder().decode(buffer)));
      if (disposed || token !== loadGeneration) return;
      collection = value;
      q('[data-icon-category]').innerHTML = '<option value="all">All categories</option>' + collection.groups.map(group => `<option value="${esc(group.id)}">${esc(group.label)}</option>`).join('');
      q('[data-icon-search]').disabled = false; q('[data-icon-category]').disabled = false;
      status('Finished vectors for everyday ERP use. Select an icon to inspect its shape and source.');
      renderGallery();
    } catch (error) {
      if (disposed || token !== loadGeneration || error.name === 'AbortError') return;
      status(error.message); q('[data-icon-retry]').hidden = false;
    }
  }

  on(q('[data-icon-search]'), 'input', event => {query = event.target.value; page = 0; renderGallery();});
  on(q('[data-icon-category]'), 'change', event => {category = event.target.value; page = 0; renderGallery();});
  on(host, 'change', event => {
    if (event.target.matches('[data-icon-scale]')) {
      q('[data-icon-comparison]')?.style.setProperty('--icon-inspect-size', `${event.target.value}px`);
      rails.forEach(rail => rail.refresh());
    }
    if (event.target.matches('[data-icon-backdrop]')) q('[data-icon-comparison]').dataset.backdrop = event.target.value;
  });
  on(host, 'click', async event => {
    const card = event.target.closest('[data-icon-id]');
    if (card) {showDetail(collection.items.find(item => item.id === card.dataset.iconId), card); return;}
    if (event.target.closest('[data-icon-close]')) {closeDetail(); return;}
    if (event.target.closest('[data-icon-retry]')) {loadCollection(); return;}
    if (event.target.closest('[data-icon-prev],[data-icon-next]')) {
      page += event.target.closest('[data-icon-next]') ? 1 : -1;
      renderGallery(); reveal(q('[data-icon-count]')); return;
    }
    const action = event.target.closest('[data-icon-download],[data-icon-copy],[data-icon-copy-source]');
    if (!action || !selected) return;
    const item = selected, token = generation, feedback = q('[data-icon-detail-status]');
    const current = () => !disposed && generation === token && selected?.id === item.id;
    q('[data-icon-copy-fallback]').hidden = true;
    try {
      if (action.hasAttribute('data-icon-copy-source')) {
        await copy(JSON.stringify(item, null, 2), feedback);
      } else {
        feedback.textContent = 'Preparing verified SVG…';
        const result = await asset(item.vector, 'image/svg+xml');
        if (!current() || !result) return;
        if (action.hasAttribute('data-icon-copy')) await copy(new TextDecoder().decode(result.buffer), feedback);
        else {download(result.buffer, `${item.id}.svg`); feedback.textContent = 'SVG downloaded.';}
      }
    } catch (error) {if (current() && error.name !== 'AbortError') feedback.textContent = error.message;}
  });
  on(host, 'keydown', event => {
    if (event.key === 'Escape' && selected && !event.defaultPrevented && !doc.querySelector('.ef-select-popup:not([hidden])')) {event.preventDefault(); closeDetail();}
  });
  loadCollection();
  return {dispose() {
    if (disposed) return;
    disposed = true; events.abort(); previewObserver?.disconnect(); releaseDetail();
    timers.forEach(timer => win.clearTimeout(timer)); timers.clear();
    frames.forEach(frame => win.cancelAnimationFrame(frame)); frames.clear();
    urls.forEach(url => win.URL.revokeObjectURL(url)); urls.clear(); assets.clear();
    host.replaceChildren();
  }};
}
