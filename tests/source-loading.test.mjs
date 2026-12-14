import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {
  sourceLoadingData as data, sourceLoadingFrameAt, createSourceLoadingClock,
  mountSourceLoading
} from '../dist/reference/source-loading.js';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

test('sequence resolves the active prefab pointers in original order, with original atlas rectangles', () => {
  const raw = readFileSync(new URL('reference-source/precision_foundations/prefabs/loadingpanel.json', root), 'utf8');
  const prefab = JSON.parse(raw.replace(/("(?:path_id|m_PathID)"\s*:\s*)(-?\d+)/g, '$1"$2"'));
  const source = prefab.find(o => o.path_id === '4888053631088493970').data;
  assert.equal(data.frameRate, source.frameRate);
  assert.equal(data.frameCount, source.sprites.length);
  assert.equal(source.autoPlay, 1);
  assert.deepEqual(data.frames.map(frame => frame.sprite), source.sprites.map(pointer => pointer.m_PathID));
  assert.equal(new Set(data.frames.map(frame => frame.sprite)).size, 90);
  const evidence = json('dist/reference/source-loading-evidence.json');
  for (const frame of data.frames) {
    const sourceRect = evidence.frames[frame.index].sourceRect;
    assert.equal(frame.x, sourceRect.x);
    assert.equal(frame.y, data.atlasHeight - sourceRect.y - sourceRect.height);
    assert.equal(sourceRect.width, data.frameWidth);
    assert.equal(sourceRect.height, data.frameHeight);
    assert.ok(frame.x + data.frameWidth <= data.atlasWidth);
    assert.ok(frame.y + data.frameHeight <= data.atlasHeight);
  }
  const active = prefab.find(o => o.path_id === '-2729647298457795182').data;
  const old = prefab.find(o => o.path_id === '8219725843618825618').data;
  assert.equal(active.m_IsActive, true);
  assert.equal(old.m_IsActive, false);
});

test('atlas integrity and dimensions match recorded recovered asset', () => {
  const evidence = json('dist/reference/source-loading-evidence.json');
  const atlas = readFileSync(new URL('dist/reference/' + data.asset, root));
  assert.equal(createHash('sha256').update(atlas).digest('hex'), evidence.asset.sha256);
  assert.equal(atlas.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(atlas.readUInt32BE(16), data.atlasWidth);
  assert.equal(atlas.readUInt32BE(20), data.atlasHeight);
});

test('24 fps elapsed-time sampling wraps every90 source frames without inferred loading progress', () => {
  assert.equal(sourceLoadingFrameAt(0), 0);
  assert.equal(sourceLoadingFrameAt(40), 0);
  assert.equal(sourceLoadingFrameAt(42), 1);
  assert.equal(sourceLoadingFrameAt(1000), 24);
  assert.equal(sourceLoadingFrameAt(3749), 89);
  assert.equal(sourceLoadingFrameAt(3750), 0);
  assert.equal(sourceLoadingFrameAt(7500 + 42), 1);
  assert.equal(sourceLoadingFrameAt(-1), 0);
});

test('active clock retains phase while paused and discards reduced-motion phase on reset', () => {
  const clock = createSourceLoadingClock(100);
  clock.setRunning(true, 100);
  assert.equal(clock.frame(1100), 24);
  clock.setRunning(false, 1600);
  assert.equal(clock.frame(100000), 36);
  clock.setRunning(true, 100000);
  assert.equal(clock.frame(100500), 48);
  clock.reset(100500);
  clock.setRunning(false, 100500);
  assert.equal(clock.frame(200000), 0);
});

function browserFixture() {
  class TrackedTarget extends EventTarget {
    listeners = new Map();
    addEventListener(name, callback, options) {
      if (!this.listeners.has(name)) this.listeners.set(name, new Set());
      this.listeners.get(name).add(callback);
      super.addEventListener(name, callback, options);
    }
    removeEventListener(name, callback, options) {
      this.listeners.get(name)?.delete(callback);
      super.removeEventListener(name, callback, options);
    }
  }
  class Element extends TrackedTarget {
    style = {}; dataset = {}; children = []; hidden = false; attributes = new Map();
    constructor(ownerDocument) { super(); this.ownerDocument = ownerDocument; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    append(child) { this.children.push(child); child.parent = this; }
    remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
  }
  let time = 0, nextId = 1, intersection;
  const frames = new Map(), media = new TrackedTarget(); media.matches = false;
  const doc = new TrackedTarget(); doc.visibilityState = 'visible';
  doc.documentElement = new Element(doc); doc.documentElement.dataset.motion = 'full';
  doc.createElement = () => new Element(doc);
  doc.defaultView = {
    performance: {now:() => time},
    requestAnimationFrame(callback) { const id = nextId++; frames.set(id, callback); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    matchMedia:() => media,
    Image:class {
      naturalWidth = data.atlasWidth; naturalHeight = data.atlasHeight;
      set src(value) { queueMicrotask(() => this.onload()); }
    },
    IntersectionObserver:class {
      constructor(callback) { this.callback = callback; intersection = this; }
      observe(host) { this.host = host; }
      disconnect() { this.disconnected = true; }
    }
  };
  const host = new Element(doc);
  return {
    host, doc, media, frames,
    advance(to) { time = to; const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(time)); },
    intersect(value) { intersection.callback([{target:host, isIntersecting:value}]); },
    get intersection() { return intersection; }
  };
}

test('mounted loader responds live to reduced motion, visibility, pause and disposal', async () => {
  const b = browserFixture(), loader = mountSourceLoading(b.host);
  assert.equal(await loader.ready, true);
  assert.equal(loader.state.running, true);
  assert.equal(b.frames.size, 1);
  b.advance(1000); assert.equal(loader.state.frame, 24);
  loader.setPaused(true);
  assert.equal(b.frames.size, 0);
  b.advance(6000); assert.equal(loader.state.frame, 24);
  loader.setPaused(false);
  b.advance(7000); assert.equal(loader.state.frame, 48);
  b.doc.documentElement.dataset.motion = 'reduced';
  b.doc.dispatchEvent(new Event('referencepreferenceschange'));
  assert.equal(loader.state.frame, 0); assert.equal(b.frames.size, 0);
  b.doc.documentElement.dataset.motion = 'full';
  b.doc.dispatchEvent(new Event('referencepreferenceschange'));
  b.advance(8000); assert.equal(loader.state.frame, 24);
  b.intersect(false); assert.equal(b.frames.size, 0);
  b.advance(10000); b.intersect(true);
  b.advance(11000); assert.equal(loader.state.frame, 48);
  loader.setVisible(false); assert.equal(b.host.hidden, true); assert.equal(b.frames.size, 0);
  b.advance(20000); loader.setVisible(true);
  b.doc.visibilityState = 'hidden'; b.doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(b.frames.size, 0);
  b.doc.visibilityState = 'visible'; b.doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(b.frames.size, 1);
  loader.dispose(); loader.dispose();
  assert.equal(b.frames.size, 0); assert.equal(b.host.children.length, 0);
  assert.equal(b.intersection.disconnected, true);
  assert.equal(b.doc.listeners.get('referencepreferenceschange').size, 0);
  assert.equal(b.media.listeners.get('change').size, 0);
  b.doc.dispatchEvent(new Event('referencepreferenceschange'));
  assert.equal(b.frames.size, 0);
});
