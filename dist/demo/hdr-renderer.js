/*
 * Endfield ERP — bounded, native WebGPU light surfaces.
 * No UI is rendered here: accessible HTML remains the interface.
 * See docs/hdr-rendering.md in the project source for evidence and output limitations.
 */

const P3_TO_XYZ = [
  [608311 / 1250200, 189793 / 714400, 198249 / 1000160],
  [35783 / 156275, 247089 / 357200, 198249 / 2500400],
  [0, 32229 / 714400, 5220557 / 5000800],
];
const XYZ_TO_P3 = [
  [446124 / 178915, -333277 / 357830, -72051 / 178915],
  [-14852 / 17905, 63121 / 35810, 423 / 17905],
  [11844 / 330415, -50337 / 660830, 316169 / 330415],
];
const SRGB_TO_XYZ = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_TO_SRGB = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const Y_SRGB = SRGB_TO_XYZ[1];
const Y_P3 = P3_TO_XYZ[1];
const KINDS = { line: 0, panel: 1, sweep: 2, result: 3, button: 4 };
const EDGES = { top: 0, bottom: 1, left: 2, right: 3 };
const COLORS = {
  yellow: '#FBF201', cyan: '#26BBFD', red: '#FF263B', white: '#FFFFFF',
  mint: 'oklch(80% 0.16 158)', gold: 'oklch(82% 0.17 82)',
};
const mul = (m, v) => m.map(row => row.reduce((s, x, i) => s + x * v[i], 0));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Diagnostics deliberately omit raw browser/driver error messages, adapter identity,
// paths and URLs. The stable stage/code are enough to distinguish absent graphics
// access from an actual application shader or configuration defect.
const DIAGNOSTICS = {
  'insecure-context': ['availability', 'WebGPU requires a secure HTTPS or localhost context.'],
  'api-unavailable': ['availability', 'This browser context does not expose navigator.gpu.'],
  'adapter-unavailable': ['adapter', 'The browser returned no adapter for either low-power or default selection.'],
  'adapter-request-failed': ['adapter', 'The browser could not complete the graphics-adapter request.'],
  'device-request-failed': ['device', 'An adapter was available, but the browser could not create its device.'],
  'device-setup-failed': ['device', 'The graphics device could not finish initialization.'],
  'canvas-unavailable': ['canvas', 'The browser did not create a WebGPU canvas context.'],
  'canvas-configuration-failed': ['configuration', 'No tested canvas format, gamut and tone-mapping combination was accepted.'],
  'shader-compilation-failed': ['shader', 'The WebGPU shader did not compile.'],
  'pipeline-creation-failed': ['pipeline', 'The WebGPU rendering pipeline could not be created.'],
  'device-lost': ['device', 'The browser reported that the graphics device was lost or reset.'],
  'graphics-error': ['render', 'The graphics device reported an uncaptured rendering error.'],
  'surface-render-failed': ['render', 'A configured graphics surface could not complete rendering.'],
};

function errorType(error) {
  const known = ['TypeError', 'RangeError', 'OperationError', 'NotSupportedError', 'SecurityError',
    'AbortError', 'InvalidStateError', 'GPUValidationError', 'GPUPipelineError', 'GPUInternalError', 'GPUOutOfMemoryError'];
  return known.includes(error?.name) ? error.name : 'Error';
}

export function decodeSRGB(x) {
  const a = Math.abs(x);
  return a <= 0.04045 ? x / 12.92 : Math.sign(x) * ((a + 0.055) / 1.055) ** 2.4;
}
export function encodeSRGB(x) {
  const a = Math.abs(x);
  return a <= 0.0031308 ? 12.92 * x : Math.sign(x) * (1.055 * a ** (1 / 2.4) - 0.055);
}
export function linearSRGBToP3(rgb) { return mul(XYZ_TO_P3, mul(SRGB_TO_XYZ, rgb)); }
export function linearP3ToSRGB(rgb) { return mul(XYZ_TO_SRGB, mul(P3_TO_XYZ, rgb)); }

function oklchToP3(l, c, h) {
  const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
  const lm = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const sm = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return linearSRGBToP3([
    4.0767416621 * lm - 3.3077115913 * mm + 0.2309699292 * sm,
    -1.2684380046 * lm + 2.6097574011 * mm - 0.3413193965 * sm,
    -0.0041960863 * lm - 0.7034186147 * mm + 1.707614701 * sm,
  ]);
}

// Returns canonical, linear-light Display P3 plus source alpha. No gamut clipping.
// Supported author values: hex, rgb(), oklch(), color(display-p3 ...), named roles above.
export function parseHDRColor(value, fallback = '#26BBFD') {
  const s = (COLORS[value] || value || fallback).trim().toLowerCase();
  const number = token => token?.endsWith('%') ? parseFloat(token) / 100 : parseFloat(token);
  let m;
  if ((m = s.match(/^#([0-9a-f]{3,8})$/i))) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map(x => x + x).join('');
    if (h.length === 6 || h.length === 8) {
      const rgb = [0, 2, 4].map(i => decodeSRGB(parseInt(h.slice(i, i + 2), 16) / 255));
      return { rgb: linearSRGBToP3(rgb), alpha: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
    }
  }
  if ((m = s.match(/^rgba?\((.*)\)$/))) {
    const parts = m[1].replaceAll(',', ' ').replace('/', ' ').trim().split(/\s+/);
    if (parts.length >= 3) {
      const rgb = parts.slice(0, 3).map(x => decodeSRGB(x.endsWith('%') ? number(x) : number(x) / 255));
      if (rgb.every(Number.isFinite)) return { rgb: linearSRGBToP3(rgb), alpha: parts[3] ? clamp(number(parts[3]), 0, 1) : 1 };
    }
  }
  if ((m = s.match(/^color\((display-p3(?:-linear)?|srgb(?:-linear)?)\s+([^)]*)\)$/))) {
    const parts = m[2].replace('/', ' ').trim().split(/\s+/).map(number);
    if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
      let rgb = parts.slice(0, 3);
      if (!m[1].endsWith('-linear')) rgb = rgb.map(decodeSRGB);
      if (m[1].startsWith('srgb')) rgb = linearSRGBToP3(rgb);
      return { rgb, alpha: parts[3] === undefined ? 1 : clamp(parts[3], 0, 1) };
    }
  }
  if ((m = s.match(/^oklch\(([^)]*)\)$/))) {
    const parts = m[1].replace('/', ' ').trim().split(/\s+/);
    const l = number(parts[0]), c = parts[1]?.endsWith('%') ? number(parts[1]) * 0.4 : number(parts[1]);
    let h = parseFloat(parts[2]);
    if (parts[2]?.endsWith('turn')) h *= 360;
    else if (parts[2]?.endsWith('grad')) h *= 0.9;
    else if (parts[2]?.endsWith('rad')) h *= 180 / Math.PI;
    if ([l, c, h].every(Number.isFinite)) return { rgb: oklchToP3(l, c, h), alpha: parts[3] ? clamp(number(parts[3]), 0, 1) : 1 };
  }
  if (s === 'transparent') return { rgb: [0, 0, 0], alpha: 0 };
  if (s !== fallback) return parseHDRColor(fallback, fallback);
  return { rgb: [0.03, 0.5, 1], alpha: 1 };
}

// Smooth highlight shoulder; unlike clipping, distinct bright values stay distinct.
export function toneMapLuminance(y) {
  const knee = 0.62;
  return y <= knee ? Math.max(0, y) : knee + (1 - knee) * (1 - Math.exp(-(y - knee) / (1 - knee)));
}

// Constant-luminance chroma compression toward the neutral axis. This is an
// explicit gamut map, not a per-channel clamp. Only tiny rounding error is clamped.
export function gamutMap(rgb, gamut = 'srgb', ceiling = 1) {
  const weights = gamut === 'display-p3' ? Y_P3 : Y_SRGB;
  const y = clamp(dot(rgb, weights), 0, ceiling);
  let chroma = 1;
  for (const x of rgb) {
    const delta = x - y;
    if (delta > 1e-9) chroma = Math.min(chroma, (ceiling - y) / delta);
    else if (delta < -1e-9) chroma = Math.min(chroma, -y / delta);
  }
  return rgb.map(x => clamp(y + (x - y) * chroma, 0, ceiling));
}

// CPU reference for the shader's output transform, used by focused tests.
export function mapHDRColor(rgbP3, { hdr = false, p3 = false, linear = true } = {}) {
  let rgb = p3 ? [...rgbP3] : linearP3ToSRGB(rgbP3);
  const y = dot(rgb, p3 ? Y_P3 : Y_SRGB);
  if (!hdr && y > 1e-8) rgb = rgb.map(x => x * toneMapLuminance(y) / y);
  rgb = gamutMap(rgb, p3 ? 'display-p3' : 'srgb', hdr ? 8 : 1);
  return linear ? rgb : rgb.map(encodeSRGB);
}

export function configurationCandidates({ hdr, p3, preferredFormat = 'bgra8unorm' }) {
  const spaces = p3 ? ['display-p3-linear', 'display-p3', 'srgb-linear', 'srgb'] : ['srgb-linear', 'srgb'];
  const choices = [];
  // Try the full requested gamut before sacrificing extended range.
  for (const mode of hdr ? ['extended', 'standard'] : ['standard']) {
    for (const colorSpace of spaces) choices.push({ format: 'rgba16float', colorSpace, toneMapping: { mode }, alphaMode: 'opaque' });
  }
  for (const colorSpace of spaces.filter(x => !x.endsWith('-linear'))) {
    choices.push({ format: preferredFormat, colorSpace, toneMapping: { mode: 'standard' }, alphaMode: 'opaque' });
  }
  return choices;
}

export function configurationAccepted(requested, reported) {
  if (!reported || reported.format !== requested.format) return false;
  if (requested.colorSpace !== (reported.colorSpace || 'srgb')) return false;
  if (requested.toneMapping.mode === 'extended' && reported.toneMapping?.mode !== 'extended') return false;
  return reported.alphaMode === 'opaque';
}

const SHADER = /* wgsl */ `
struct Uniforms {
  sizeTime: vec4f,
  tint: vec4f,
  background: vec4f,
  display: vec4f,
  options: vec4f,
}
@group(0) @binding(0) var<uniform> u: Uniforms;
struct Vertex { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vertexMain(@builtin(vertex_index) i: u32) -> Vertex {
  let p = array<vec2f, 3>(vec2f(-1., -1.), vec2f(3., -1.), vec2f(-1., 3.));
  var v: Vertex;
  v.position = vec4f(p[i], 0., 1.);
  v.uv = vec2f(p[i].x * .5 + .5, .5 - p[i].y * .5);
  return v;
}
fn toOutputPrimaries(c: vec3f) -> vec3f {
  if (u.display.y > .5) { return c; }
  return vec3f(
    dot(c, vec3f(1.224940176, -.224940176, 0.)),
    dot(c, vec3f(-.042056955, 1.042056955, 0.)),
    dot(c, vec3f(-.019637555, -.078636046, 1.098273601))
  );
}
fn weights() -> vec3f {
  return select(vec3f(.212639006, .715168679, .072192315), vec3f(.228974564, .691738522, .079286914), u.display.y > .5);
}
fn mapGamut(c: vec3f, ceiling: f32) -> vec3f {
  let y = clamp(dot(c, weights()), 0., ceiling);
  let d = c - vec3f(y);
  var scale = 1.;
  for (var i = 0u; i < 3u; i++) {
    if (d[i] > .0000001) { scale = min(scale, (ceiling - y) / d[i]); }
    else if (d[i] < -.0000001) { scale = min(scale, -y / d[i]); }
  }
  return clamp(vec3f(y) + d * scale, vec3f(0.), vec3f(ceiling));
}
fn mapLight(c: vec3f) -> vec3f {
  var rgb = toOutputPrimaries(c);
  if (u.display.x < .5) {
    let y = max(dot(rgb, weights()), .0000001);
    let mapped = select(y, .62 + .38 * (1. - exp(-(y - .62) / .38)), y > .62);
    rgb *= mapped / y;
    return mapGamut(rgb, 1.);
  }
  return mapGamut(rgb, 8.);
}
fn encode(c: vec3f) -> vec3f {
  if (u.display.z > .5) { return c; }
  let lo = c * 12.92;
  let hi = 1.055 * pow(max(c, vec3f(0.)), vec3f(1. / 2.4)) - .055;
  return select(lo, hi, c > vec3f(.0031308));
}
@fragment fn fragmentMain(v: Vertex) -> @location(0) vec4f {
  let size = max(u.sizeTime.xy, vec2f(1.));
  let time = u.sizeTime.z;
  let kind = u.sizeTime.w;
  let edge = u.options.x;
  let p = v.uv * size;
  var distance = p.y;
  if (edge > .5 && edge < 1.5) { distance = size.y - p.y; }
  else if (edge > 1.5 && edge < 2.5) { distance = p.x; }
  else if (edge > 2.5) { distance = size.x - p.x; }
  let axis = select(v.uv.x, v.uv.y, edge > 1.5);
  let core = 1. - smoothstep(.65, 1.7, distance);
  // Extended range and halo decoration are independent. Removing glow keeps
  // the luminous edge, output transform and high-precision canvas unchanged.
  let glow = clamp(u.options.w, 0., 1.);
  let wide = exp(-distance / 13.) * glow;
  let phase = select(time * .10, .42, u.display.w > .5);
  let wave = sin((axis + phase) * 6.2831853);
  let shimmer = .5 + .5 * wave;
  let sweep = pow(max(0., 1. - abs(fract(axis * .65 - phase * .32) - .5) * 5.), 3.);
  let bg = mapGamut(toOutputPrimaries(u.background.rgb), 1.);
  let lightBackground = smoothstep(.15, .75, dot(bg, weights()));
  var coverage = core * .86 + wide * mix(.055, .016, lightBackground);
  var energy = 1.55 + sweep * 2.8;
  if (kind > .5 && kind < 1.5) {
    coverage = core * .8 + wide * mix(.048, .012, lightBackground);
    energy = 1.45 + sweep * 2.1;
  } else if (kind > 1.5 && kind < 2.5) {
    let slope = v.uv.x + v.uv.y * .17;
    let ribbon = pow(max(0., 1. - abs(fract(slope - phase * .16) - .5) * 3.8), 4.);
    coverage = core * .83 + ribbon * exp(-distance / 25.) * mix(.14, .055, lightBackground) * glow;
    energy = 1.8 + ribbon * 3.2;
  } else if (kind > 2.5 && kind < 3.5) {
    // Two slow UV disturbances; tint stays fixed (the inspected source material's
    // color-loop keyword is off). This is a web reconstruction, not the game shader.
    let a = sin((v.uv.x + .05 * sin(v.uv.y * 7. - phase)) * 14. - phase * 2.);
    let b = sin((v.uv.x + .2 * sin(v.uv.y * 5. - phase)) * 8. - phase * 1.7);
    let ribbons = pow(max(0., a * .55 + b * .45), 4.);
    coverage = core * .9 + ribbons * exp(-distance / max(25., size.y * .65)) * mix(.19, .07, lightBackground) * glow;
    energy = 2.2 + ribbons * 3.2;
  } else if (kind > 3.5) {
    coverage = core * .9 + wide * .024;
    energy = 1.45 + sweep * 2.2;
  }
  coverage = clamp(coverage * u.options.y, 0., .98);
  let tint = mix(u.tint.rgb, vec3f(1.), sweep * .12);
  let light = mapLight(tint * energy * u.tint.w);
  // Opaque bounded surfaces avoid undefined extended-range alpha compositing.
  // Background bypasses the highlight shoulder so normal UI white stays unchanged.
  let color = mix(bg, light, coverage);
  return vec4f(encode(color), 1.);
}
`;

function mediaListener(query, callback) {
  if (query.addEventListener) { query.addEventListener('change', callback); return () => query.removeEventListener('change', callback); }
  query.addListener(callback); return () => query.removeListener(callback);
}

function backgroundFor(element, supplied) {
  if (supplied) return parseHDRColor(supplied, '#232323').rgb;
  // Composite translucent CSS colors in linear light against successive parents.
  // For frosted/translucent panels use a dedicated opaque strip and explicit
  // data-hdr-background; reproducing a scene blur is deliberately left to CSS.
  let accum = [0, 0, 0], remaining = 1, node = element;
  while (node && remaining > .001) {
    const parsed = parseHDRColor(getComputedStyle(node).backgroundColor, '#FFFFFF');
    const weight = remaining * parsed.alpha;
    accum = accum.map((x, i) => x + parsed.rgb[i] * weight);
    remaining *= 1 - parsed.alpha;
    node = node.parentElement;
  }
  return accum.map(x => x + remaining);
}

export async function createHDRLayer(options = {}) {
  const layer = new HDRLayer(options);
  await layer.initialize();
  return layer;
}

export class HDRLayer {
  constructor({ root = document, onStatus = () => {}, maxPixelRatio = 1.75, pixelBudget = 2200000, fps = 30 } = {}) {
    this.root = root; this.onStatus = onStatus;
    this.maxPixelRatio = clamp(maxPixelRatio, .5, 2); this.pixelBudget = Math.max(100000, pixelBudget);
    this.frameInterval = 1000 / clamp(fps, 15, 60);
    this.regions = new Map(); this.cleanup = []; this.device = null; this.pipeline = null;
    this.config = null; this.frame = 0; this.lastFrame = -Infinity; this.destroyed = false;
    this.pendingRefresh = false; this.reconfiguring = false; this.refreshAgain = false;
    this.previewMode = 'auto'; this.gamutMode = 'auto'; this.enabled = true; this.glowEnabled = true; this.recoveryAttempt = 0; this.reason = 'Initializing';
    this.lastError = null; this.diagnostic = null;
    this.hdrQuery = matchMedia('(dynamic-range: high)');
    this.p3Query = matchMedia('(color-gamut: p3)');
    this.motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    this.schemeQuery = matchMedia('(prefers-color-scheme: dark)');
    this.forcedColorsQuery = matchMedia('(forced-colors: active)');
    this.lastCapabilityKey = '';
    this._tick = this._tick.bind(this);
    this._refreshSoon = this._refreshSoon.bind(this);
  }

  async initialize() {
    if (this.destroyed) return;
    this._installObservers();
    this.refresh();
    await this._initializeDevice();
  }

  async _initializeDevice() {
    if (this.destroyed) return;
    if (!globalThis.isSecureContext) {
      this._recordFailure('insecure-context');
      this.reason = 'HTML/CSS rendering — WebGPU requires a secure page context'; this._emit(); return;
    }
    if (!navigator.gpu) {
      this._recordFailure('api-unavailable');
      this.reason = 'HTML/CSS rendering — this browser context does not expose WebGPU'; this._emit(); return;
    }
    let stage = 'adapter-request-failed';
    try {
      let adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
      // The preference is only a hint. Try ordinary browser selection before
      // declaring that no adapter is available; never force a fallback adapter.
      if (!adapter) adapter = await navigator.gpu.requestAdapter();
      if (this.destroyed) return;
      if (!adapter) {
        this._recordFailure('adapter-unavailable');
        this._fallback('HTML/CSS rendering — the browser did not provide a WebGPU adapter');
        return;
      }
      stage = 'device-request-failed';
      const device = await adapter.requestDevice();
      if (this.destroyed) { device.destroy(); return; }
      this.device = device;
      stage = 'device-setup-failed';
      device.lost.then(info => {
        if (this.destroyed || this.device !== device) return;
        this._recordFailure('device-lost');
        this._fallback('HTML/CSS rendering — graphics device was reset');
        if (info.reason !== 'destroyed' && this.recoveryAttempt++ < 1) {
          this.recoveryTimer = setTimeout(() => this._initializeDevice(), 1200);
        }
      });
      device.addEventListener('uncapturederror', event => {
        event.preventDefault();
        if (this.device === device) {
          this._recordFailure('graphics-error', event.error);
          this._fallback('HTML/CSS rendering — graphics output could not be maintained');
        }
      });
      await this._reconfigure();
    } catch (error) {
      if (this.destroyed) return;
      this._recordFailure(stage, error);
      this._fallback(stage === 'adapter-request-failed'
        ? 'HTML/CSS rendering — the WebGPU adapter request was unavailable'
        : stage === 'device-request-failed'
          ? 'HTML/CSS rendering — an adapter was found, but its WebGPU device was unavailable'
          : 'HTML/CSS rendering — the WebGPU device could not finish initialization');
    }
  }

  _installObservers() {
    const capabilityChanged = () => this._reconfigure();
    this.cleanup.push(mediaListener(this.hdrQuery, capabilityChanged), mediaListener(this.p3Query, capabilityChanged));
    this.cleanup.push(mediaListener(this.motionQuery, () => { this.refresh(); this._emit(); }));
    this.cleanup.push(mediaListener(this.schemeQuery, () => this.refresh()));
    this.cleanup.push(mediaListener(this.forcedColorsQuery, () => { this.refresh(); this._emit(); }));
    const visibility = () => {
      if (document.hidden) { cancelAnimationFrame(this.frame); this.frame = 0; }
      else { this._checkCapabilities(); this.refresh(); }
    };
    const focus = () => { this._checkCapabilities(); this.refresh(); };
    window.addEventListener('resize', this._refreshSoon, { passive: true });
    window.addEventListener('focus', focus);
    window.addEventListener('pageshow', focus);
    document.addEventListener('visibilitychange', visibility);
    this.cleanup.push(() => window.removeEventListener('resize', this._refreshSoon), () => window.removeEventListener('focus', focus),
      () => window.removeEventListener('pageshow', focus), () => document.removeEventListener('visibilitychange', visibility));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this._refreshSoon, { passive: true });
      this.cleanup.push(() => window.visualViewport.removeEventListener('resize', this._refreshSoon));
    }
    this.resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(this._refreshSoon) : null;
    this.intersectionObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        const region = this.regions.get(entry.target);
        if (region) { region.visible = entry.isIntersecting; if (!region.visible) this._releaseSurface(region); }
      }
      this._emit(); this._requestFrame();
    }) : null;
    if (!this.intersectionObserver) {
      window.addEventListener('scroll', this._refreshSoon, { passive: true, capture: true });
      this.cleanup.push(() => window.removeEventListener('scroll', this._refreshSoon, { capture: true }));
    }
    this.mutationObserver = new MutationObserver(records => {
      if (records.some(r => !(r.target instanceof HTMLCanvasElement) &&
        !(r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every(n => n.nodeType !== 1 || n.classList?.contains('ef-hdr-canvas'))))) {
        this._refreshSoon();
      }
    });
    this.mutationObserver.observe(this.root === document ? document.documentElement : this.root, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['data-hdr', 'data-hdr-color', 'data-hdr-background', 'data-hdr-strength', 'data-hdr-opacity', 'data-hdr-edge', 'data-hdr-motion', 'data-motion', 'data-theme', 'data-mode', 'class', 'style', 'hidden', 'open'],
    });
    if (this.root instanceof Element) {
      for (let ancestor = this.root.parentElement; ancestor; ancestor = ancestor.parentElement) {
        this.mutationObserver.observe(ancestor, { attributes: true, attributeFilter: ['data-motion'] });
      }
    }
    // Media-query change is the primary path. A lightweight visible-page check also
    // catches browser/driver monitor changes that arrive without a resize event.
    this.pollTimer = setInterval(() => { if (!document.hidden) this._checkCapabilities(); }, 1500);
  }

  _capabilityKey() {
    return `${this.hdrQuery.matches}|${this.p3Query.matches}|${this.previewMode}|${this.gamutMode}|${window.devicePixelRatio}`;
  }
  _reducedMotion() {
    const owner = this.root instanceof Element ? this.root.closest('[data-motion]') : document.documentElement;
    const mode = owner?.dataset.motion;
    if (mode === 'reduced') return true;
    if (mode === 'normal' || mode === 'full') return false;
    return this.motionQuery.matches;
  }
  _checkCapabilities() {
    if (this._capabilityKey() !== this.lastCapabilityKey) this._reconfigure();
  }

  async _reconfigure() {
    if (this.destroyed || !this.device) { this._emit(); return; }
    if (this.reconfiguring) { this.refreshAgain = true; return; }
    this.reconfiguring = true;
    cancelAnimationFrame(this.frame); this.frame = 0;
    const device = this.device;
    let stage = 'canvas-unavailable';
    let shaderLocation = null;
    try {
      const probe = document.createElement('canvas'); probe.width = 1; probe.height = 1;
      const context = probe.getContext('webgpu');
      if (!context) throw new Error('Canvas unavailable');
      stage = 'canvas-configuration-failed';
      const candidates = configurationCandidates({
        hdr: this.hdrQuery.matches && this.previewMode !== 'sdr', p3: this.p3Query.matches && this.gamutMode !== 'srgb',
        preferredFormat: navigator.gpu.getPreferredCanvasFormat(),
      });
      let selected = null;
      for (const candidate of candidates) {
        let exception = false;
        device.pushErrorScope('validation');
        try {
          context.configure({ device, ...candidate });
          const reported = context.getConfiguration?.();
          if (!configurationAccepted(candidate, reported)) exception = true;
          // Exercise the chosen texture format rather than trusting dictionary acceptance.
          if (!exception) {
            const encoder = device.createCommandEncoder();
            const pass = encoder.beginRenderPass({ colorAttachments: [{
              view: context.getCurrentTexture().createView(), clearValue: [0, 0, 0, 1], loadOp: 'clear', storeOp: 'store',
            }] });
            pass.end(); device.queue.submit([encoder.finish()]);
          }
        } catch { exception = true; }
        const validation = await device.popErrorScope();
        context.unconfigure();
        if (!exception && !validation) { selected = candidate; break; }
      }
      if (this.destroyed || this.device !== device) return;
      if (!selected) throw new Error('No supported canvas configuration');
      stage = 'shader-compilation-failed';
      let module, messages, shaderValidation;
      device.pushErrorScope('validation');
      try {
        module = device.createShaderModule({ label: 'Endfield bounded HDR surfaces', code: SHADER });
        messages = await module.getCompilationInfo();
      } finally {
        shaderValidation = await device.popErrorScope();
      }
      const shaderErrors = messages.messages.filter(m => m.type === 'error');
      if (shaderErrors.length) {
        shaderLocation = { line: Math.max(0, Number(shaderErrors[0].lineNum) || 0), column: Math.max(0, Number(shaderErrors[0].linePos) || 0) };
        throw new Error('Shader compilation failed');
      }
      if (shaderValidation) throw shaderValidation;
      stage = 'pipeline-creation-failed';
      const pipeline = await device.createRenderPipelineAsync({
        label: 'Endfield HDR surface pipeline', layout: 'auto',
        vertex: { module, entryPoint: 'vertexMain' },
        fragment: { module, entryPoint: 'fragmentMain', targets: [{ format: selected.format }] },
        primitive: { topology: 'triangle-list' },
      });
      if (this.destroyed || this.device !== device) return;
      for (const region of this.regions.values()) this._releaseSurface(region);
      this.config = selected; this.pipeline = pipeline;
      this.lastError = null; this.diagnostic = null;
      this.lastCapabilityKey = this._capabilityKey();
      this.reason = selected.toneMapping.mode === 'extended'
        ? 'Extended-range canvas configured; final brightness follows browser, OS and display'
        : 'SDR highlights use a smooth luminance shoulder and chroma compression';
      this.refresh();
    } catch (error) {
      if (!this.destroyed && this.device === device) {
        this._recordFailure(stage, error, shaderLocation);
        const reason = stage === 'shader-compilation-failed' ? 'the WebGPU shader did not compile'
          : stage === 'pipeline-creation-failed' ? 'the WebGPU rendering pipeline could not be created'
            : stage === 'canvas-unavailable' ? 'the browser did not provide a WebGPU canvas'
              : 'an output configuration was unavailable';
        this._fallback(`HTML/CSS rendering — ${reason}`);
      }
    } finally {
      this.reconfiguring = false;
      this._emit(); this._requestFrame();
      if (this.refreshAgain) { this.refreshAgain = false; this._reconfigure(); }
    }
  }

  _refreshSoon() {
    if (this.pendingRefresh || this.destroyed) return;
    this.pendingRefresh = true;
    requestAnimationFrame(() => { this.pendingRefresh = false; this._checkCapabilities(); this.refresh(); });
  }

  refresh() {
    if (this.destroyed) return;
    const elements = new Set(this.root.querySelectorAll('[data-hdr]'));
    if (this.root instanceof Element && this.root.matches('[data-hdr]')) elements.add(this.root);
    for (const [element, region] of this.regions) {
      if (!elements.has(element) || !(element.dataset.hdr in KINDS)) {
        this._removeRegion(region); this.regions.delete(element);
      }
    }
    for (const element of elements) {
      if (!(element.dataset.hdr in KINDS)) continue;
      let region = this.regions.get(element);
      if (!region) {
        region = { element, canvas: null, context: null, buffer: null, bindGroup: null, configured: false, submitted: false, visible: false, width: 0, height: 0 };
        this.regions.set(element, region);
        this.resizeObserver?.observe(element); this.intersectionObserver?.observe(element);
      }
      const style = getComputedStyle(element), rect = element.getBoundingClientRect();
      region.width = element.clientWidth; region.height = element.clientHeight;
      region.visible = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth && style.visibility !== 'hidden' && style.display !== 'none' && !element.closest('[hidden]');
      region.color = parseHDRColor(element.dataset.hdrColor || style.getPropertyValue('--hdr-color').trim() || '#26BBFD').rgb;
      region.background = backgroundFor(element, element.dataset.hdrBackground || style.getPropertyValue('--hdr-background').trim());
      region.kind = KINDS[element.dataset.hdr]; region.edge = EDGES[element.dataset.hdrEdge] ?? (region.kind === 4 ? 1 : 0);
      region.strength = clamp(Number(element.dataset.hdrStrength ?? 1), .25, 2);
      region.opacity = clamp(Number(element.dataset.hdrOpacity ?? 1), 0, 1);
      region.animate = element.dataset.hdrMotion !== 'none';
      if (!region.visible || this.forcedColorsQuery.matches || !this.enabled) this._releaseSurface(region);
    }
    this.lastFrame = -Infinity; this._emit(); this._requestFrame();
  }

  _ensureSurface(region, ratio) {
    const { element } = region;
    if (!region.canvas) {
      const canvas = document.createElement('canvas'); canvas.className = 'ef-hdr-canvas';
      canvas.setAttribute('aria-hidden', 'true'); canvas.setAttribute('role', 'presentation');
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:-1;display:block;';
      region.originalPosition = element.style.position; region.originalIsolation = element.style.isolation;
      region.changedPosition = getComputedStyle(element).position === 'static';
      if (region.changedPosition) element.style.position = 'relative';
      element.style.isolation = 'isolate';
      element.prepend(canvas); region.canvas = canvas; region.context = canvas.getContext('webgpu');
    }
    if (!region.context) throw new Error('Surface context unavailable');
    const maxDimension = Math.min(this.device.limits.maxTextureDimension2D, 2048);
    const width = Math.max(1, Math.min(maxDimension, Math.round(region.width * ratio)));
    const height = Math.max(1, Math.min(maxDimension, Math.round(region.height * ratio)));
    if (region.canvas.width !== width) region.canvas.width = width;
    if (region.canvas.height !== height) region.canvas.height = height;
    if (!region.configured) {
      region.context.configure({ device: this.device, ...this.config }); region.configured = true;
      region.canvas.hidden = false; region.canvas.style.display = 'block';
    }
    if (!region.buffer) {
      region.buffer = this.device.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      region.bindGroup = this.device.createBindGroup({ layout: this.pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: region.buffer } }] });
    }
  }

  _requestFrame() {
    if (this.frame || this.destroyed || document.hidden || !this.device || !this.pipeline || this.reconfiguring || !this.enabled || this.forcedColorsQuery.matches) return;
    if (![...this.regions.values()].some(r => r.visible)) return;
    this.frame = requestAnimationFrame(this._tick);
  }

  _tick(now) {
    this.frame = 0;
    if (this.destroyed || document.hidden || !this.device || !this.pipeline || this.reconfiguring || !this.enabled || this.forcedColorsQuery.matches) return;
    const visible = [...this.regions.values()].filter(r => r.visible && r.element.isConnected && r.width > 0 && r.height > 0);
    if (!visible.length) return;
    if (now - this.lastFrame < this.frameInterval) { this._requestFrame(); return; }
    this.lastFrame = now;
    const area = visible.reduce((sum, r) => sum + r.width * r.height, 0);
    const ratio = Math.min(devicePixelRatio || 1, this.maxPixelRatio, Math.sqrt(this.pixelBudget / Math.max(area, 1)));
    let animated = false;
    try {
      const encoder = this.device.createCommandEncoder();
      for (const region of visible) {
        this._ensureSurface(region, ratio);
        const still = this._reducedMotion() || !region.animate;
        animated ||= !still;
        const data = new Float32Array([
          region.width, region.height, still ? 0 : now / 1000, region.kind,
          ...region.color, region.strength,
          ...region.background, 1,
          this.config.toneMapping.mode === 'extended' ? 1 : 0, this.config.colorSpace.startsWith('display-p3') ? 1 : 0,
          this.config.colorSpace.endsWith('-linear') ? 1 : 0, still ? 1 : 0,
          region.edge, region.opacity, ratio, this.glowEnabled ? 1 : 0,
        ]);
        this.device.queue.writeBuffer(region.buffer, 0, data);
        const pass = encoder.beginRenderPass({ colorAttachments: [{
          view: region.context.getCurrentTexture().createView(), clearValue: [0, 0, 0, 1], loadOp: 'clear', storeOp: 'store',
        }] });
        pass.setPipeline(this.pipeline); pass.setBindGroup(0, region.bindGroup); pass.draw(3); pass.end();
      }
      this.device.queue.submit([encoder.finish()]);
      for (const region of visible) region.submitted = true;
      this._emit();
    } catch (error) {
      this._recordFailure('surface-render-failed', error);
      this._fallback('HTML/CSS rendering — graphics surface was interrupted'); return;
    }
    if (animated) this._requestFrame();
  }

  _releaseSurface(region) {
    if (region.configured) { try { region.context?.unconfigure(); } catch {} }
    region.configured = false;
    region.submitted = false;
    if (region.canvas) { region.canvas.hidden = true; region.canvas.style.display = 'none'; region.canvas.width = 1; region.canvas.height = 1; }
    region.buffer?.destroy(); region.buffer = null; region.bindGroup = null;
  }

  _removeRegion(region) {
    this._releaseSurface(region);
    this.resizeObserver?.unobserve(region.element); this.intersectionObserver?.unobserve(region.element);
    region.canvas?.remove();
    if (region.canvas) {
      if (region.changedPosition && region.element.style.position === 'relative') region.element.style.position = region.originalPosition;
      if (region.element.style.isolation === 'isolate') region.element.style.isolation = region.originalIsolation;
    }
  }

  _fallback(reason) {
    cancelAnimationFrame(this.frame); this.frame = 0;
    for (const region of this.regions.values()) this._releaseSurface(region);
    const device = this.device; this.device = null; this.pipeline = null; this.config = null;
    device?.destroy(); this.reason = reason; this._emit();
  }

  _recordFailure(code, error, location = null) {
    const [stage, detail] = DIAGNOSTICS[code] || DIAGNOSTICS['device-setup-failed'];
    this.diagnostic = { code, stage, detail, ...(error ? { type: errorType(error) } : {}), ...(location ? { location } : {}) };
    this.lastError = `${code}: ${detail}${error ? ` (${errorType(error)})` : ''}${location?.line ? ` At shader line ${location.line}, column ${location.column}.` : ''}`;
  }

  getStatus() {
    const extended = this.config?.toneMapping.mode === 'extended';
    const active = this.enabled && !this.forcedColorsQuery.matches && !!this.config;
    const visibleRegions = active && !document.hidden ? [...this.regions.values()].filter(r => r.visible && r.element.isConnected) : [];
    const renderedRegions = visibleRegions.filter(r => r.configured && r.submitted).length;
    const output = !active ? 'HTML / CSS' : extended ? 'HDR' : 'SDR';
    return {
      mode: !active ? 'html-css' : extended ? 'hdr-webgpu' : 'sdr-webgpu',
      label: !active ? 'HTML / CSS' : renderedRegions ? `${output} canvas active` : visibleRegions.length ? `${output} canvas ready` : `${output} available · no visible canvas surface`,
      hdrCapability: this.hdrQuery.matches, p3Capability: this.p3Query.matches,
      secureContext: !!globalThis.isSecureContext, apiAvailable: !!navigator.gpu,
      webgpu: !!this.device, extendedConfirmed: !!extended,
      colorSpace: active ? this.config.colorSpace : null, format: active ? this.config.format : null,
      alphaMode: active ? 'opaque' : null, previewMode: this.previewMode, gamutMode: this.gamutMode,
      glowEnabled: this.glowEnabled,
      registeredRegions: this.regions.size,
      visibleRegions: visibleRegions.length,
      renderedRegions,
      presentation: renderedRegions ? extended ? 'hdr-surfaces' : 'sdr-surfaces' : 'standard-ui',
      scope: renderedRegions ? 'Only the visible canvas surfaces use this output path; ordinary CSS controls retain their authored colors.' : 'The visible interface uses ordinary HTML/CSS. Configuring an HDR canvas does not recolor these controls.',
      reducedMotion: this._reducedMotion(), forcedColors: this.forcedColorsQuery.matches,
      reason: this.forcedColorsQuery.matches ? 'System forced-color mode uses standard HTML/CSS' : !this.enabled ? 'Effects disabled for comparison' : this.reason,
      measurement: 'Capability and API configuration only; display luminance is not measured',
      diagnostic: this.diagnostic ? { ...this.diagnostic } : null,
    };
  }
  _emit() {
    if (this.destroyed) return;
    const status = this.getStatus();
    const fingerprint = JSON.stringify(status);
    if (fingerprint === this.lastStatus) return;
    this.lastStatus = fingerprint;
    this.onStatus(status);
    (this.root === document ? document : this.root).dispatchEvent(new CustomEvent('hdrstatuschange', { detail: status }));
  }
  setOutputPreferences({range = this.previewMode, gamut = this.gamutMode} = {}) {
    if (!['auto', 'hdr', 'sdr'].includes(range) || !['auto', 'p3', 'srgb'].includes(gamut)) throw new TypeError('Invalid output preference');
    const changed = this.previewMode !== range || this.gamutMode !== gamut;
    this.previewMode = range; this.gamutMode = gamut;
    if (changed) this._reconfigure();
  }
  setPreviewMode(mode) { this.setOutputPreferences({range:mode}); }
  setEnabled(enabled) { this.enabled = !!enabled; this.refresh(); }
  setGlowEnabled(enabled) { const next = !!enabled; if (this.glowEnabled === next) return; this.glowEnabled = next; this.refresh(); }
  async retry() { if (!this.device && !this.destroyed) { this.recoveryAttempt = 0; await this._initializeDevice(); } }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true; cancelAnimationFrame(this.frame); clearInterval(this.pollTimer); clearTimeout(this.recoveryTimer);
    this.cleanup.forEach(fn => fn()); this.mutationObserver?.disconnect(); this.resizeObserver?.disconnect(); this.intersectionObserver?.disconnect();
    for (const region of this.regions.values()) this._removeRegion(region);
    this.regions.clear(); this.device?.destroy(); this.device = null; this.pipeline = null;
  }
}

export { SHADER as hdrShaderSource };
