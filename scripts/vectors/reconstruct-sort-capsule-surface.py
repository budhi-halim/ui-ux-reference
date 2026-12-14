"""Recover the source capsule's sharp surface and authored shadow separately.

The source PNG owns shadow falloff. Solid geometry is a smooth circle and straight
edges constrained by its fully opaque white spans, not by a joint blur fit.
This keeps all source black shadow samples outside the white surface; no inferred
Gaussian radius is used. A full capsule is an explicit ERP composition of the
source left and right caps with a constant center strip.
"""
from pathlib import Path
from io import BytesIO
import hashlib
import json
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'dist/reference/precision-sort-assets'
VECTORS = ROOT / 'dist/reference/vector-assets/primitives'
EVIDENCE = BASE / 'capsule-surface-evidence.json'
HASHES = {'left': '3aba2b6aa7c2a1f88fb70fa085fd354af30c495349f722966ddb6c64a92f90a0',
          'right': '6d424ee1cdd5fc2d77b878b9881a2cb3270e78db44b56b9373cb4f02d7e1f666'}
outputs = {}
records = {}
shadows = {}
sources = {}

def png(data):
    stream = BytesIO()
    Image.fromarray(data, 'RGBA').save(stream, format='PNG', optimize=True)
    return stream.getvalue()

def svg(width, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="63" viewBox="0 0 {width} 63" preserveAspectRatio="none">{body}</svg>\n'.encode()

for side, expected in HASHES.items():
    source_path = BASE / f'btn_{side}drop_bg.png'
    assert hashlib.sha256(source_path.read_bytes()).hexdigest() == expected
    source = np.asarray(Image.open(source_path).convert('RGBA'), dtype=float) / 255
    assert source.shape == (63, 34, 4)
    assert np.array_equal(source[:, :, 0], source[:, :, 1])
    assert np.array_equal(source[:, :, 0], source[:, :, 2])
    alpha = source[:, :, 3]
    foreground = alpha * source[:, :, 0]
    shadow = np.divide(alpha-foreground, 1-foreground, out=np.zeros_like(alpha), where=foreground < 1)
    # Opaque foreground samples already hide the shadow completely. Exclude
    # their inner gray ink from black-shadow recovery as well.
    shadow[alpha == 1] = 0
    pixels = np.zeros((63, 34, 4), dtype=np.uint8)
    pixels[:, :, 3] = np.rint(np.clip(shadow, 0, 1)*255).astype(np.uint8)
    pure_shadow = foreground == 0
    assert np.array_equal(pixels[:, :, 3][pure_shadow], np.rint(alpha[pure_shadow]*255).astype(np.uint8))
    straight = source[:, -1 if side == 'left' else 0]
    white_rows = np.flatnonzero((straight[:, 0] == 1) & (straight[:, 3] == 1))
    assert white_rows.tolist() == [5, 6, 57, 58]
    shadows[side] = pixels
    sources[side] = source
    out = BASE / f'capsule-{side}-shadow.png'
    outputs[out] = png(pixels)
    records[side] = {'source': source_path.relative_to(ROOT).as_posix(), 'sourceSha256': expected,
                     'canvas': [34, 63], 'straightOpaqueWhiteRows': white_rows.tolist(),
                     'shadow': out.relative_to(ROOT).as_posix(),
                     'shadowSha256': hashlib.sha256(outputs[out]).hexdigest(),
                     'unoccludedShadowAlphaMaxError': 0}

# Native opaque silhouette reaches y=5 and ends at exclusive y=59. Its white
# keyline has two fully opaque rows. Constrain smooth analytic ends to those
# source extents; the old joint silhouette/shadow fit softened the first row.
top, bottom, ring = 5, 59, 2
radius = (bottom-top)/2
center_y = (top+bottom)/2
center_x = 5+radius
assert (radius, center_y, center_x) == (27, 32, 32)
left_body = '<path d="M100 5H32A27 27 0 0 0 32 59H100Z" fill="#fff"/><path d="M100 7H32A25 25 0 0 0 32 57H100Z" fill="#eee"/>'
outputs[VECTORS/'demo-sort-left-flat.svg'] = svg(34, left_body)
outputs[VECTORS/'demo-sort-right-flat.svg'] = svg(34, '<g transform="translate(34 0) scale(-1 1)">'+left_body+'</g>')
outputs[VECTORS/'demo-select-capsule.svg'] = svg(100, '<path d="M68 5H32A27 27 0 0 0 32 59H68A27 27 0 0 0 68 5Z" fill="#fff"/><path d="M68 7H32A25 25 0 0 0 32 57H68A25 25 0 0 0 68 7Z" fill="#eee"/>')
full = np.zeros((63, 100, 4), dtype=np.uint8)
full[:, :34] = shadows['left']
full[:, 34:66] = shadows['left'][:, -1:]
full[:, 66:] = shadows['right']
outputs[BASE/'capsule-complete-shadow.png'] = png(full)
from vectorize import render
quality = {}
for side in ('left', 'right'):
    flat = render(outputs[VECTORS/f'demo-sort-{side}-flat.svg'].decode(), 34, 63)
    combined = flat.copy()
    combined[:, :, 3] += (shadows[side][:, :, 3]/255)*(1-flat[:, :, 3])
    native = sources[side].copy()
    native[:, :, :3] *= native[:, :, 3:4]
    historical = render((VECTORS/f'demo-sort-{side}.svg').read_text(), 34, 63)
    error = float(np.sqrt(np.mean((combined-native)**2)))
    old_error = float(np.sqrt(np.mean((historical-native)**2)))
    x = 33 if side == 'left' else 0
    assert flat[5, x, 3] == native[5, x, 3] == 1
    assert flat[58, x, 3] == native[58, x, 3] == 1
    assert error < old_error
    quality[side] = {'premultipliedRgbaRmse': round(error, 6),
                     'historicalGaussianRmse': round(old_error, 6),
                     'straightOpaqueEdgeAlpha': 1,
                     'comparison': 'librsvg at34x63; premultiplied sRGB RGBA. Full new surface over source shadow compared with original PNG and previous fitted full SVG.'}
record = {'revision': 12, 'sourceCaps': records,
          'sourceRule': {'materialPathId': '0', 'imageType': 'Sliced', 'height': 63,
                         'leftSlice': [0, 1, 0, 31], 'rightSlice': [0, 31, 0, 1],
                         'pixelsPerUnitMultiplier': 1, 'blurParameter': None},
          'surface': {'method': 'Analytic circular ends constrained by original fully opaque straight-edge runs; white two-pixel keyline; no traced pixel stair steps.',
                      'top': top, 'bottomExclusive': bottom, 'circleRadius': radius, 'centerY': center_y,
                      'leftCenterX': center_x, 'ringThickness': ring,
                      'qualification': 'Reconstructed source-pixel geometry; these are not claimed to be recovered vector-authoring parameters.'},
          'shadow': {'method': 'Separate original grayscale RGBA black-shadow coverage S=(A-C*A)/(1-C*A); retain every unoccluded black alpha sample; omit hidden opaque-interior samples.',
                     'gaussianFilter': False, 'cssBoxShadow': False,
                     'qualification': 'Authored soft shadow remains raster coverage; only the solid surface/contour is SVG. No image is embedded inside the SVG.'},
          'erpFullCapsule': {'canvas': [100, 63], 'caps': [34, 34], 'centerStripWidth': 32,
                            'method': 'Join the two native caps and repeat the source straight-edge column; slice all layers identically.'},
          'quality': quality,
          'oldFit': {'top': 5.247, 'bottom': 58.644, 'gaussianSigma': 2.25,
                     'firstStraightSurfaceRowAlpha': 'Approximately 0.77 at y=5; source row is fully opaque.'},
          'activeOwners': ['precision-sort.js: shared ShopPanel/EquipTechPanel sort owner, original and adapted tabs',
                           'adapted-selects.css: native-style standalone/context selects'],
          'outputs': {p.relative_to(ROOT).as_posix(): hashlib.sha256(v).hexdigest() for p,v in outputs.items()}}
outputs[EVIDENCE] = (json.dumps(record, indent=2)+'\n').encode()
if '--check' in sys.argv:
    for path, contents in outputs.items():
        assert path.read_bytes() == contents, f'Stale derived capsule asset: {path.relative_to(ROOT)}'
    print('Source-constrained capsule surfaces and exact authored shadow samples verified.')
else:
    for path, contents in outputs.items(): path.write_bytes(contents)
    print('Wrote source-constrained capsule surfaces, independent source shadows, and evidence.')
