# Route motion fidelity — 10 December 2026

## Source proof

The recovered `EquipTechPanel` root wrapper, object
`-4171517942211460489`, binds its initial pose to `equiptech_in_part_0`
and its `_animationInEasing` to **`equiptech_in_part_1`**. The latter is
target 16404, object `-1022904433551408744`, in CAB
`37c74a265bdcefe67786392c5533fe8c`. The similarly named `equiptech_in`
asset is not the root binding used here.

The supplied source archive contains the evidence in:

- `analysis_part1/prefabs/motion_bindings.json` and `equiptechpanel.json`:
  actual wrapper references, node paths and geometry.
- `checkpoint/unity_decode/animations/focus_curves.json`: authored positions,
  opacity, times, tangent slopes and weights.
- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipTech/EquipTechCtrl.lua`:
  targeted `PlayOutAnimation`/`PlayInAnimation` calls on content wrappers.

Original Part 1 footage was also inspected around **00:55.3**, entering Gear
Assembly, and **01:10.5**, entering the Artificing material selection. The
regions and central object resolve independently. Gear entry includes a brief
background-only scene; exact timings below come from authored tracks, not a
claim of subframe measurement from the recording.

## Authored tracks

| Source region | Start relative to final anchor | Position duration | Alpha duration |
| --- | --- | --- | --- |
| Root top bar | 80 units above | 416.667 ms | 416.667 ms |
| Root left produce list | 200 units left | 416.667 ms | 416.667 ms |
| Root right produce details | 226 units right | 416.667 ms | 416.667 ms |
| Root center content | Stationary parent | — | 83.333 ms |
| Root top context | Stationary parent | — | 166.667 ms |
| Local left content | 80 units left | 416.667 ms | 333.333 ms |
| Local right content | 35 units right | 416.667 ms | 416.667 ms |
| Local top content | 40 units right | 416.667 ms | 416.667 ms |

Local clips are `equiptech_content_left_in`,
`equiptech_content_right_in`, and `equiptech_top_in`, traced to their
actual EquipTechPanel wrappers. The root clip runs to 1.0 second because
decoration and held endpoints continue; readable-plane travel finishes at
25/60 second.

Position keys have zero endpoint slopes, outgoing weight 1/3 and final
incoming weight 1: `cubic-bezier(1/3, 0, 0, 1)`. Alpha keys have zero slopes
and 1/3 weights at both ends: `cubic-bezier(1/3, 0, 2/3, 1)`. They are
separate CSS animations. The source's few diagonal tracks belong to small
center decorations beneath a rotated node, not readable content planes.

## ERP mapping and corrections

`experience-motion.js` and `experience-motion.css` map production's output
instrument to stationary center alpha and its batch details to right entry.
Order document/inspector and recipe index/details map to the left/right
tracks. Page headings use top entry; local workspace changes use local top
content entry. Supporting ERP regions without a moving counterpart fade at
fixed coordinates.

Removed behavior includes the old cross-axis offsets (−3 px X during
vertical entry, +3 px Y during horizontal entry), navigation-order-based
page direction, arbitrary role stagger, and chart-heading entrances during
scrolling. `direction.translation()` also ignores the former third,
cross-axis argument from local-update callers.

Offsets scale by current view width / 1920. The working content span is
inferred from the source right panel's edge, `1672.5 + 495 / 2 = 1920`.
This responsive mapping is an explicit ERP adaptation, not a verified
universal Unity-unit-to-browser-pixel conversion. Central artwork and every
native page-specific decoration are outside this route correction.

## Lifecycle and validation

Only nonnested content landmarks animate. The view and persistent navigation
stay fixed; dialogs and notification overlays are excluded. Starting a route
clears legacy `is-entering`/`erp-initial-entry` classes. Focus or pointer
interaction settles entry immediately. OS and in-app reduced motion use a
short stationary fade. The existing router's initial startup is nonanimated.

JavaScript syntax and Git whitespace checks passed. Browser review must
verify Continue production at mobile and desktop widths, absence of mixed
X/Y translation on one content plane, early interaction, and reduced-motion
settling. Results, persistence and business actions retain their own owners.
