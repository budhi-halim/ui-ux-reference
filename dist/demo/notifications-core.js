/**
 * Endfield UI/UX → ERP notification delivery.
 * Source-faithful common-toast queue and timing; explicit ERP retention policy.
 * No DOM, dependencies, source imports, or network calls.
 */

export const NOTIFICATION_POLICY = Object.freeze({
  info:              { channel: 'toast', severity: 'info', retain: false, duration: 2500 },
  validation:        { channel: 'toast', severity: 'error', retain: false, duration: 2500 },
  saved:             { channel: 'toast', severity: 'success', retain: false, duration: 2500 },
  copied:            { channel: 'toast', severity: 'info', retain: false, duration: 2500 },
  filter:            { channel: 'toast', severity: 'info', retain: false, duration: 2500 },
  undo:              { channel: 'toast', severity: 'info', retain: false, duration: 2500 },
  syncStarted:       { channel: 'system', severity: 'info', retain: false, duration: 3000 },
  syncRestored:      { channel: 'system', severity: 'success', retain: false, duration: 3000 },
  approvalRequested:{ channel: 'notice', severity: 'warning', retain: true, needsAction: true, duration: 4000 },
  orderReceived:     { channel: 'notice', severity: 'info', retain: true, duration: 4000 },
  stockReceived:     { channel: 'feed', severity: 'success', retain: true, duration: 2500 },
  lowStock:          { channel: 'banner', severity: 'warning', retain: true, needsAction: true, duration: 0 },
  productionBlocked:{ channel: 'banner', severity: 'error', retain: true, needsAction: true, duration: 0 },
  syncFailed:        { channel: 'banner', severity: 'error', retain: true, needsAction: true, duration: 0 },
  exportComplete:    { channel: 'notice', severity: 'success', retain: true, duration: 4000 },
  batchComplete:     { channel: 'result', severity: 'success', retain: true, duration: 0 },
});

export const NOTIFICATION_MOTION = Object.freeze({
  commonEnter: 250, commonLabelSettled: 266.667, commonExit: 166.667,
  feedGap: 100, feedEnter: 333.333, feedExit: 216.667, feedDuration: 2500,
  hoverDelay: 300, hoverEnter: 333.333, hoverExit: 333.333,
});

const cleanString = (x, max = 600) => typeof x === 'string' ? x.slice(0, max) : '';
const deepCopy = x => JSON.parse(JSON.stringify(x));
const defaultClock = {
  now: () => globalThis.performance?.now?.() ?? Date.now(),
  setTimeout: (fn, delay) => globalThis.setTimeout(fn, delay),
  clearTimeout: id => globalThis.clearTimeout(id),
};

export class NotificationCenter {
  constructor(options = {}) {
    this.clock = options.clock ?? defaultClock;
    this.now = options.now ?? (() => Date.now());
    this.storageKey = options.storageKey ?? 'sweet-times.endfield.notifications.v1';
    this.storage = options.storage;
    if (this.storage === undefined) {
      try { this.storage = globalThis.localStorage; } catch { this.storage = null; }
    }
    this.maxVisible = 5;
    this.maxPending = Math.max(5, Math.min(200, options.maxPending ?? 60));
    this.maxTray = Math.max(1, Math.min(100, options.maxTray ?? 100));
    this.toasts = []; this.notice = null; this.system = null;
    this.banners = []; this.feed = []; this.result = null; this.tray = [];
    this._toastQueue = []; this._noticeQueue = []; this._feedQueue = []; this._resultQueue = [];
    this._timers = new Map(); this._paused = new Set(); this._itemPaused = new Map();
    this._listeners = new Set(); this._cleanups = new Set(); this._seq = 0;
    this._lastFeedStart = -Infinity; this._disposed = false;
    this._stats = { emitted: 0, delivered: 0, visibleDuplicates: 0, pendingDropped: 0, historyEvicted: 0 };
    this.persistence = this.storage ? 'local' : 'memory';
    this._restore();
  }

  subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('Notification subscriber must be a function');
    this._listeners.add(listener);
    listener(this.snapshot());
    return () => this._listeners.delete(listener);
  }

  snapshot() {
    return deepCopy({
      toasts: this.toasts, notice: this.notice, system: this.system,
      banners: this.banners, feed: this.feed, result: this.result, tray: this.tray,
      stats: {
        ...this._stats, visible: this.toasts.length, pending: this._toastQueue.length,
        pendingNotices: this._noticeQueue.length, pendingFeed: this._feedQueue.length,
        pendingResults: this._resultQueue.length, unread: this.tray.filter(x => !x.read).length,
        needsAction: this.tray.filter(x => x.needsAction && !x.resolved).length,
        retained: this.tray.length, persistence: this.persistence, paused: this._paused.size > 0,
      },
    });
  }

  emit(input = {}, options = {}) {
    if (this._disposed) return null;
    if (!input || typeof input !== 'object') input = { message: cleanString(input) };
    const e = this._normalise(input);
    const p = NOTIFICATION_POLICY[e.kind];
    this._stats.emitted++;
    if (e.kind === 'syncRestored') {
      this.tray.filter(x => x.kind === 'syncFailed' && !x.resolved &&
        (!e.entityId || x.entityId === e.entityId)).forEach(x => this._resolve(x.id));
      this._persist();
    }
    if (p.retain) e.retainedId = this._retain(e, !!options.read);
    if (options.visual === false) { this._publish(); return { id: e.id, retainedId: e.retainedId, channel: e.channel }; }
    let result = { id: e.id, retainedId: e.retainedId, channel: e.channel, queued: false };
    switch (p.channel) {
      case 'toast': result = { ...result, ...this._showToast(e) }; break;
      case 'system': this._showSystem(e); break;
      case 'notice':
        if (this.notice) { this._enqueue(this._noticeQueue, e); result.queued = true; }
        else this._showNotice(e);
        break;
      case 'banner': this._showBanner(e); result.id = e.id; break;
      case 'feed': this._addFeed(e); break;
      case 'result': this._addResult(e); break;
    }
    this._publish();
    return result;
  }

  dismiss(id) {
    if (this._disposed || !id) return false;
    const toast = this.toasts.find(x => x.id === id);
    if (toast) { this._exitToast(toast); return true; }
    const feed = this.feed.find(x => x.id === id);
    if (feed) { this._exitFeed(feed); return true; }
    if (this.notice?.id === id) { this._endNotice(); this._publish(); return true; }
    if (this.system?.id === id) { this._cancel(id); this.system = null; this._publish(); return true; }
    if (this.result?.id === id) {
      this.result = this._resultQueue.shift() ?? null;
      if (this.result) this._stats.delivered++;
      this._publish(); return true;
    }
    const n = this.banners.length;
    this.banners = this.banners.filter(x => x.id !== id);
    if (this.banners.length !== n) { this._publish(); return true; }
    return false;
  }

  markRead(id, read = true) {
    const record = this.tray.find(x => x.id === id);
    if (!record) return false;
    record.read = !!read; this._persist(); this._publish(); return true;
  }

  markAllRead() {
    this.tray.forEach(x => { x.read = true; }); this._persist(); this._publish();
  }

  resolve(id) {
    const changed = this._resolve(id);
    if (changed) { this._persist(); this._publish(); }
    return changed;
  }

  archive(id) {
    const record = this.tray.find(x => x.id === id);
    if (!record || (record.needsAction && !record.resolved)) return false;
    this.tray = this.tray.filter(x => x.id !== id); this._persist(); this._publish(); return true;
  }

  clearRead() {
    this.tray = this.tray.filter(x => !x.read || (x.needsAction && !x.resolved));
    this._persist(); this._publish();
  }

  /** Remove only simulator/test events. Unrelated business work is untouched. */
  clearScope(prefix) {
    if (typeof prefix !== 'string' || !prefix.length || !prefix.trim() || this._disposed)
      return { visual: 0, queued: 0, retained: 0 };
    const matches = event => !!event && typeof event.entityId === 'string' && event.entityId.startsWith(prefix);
    const removed = { visual: 0, queued: 0, retained: 0 };
    const keepVisual = event => {
      if (!matches(event)) return true;
      this._cancel(event.id); this._itemPaused.delete(event.id); removed.visual++; return false;
    };
    const keepQueued = event => {
      if (!matches(event)) return true;
      this._cancel(event.id); this._itemPaused.delete(event.id); removed.queued++; return false;
    };
    this._toastQueue = this._toastQueue.filter(keepQueued);
    this._noticeQueue = this._noticeQueue.filter(keepQueued);
    this._feedQueue = this._feedQueue.filter(keepQueued);
    this._resultQueue = this._resultQueue.filter(keepQueued);
    this.toasts = this.toasts.filter(keepVisual);
    this.banners = this.banners.filter(keepVisual);
    this.feed = this.feed.filter(keepVisual);
    if (this.system && !keepVisual(this.system)) this.system = null;
    if (this.notice && !keepVisual(this.notice)) this.notice = null;
    if (this.result && !keepVisual(this.result)) this.result = null;
    this.tray = this.tray.filter(record => {
      if (!matches(record)) return true;
      removed.retained++; return false;
    });
    while (this._toastQueue.length && this.toasts.length < this.maxVisible)
      this._showToast(this._toastQueue.shift());
    if (!this.notice && this._noticeQueue.length) this._showNotice(this._noticeQueue.shift());
    if (!this.result && this._resultQueue.length) {
      this.result = this._resultQueue.shift(); this._stats.delivered++;
    }
    // Reassess an arrival timer after removing queued feed rows. Keep the last
    // real arrival timestamp so unaffected rows retain the normal 100ms cadence.
    this._cancel('$feed-gap'); this._drainFeed();
    this._persist(); this._publish(); return removed;
  }

  /** A tray's read state is independent of task resolution and visual dismissal. */
  _resolve(id) {
    const record = this.tray.find(x => x.id === id);
    if (!record || !record.needsAction || record.resolved) return false;
    record.resolved = true; record.read = true; record.resolvedAt = this.now();
    this.banners = this.banners.filter(x => x.retainedId !== id);
    this._noticeQueue = this._noticeQueue.filter(x => x.retainedId !== id);
    if (this.notice?.retainedId === id) this._endNotice();
    return true;
  }

  setPaused(reason, paused) {
    const key = cleanString(reason, 60) || 'manual';
    if (paused) this._paused.add(key); else this._paused.delete(key);
    this._refreshTimers(); this._publish();
  }

  setItemPaused(id, reason, paused) {
    if (!id) return;
    let reasons = this._itemPaused.get(id);
    if (!reasons) this._itemPaused.set(id, reasons = new Set());
    if (paused) reasons.add(cleanString(reason, 60) || 'interaction');
    else reasons.delete(cleanString(reason, 60) || 'interaction');
    if (!reasons.size) this._itemPaused.delete(id);
    this._refreshTimers();
  }

  /** Optional browser lifecycle binding. Call its returned cleanup on unmount. */
  bindDocumentLifecycle(doc = globalThis.document) {
    if (!doc?.addEventListener) return () => {};
    const update = () => this.setPaused('document-hidden', doc.visibilityState === 'hidden');
    const onPageHide = () => this.setPaused('page-hidden', true);
    const onPageShow = () => { this.setPaused('page-hidden', false); update(); };
    doc.addEventListener('visibilitychange', update);
    doc.defaultView?.addEventListener('pagehide', onPageHide);
    doc.defaultView?.addEventListener('pageshow', onPageShow);
    update();
    const cleanup = () => {
      doc.removeEventListener('visibilitychange', update);
      doc.defaultView?.removeEventListener('pagehide', onPageHide);
      doc.defaultView?.removeEventListener('pageshow', onPageShow);
      this._cleanups.delete(cleanup);
    };
    this._cleanups.add(cleanup);
    return cleanup;
  }

  reset() {
    for (const id of this._timers.keys()) this._cancel(id);
    this.toasts = []; this.notice = null; this.system = null; this.banners = [];
    this.feed = []; this.result = null; this.tray = [];
    this._toastQueue = []; this._noticeQueue = []; this._feedQueue = []; this._resultQueue = [];
    this._itemPaused.clear(); this._lastFeedStart = -Infinity;
    this._stats = { emitted: 0, delivered: 0, visibleDuplicates: 0, pendingDropped: 0, historyEvicted: 0 };
    this._persist(); this._publish();
  }

  destroy() {
    this._disposed = true;
    for (const id of this._timers.keys()) this._cancel(id);
    for (const cleanup of [...this._cleanups]) cleanup();
    this._listeners.clear(); this._itemPaused.clear();
  }

  _normalise(input) {
    const kind = Object.hasOwn(NOTIFICATION_POLICY, input.kind) ? input.kind : 'info';
    const policy = NOTIFICATION_POLICY[kind];
    const id = `signal-${this.now().toString(36)}-${(++this._seq).toString(36)}`;
    const title = cleanString(input.title, 160);
    const message = cleanString(input.message ?? input.text);
    return {
      id, kind, channel: policy.channel, severity: policy.severity,
      title, message, text: cleanString(input.text) || message || title || 'Update',
      entityId: cleanString(input.entityId, 160), eventId: cleanString(input.eventId, 160),
      details: cleanString(input.details, 1800),
      action: input.action && typeof input.action === 'object' ? {
        label: cleanString(input.action.label, 80), target: cleanString(input.action.target, 300),
      } : null,
      items: Array.isArray(input.items) ? input.items.filter(x => x && typeof x === 'object').slice(0, 80).map((x, i) => ({
        id: cleanString(x.id, 100) || `item-${i}`, name: cleanString(x.name, 140) || 'Item',
        quantity: Number.isFinite(Number(x.quantity)) ? Number(x.quantity) : 1,
        unit: cleanString(x.unit, 40), priority: Math.max(0, Math.min(5, Number(x.priority) || 0)),
      })) : [],
      createdAt: this.now(), duration: policy.duration, generation: 0,
      phase: 'visible', retainedId: null,
    };
  }

  _showToast(event) {
    // The game compares resolved original text, not a severity/category key.
    const duplicate = this.toasts.find(x => x.text === event.text);
    if (duplicate) {
      this._cancel(duplicate.id);
      this.toasts = this.toasts.filter(x => x.id !== duplicate.id);
      const next = { ...event, id: duplicate.id, generation: duplicate.generation + 1 };
      this.toasts.push(next);
      this._stats.delivered++;
      this._stats.visibleDuplicates++;
      this._schedule(next.id, next.duration, () => this._exitToast(next));
      return { id: next.id, duplicate: true, queued: false };
    }
    if (this.toasts.length >= this.maxVisible) {
      this._enqueue(this._toastQueue, event);
      return { id: event.id, queued: true };
    }
    this.toasts.push(event);
    this._stats.delivered++;
    // Lifetime includes the entrance, exactly as CommonToastCtrl starts it.
    this._schedule(event.id, event.duration, () => this._exitToast(event));
    return { id: event.id, queued: false };
  }

  _exitToast(event) {
    if (!this.toasts.includes(event) || event.phase === 'exiting') return;
    event.phase = 'exiting';
    this._schedule(event.id, NOTIFICATION_MOTION.commonExit, () => {
      this.toasts = this.toasts.filter(x => x !== event);
      this._itemPaused.delete(event.id);
      while (this._toastQueue.length && this.toasts.length < this.maxVisible)
        this._showToast(this._toastQueue.shift());
      this._publish();
    });
    this._publish();
  }

  _showSystem(event) {
    if (this.system) this._cancel(this.system.id);
    this.system = event;
    this._stats.delivered++;
    this._schedule(event.id, event.duration, () => { this.system = null; this._publish(); });
  }

  _showNotice(event) {
    this.notice = event;
    this._stats.delivered++;
    this._schedule(event.id, event.duration, () => { this._endNotice(); this._publish(); });
  }

  _endNotice() {
    if (this.notice) { this._cancel(this.notice.id); this._itemPaused.delete(this.notice.id); }
    this.notice = null;
    const next = this._noticeQueue.shift();
    if (next) this._showNotice(next);
  }

  _showBanner(event) {
    const same = this.banners.find(x => event.retainedId && x.retainedId === event.retainedId);
    if (same) { event.id = same.id; event.generation = same.generation + 1; }
    this.banners = this.banners.filter(x => x.id !== event.id);
    this.banners.push(event);
    this._stats.delivered++;
    // Keep the work area usable. Additional actionable events remain in the tray.
    if (this.banners.length > 2) this.banners.shift();
  }

  _addFeed(event) {
    const items = event.items.length ? event.items : [{ id: 'receipt', name: event.title || event.message, quantity: 1, unit: '', priority: 0 }];
    items.map((item, index) => ({ ...event, id: `${event.id}-item-${index}`, item }))
      .sort((a, b) => b.item.priority - a.item.priority)
      .forEach(item => this._enqueue(this._feedQueue, item));
    this._drainFeed();
  }

  _drainFeed() {
    if (!this._feedQueue.length || this.feed.length >= 5 || this._timers.has('$feed-gap')) return;
    const wait = Math.max(0, NOTIFICATION_MOTION.feedGap - (this.clock.now() - this._lastFeedStart));
    if (wait > 0) {
      this._schedule('$feed-gap', wait, () => this._drainFeed()); return;
    }
    const next = this._feedQueue.shift();
    this.feed.push(next); this._lastFeedStart = this.clock.now();
    this._stats.delivered++;
    this._schedule(next.id, NOTIFICATION_MOTION.feedDuration, () => this._exitFeed(next));
    if (this._feedQueue.length && this.feed.length < 5)
      this._schedule('$feed-gap', NOTIFICATION_MOTION.feedGap, () => this._drainFeed());
    this._publish();
  }

  _exitFeed(event) {
    if (!this.feed.includes(event) || event.phase === 'exiting') return;
    event.phase = 'exiting';
    this._schedule(event.id, NOTIFICATION_MOTION.feedExit, () => {
      this.feed = this.feed.filter(x => x !== event);
      this._itemPaused.delete(event.id); this._drainFeed(); this._publish();
    });
    this._publish();
  }

  _addResult(event) {
    const pages = Math.max(1, Math.ceil(event.items.length / 6));
    for (let page = 0; page < pages; page++) {
      const next = { ...event, id: `${event.id}-page-${page}`, items: event.items.slice(page * 6, (page + 1) * 6), page: page + 1, pages };
      if (!this.result) { this.result = next; this._stats.delivered++; }
      else this._enqueue(this._resultQueue, next);
    }
  }

  _enqueue(queue, event) {
    // ERP safety guard; original CommonToast pending queue is not source-bounded.
    if (queue.length >= this.maxPending) { queue.shift(); this._stats.pendingDropped++; }
    queue.push(event);
  }

  _retain(event, read) {
    const policy = NOTIFICATION_POLICY[event.kind];
    // Both identity fields participate: simulator entities cannot coalesce into
    // real records merely because they reuse a visible business event number.
    const key = `${event.kind}:${event.entityId}:${event.eventId || event.entityId || event.id}`;
    const existing = this.tray.find(x => x.key === key && !(x.needsAction && x.resolved));
    let record;
    if (existing) {
      record = { ...existing, title: event.title, message: event.message, text: event.text,
        details: event.details, items: event.items, action: event.action,
        updatedAt: this.now(), occurrences: existing.occurrences + 1, read };
      this.tray = this.tray.filter(x => x.id !== existing.id);
    } else {
      record = { ...event, id: `record-${event.id}`, key, needsAction: !!policy.needsAction,
        resolved: false, resolvedAt: null, read, updatedAt: event.createdAt, occurrences: 1 };
      delete record.phase; delete record.generation; delete record.duration; delete record.retainedId;
    }
    this.tray.unshift(record);
    while (this.tray.length > this.maxTray) {
      // Prefer evicting older completed/informational records over unresolved work.
      let index = -1;
      for (let i = this.tray.length - 1; i > 0; i--)
        if (!this.tray[i].needsAction || this.tray[i].resolved) { index = i; break; }
      if (index < 0) index = this.tray.length - 1;
      this.tray.splice(index, 1); this._stats.historyEvicted++;
    }
    this._persist(); return record.id;
  }

  _restore() {
    if (!this.storage) return;
    try {
      const data = JSON.parse(this.storage.getItem(this.storageKey) || 'null');
      if (!data || data.version !== 1 || !Array.isArray(data.tray)) return;
      this.tray = data.tray.slice(0, this.maxTray).flatMap(record => {
        if (!record || !NOTIFICATION_POLICY[record.kind]?.retain || typeof record.id !== 'string') return [];
        const e = this._normalise(record);
        return [{ ...e, id: cleanString(record.id, 160), key: cleanString(record.key, 330),
          needsAction: !!NOTIFICATION_POLICY[e.kind].needsAction,
          resolved: !!record.resolved, read: !!record.read,
          createdAt: Number.isFinite(record.createdAt) ? record.createdAt : this.now(),
          updatedAt: Number.isFinite(record.updatedAt) ? record.updatedAt : this.now(),
          resolvedAt: Number.isFinite(record.resolvedAt) ? record.resolvedAt : null,
          occurrences: Math.max(1, Math.min(99999, Number(record.occurrences) || 1)),
        }];
      });
    } catch { this.persistence = 'memory'; }
  }

  _persist() {
    if (!this.storage) return;
    try { this.storage.setItem(this.storageKey, JSON.stringify({ version: 1, tray: this.tray })); this.persistence = 'local'; }
    catch { this.persistence = 'memory'; }
  }

  _schedule(id, remaining, onDone) {
    this._cancel(id);
    const timer = { remaining: Math.max(0, remaining), onDone, handle: null, startedAt: null };
    this._timers.set(id, timer); this._runTimer(id, timer);
  }

  _blocked(id) { return this._paused.size > 0 || (this._itemPaused.get(id)?.size ?? 0) > 0; }

  _runTimer(id, timer) {
    if (this._disposed || this._blocked(id) || timer.handle !== null) return;
    timer.startedAt = this.clock.now();
    timer.handle = this.clock.setTimeout(() => {
      if (this._disposed || this._timers.get(id) !== timer) return;
      this._timers.delete(id); timer.handle = null; timer.onDone();
    }, timer.remaining);
  }

  _refreshTimers() {
    for (const [id, timer] of this._timers) {
      if (this._blocked(id) && timer.handle !== null) {
        this.clock.clearTimeout(timer.handle); timer.handle = null;
        timer.remaining = Math.max(0, timer.remaining - (this.clock.now() - timer.startedAt));
        timer.startedAt = null;
      } else this._runTimer(id, timer);
    }
  }

  _cancel(id) {
    const timer = this._timers.get(id);
    if (timer?.handle !== null && timer?.handle !== undefined) this.clock.clearTimeout(timer.handle);
    this._timers.delete(id);
  }

  _publish() {
    if (this._disposed) return;
    const snapshot = this.snapshot();
    for (const listener of [...this._listeners]) {
      try { listener(snapshot); }
      catch (error) { globalThis.console?.error?.('Notification subscriber failed', error); }
    }
  }
}

export const createNotificationCenter = options => new NotificationCenter(options);
