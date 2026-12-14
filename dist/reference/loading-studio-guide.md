# General loading studio

The studio now presents **twenty general waiting indicators**. The letter-based collection, its controls, font payloads and renderer have been removed from the current demo and portable kit at the user's request. Old branded loader links resolve to Open circuit. Their implementation remains in revision 8 source history.

The studio is an independent comparison tab in the ERP reference. These general designs are creative browser adaptations using the ERP's typography, colors and geometric vocabulary. They are separate from the recovered native loading sequence documented in `source-loading-guide.md`.

## Find an appropriate wait

The **Wait type** filter groups candidates by their intended task. Some indicators suit more than one task, so they can appear in several filtered views:

- Brief actions and quiet background work.
- Saving a record or committing changes.
- Searching, checking or validating records.
- Synchronizing and reconciling data.
- Uploading, downloading or exchanging data.
- Importing and merging records.
- Preparing a workspace, document or report.
- Computing totals or processing a batch.
- Connecting or retrying a connection.
- Queued work and longer waits.

The registry is the single owner of these associations and the example status labels. The filter, gallery and main preview all read it. Changing the filter retains the selected candidate when it still belongs to the result; otherwise it selects the first suitable candidate. Filtered-out cards are hidden and their motion is suspended.

[General loading options](general-loading-options.md) lists every design, its recommended use, motion and reduced-motion state.

## Compare and reuse

The selected preview has **Stage / Inline**, **Pause motion**, **Replay**, and **Copy usage** controls. The nearby shared toolbar provides appearance and normal/reduced motion controls. All capsule switches use the existing `sourceToggleMarkup` / `mountSourceToggle` implementation; the touch hit area remains independent of the source artwork's geometry.

Only the selected preview announces its waiting label. The cards are decorative, avoiding multiple simultaneous live announcements. The selected label describes the task, such as saving or searching, without claiming a percentage or completed result.

Selecting a gallery card brings the main preview into view. The scroll offset is measured from the current sticky toolbar height so a wrapped phone toolbar does not cover the preview. Reduced motion makes that navigation immediate. Filters use the shared dropdown owner, including its popup positioning and scrollbar rules.

### Indicator integration

Load `loading-indicators.css` and mount the shared component:

```js
import {mountLoadingIndicator} from './loading-indicators.js';

const taskOwner = new AbortController();
const indicator = mountLoadingIndicator(host, {
  variant: 'record-scan',
  size: 'inline',
  label: 'Searching records…',
  preferences: () => ({motion: 'system'}),
  signal: taskOwner.signal
});

// The real task owns completion, cancellation and error handling.
try {
  const result = await findRecords({signal: taskOwner.signal});
  showRecords(result);
} finally {
  indicator.dispose();
}
```

The controller exposes `setActive`, `setPaused`, `setVisible`, `setSize`, `setLabel`, `setVariant`, `refresh`, `dispose`, and `state`. Sizes are `stage`, `inline`, and `card`. The preferences option accepts an object or a function; using the application's preference owner keeps every caller consistent.

`LOADING_VARIANTS` is the artwork/use registry. `LOADING_WAIT_TYPES` defines the filter's task categories. `loadingVariantsForWait(id)` returns the associated candidates without duplicating the registry. A card, a modal, and a toolbar call the same renderer.

### Studio integration

Load `loading-studio.css`, the reference typography/theme roles, and the existing source-toggle and shared-select styles:

```js
import {mountLoadingStudio} from './loading-studio.js';

const studio = mountLoadingStudio(host, {
  preferences: () => previewSettings.get(),
  initial: 'open-circuit',
  onSelect: id => { lastSelectedVariant = id; }
});

studio.setActive(true);
studio.refresh();
// The parent owns tab/view lifecycle.
studio.dispose();
```

The studio exposes `setActive`, `refresh`, `dispose`, and `selected`. It does not mutate ERP data or save transactions. The parent can retain a selected ID in the reference route.

## Waiting is different from measured progress

The indicators are indeterminate: their loops show activity and never assert that a job is 50% complete, that records have been saved, or that a connection succeeded. For real work with a known total, show the real processed amount/progress alongside the indicator. Completion must come from the actual task, not from reaching the end of an animation loop.

For long or queued work, also expose the task name, its actual status, and cancellation where the operation supports it. The gallery's example labels are not a substitute for that task state.

## Shared motion and cleanup

`loading-motion.js` owns preference resolution, explicit pause, intersection visibility, hidden-page suspension, active-view state, and disposal. CSS animations provide the visuals; no indicator runs a JavaScript animation-frame loop. Changing artwork retains one motion owner. Disposing or aborting disconnects listeners and observers and removes owned artwork.

Reduced motion presents a steady, recognizable waiting signal and its text label. Pause and Replay are disabled in that state. Light and dark versions use the shared ink, muted, paper and accent roles. The artwork is CSS/SVG and does not claim HDR canvas output.

The dimensions, cycle durations and easing of these creative indicators are authored browser choices, not recovered Endfield constants. Source-derived controls around the preview retain their separate source evidence.

## Verification boundary

Automated tests exercise the shared lifecycle, preference precedence, interruption, hidden/offscreen states, cleanup, wait-type filtering and registry semantics. Browser checks inspect the actual artwork, shared controls, responsive containment and selection/filter behavior. They do not certify physical-phone frame rate or equality with the native game loading animation.
