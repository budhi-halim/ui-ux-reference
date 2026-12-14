# Source loading indicator

Use `mountSourceLoading` from `source-loading.js` and include `source-loading.css`.
The renderer uses the active **LoadingPanel/Main/ProgressBar/Bg/LoadingWidget/LoadingiconV2**
owner. Its prefab references 90 original sprite frames at 24 frames per second.
The derived cycle is 3.75 seconds. The source widget is 54 × 54 native units;
each sprite keeps its complete 64 × 64 rectangle and transparent padding.

The former one-second rotation belongs to the **inactive** sibling `Bg/Loadingicon`.
It is retained in the decoded source evidence, but is no longer presented as the
active loading indicator. The native Loading & preparation specimen now uses
the active frame sequence.

## Reuse

```js
import {mountSourceLoading} from './source-loading.js';

const loading = mountSourceLoading(host, {
  visible: false,
  preferences: () => ({motion: 'normal'}) // optional; default follows demo / OS
});

async function prepareReport() {
  loading.setVisible(true);
  try {
    await actualReportWork();
  } finally {
    loading.setVisible(false);
  }
}

// When the component is replaced:
loading.dispose();
```

`preferences` may return `motion: 'normal'`, `'reduced'`, or `'system'`. Without
that callback, the renderer reads the reference's resolved `data-motion` and
then the OS media query. `referencepreferenceschange`, OS motion changes and
document visibility changes update it immediately. Reduced motion displays
original frame 0. No animation advances while explicitly paused, hidden,
offscreen, or in a background document. Pause/resume retains animation phase.

The returned controller provides:

| Member | Behavior |
| --- | --- |
| `ready` | Promise resolving to whether the recovered atlas loaded and its dimensions match. |
| `setVisible(boolean)` | Shows/hides the host and starts/stops active frame time. |
| `setPaused(boolean)` | Pauses/resumes while preserving the current source frame phase. |
| `refresh()` | Re-reads preferences and visibility after an external state change. |
| `reset()` | Returns to source frame 0. |
| `state` | Current ready, failed, paused, visible, reduced, running, frame and disposed state. |
| `dispose()` | Cancels animation frames, disconnects observers, removes listeners and visual node. |

For an existing source-tree rectangle, pass `{fill:true}`. That fills the
source-owned parent without substituting a new widget size. The adapted demo
uses its existing native-unit scale and text-size setting. The original texture
is grayscale with authored highlights and shadows; it is not reduced to a
silhouette mask. Adapted dark mode inverts its grayscale for visibility. Native
mode preserves the original pixels.

The animation has no relationship to a made-up completion percentage. In the
native scene, inspection controls set explicit 0/25/50/100 checkpoints. In the
adapted report example, progress comes from actual completed record work. This
indicator can be mounted alongside determinate progress without changing that
data.

## Assets and provenance

`source-loading-assets/cs-loading-icon-atlas.png` is the original decoded
640 × 576 texture, encoded losslessly as RGBA PNG. `source-loading-data.js`
stores the prefab pointer order and source rectangles. The full pointer list,
original bundle/CAB hashes, per-frame pixel hashes, source geometry and browser
adaptations are in `source-loading-evidence.json`.

The bundle is target 5035,
`Data/Bundles/Windows/main/a6cbf85352ea043fa448380a.ab`, inside the user's
`endfield_design_assets_upload_part01_of02.zip`. The archive and bundle were
verified against their original SHA-256 manifests before decoding. The source
animation is MonoBehaviour `4888053631088493970`, fileID 8,
`CAB-194bcd50c6fbae052ab5422270248b73`.

To regenerate the PNG, sequence data and extraction evidence, place the decoded
CAB beside its matching `.resS`, install UnityPy/Pillow in the chosen Python
environment, and run:

```sh
python scripts/recover-source-loading.py /path/to/CAB-194bcd50c6fbae052ab5422270248b73
```

The recovery script uses full `m_Rect` rectangles, **not** UnityPy's trimmed
`Sprite.image` output. This preserves source padding and prevents frame-to-frame
size/position changes. It also checks that source frame 0 is pixel-identical to
the independently recovered frame already present in the reference.

## Verification scope

`tests/source-loading.test.mjs` verifies source pointer order/active hierarchy,
atlas integrity and dimensions, frame cadence, active-time pause semantics,
live reduced motion and lifecycle cleanup. These behavioral checks do not
prove rendered pixel equality. No new browser visual QA was performed in the
restored environment because a browser surface was unavailable.
