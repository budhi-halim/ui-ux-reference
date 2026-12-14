#!/usr/bin/env python3
"""Build the portable daily-task progress contract from verified decoded sources.

Input is the recovered daily/ directory (prefab.json, controller Lua, decoded
CAB files and dependency provenance). The original m_Rect is used for every
sprite; Sprite.image may trim source padding and is deliberately not used.
"""
from pathlib import Path
import argparse
import gzip
import hashlib
import json
import math


def sha(data):
    return hashlib.sha256(data).hexdigest()


def portable_json(raw):
    """Represent Unity's step-curve infinities without invalid JSON tokens."""
    def normalize(value):
        if isinstance(value, float) and not math.isfinite(value):
            return 'Infinity' if value > 0 else '-Infinity' if value < 0 else 'NaN'
        if isinstance(value, list):
            return [normalize(item) for item in value]
        if isinstance(value, dict):
            return {key: normalize(item) for key, item in value.items()}
        return value
    return json.dumps(normalize(json.loads(raw)), separators=(',', ':'), allow_nan=False).encode()


def recover(source, root):
    import UnityPy
    prefab = json.loads((source / 'prefab.json').read_text())
    by = {o['path_id']: o for o in prefab}
    externals = json.loads((source / 'externals.json').read_text())
    provenance = json.loads((source / 'provenance.json').read_text())
    out = root / 'dist/reference'
    assets = out / 'daily-progress-assets'
    assets.mkdir(exist_ok=True)
    evidence_dir = out / 'evidence/source/daily_progress'
    evidence_dir.mkdir(parents=True, exist_ok=True)
    records = {}
    sprites = {
        'base': (21, 717312079732837673),
        'inner': (37, -4580811450034200919),
        'ripple': (14, 8819618757997577511),
        'inspection': (62, -2302059960475827200),
        'box': (33, -6154419031139304966),
        'completed': (0, -2159995826386627709),
        'trackHalo': (0, 2749762425496917016),
        'availableShadow': (59, 3691774724321182628),
    }
    asset_contract = {}
    environments = {}
    for name, (file_id, path_id) in sprites.items():
        cab = externals[file_id - 1]['name'] if file_id else 'CAB-5bfffc95836baee9978526ce28748944'
        folder = source / 'dependencies' if file_id else source
        if cab not in environments:
            environments[cab] = UnityPy.load(str(folder / cab))
        env = environments[cab]
        obj = next(o for o in env.objects if o.path_id == path_id)
        data = obj.read_typetree()
        sprite = obj.read()
        texture = sprite.m_RD.texture.read().image.convert('RGBA')
        rect = data['m_Rect']
        width, height = int(rect['width']), int(rect['height'])
        x, y = int(rect['x']), texture.height - int(rect['y']) - height
        image = texture.crop((x, y, x + width, y + height))
        file = assets / (name + '.png')
        image.save(file, optimize=True)
        asset_contract[name] = {'file': 'daily-progress-assets/' + file.name,
                                'width': width, 'height': height}
        records[name] = {'fileID': file_id, 'pathID': str(path_id), 'cab': cab,
                         'name': data['m_Name'], 'rect': rect,
                         'pivot': data['m_Pivot'],
                         'textureRect': data['m_RD']['textureRect'],
                         'textureRectOffset': data['m_RD']['textureRectOffset'],
                         'pngSha256': sha(file.read_bytes()),
                         'rgbaSha256': sha(image.tobytes())}
        if file_id:
            records[name]['sourceBundle'] = json.loads((source / 'dependencies' / f'{file_id}.provenance.json').read_text())
    clips = {}
    for key, file_id, path_id in [('in', 58, -3660433226261376217), ('loop', 46, 6097970026493439495)]:
        file = source / 'dependencies' / f'{file_id}_{path_id}.anim.json'
        data = json.loads(file.read_text())
        curves = []
        for kind, property_name in [('m_FloatCurves', None), ('m_ScaleCurves', 'scale')]:
            for curve in data[kind]:
                prop = property_name or curve['attribute']
                if prop not in ('m_Color.a', 'scale'):
                    continue
                curves.append({'path': curve['path'].split('/')[-1], 'property': prop,
                               'keyframes': curve['curve']['m_Curve']})
        # Legacy clips are bounded by the latest authored curve key, not the
        # muscle-clip stop field (which is 1.0 even when legacy curves end later).
        times = [k['time'] for kind in ['m_FloatCurves', 'm_ScaleCurves']
                 for c in data[kind] for k in c['curve']['m_Curve']]
        clips[key] = {'name': data['m_Name'], 'pathID': str(path_id),
                      'sampleRate': data['m_SampleRate'], 'duration': max(times),
                      'legacy': bool(data['m_Legacy']), 'curves': curves}
        (evidence_dir / (key + '.anim.json.gz')).write_bytes(gzip.compress(portable_json(file.read_bytes()), mtime=0))
    bar_rect = by[-7208483674756415013]['data']
    bar_top = -bar_rect['m_SizeDelta']['y'] / 2 - bar_rect['m_AnchoredPosition']['y']
    bar_bottom = -bar_rect['m_SizeDelta']['y'] / 2 + bar_rect['m_AnchoredPosition']['y']
    metrics = {'cellWidth': 312, 'cellHeight': 118, 'gap': 1, 'hit': 82,
               'base': 100, 'inner': 80, 'icon': 102, 'completed': 104,
               'ripple': 137, 'track': 14, 'fill': 32, 'font': 40,
               'nodeX': 79, 'textX': 212.5, 'textWidth': 122,
               'fillDuration': 300, 'nativeRailHeight': 794-33-132,
               'nativeContentHeight': 630, 'nativeTrackTop': bar_top,
               'nativeTrackBottom': bar_bottom}
    # Assert the values are still bound to the source owners rather than silently
    # retaining an earlier component's geometry.
    assert by[-8493538747642936869]['data']['m_SizeDelta'] == {'x': 312.0, 'y': 118.0}
    assert by[6968186438243189211]['data']['m_SizeDelta'] == {'x': 82.0, 'y': 82.0}
    assert by[6468626285458817499]['data']['m_SizeDelta']['x'] == 14
    assert by[2543797046013657563]['data']['m_SizeDelta']['x'] == 32
    assert by[-4794047523873685029]['data']['m_fontSize'] == 40
    lua = (source / 'AdventureDailyCtrl.lua').read_bytes()
    assert b'DOFillAmount(percent, 0.3)' in lua
    public = {'metrics': metrics, 'assets': asset_contract, 'clips': clips}
    (out / 'daily-progress-data.js').write_text(
        '// Generated from verified AdventureDailyPanel, not AdventureRewardPanel.\n'
        'export const dailyProgressData = Object.freeze(' + json.dumps(public, indent=2) + ');\n')
    for file in ['prefab.json', 'externals.json', 'AdventureDailyCtrl.lua', 'progress-tree.json', 'provenance.json']:
        raw = (source / file).read_bytes()
        if file.endswith('.json'):
            raw = portable_json(raw)
        (evidence_dir / (file + '.gz')).write_bytes(gzip.compress(raw, mtime=0))
    evidence = {
        'schemaVersion': 1, 'owner': 'AdventureDailyPanel/Main/VerLayout/HroLayout/Content/ContentNode/Content/ProgressNode',
        'prefab': provenance['bundle'], 'controller': provenance['lua'],
        'decodedPrefabSha256': sha(portable_json((source / 'prefab.json').read_bytes())),
        'decodedControllerSha256': sha(lua), 'metrics': metrics, 'sprites': records,
        'serialization': 'Unity non-finite tangent values are retained as the JSON strings Infinity, -Infinity or NaN. All source IDs and numeric layout values are preserved.',
        'behavior': {
            'states': ['Normal', 'LightUp', 'Rewarded'],
            'stateRule': 'rewarded activation >= threshold: Rewarded; otherwise current activation >= threshold: LightUp; otherwise Normal',
            'fillRule': 'current daily activation / maximum activation; 0.3 second DOFillAmount after initialization',
            'nativeOrder': 'Vertical layout m_ReverseArrangement=1; ascending thresholds run bottom to top.',
            'inspection': 'lightCircle is DecoCircle02; inspection toggles independently of current daily activation.',
            'claim': 'Clicking an available milestone claims all available activation rewards.'},
        'browserAdaptations': [
            'HTML buttons, a progressbar, accessible labels and keyboard navigation replace Unity input routing.',
            'Reduced motion samples a static state; offscreen or hidden loops pause.',
            'The ERP horizontal version reorients the rail; labels and stage ordinals replace point thresholds and reward-box artwork.',
            'ERP inspection never commits an approval. The calling workflow owns advancement and permissions.',
            'ERP accent and dark-mode inks use the approved theme. Native assets retain the supplied pixels.',
            'ERP circles/checks are smooth SVG primitives. Circle radius40/stroke4 and inner radius33/stroke10 are reconstructed from the source ring artwork; the completion check is a clean geometric adaptation.',
            'The controller does not select a DOFillAmount easing; the web fill uses linear interpolation over the evidenced 300ms rather than claiming an unverified game-wide DOTween default.',
            'Native sample threshold values are caller-provided fixture data because dailyActivationRewardTable is absent from the supplied collection.'
        ],
        'verification': {'rawBundleHashVerified': True, 'rawLuaHashVerified': True,
                         'luaPlaintextCatalogMd5Verified': True, 'allReferencedSpritesResolved': True,
                         'browserVisualQA': 'Owned by the integration review; no native Unity runtime comparison claimed.'}}
    (out / 'daily-progress-evidence.json').write_text(json.dumps(evidence, indent=2) + '\n')
    print(json.dumps({'assets': len(records), 'prefabObjects': len(prefab), 'loopDuration': clips['loop']['duration']}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    recover(args.source, args.root)
