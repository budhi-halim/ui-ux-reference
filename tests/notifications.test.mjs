import test from 'node:test';
import assert from 'node:assert/strict';
import { NotificationCenter } from '../dist/demo/notifications-core.js';

function harness(extra = {}) {
  let now = 0, seq = 0;
  const tasks = new Map();
  const clock = {
    now: () => now,
    setTimeout(fn, delay) { const id = ++seq; tasks.set(id, { fn, at: now + delay }); return id; },
    clearTimeout(id) { tasks.delete(id); },
  };
  const data = new Map();
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const center = new NotificationCenter({ clock, now: () => 1700000000000 + now, storage, ...extra });
  const tick = elapsed => {
    const end = now + elapsed;
    for (;;) {
      const task = [...tasks.entries()].filter(([, v]) => v.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!task) break;
      tasks.delete(task[0]); now = task[1].at; task[1].fn();
    }
    now = end;
  };
  return { center, tick, clock, storage, data, tasks };
}

test('common lifetime includes entrance; pending FIFO waits for exit completion', () => {
  const { center: c, tick } = harness();
  for (let i = 1; i <= 7; i++) c.emit({ kind: 'info', message: `Message ${i}` });
  assert.deepEqual(c.snapshot().toasts.map(x => x.text), ['Message 1', 'Message 2', 'Message 3', 'Message 4', 'Message 5']);
  assert.equal(c.snapshot().stats.pending, 2);
  tick(2499); assert(c.snapshot().toasts.every(x => x.phase === 'visible'));
  tick(1); assert(c.snapshot().toasts.every(x => x.phase === 'exiting'));
  assert.equal(c.snapshot().stats.pending, 2);
  tick(166.667);
  assert.deepEqual(c.snapshot().toasts.map(x => x.text), ['Message 6', 'Message 7']);
  tick(2499); assert(c.snapshot().toasts.every(x => x.phase === 'visible'));
});

test('visible duplicate uses original text, reorders to newest and restarts lifetime', () => {
  const { center: c, tick } = harness();
  const a = c.emit({ kind: 'info', title: 'First title', message: 'Same text' });
  c.emit({ kind: 'info', message: 'Other text' });
  tick(2000);
  const b = c.emit({ kind: 'validation', title: 'Changed title', message: 'Same text' });
  assert.equal(a.id, b.id);
  assert.equal(c.snapshot().toasts.at(-1).generation, 1);
  assert.equal(c.snapshot().toasts.at(-1).kind, 'validation');
  tick(700); assert.deepEqual(c.snapshot().toasts.map(x => x.text), ['Same text']);
  tick(1800); assert.equal(c.snapshot().toasts[0].phase, 'exiting');
});

test('duplicate while exiting cancels removal and replays entry safely', () => {
  const { center: c, tick } = harness();
  c.emit({ message: 'Again' }); tick(2510);
  c.emit({ message: 'Again' }); tick(200);
  assert.equal(c.snapshot().toasts.length, 1);
  assert.equal(c.snapshot().toasts[0].phase, 'visible');
  assert.equal(c.snapshot().toasts[0].generation, 1);
});

test('local feedback never enters tray even with caller retention flags', () => {
  const { center: c } = harness();
  for (const kind of ['validation', 'saved', 'copied', 'filter', 'undo', 'syncStarted', 'not-a-policy'])
    c.emit({ kind, message: kind, retain: true, needsAction: true });
  assert.equal(c.snapshot().tray.length, 0);
});

test('retained event coalesces by business identity, independently of visual dismissal', () => {
  const { center: c } = harness();
  const a = c.emit({ kind: 'lowStock', entityId: 'SKU-1', title: 'Soybeans low', message: '12 kg left' });
  c.dismiss(a.id);
  assert.equal(c.snapshot().banners.length, 0);
  assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().tray[0].resolved, false);
  c.emit({ kind: 'lowStock', entityId: 'SKU-1', message: '8 kg left' });
  assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().tray[0].occurrences, 2);
  assert.equal(c.snapshot().stats.needsAction, 1);
});

test('read does not resolve; clear-read and archive preserve unresolved work', () => {
  const { center: c } = harness();
  const issue = c.emit({ kind: 'productionBlocked', entityId: 'B-1', message: 'Missing materials' });
  const done = c.emit({ kind: 'exportComplete', entityId: 'E-1', message: 'Export ready' });
  c.markAllRead(); assert.equal(c.snapshot().stats.unread, 0);
  assert.equal(c.snapshot().stats.needsAction, 1);
  assert.equal(c.archive(issue.retainedId), false);
  c.clearRead(); assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().tray[0].id, issue.retainedId);
  c.resolve(issue.retainedId); assert.equal(c.snapshot().banners.length, 0);
  assert.equal(c.archive(issue.retainedId), true);
  assert.equal(c.snapshot().tray.length, 0);
  assert.equal(c.markRead(done.retainedId), false);
});

test('recurring resolved issue creates a new unresolved event', () => {
  const { center: c } = harness();
  const a = c.emit({ kind: 'lowStock', entityId: 'SKU-1', message: 'Low' });
  c.resolve(a.retainedId);
  const b = c.emit({ kind: 'lowStock', entityId: 'SKU-1', message: 'Low again' });
  assert.notEqual(a.retainedId, b.retainedId);
  assert.equal(c.snapshot().tray.length, 2);
  assert.equal(c.snapshot().stats.needsAction, 1);
});

test('storage restores only durable history and read state, never active popups', () => {
  const h = harness();
  const event = h.center.emit({ kind: 'orderReceived', eventId: 'PO-1', message: 'Order received' });
  h.center.markRead(event.retainedId);
  h.center.emit({ kind: 'validation', message: 'Invalid email' });
  const second = new NotificationCenter({ storage: h.storage, clock: h.clock });
  assert.equal(second.snapshot().tray.length, 1);
  assert.equal(second.snapshot().tray[0].read, true);
  assert.equal(second.snapshot().notice, null);
  assert.equal(second.snapshot().toasts.length, 0);
});

test('denied or malformed storage cannot prevent notification delivery', () => {
  const storage = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceededError'); } };
  const { center: c } = harness({ storage });
  assert.doesNotThrow(() => c.emit({ kind: 'approvalRequested', message: 'Approval due' }));
  assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().stats.persistence, 'memory');
  const bad = harness({ storage: { getItem: () => '{broken', setItem() {} } }).center;
  assert.equal(bad.snapshot().tray.length, 0);
});

test('hover and visibility pause remaining time with independent reasons', () => {
  const { center: c, tick } = harness();
  const { id } = c.emit({ kind: 'info', message: 'Read me' });
  tick(1000); c.setItemPaused(id, 'hover', true); tick(10000);
  c.setPaused('hidden', true); c.setItemPaused(id, 'hover', false); tick(10000);
  assert.equal(c.snapshot().toasts[0].phase, 'visible');
  c.setPaused('hidden', false); tick(1499);
  assert.equal(c.snapshot().toasts[0].phase, 'visible');
  tick(1); assert.equal(c.snapshot().toasts[0].phase, 'exiting');
});

test('background restore resolves only matching connection issue and persists result', () => {
  const h = harness();
  const a = h.center.emit({ kind: 'syncFailed', entityId: 'drive', message: 'Drive offline' });
  h.center.emit({ kind: 'syncFailed', entityId: 'lan', message: 'LAN offline' });
  h.center.emit({ kind: 'syncRestored', entityId: 'drive', message: 'Drive restored' });
  assert.equal(h.center.snapshot().tray.find(x => x.id === a.retainedId).resolved, true);
  assert.equal(h.center.snapshot().stats.needsAction, 1);
  const second = new NotificationCenter({ storage: h.storage, clock: h.clock });
  assert.equal(second.snapshot().stats.needsAction, 1);
  assert.equal(second.snapshot().tray.length, 2);
});

test('item receipt has staggered feed and one durable business record', () => {
  const { center: c, tick } = harness();
  const items = Array.from({ length: 7 }, (_, i) => ({ id: `sku-${i}`, name: `Item ${i}`, quantity: i + 1, unit: 'kg', priority: i === 2 ? 3 : 0 }));
  c.emit({ kind: 'stockReceived', eventId: 'GRN-1', title: 'Goods received', items });
  assert.equal(c.snapshot().feed.length, 1);
  assert.equal(c.snapshot().feed[0].item.id, 'sku-2');
  tick(99); assert.equal(c.snapshot().feed.length, 1);
  tick(1); assert.equal(c.snapshot().feed.length, 2);
  tick(1000); assert.equal(c.snapshot().feed.length, 5);
  assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().stats.pendingFeed, 2);
  tick(1616.667); assert.equal(c.snapshot().feed.length, 5);
  assert.equal(c.snapshot().stats.pendingFeed, 1);
});

test('result sheets batch six items, wait for dismissal, retain one business result', () => {
  const { center: c, tick } = harness();
  c.emit({ kind: 'batchComplete', eventId: 'B-1', items: Array.from({ length: 8 }, (_, i) => ({ name: `Item ${i}` })) });
  const first = c.snapshot().result;
  assert.equal(first.items.length, 6); assert.equal(first.pages, 2);
  tick(60000); assert.equal(c.snapshot().result.id, first.id);
  c.dismiss(first.id); assert.equal(c.snapshot().result.items.length, 2);
  assert.equal(c.snapshot().result.page, 2);
  assert.equal(c.snapshot().tray.length, 1);
  c.dismiss(c.snapshot().result.id); assert.equal(c.snapshot().result, null);
});

test('tray and transient backlog are bounded and preserve unresolved work preferentially', () => {
  const { center: c } = harness({ maxTray: 4, maxPending: 5 });
  const issue = c.emit({ kind: 'lowStock', entityId: 'important', message: 'Low' });
  for (let i = 0; i < 12; i++) c.emit({ kind: 'orderReceived', eventId: `PO-${i}`, message: `PO ${i}` }, { visual: false });
  assert.equal(c.snapshot().tray.length, 4);
  assert(c.snapshot().tray.some(x => x.id === issue.retainedId));
  assert.equal(c.snapshot().stats.historyEvicted, 9);
  for (let i = 0; i < 15; i++) c.emit({ message: `Local ${i}` });
  assert.equal(c.snapshot().stats.pending, 5);
  assert.equal(c.snapshot().stats.pendingDropped, 5);
});

test('subscribers receive transition snapshots and cannot mutate internal state', () => {
  const { center: c, tick } = harness();
  let updates = 0;
  c.subscribe(s => { updates++; s.toasts.length = 0; });
  c.emit({ message: 'Visible' });
  tick(2000); assert.equal(updates, 2);
  assert.equal(c.snapshot().toasts.length, 1);
  tick(700); assert.equal(updates, 4);
});

test('destroy cancels all timers and does not fire late subscribers', () => {
  const { center: c, tick, tasks } = harness();
  let updates = 0; c.subscribe(() => updates++);
  c.emit({ message: 'Soon' }); c.emit({ kind: 'orderReceived', message: 'Notice' });
  const before = updates; c.destroy(); tick(10000);
  assert.equal(tasks.size, 0); assert.equal(updates, before);
  assert.equal(c.emit({ message: 'No more' }), null);
});

test('clearScope removes simulator messages and promotes unrelated queued feedback', () => {
  const { center: c, tick } = harness();
  for (let i = 0; i < 6; i++) c.emit({ entityId: `test:warning-${i}`, message: `Test ${i}` });
  c.emit({ entityId: 'PO-REAL', message: 'Order saved' });
  const real = c.emit({ kind: 'lowStock', entityId: 'SKU-REAL', message: 'Soybeans low' });
  c.markRead(real.retainedId);
  c.emit({ kind: 'lowStock', entityId: 'test:stock', message: 'Simulated low stock' });
  const removed = c.clearScope('test:');
  assert.deepEqual(removed, { visual: 6, queued: 1, retained: 1 });
  assert.deepEqual(c.snapshot().toasts.map(x => x.text), ['Order saved']);
  assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().tray[0].read, true);
  assert.equal(c.snapshot().tray[0].resolved, false);
  assert.equal(c.snapshot().banners[0].entityId, 'SKU-REAL');
  tick(2667);
  assert.equal(c.snapshot().toasts.length, 0);
  assert.equal(c.snapshot().tray.length, 1);
});

test('clearScope removes each test delivery channel without changing real timers/results', () => {
  const { center: c, tick } = harness();
  c.emit({ kind: 'syncStarted', entityId: 'test:sync', message: 'Test sync' });
  c.emit({ kind: 'orderReceived', entityId: 'test:notice', message: 'Test notice' });
  c.emit({ kind: 'orderReceived', entityId: 'REAL-ORDER', message: 'Real notice' });
  c.emit({ kind: 'stockReceived', entityId: 'test:receipt', items: [{name: 'Test 1'}, {name: 'Test 2'}] });
  c.emit({ kind: 'stockReceived', entityId: 'REAL-RECEIPT', items: [{name: 'Real item'}] });
  c.emit({ kind: 'batchComplete', entityId: 'test:batch', items: Array.from({length: 7}, () => ({name: 'Test batch item'})) });
  c.emit({ kind: 'batchComplete', entityId: 'REAL-BATCH', items: [{name: 'Real result'}] });
  c.clearScope('test:');
  assert.equal(c.snapshot().system, null);
  assert.equal(c.snapshot().notice.entityId, 'REAL-ORDER');
  assert.equal(c.snapshot().result.entityId, 'REAL-BATCH');
  assert.equal(c.snapshot().stats.pendingResults, 0);
  assert(c.snapshot().tray.every(x => !x.entityId.startsWith('test:')));
  tick(100);
  assert.equal(c.snapshot().feed.length, 1);
  assert.equal(c.snapshot().feed[0].item.name, 'Real item');
  tick(4900); assert.equal(c.snapshot().notice, null);
  assert.equal(c.snapshot().result.entityId, 'REAL-BATCH');
});

test('clearScope is safe for an empty scope and preserves unrelated elapsed timers', () => {
  const { center: c, tick } = harness();
  c.emit({ entityId: 'real', message: 'Real feedback' });
  tick(2000);
  assert.deepEqual(c.clearScope(''), { visual: 0, queued: 0, retained: 0 });
  c.clearScope('test:');
  tick(500); assert.equal(c.snapshot().toasts[0].phase, 'exiting');
  assert.equal(c.snapshot().stats.delivered, 1);
});

test('resolving an approval removes queued copies before advancing to unrelated notice', () => {
  const { center: c } = harness();
  const approval = c.emit({ kind: 'approvalRequested', entityId: 'PO-1', message: 'Review PO-1' });
  c.emit({ kind: 'approvalRequested', entityId: 'PO-1', message: 'Review PO-1 again' });
  c.emit({ kind: 'orderReceived', entityId: 'PO-2', message: 'PO-2 arrived' });
  c.resolve(approval.retainedId);
  assert.equal(c.snapshot().notice.entityId, 'PO-2');
  assert.equal(c.snapshot().stats.pendingNotices, 0);
});

test('simulated events cannot merge into real business history with the same event number', () => {
  const { center: c } = harness();
  const real = c.emit({ kind: 'orderReceived', entityId: 'PO-1', eventId: 'arrival-1', message: 'Real arrival' });
  c.markRead(real.retainedId);
  c.emit({ kind: 'orderReceived', entityId: 'test:PO-1', eventId: 'arrival-1', message: 'Simulated arrival' });
  assert.equal(c.snapshot().tray.length, 2);
  c.clearScope('test:');
  assert.equal(c.snapshot().tray.length, 1);
  assert.equal(c.snapshot().tray[0].message, 'Real arrival');
  assert.equal(c.snapshot().tray[0].read, true);
});
