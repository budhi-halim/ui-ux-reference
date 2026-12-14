# Shared component audit — 14 December 2026

## Corrected capsule regression

The toolbar and Stage/Inline already called the same JavaScript factory. They did not have the same CSS ownership: the toolbar applied a coarse-pointer minimum height directly to the button that also bounded the sliced artwork.

At the toolbar's compact scale of 0.8 CSS pixels per source unit, the source 44-unit track should be 35.2 CSS pixels tall. The toolbar's 44 CSS pixel touch minimum stretched that track, while the cap slices and selected surface retained their 0.8 scale. This produced the rounded-rectangle silhouette in the supplied phone screenshot. Stage/Inline did not have that override.

`sourceToggleMarkup` now places all visible layers inside a fixed `.source-toggle-art` plane. The native button supplies the hit area and centers this plane. `source-toggle.css` owns the coarse-pointer hit minimum for every caller. Increasing the button's minimum height no longer changes the source track, selected surface, label placement or cap slices. The original source geometry is in `precision-foundations-evidence.json#/toggle`; touch target size and semantic theme colors are explicit browser adaptations.

The shared stylesheet also owns the semantic colors for the preview toolbar, ERP specimens and Loading studio. Six duplicate toolbar layer/color rules and the obsolete nine-rule two-button toggle approximation were removed. No separate toolbar capsule artwork remains.

## Reuse inventory inspected

| Family | Shared owner | Callers / boundary |
| --- | --- | --- |
| Two-state source toggle | `source-toggle.js`, `source-toggle.css` | Native On/Off, preview settings, numeric currency, progress orientation and Loading studio preview size. Callers provide state, text, scale and placement. |
| CommonBtn action | `native-components.js` → `sourceActionMarkup`, `precision-foundations.css`, `source-shadow.css` | Native actions, ERP business actions, checkbox examples and adapted confirmation wrappers reuse the factory. Native source owners with different geometry retain their own modules. |
| Quantity and bounded slider | `precision-controls.js`; `capsule-geometry.js`; `adapted-source-controls.js` | Craft quantity, transfer and ERP counts/stock allocation share source controls. Money and fractional values keep their separate exact-decimal input semantics. |
| Record indicators / form checkboxes | `adapted-choice-primitives.js`, `adapted-checkboxes.js`, `precision-filter-option.js` | Form/bulk Center Bloom and record/tag Endfield checkmarks share state/lifecycle plumbing while preserving the user's deliberate use-case distinction. Native inspector fixture checkboxes remain developer controls. |
| Searchable menus | `adapted-selects.js`, `adapted-popup-boundary.js` | Native-style and previously approved ERP menu styles share selection/form ownership and popup positioning. Gear/Shop sort keeps its source-specific `precision-sort.js` owner. |
| Reserved scroll rails | `reserved-scrollbar.js` | Adapted menus, sort popup, table viewport and family sidebars use the same rail mechanism. |
| Tables and family navigation | `reference-stability.js` | Table height reservation and stable existing navigation nodes have one owner rather than per-family patches. |
| Confirmation | `precision-surfaces.js`, `adapted-source-reuse.js` | Native CommonPopUp composition is reused through a reading-size/business-action adapter. |
| Daily/task progress | `daily-progress.js` | Native daily rewards and adapted purchase/production stages share progress rendering while keeping source thresholds separate from business fixtures. |
| Temporary feedback | `adapted-feedback.js`, `../demo/notifications-core.js` | The isolated reference uses an in-memory queue and native toast curves; it does not write to the ERP notification tray. |

This is a review of ownership, reuse and the reported geometry failure. It is not a claim that every source screen, shader, scene or possible browser state is pixel-identical. Previously approved ERP alternatives remain explicit alternatives rather than being silently merged into unrelated source families.

## Integration rules

- Use the existing factory/controller for the relevant owner. Do not copy its internal markup into a new specimen.
- For a two-state toggle, callers may set `--native-unit`, margins and outer layout. They must not set an internal capsule height or a replacement radius.
- Treat `.source-toggle-art` as private artwork. It remains 44 source units high even when the button grows for touch interaction.
- Keep geometry, state behavior and source-owned timing together. Theme roles and fixture values are separate inputs.
- Pass the owner AbortSignal or call `dispose()` when replacing a specimen. A cancelled owner must not retain listeners, pending frames or observers.
- Keep distinct source owners distinct. A quantity endpoint, CommonBtn action, CommonToggle and Gear sort selector are not interchangeable simply because each contains a rounded shape.

## Verification

The focused source toggle and checkbox suite passes 14 tests. It exercises whole-button activation, keyboard selection, disabled/disposed controls, owner cancellation before a pending frame, safe measured label travel, context gating and preference preservation. The artwork-height correction requires actual browser inspection; a test that merely repeats CSS text would not establish the result.

Browser checks for integration: at 0.8px/source-unit on a coarse pointer the artwork/track should be 35.2px, the selected surface 41.6px and the button hit box at least 44px. Compare both states with Stage/Inline, then check native toggles, currency, orientation, light/dark and reduced motion. The selected source surface intentionally overhangs the 44-unit root according to its original 52-unit height.

The loading studio now has an explicit shadow-free preview context. Dormant native-shadow markup inside enhanced configuration selects must not expose a misleading shadow switch when returning from an ERP specimen.
