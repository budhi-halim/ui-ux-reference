import assert from 'node:assert/strict';
import {
  decodeSRGB, encodeSRGB, linearSRGBToP3, linearP3ToSRGB,
  parseHDRColor, toneMapLuminance, gamutMap, mapHDRColor,
  configurationCandidates, configurationAccepted,
} from '../dist/demo/hdr-renderer.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} differs from ${b}`);
const vectorNear = (a, b, eps) => a.forEach((x, i) => near(x, b[i], eps));
let tests = 0;
function test(name, fn) { fn(); tests++; process.stdout.write(`PASS ${name}\n`); }

test('extended transfer function round-trips negative, SDR and HDR values', () => {
  for (const x of [-4, -.1, 0, .003, .04, .5, 1, 2, 4, 8]) near(decodeSRGB(encodeSRGB(x)), x);
  assert.ok(encodeSRGB(4) > 1);
});
test('P3/sRGB round trip preserves color and white instead of reinterpreting primaries', () => {
  for (const c of [[0, 0, 0], [.2, .6, .8], [1, 1, 1], [4, .1, .3]]) vectorNear(linearP3ToSRGB(linearSRGBToP3(c)), c);
  vectorNear(linearSRGBToP3([1, 1, 1]), [1, 1, 1]);
});
test('CSS author colors preserve HDR/wide-gamut values until the explicit output map', () => {
  vectorNear(parseHDRColor('#ffffff').rgb, [1, 1, 1]);
  vectorNear(parseHDRColor('rgb(255 255 255)').rgb, [1, 1, 1]);
  vectorNear(parseHDRColor('color(display-p3-linear 2 .5 .1)').rgb, [2, .5, .1]);
  assert.equal(parseHDRColor('#fff8').alpha, 136 / 255);
  vectorNear(parseHDRColor('oklch(65% .15 270deg)').rgb, parseHDRColor('oklch(.65 .15 .75turn)').rgb);
  vectorNear(parseHDRColor('oklch(.65 .15 300grad)').rgb, parseHDRColor('oklch(.65 .15 270)').rgb);
});
test('smooth SDR shoulder is monotonic, continuous, bounded, and does not clip HDR to white', () => {
  let previous = 0;
  for (let y = 0; y < 6; y += .003) {
    const value = toneMapLuminance(y);
    assert.ok(value >= previous && value < 1); previous = value;
  }
  near(toneMapLuminance(.62 - 1e-7), toneMapLuminance(.62 + 1e-7));
  near((toneMapLuminance(.620001) - toneMapLuminance(.619999)) / .000002, 1, 1e-5);
  assert.ok(toneMapLuminance(2) < toneMapLuminance(3));
});
test('out-of-gamut P3 green maps inside sRGB without independent channel clipping', () => {
  const original = linearP3ToSRGB([0, 1, 0]);
  assert.ok(original.some(x => x < 0));
  const mapped = gamutMap(original);
  assert.ok(mapped.every(x => x >= 0 && x <= 1));
  const y = c => c[0] * .212639006 + c[1] * .715168679 + c[2] * .072192315;
  near(y(mapped), y(original));
  assert.notDeepEqual(mapped, original.map(x => Math.max(0, Math.min(1, x))));
});
test('same authored light has genuine above-white HDR and bounded SDR variants', () => {
  const radiance = [4, 2.5, 1.3];
  const hdr = mapHDRColor(radiance, { hdr: true, p3: true });
  const sdr = mapHDRColor(radiance, { hdr: false, p3: true });
  assert.ok(hdr.some(x => x > 1));
  assert.ok(sdr.every(x => x >= 0 && x <= 1));
  assert.ok(sdr[0] > sdr[2]);
  const encodedHDR = mapHDRColor(radiance, { hdr: true, p3: true, linear: false });
  vectorNear(encodedHDR.map(decodeSRGB), hdr);
});
test('all independent HDR and P3 capability combinations choose appropriate candidates', () => {
  for (const hdr of [false, true]) for (const p3 of [false, true]) {
    const candidates = configurationCandidates({ hdr, p3 });
    assert.equal(candidates[0].toneMapping.mode, hdr ? 'extended' : 'standard');
    assert.equal(candidates[0].colorSpace.startsWith('display-p3'), p3);
    assert.equal(candidates[0].format, 'rgba16float');
    assert.ok(candidates.every(x => x.alphaMode === 'opaque'));
    if (!hdr) assert.ok(candidates.every(x => x.toneMapping.mode === 'standard'));
    if (!p3) assert.ok(candidates.every(x => x.colorSpace.startsWith('srgb')));
  }
});
test('silently ignored extended tone mapping or gamut cannot be reported as accepted', () => {
  const want = configurationCandidates({ hdr: true, p3: true })[0];
  assert.equal(configurationAccepted(want, { ...want }), true);
  assert.equal(configurationAccepted(want, { ...want, toneMapping: undefined }), false);
  assert.equal(configurationAccepted(want, { ...want, toneMapping: { mode: 'standard' } }), false);
  assert.equal(configurationAccepted(want, { ...want, colorSpace: 'srgb' }), false);
  assert.equal(configurationAccepted(want, { ...want, format: 'bgra8unorm' }), false);
  assert.equal(configurationAccepted(want, { ...want, alphaMode: 'premultiplied' }), false);
});
process.stdout.write(`${tests} HDR/color/configuration tests passed. Physical output is not measured by these tests.\n`);
