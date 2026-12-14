/* Active LoadingPanel/LoadingWidget/LoadingiconV2, recovered from the original
   90-sprite sequence. Pixels, order and cadence are source-owned. See evidence.
   Browser preferences and lifecycle are initialized only when mounted. */
import {sourceLoadingData as SOURCE} from './source-loading-data.js';

export {sourceLoadingData} from './source-loading-data.js';

export function sourceLoadingFrameAt(elapsedMilliseconds) {
  const elapsed = Number(elapsedMilliseconds);
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0;
  return Math.floor(elapsed * SOURCE.frameRate / 1000) % SOURCE.frameCount;
}

/** Pure active-time clock: pauses retain phase; reset/reduced motion use frame 0. */
export function createSourceLoadingClock(at = 0) {
  let accumulated = 0, origin = at, running = false;
  const elapsed = now => accumulated + (running ? Math.max(0, now - origin) : 0);
  return {
    elapsed,
    frame: now => sourceLoadingFrameAt(elapsed(now)),
    setRunning(next, now) {
      if (running === Boolean(next)) return;
      accumulated = elapsed(now); origin = now; running = Boolean(next);
    },
    reset(now) { accumulated = 0; origin = now; },
    get running() { return running; }
  };
}

const assetURL = new URL(SOURCE.asset, import.meta.url).href;
let imageReady;
function preloadImage(win) {
  if (!imageReady) imageReady = new Promise(resolve => {
    const image = new win.Image();
    image.onload = () => {
      const valid = image.naturalWidth === SOURCE.atlasWidth && image.naturalHeight === SOURCE.atlasHeight;
      image.onload = image.onerror = null;
      resolve(valid);
    };
    image.onerror = () => { image.onload = image.onerror = null; imageReady = undefined; resolve(false); };
    image.src = assetURL;
  });
  return imageReady;
}

/**
 * mountSourceLoading(host, {preferences?, fill?, paused?, visible?})
 *
 * preferences may return {motion:'normal'|'reduced'|'system'}; by default this
 * follows the reference's resolved data-motion and the OS media query. fill
 * fits the original source-tree rectangle rather than setting a new geometry.
 * Call setVisible(false) when a processing job is idle; always dispose on exit.
 */
export function mountSourceLoading(host, {
  preferences, fill = false, paused = false, visible = !host.hidden
} = {}) {
  if (!host?.ownerDocument) throw new TypeError('Loading indicator requires a DOM host.');
  const doc = host.ownerDocument, win = doc.defaultView;
  const root = doc.documentElement;
  const media = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const now = () => win.performance.now();
  const clock = createSourceLoadingClock(now());
  const marker = doc.createElement('span');
  marker.className = 'source-loading' + (fill ? ' source-loading-fill' : '');
  marker.setAttribute('aria-hidden', 'true');
  marker.style.backgroundImage = `url(${JSON.stringify(assetURL)})`;
  marker.style.backgroundSize = `${SOURCE.atlasWidth / SOURCE.frameWidth * 100}% ${SOURCE.atlasHeight / SOURCE.frameHeight * 100}%`;
  host.append(marker);
  host.hidden = !visible;
  let disposed = false, ready = false, failed = false, inView = true, frame = -1, raf = 0;
  let reduced = false;
  const cleanups = [];
  function listen(target, name, listener) {
    target?.addEventListener(name, listener);
    cleanups.push(() => target?.removeEventListener(name, listener));
  }
  function prefersReduced() {
    const selected = preferences?.();
    const setting = selected?.effective?.motion ?? selected?.motion;
    if (setting === 'reduced') return true;
    if (setting === 'normal' || setting === 'full') return false;
    if (setting === 'system') return Boolean(media?.matches);
    if (root.dataset.motion === 'reduced') return true;
    if (root.dataset.motion === 'full' || root.dataset.motion === 'normal') return false;
    return Boolean(media?.matches);
  }
  function draw(index) {
    if (frame === index) return;
    frame = index;
    const source = SOURCE.frames[index];
    const x = source.x / (SOURCE.atlasWidth - SOURCE.frameWidth) * 100;
    const y = source.y / (SOURCE.atlasHeight - SOURCE.frameHeight) * 100;
    marker.style.backgroundPosition = `${x}% ${y}%`;
    marker.dataset.sourceFrame = String(index);
  }
  function stopFrame() { if (raf) win.cancelAnimationFrame(raf); raf = 0; }
  function tick(timestamp) {
    raf = 0;
    if (disposed || !clock.running) return;
    draw(clock.frame(timestamp));
    raf = win.requestAnimationFrame(tick);
  }
  function refresh() {
    if (disposed) return;
    const timestamp = now(), nextReduced = prefersReduced();
    if (nextReduced) clock.reset(timestamp);
    reduced = nextReduced;
    const shown = visible && !host.hidden && inView && doc.visibilityState !== 'hidden';
    clock.setRunning(ready && !failed && !paused && !reduced && shown, timestamp);
    draw(reduced ? 0 : clock.frame(timestamp));
    marker.dataset.state = failed ? 'unavailable' : !ready ? 'loading' : !shown ? 'hidden' : reduced ? 'reduced' : paused ? 'paused' : 'running';
    if (clock.running) { if (!raf) raf = win.requestAnimationFrame(tick); }
    else stopFrame();
  }
  listen(doc, 'referencepreferenceschange', refresh);
  listen(doc, 'visibilitychange', refresh);
  listen(media, 'change', refresh);
  let intersection;
  if (win.IntersectionObserver) {
    intersection = new win.IntersectionObserver(entries => {
      const entry = entries.find(item => item.target === host);
      if (entry) { inView = entry.isIntersecting; refresh(); }
    });
    intersection.observe(host);
  }
  let hiddenObserver;
  if (win.MutationObserver) {
    hiddenObserver = new win.MutationObserver(refresh);
    hiddenObserver.observe(host, {attributes:true, attributeFilter:['hidden']});
  }
  const readyPromise = preloadImage(win).then(ok => {
    if (!disposed) { ready = ok; failed = !ok; refresh(); }
    return ok;
  });
  refresh();
  return {
    ready: readyPromise,
    refresh,
    setPaused(value) { paused = Boolean(value); refresh(); },
    setVisible(value) { visible = Boolean(value); host.hidden = !visible; refresh(); },
    reset() { clock.reset(now()); draw(0); refresh(); },
    get state() { return {ready, failed, paused, visible, reduced, running:clock.running, frame, disposed}; },
    dispose() {
      if (disposed) return;
      disposed = true; clock.setRunning(false, now()); stopFrame();
      intersection?.disconnect(); hiddenObserver?.disconnect();
      cleanups.forEach(dispose => dispose()); marker.remove();
    }
  };
}
