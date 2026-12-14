# General loading vocabulary

The Loading studio now offers **twenty general waiting indicators**. The ten existing options remain, with ten additions chosen for different ERP waits. Letter trails and other branded loading experiments are no longer part of the current demo.

Every option is **indeterminate**: it says that work is ongoing without inventing a completion percentage, remaining time, row count, transfer speed, queue size, or successful result. Use actual task progress alongside an indicator when the application can measure it. A cancel, retry, or error affordance belongs to the real task; an animation does not decide those states.

## Choose by the task

`LOADING_WAIT_TYPES` exposes the following categories. Each registry entry has one or more `waitTypes`, a suggested `statusLabel`, a description, and a use case. One design can suit more than one task.

| Category ID | Task | Options to start with |
| --- | --- | --- |
| `brief` | Short inline activity | Quiet dots, Open circuit, Signal wave |
| `save` | Save or update a record | Write head, Quiet dots, Open circuit |
| `search` | Search, filter, or match records | Focus sweep, Record scan, Quiet dots |
| `sync` | Exchange changes or reconcile records | Sync loop, Counterflow, Signal relay, Balance |
| `transfer` | Send or receive files or data | Packet transfer, Counterflow, Page fan |
| `import` | Read, validate, or merge incoming records | Merge lanes, Record scan, Assembly, Tile exchange |
| `prepare` | Open a workspace, prepare a report, or export | Quiet rail, Page fan, Aperture, Assembly, Tile exchange, Open circuit |
| `compute` | Calculate, aggregate, or reconcile | Calculation grid, Signal wave, Balance |
| `connect` | Connect, reconnect, or wait to retry | Connection ping, Signal relay |
| `queue` | Wait for a worker or prerequisite | Queue tickets, Quiet rail |

`loadingVariantsForWait(id)` returns only the entries associated with a known category. `all`, absent, and unsupported values return the complete registry. The filter describes a suggested use, not an application requirement or a duration threshold.

## Ten additions

| ID | Option | Mechanism | Cycle | Static reduced-motion state |
| --- | --- | --- | --- | --- |
| `quiet-dots` | Quiet dots | Three small dots lift and settle in a gentle cadence. | 1.8 s, offset by 0.22 s. | Three visible dots on one baseline. |
| `write-head` | Write head | A writing caret visits three permanent record lines, disappearing before each return. | 4.6 s. | A visible caret near the middle line. |
| `focus-sweep` | Focus sweep | A narrow beam travels inside a fixed circular search lens. | 2.6 s. | A complete lens, handle, and centered beam. |
| `packet-transfer` | Packet transfer | Fixed-size packets cross an open transfer gate and fade at its boundaries. | 3.3 s, three packets offset by 1.1 s. | Three separate packets along a visible rail. |
| `merge-lanes` | Merge lanes | Three incoming routes join a shared line; their signals visit the junction separately. | 3.6 s, offset by 1.2 s. | Three routes, a junction, and separate stationary signals. |
| `sync-loop` | Sync loop | Two signals travel continuously around a stationary pair of record markers. | 3.2 s. | Two signals at different points on the route. |
| `queue-tickets` | Queue tickets | Plain tickets cross a reserved rail at a measured pace. | 4.2 s, offset by 1.4 s. | Three distinct tickets waiting above the rail. |
| `connection-ping` | Connection ping | Broadcast arcs expand toward a peer endpoint, fading before they reach it. | 3 s, offset by 1 s. | Three visible arcs and both endpoints. |
| `calculation-grid` | Calculation grid | Two scanning axes meet within a fixed matrix. | Horizontal 3.2 s, vertical 4.8 s; combined phase repeats after 9.6 s. | A centered intersection in the complete grid. |
| `long-rail` | Quiet rail | A fixed-length signal crosses a thin track, dwells, and returns. The rail never fills. | 4.8 s. | A stationary signal at the center of the track. |

The writing animation never flashes a success check or erases an apparently completed record. Queue tickets are an illustration, not a count of real jobs. The connection indicator never announces that the connection succeeded. These decisions keep the graphic compatible with an actual ERP task owner.

## Ten retained options

| ID | Option | Mechanism | Cycle |
| --- | --- | --- | --- |
| `open-circuit` | Open circuit | A moving gap with a separate inner counterweight. | Outer 2.4 s, inner 3.6 s. |
| `counterflow` | Counterflow | Two signals move on separate parallel rails. | 1.8 s. |
| `aperture` | Aperture | Four brackets open around a steady center. | 2 s. |
| `assembly` | Assembly | Three pieces meet, dwell, and separate. | 2.4 s. |
| `relay` | Signal relay | A pulse passes between five terminals. | 2.4 s, offset by 0.24 s. |
| `record-scan` | Record scan | A reading beam travels through a fixed, ruled record. | 2.7 s. |
| `tile-exchange` | Tile exchange | Three tiles move individually into a vacant position. Twelve moves return every tile to its origin. | 4.8 s. |
| `signal-wave` | Signal wave | A height pulse travels across seven narrow bars. | 2.1 s, offset by 0.14 s. |
| `page-fan` | Page fan | Layered sheets spread, dwell, and gather. Paper-colored fills hide rear rules. | 2.8 s. |
| `balance` | Balance | A beam rocks while suspended weights stay upright. | 3.2 s. |

## Provenance and scope

These are **new browser adaptations**, not recovered Endfield loading animations. The user explicitly requested creative general options. Their geometry, cycles, phase offsets, and timing curves are authored for this comparison. They use the same ink, paper, muted, and peach/pink accent roles as the adapted controls, without the Arknights originium symbol. Fine animated accent strokes in the new designs mix the accent with the current ink role (70% accent, 30% ink) so the moving signal remains visible on a light surface; forced-color mode uses `Highlight` directly. This is an authored contrast choice, not a recovered game constant. The separately reconstructed native animation remains documented in `source-loading-guide.md`.

Artwork consists of geometric SVG paths, circles, and rectangles. It does not depend on raster icons, external fonts, font contours, image decoding, or a JavaScript animation-frame loop. Most motion changes transform or opacity. Sync loop uses a continuous normalized SVG dash offset. Each design scales within the same reserved stage, card, or inline footprint, so the animation does not change surrounding layout.

## Compact optical sizing

The inline host reserves 44 × 44 CSS pixels. Each drawing has a 180-unit-wide SVG viewBox, so its horizontal scale is `44 / 180`. A stage contour of 1.4 units would therefore become only 0.34 CSS pixels at inline size, before its opacity is applied. Browser review found that the new Write head frame and rules were too faint at this scale, including on the dark surface.

The ten new designs now have **inline-only optical stroke weights**. Most main contours use 3.2–4 source units, corresponding to roughly 0.78–0.98 CSS pixels in the 44px specimen. Secondary rules use 2.5–3 units with stronger appropriate opacity. Small accent-filled packets and dots retain a lighter outline so their interiors remain open. Connection ping's expanding arcs use 2.2 units before their existing scale animation; its endpoint uses the main contour weight.

These adjustments apply to the new variants' named SVG parts under `[data-size="inline"]`. Their coordinates, animation paths, stage artwork, and card artwork are unchanged. The original ten options retain their approved weights. All strokes still scale normally with SVG; the normalized Sync loop paths do not use `vector-effect: non-scaling-stroke`, and their dash lengths and phase remain unchanged. These are documented browser optical choices, not game-source constants.

## Reuse the shared component

Include `loading-indicators.css`. A normal task can mount one indicator and dispose it when the task settles:

```js
import {mountLoadingIndicator} from './loading-indicators.js';

const taskOwner = new AbortController();
const indicator = mountLoadingIndicator(host, {
  variant: 'write-head',
  size: 'inline',
  label: 'Saving purchase order…',
  preferences: () => ({motion: 'system'}),
  signal: taskOwner.signal
});

try {
  await savePurchaseOrder();
} finally {
  taskOwner.abort();
}
```

An omitted `label` uses the variant's `statusLabel`. In that automatic mode, `setVariant()` also updates the label so the announced task does not become stale. An explicit `label`, including an empty label for decorative gallery cards, stays under the caller's control. Calling `setLabel()` switches to explicit text. Only the selected preview announces its task in the studio; gallery graphics are decorative.

The returned controller provides `setActive`, `setPaused`, `setVisible`, `setSize`, `setLabel`, `setVariant`, `refresh`, `dispose`, and a `state` getter. Changing artwork retains one DOM marker, one motion owner, and the selected pause state. Unknown and retired branded IDs passed directly to this general API resolve to Open circuit; they cannot restore removed letter or mascot artwork.

## One motion owner

`loading-motion.js` owns visibility and preference logic for every general indicator:

```js
import {mountLoadingMotion} from './loading-motion.js';

const motion = mountLoadingMotion(artworkHost, {
  preferences: () => previewSettings.get(),
  signal: ownerAbortController.signal,
  onChange(snapshot) {
    artwork.dataset.motion = snapshot.motion;
    artwork.dataset.state = snapshot.state;
    artwork.dataset.running = String(snapshot.running);
  },
  onDispose() {
    artwork.getAnimations({subtree: true}).forEach(animation => animation.cancel());
    artwork.remove();
  }
});
```

The helper returns `setActive`, `setPaused`, `setVisible`, `refresh`, `dispose`, and a `state` getter. The snapshot contains `state`, `motion`, `running`, `active`, `visible`, `paused`, `inView`, and `disposed`. State is `running`, `paused`, `reduced`, or `hidden`; disposal is separate. It creates no visual markup, accessibility labels, or animation-frame loop.

Inactive, hidden, offscreen, and background-tab indicators suspend animation. Reduced motion presents static artwork. Preference changes take effect immediately. The owner removes observers and listeners on disposal. `onDispose` runs once, including when the supplied abort signal was already aborted. Calls after disposal do not modify the host. The legacy `resolveIndicatorMotion` and `indicatorRunState` exports remain available.

## Verification

`tests/loading-indicators.test.mjs` covers preference precedence, visibility and pause transitions, reduced motion, shared ownership, abort/disposal cleanup, changing every general candidate while retaining one paused owner, retired-ID fallback, wait-type filtering, and automatic versus explicit task announcements.

These checks establish behavior and catalogue integrity. They do not establish a physical-device frame rate or native Endfield pixel equality. The main revision's browser review separately checks integrated stage, inline, and card sizes, themes, and phone containment.
