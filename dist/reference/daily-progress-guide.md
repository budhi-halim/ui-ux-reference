# Daily-task progress and its ERP adaptation

This component is derived from **AdventureDailyPanel**, the daily-task points rail requested in the review. It does not reuse AdventureRewardPanel's authority-level ruler.

## Reuse

Load `daily-progress.css` and import `mountDailyProgress` from `daily-progress.js`:

```js
const progress = mountDailyProgress(host, {
  stages: [
    {id: 'draft', label: 'Draft', detail: 'Purchase request'},
    {id: 'budget', label: 'Budget check', detail: 'Finance'},
    {id: 'approval', label: 'Approval', detail: 'Purchasing'},
    {id: 'released', label: 'Released', detail: 'Supplier order'},
  ],
  completed: 1,  // A count: the first stage is complete.
  ready: 1,      // An index: the second stage is current/available.
  inspected: 1, // Separate from completion and availability.
  orientation: 'horizontal', // Or 'vertical'.
  preferences: () => preview.snapshot(),
  onInspect(index, stage) { showStageDetail(stage); },
});

// A workflow action, not inspection, commits advancement.
progress.setState({completed: 2, ready: 2, inspected: 2});
progress.dispose();
```

`setState` updates the existing nodes; it does not rebuild the component or steal focus. `inspect(index)` changes only inspection. Clicking an already inspected node closes inspection (`-1`). `refresh()` rereads display/motion preferences. `dispose()` cancels the ripple animations, removes event listeners and disconnects observers.

Explicit numeric milestone values are supported with `stages[].value` and `value`. Values must be positive and strictly increasing. The ERP rail maps them piecewise through the visible milestone centers. A discrete four-stage workflow therefore reaches stages 0, 1, 2, 3 at 0, ⅓, ⅔, 1 of the rail. It does not incorrectly use `(index + 1) / count`, which would paint past intermediate nodes.

The standalone native specimen is `renderDailyProgressSpecimen(ctx)`. It displays the original vertical component, original source sprites, the three source states, inspection, a points control and collect-all behavior. Its 20–100 thresholds are explicitly labelled test data. `dailyActivationRewardTable` was not included in the supplied collection, so those numbers are not represented as original game reward thresholds.

## Evidence and geometry

The recovered source owner is:

`AdventureDailyPanel/Main/VerLayout/HroLayout/Content/ContentNode/Content/ProgressNode`

| Detail | Source value |
| --- | --- |
| Source bundle | Target 7165; `596a31a9bdb4a4fc87722a45.ab` |
| Milestone cell | 312 × 118 native units |
| No-Battle-Pass cell spacing | 1 native unit |
| Hit target | 82 × 82 |
| Base ring / inner ring / box icon | 100 / 80 / 102 square units |
| Completed icon / ripple ring | 104 / 137 square units |
| Track / accent halo width | 14 / 32 |
| Threshold text | 40 units, weight 400, `#333333`, source font ID −430371804 |
| Current-fill change | `DOFillAmount(percent, 0.3)` |
| Native order | `m_ReverseArrangement=1`; thresholds ascend bottom to top |
| Inspection layer | `lightCircle` binds `DecoCircle02` independently |
| Legacy ripple clip | `adventuredailytopnode_loop`, authored at 60 fps |

The native rail keeps the original No-Battle-Pass layout. Its available height is 794 − 33 top padding − 132 title allocation = 629 native units. Content retains its 630-unit rectangle. The bar's stretch rectangle has `sizeDelta.y = -90.80149841308594` and `anchoredPosition.y = -24.40081787109375`, producing top and bottom insets of about 69.801567 and 20.999931 units. The source's `current / maximum` fill belongs to that bar geometry; it is deliberately separate from the ERP node-center projection.

The ripple's scalar/scale key times and weighted tangents are converted to WAAPI curves. The legacy clip's last authored activity key is at 1.383333325 seconds; its unrelated muscle-clip stop field says 1.0. The web loop uses the actual last authored legacy key. It keeps the delayed second ring and the original opacity peaks, rather than substituting a generic pulsing animation.

The controller explicitly selects:

- `Rewarded` when rewarded activation reaches a milestone;
- `LightUp` when current activation reaches it but it is unclaimed;
- `Normal` otherwise.

Clicking an available native milestone calls the game's collect-all action. Future or already collected milestones can be inspected without changing points. The native browser specimen reproduces these distinctions. The ERP component keeps inspection separate from advancement and leaves real approval actions to its owning workflow.

## What is adapted

Native mode retains source sprite pixels and tints. Sprites are recovered using the full original `m_Rect`, including transparent padding; the 102-unit box is not shrunk to UnityPy's trimmed 92-pixel image. The source archive's hashes, Lua plaintext catalog MD5, sprite pointers, sprite pixel hashes and layout assertions are recorded in `daily-progress-evidence.json`.

ERP mode uses the existing peach/pink accent and light/dark tokens. Its circle and check geometry is smooth SVG. The base radius 40 / stroke 4 and inner radius 33 / stroke 10 are geometric reconstructions of the source ring artwork; the completion glyph is a measured reconstruction of the white ring/check in `icon_adventure_correct_halo`. Its concentric circular boundaries and straight 45-degree check arms are shared through `vector-assets/primitives/daily-completion.svg`. The gray backing disc is the business adaptation; the native specimen retains the original yellow halo. Stage labels and details replace reward-box artwork and numeric thresholds. Horizontal orientation reorients the rail and keeps its labels upright.

The source controller specifies the fill duration but not a local easing. The web fill uses linear interpolation over the evidenced 300 ms. No claim is made about the unrecovered game-wide DOTween default. Reduced motion applies the current fill immediately and suppresses ripple motion. Hidden/offscreen/background loops pause. Keyboard focus uses the node's existing ring, avoiding a rectangular outline over the connected rail.

## Audit files and verification

`scripts/recover-daily-progress.py` creates the data, original sprite extracts and provenance. The portable source index includes the full decoded daily prefab, controller, externals, hierarchy, animation clips and source-range provenance under `evidence/source/daily_progress/`. Unity non-finite animation tangents are represented by strings such as `"Infinity"`, keeping the evidence valid JSON without losing their meaning.

`tests/daily-progress.test.mjs` verifies original asset dimensions and hashes, source owner geometry, state independence, correct stage-to-fill alignment, native curve conversion, collect-all behavior, reduced motion, background pausing and disposal. Browser visual review is separate from these source and behavior checks.

## Revision 10 completion glyph

The former approximate arc used endpoints inconsistent with its stated radius, and its check proportions differed from the original. `scripts/vectors/reconstruct-daily-completion.py` now regenerates one geometric SVG for both approval and production. `daily-completion-evidence.json` records the source hash, measured parameters and original-size coverage comparison. The fit isolates the white glyph using the premultiplied blue channel of the yellow-halo source image. It is a measured reconstruction, not the source author’s original vector file; no anti-alias pixel steps become path vertices.
