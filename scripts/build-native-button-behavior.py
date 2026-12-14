#!/usr/bin/env python3
"""Recover native UIButton hover targets omitted by the older scene exports.

The source scene keeps the complete source IDs.  A small shared lookup avoids
rewriting each owner's scene data merely to restore this one native field.
Relative targets survive the owners' runtime template cloning.
"""
import hashlib
import json
import pathlib
import posixpath
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
REF = ROOT / 'dist/reference'
SOURCE = ROOT / 'reference-source'
used = set()
used_ids = set()
for path in REF.glob('precision-*.js'):
    content = path.read_text()
    used.update(re.findall(r'"button"\s*:\s*\{\s*"id"\s*:\s*"(-?\d+)"', content))
    used_ids.update(re.findall(r'"id"\s*:\s*"(-?\d+)"', content))

records = {}
evidence = []
mask_records = {}
mask_evidence = []
conflicts = []
for path in sorted(SOURCE.rglob('*.json')):
    raw = path.read_bytes()
    if not raw.lstrip().startswith(b'['):
        continue
    try:
        objects = json.loads(raw)
    except (ValueError, UnicodeError):
        continue
    if not objects or not isinstance(objects[0], dict) or 'path_id' not in objects[0]:
        continue
    by_id = {str(o['path_id']): o for o in objects}
    rects = {str(o['data'].get('m_GameObject', {}).get('m_PathID')): o
             for o in objects if o.get('type') in ('RectTransform', 'Transform')}
    paths = {}
    def go_path(go):
        if go in paths:
            return paths[go]
        obj = by_id.get(go)
        rect = rects.get(go)
        if not obj or not rect:
            return None
        parent = by_id.get(str(rect['data'].get('m_Father', {}).get('m_PathID')))
        prefix = go_path(str(parent['data']['m_GameObject']['m_PathID'])) if parent else None
        paths[go] = (prefix + '/' if prefix else '') + obj['data']['m_Name']
        return paths[go]
    for o in objects:
        d = o.get('data', {})
        ident = str(o['path_id'])
        if 'm_ShowMaskGraphic' in d:
            go = str(d['m_GameObject']['m_PathID'])
            rect = rects.get(go)
            if rect and str(rect['path_id']) in used_ids:
                rect_id = str(rect['path_id'])
                record = {'showGraphic': bool(d['m_ShowMaskGraphic']), 'enabled': bool(d.get('m_Enabled', 1))}
                if rect_id in mask_records and mask_records[rect_id] != record:
                    conflicts.append({'id': rect_id, 'reason': 'Conflicting native stencil masks'})
                mask_records[rect_id] = record
                mask_evidence.append({'rect': rect_id, 'mask': ident, 'source': str(path.relative_to(SOURCE)),
                    'sha256': hashlib.sha256(raw).hexdigest(), 'ownerPath': go_path(go), **record})
        target = str(d.get('m_HoverEnableNode', {}).get('m_PathID', 0))
        if ident not in used or target == '0' or 'm_TargetGraphic' not in d:
            continue
        owner_path = go_path(str(d['m_GameObject']['m_PathID']))
        target_path = go_path(target)
        if not owner_path or not target_path:
            conflicts.append({'id': ident, 'source': str(path.relative_to(SOURCE)), 'reason': 'Unresolved native hover node'})
            continue
        record = {'relativePath': posixpath.relpath(target_path, owner_path),
                  'notifyHover': d.get('m_NotifyHover', 0)}
        if ident in records and records[ident] != record:
            conflicts.append({'id': ident, 'source': str(path.relative_to(SOURCE)), 'reason': 'Conflicting button IDs'})
            continue
        records[ident] = record
        evidence.append({'button': ident, 'source': str(path.relative_to(SOURCE)),
                         'sha256': hashlib.sha256(raw).hexdigest(), 'ownerPath': owner_path,
                         'hoverEnableGameObject': target, 'hoverPath': target_path, **record})

if conflicts:
    raise RuntimeError(json.dumps(conflicts, indent=2))
header = '/** Native UIButton.m_HoverEnableNode; generated from unchanged bundled source. */\n'
(REF / 'precision-button-behavior-data.js').write_text(header + 'export const nativeButtonBehaviors=' +
    json.dumps(records, separators=(',', ':'), sort_keys=True) + ';\n')
(REF / 'precision-button-behavior-evidence.json').write_text(json.dumps({
    'schemaVersion': 1,
    'scope': 'Source-owned UIButton hover backing nodes omitted by earlier compact scene exports.',
    'method': 'Each nonzero m_HoverEnableNode is resolved through original GameObject/Transform parent pointers. Relative paths preserve clone-local ownership. No color, duration, position or size is invented.',
    'runtime': 'Pointer hover enables the referenced backing node independently of animation/color transition. Pointer leave/cancel disables it. Native entry/state/clip fields continue controlling all other layers.',
    'uniqueButtons': len(records), 'sourceRecords': evidence,
    'limits': ['This metadata restores native hover-node activation. It does not claim to reconstruct unexported native audio, controller navigation or every custom C# button callback.']
}, indent=2) + '\n')
(REF / 'precision-source-mask-data.js').write_text('/** Original Unity Mask components omitted by older scene exports. */\nexport const nativeSourceMasks=' + json.dumps(mask_records, separators=(',', ':'), sort_keys=True) + ';\n')
(REF / 'precision-source-mask-evidence.json').write_text(json.dumps({
    'schemaVersion': 1,
    'scope': 'Native UGUI stencil Mask components, distinct from RectMask2D.',
    'method': 'Mask owner RectTransform and m_ShowMaskGraphic/m_Enabled come from original bundled source. The renderer clips with the source Image alpha silhouette and its existing native nine-slice borders/PPU. Color tint alpha is not a CSS ancestor opacity; Unity stencil coverage comes from sprite coverage.',
    'uniqueMasks': len(mask_records), 'sourceRecords': mask_evidence,
    'limits': ['CSS alpha-edge antialiasing is not identical to Unity stencil rasterization.', 'Custom material alpha clipping and nonmaskable child escape need owner-specific support and are not asserted here.']
}, indent=2) + '\n')
print(f'Recovered {len(records)} native hover targets from {len(evidence)} source records.')
print(f'Recovered {len(mask_records)} native stencil masks from {len(mask_evidence)} source records.')
