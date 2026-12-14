# Native owners reused in adapted workflows

This note covers `adapted-source-reuse.js`, `adapted-source-reuse.css`, and the optional responsive path in `precision-surfaces.js`. The shared source records and native specimen data remain unchanged. These business examples do not write to the ERP store.

## Confirmation: CommonPopUp

`openAdaptedConfirmation(owner, options)` calls the existing `openPrecisionConfirmation` with the explicit `responsive:true` option. It uses CommonPopUp's full-width band, recovered background hierarchy and sprites, source action capsules, and independent entry/exit tracks. Its source evidence remains `precision-surfaces-evidence.json` and `precision-confirmation-data.js`.

The responsive option is a browser adaptation. A complete 2400-unit game canvas shrunk to a phone would make its text and buttons too small for an ERP confirmation. The adaptation therefore separates two scales:

| Layer | Scaling and behavior |
| --- | --- |
| Background artwork | The actual content width divided by the source width of 2400. Every descendant offset, size and rendered nine-slice border uses this same art unit. Original border-image slice coordinates remain original image pixels. |
| Background center | The sliced plane's center grows with the measured HTML copy height. Source padding and decoration anchors remain relative to that plane. This flexible height is a browser adaptation. |
| Copy and actions | The existing adapted reading scale, bounded between 0.45 and 1 CSS px per source unit before text-size scaling. The question/subtitle have explicit minimum readable sizes of 18/15 CSS px, also respecting the text-size preference. These are browser choices, not game constants. |
| Action placement | Source 401 × 99 action owners and the 27-unit gap use the reading unit. Both buttons retain equal width. A narrow viewport wraps the pair rather than compressing the capsule ends. The source 120-unit action row and −60-unit overlap are retained before any wrapped extra row. |
| Action background backings | The original 400 × 94 backing sprites remain in the background hierarchy. Their positions follow the actual button centers, including a wrapped layout. Their dimensions and border widths use the action unit. They retain the background's entry channel rather than becoming children of the delayed action plane. |

The background's source width reveal remains 480 → 2828 units, expressed relative to the 2400-unit content width in the responsive branch. No `!important` width rule defeats that animation. The action plane's 10-unit entry translation uses the reading unit. Its source delay and easing remain separate from the background and text tracks. Owner animations default to `fill:'both'`, so delayed tracks preserve their initial hidden state before admission.

The original nonresponsive native path still uses `fitNativeCanvas` and original pixel geometry. The responsive path does not create a redundant fitted native-canvas wrapper around its readable HTML layout. It uses a vertically scrollable native `<dialog>` when the copy, text size, or phone height require additional space.

Peach/pink variables are applied directly to the dialog because a modal appended to `body` cannot inherit a specimen's local adapted styles. Only the source emphasis-yellow decoration changes to the brand accent; the other semantic decoration colors are preserved. Dark mode changes the plane surface and copy roles, without dimming the complete hierarchy and changing the semantic color strips. Reduced transparency makes the mask opaque; texture-off hides the decorative groups. Existing capsule outline artwork supplies keyboard focus emphasis without adding another geometric border.

Every opened dialog has a child lifecycle. Closing, canceling, confirming, or disposing its parent cancels timers/animations, removes events, disconnects its layout observer, and returns focus to the still-connected triggering element. Business mutation occurs only through the supplied `onConfirm` callback. Escape/cancel do not call it.

```js
const sourceOwner = createAdaptedSourceOwner({ status: updateStatus });
const confirmation = openAdaptedConfirmation(sourceOwner.ctx, {
  title: 'Archive this order?',
  description: 'The document and its history remain available.',
  confirm: 'Archive order',
  onConfirm: archiveCurrentFixture,
});
// Programmatic dismissal if needed:
confirmation.close();
// Dispose the owner when changing the adapted family:
sourceOwner.dispose();
```

## Current workflow milestone component

Approval and production now use `mountDailyProgress` from `daily-progress.js`, based on the recovered **AdventureDailyPanel** daily-task component. Read `daily-progress-evidence.json` for owning geometry/state/animation evidence. `completed` is a count, `ready` is the current available node index, and `inspected` is a separate node index. The caller advances the workflow with `setState`; a node click only inspects it in adapted mode. The current reference includes horizontal and vertical layouts.

The following AdventureRewardPanel ruler remains a reusable historical alternative and the native authority-level reference. It is **not** the current purchase-approval or production implementation.

## Earlier workflow alternative: AdventureRewardPanel LevelCell

`mountAdaptedStageRuler` reuses the exact `LevelCell` source subtree and `adv_reward_level_view_effect` clip. `adapted-level-source.js` is the small generated subset; its data comes from the existing authority scene/clip and navigation revision records. The component does not need to load the complete authority scene to show a workflow list.

The source artwork retains its 196-unit width, 54-unit typography, 50 → 125-unit inspection window, source received/not-reached states, and 2.5× inspected effect. Each animation channel is sampled through `sourceCurveValue`. The pager uses the same `sin(progress × π / 2)` snap progression and recovered duration as the native authority controller, including when an inspection is interrupted and redirected.

The separate business label column, minimum pointer target, fixed reading scale, and completed/current/upcoming mapping are deliberate ERP adaptations. A row may be taller than its 50-unit art window to accommodate the minimum target or wrapped label. The complete HTML list is therefore not described as having native ruler spacing.

The business list transitions its previous and newly inspected rows. It does not recreate the authority screen's full scrolling document pool, continuous intermediate-level traversal, or inertia. Those behaviors remain available in the separate native authority specimen.

Current and inspected positions are independent. Inspecting a future or completed stage does not advance the current workflow. Arrow keys, Home, and End change the inspection and move focus; native buttons remain the only interactive elements, while the source tree is decorative. The number and shadow labels are set on the source text owners, not replaced by an unrelated diamond marker.

```js
const ruler = mountAdaptedStageRuler(host, {
  stages: ['Draft', 'Reviewed', 'Approved', 'Received'],
  current: 1,
  inspected: 2,
  onInspect: index => showStageDetails(index),
});
ruler.set({ inspected: 3 }); // current remains 1
ruler.set({ current: 2 });   // inspection remains 3
ruler.dispose();
```

The list of stages must contain meaningful string labels. An empty list has an explicit “No workflow stages” state and exposes `null` current/inspected values. Numeric indices are truncated and clamped; nonfinite or invalid updates preserve the previous valid index. Calling `set` after disposal is harmless. Disposal cancels the pending animation frame and releases all source-tree observers and events.

## Verification and remaining checks

`tests/adapted-source-reuse.test.mjs` verifies the delayed-frame fill contract, cleanup of completed filled animations/events/timers, index bounds and invalid-input recovery, and monotonic source pager endpoints/easing. JavaScript syntax checks cover the shared and adapted modules. These are behavioral/source checks.

No browser rendering session was available for this revision. Responsive confirmation composition, exact font rasterization, physical pointer/keyboard operation, and visual equivalence still require browser comparison against the source and recording. The responsive layout is intentionally identified as an adaptation, while the unchanged native branch remains separately inspectable.
