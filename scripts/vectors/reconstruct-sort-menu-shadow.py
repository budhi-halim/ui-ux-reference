"""Separate the native SortNode black shadow from its white solid surface.

The source is a grayscale RGBA sprite, so its visible white coverage is C*A.
For white coverage F over black shadow S, A = F + S*(1-F). Recover S without
inventing a Gaussian blur radius. Opaque white interiors hide S and use zero.
The solid contour remains the measured smooth SVG; original source pixels and
the historical Gaussian reconstruction are retained as evidence.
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
SOURCE = BASE / 'bg_common_shadow_r10_p2.png'
OUTPUT = BASE / 'menu-background-shadow.png'
EVIDENCE = BASE / 'menu-background-evidence.json'
SOURCE_HASH = '0a7f060900e7e0713f011d51d150535e9b4257cb04420b7db07f2b504135be55'

assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == SOURCE_HASH
source = np.asarray(Image.open(SOURCE).convert('RGBA'), dtype=float) / 255
assert source.shape == (98, 98, 4)
assert np.array_equal(source[:, :, 0], source[:, :, 1])
assert np.array_equal(source[:, :, 0], source[:, :, 2])
alpha = source[:, :, 3]
white = alpha * source[:, :, 0]
shadow = np.divide(alpha-white, 1-white, out=np.zeros_like(alpha), where=white < 1)
pixels = np.zeros((98, 98, 4), dtype=np.uint8)
pixels[:, :, 3] = np.rint(np.clip(shadow, 0, 1)*255).astype(np.uint8)
buffer = BytesIO()
Image.fromarray(pixels, 'RGBA').save(buffer, format='PNG', optimize=True)
result = buffer.getvalue()
assert np.array_equal(pixels[:, :, 3][white == 0], np.rint(alpha[white == 0]*255).astype(np.uint8))

if '--check' in sys.argv:
    assert OUTPUT.read_bytes() == result, 'Run reconstruct-sort-menu-shadow.py to refresh the derived shadow.'
    record = json.loads(EVIDENCE.read_text())
    assert record['activeRendering']['shadowSha256'] == hashlib.sha256(result).hexdigest()
    assert record['activeRendering']['fillSha256'] == hashlib.sha256((BASE/'menu-background-flat.svg').read_bytes()).hexdigest()
    print('Native SortNode shadow samples verified; no inferred blur radius.')
    raise SystemExit

OUTPUT.write_bytes(result)
from vectorize import render
flat = render((BASE/'menu-background-flat.svg').read_text(), 98, 98)
combined = flat.copy()
combined[:, :, 3] += (pixels[:, :, 3]/255)*(1-flat[:, :, 3])
premultiplied = source.copy()
premultiplied[:, :, :3] *= premultiplied[:, :, 3:4]
delta = combined-premultiplied
record = json.loads(EVIDENCE.read_text())
record['activeRendering'] = {
    'revision': 11,
    'renderer': 'sort-menu-background.css',
    'shadow': 'precision-sort-assets/menu-background-shadow.png',
    'shadowSha256': hashlib.sha256(result).hexdigest(),
    'fill': 'precision-sort-assets/menu-background-flat.svg',
    'fillSha256': hashlib.sha256((BASE/'menu-background-flat.svg').read_bytes()).hexdigest(),
    'method': 'Recover white foreground coverage F=C*A and black shadow S=(A-F)/(1-F) from original grayscale RGBA. Preserve every unoccluded source shadow alpha sample exactly; use the existing smooth measured vector fill above it. No CSS blur, SVG Gaussian filter, inferred sigma, extra drop-shadow or new softness value in the active renderer.',
    'nativeRule': {
        'owner': 'EquipTechPanel/LeftBarProduce/EquipList/Main/BottomBar/SortNode/MobilePCNode/DropDown/List/BG',
        'imageId': '3993178571833885303',
        'rectId': '-1814277870024506761',
        'spriteId': '-2695726130118582272',
        'spriteCanvas': [98, 98],
        'slice': [45, 45, 45, 45],
        'spritePixelsPerUnit': 100,
        'imagePixelsPerUnitMultiplier': 1,
        'imageType': 'Sliced',
        'materialPathId': '0',
        'tint': [0.8196078538894653, 0.8196078538894653, 0.8196078538894653, 1],
        'extraWidth': 50,
        'above': {'top': -27.500000953674316, 'extraHeight': 33.500003814697266},
        'below': {'top': -8.000108242034912, 'extraHeight': 3.000094413757324},
        'blurParameter': None,
        'shadowComponent': None,
    },
    'scale': 'Both layers retain the original98x98 canvas and45-unit slice. Native inspection scales that canvas uniformly with its owning component. Generic selectors multiply every slice border and padded BG offset by the actual capsule height/63. There is no viewport-sized blur or full-surface stretching of the rounded corners.',
    'quality': {
        'outsideShadowAlphaMaxError': 0,
        'premultipliedRgbaRmse': round(float(np.sqrt(np.mean(delta**2))), 6),
        'alphaRmse': round(float(np.sqrt(np.mean(delta[:, :, 3]**2))), 6),
        'maxAbsoluteError': round(float(np.max(np.abs(delta))), 6),
        'comparison': 'Existing vector fill rasterized by librsvg at98x98 and composited over extracted native shadow samples; residual differences belong to the smoothed fill edge, not an adjusted shadow falloff.',
    },
    'limits': 'Native softness is intentionally retained. This extraction does not claim that the source shadow should look dramatically sharper. PNG is used only for the authored soft shadow samples; the scalable solid contour remains SVG.',
    'historicalGaussian': 'menu-background.svg and its parameters/quality above are retained as revision10 reconstruction evidence. They are no longer used by the native/adapted menu renderers.',
}
EVIDENCE.write_text(json.dumps(record, indent=2)+'\n')
print(json.dumps(record['activeRendering']['quality']))
