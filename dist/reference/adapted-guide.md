# ERP-adapted reference and preview combinations

The Native Endfield tab owns recovered game geometry, font roles, source-node hierarchy and animation bindings. The separate ERP adapted tab contains 30 isolated, functioning business/browser specimens. Adapted components retain the recovered primitive geometry, artwork and state tracks wherever a source control is reused. Their responsive hosts, wrapped labels, theme roles, peach/pink emphasis and ERP semantics are documented adaptations. Authored values are not represented as native source constants.

Read `adapted-integration-evidence.md` for the current source/adaptation map and `checkbox-comparison-guide.md` for the two checkbox candidates.

## Entry points

- `dist/reference/adapted-families.js`: ordered family registry, native analog and covered states.
- `dist/reference/adapted-components.js`: `mountAdaptedSpecimen(host, id, {preferences, onStatus})` returns a cleanup function. It cancels listeners/timers/animations and closes dialogs. It imports no ERP store and makes no business network request.
- `dist/reference/adapted-components.css`: scoped styles and theme roles. Mount on an `.adapted-stage` element.
- `dist/reference/adapted-source-controls.js`, `adapted-choice-primitives.js` and `adapted-feedback.js`: reusable adapters for recovered controls, choice tracks and temporary feedback. Source/adaptation boundaries for choices are recorded in `adapted-choice-primitives-evidence.json`.
- `dist/reference/preview-settings.js`: preference schema, normalization, pure capability resolver, URL serialization and live preview UI.
- `dist/demo/hdr-renderer.js`: shared native WebGPU output layer. HTML remains functional independently.

## Shared native artwork

Adapted action controls reuse the recovered CommonBtn layer markup through `sourceActionMarkup` in `native-components.js`, including its nine-slice, contour, suffix and hover/press behavior. Responsive scale, text fit and peach/pink emphasis remain explicit adaptations. The Rp/$ marks retain the measured Wuling DomainBGMoneyIcon bill frame and two inset squares; only the inner currency glyph is authored for ERP use. See `vector-assets/primitives/wuling-bill-evidence.json`.

Whole pack counts use the recovered Gear NumberSelector with exact unbounded BigInt entry unless actual stock availability supplies a bound; percentage entry is a direct exact-decimal input. The ShopDetail slider is used for bounded whole-pack stock allocation, where the range is the actual available quantity. `adapted-source-controls.js` retains the native state, hold and keyboard behavior. Measured material quantities and monetary prices remain direct-entry adaptations because their domain and ranges differ.

Ordinary form choices and bulk selection default to the approved sharp Center Bloom #206. Selectable record/tag rows keep the CommonFilter Endfield checkmark. The checkbox examples offer both designs; the dedicated comparison shares selection state across both. Rounded Cushion is reserved for the separate alternative UI. Exclusive-choice option cards retain CommonFilter TagCell artwork and on/off tracks through `precision-filter-option.js` and `adapted-choice-primitives.js`. Theme roles, wrapped labels, radio keyboard behavior and the table's mixed state are documented adaptations. The mixed marker uses the recovered minus sprite at its original aspect ratio. See `adapted-choice-primitives-evidence.json`.

## Independent preview settings

Appearance is system/light/dark. Motion is system/normal/reduced; explicit normal wins over an OS reduce preference for controlled comparison. Dynamic range is auto/HDR-requested/SDR. Gamut is auto/Display-P3-requested/sRGB. HDR never bypasses browser/OS capabilities. Gamut is detected independently of HDR. The renderer may be automatic or HTML/CSS. Contrast, transparency, density, text scale, texture, glow, focus visibility, number format, currency and peach/pink emphasis are separate choices.

The whole-control Theme and Motion switches sit directly above the specimen. Checkbox comparison appears only where relevant, dropdown comparison appears beside affected menus, and shadow on/off is independent of theme. Menus offer automatic/down/up placement. HDR/SDR appears only beside the display experiment; ordinary controls retain their authored CSS colors. Additional settings are under More. The requested setting and effective output are both shown. The browser's HDR/P3 media-query reports do not measure physical brightness. A status distinguishes visible submitted HDR surfaces from merely available output. A configured extended-range canvas is accepted only when the browser's returned configuration confirms its format, gamut and tone mapping. When unavailable, the existing smooth SDR luminance shoulder and chroma compression apply; if WebGPU itself is unavailable, ordinary HTML/CSS remains active. Forced-color mode retains the operating system palette.

Copy combination link includes the active appearance preferences and currently selected route. Export settings includes requested values, resolved values and graphics status. Ordinary specimens cycle four explicit light/dark × normal/reduced combinations; the display experiment also includes HDR/SDR requests for eight combinations. Other independent choices remain unchanged. Current appearance preferences use the reference-only `endfield.reference.preferences.v4` key; business fixture changes stay in memory. Native highlight comparison keeps its existing independent key. Dropdown search modes and thresholds are configured in code/markup, not preview settings; old search and scrollbar-endpoint comparison preferences are ignored.

Theme and contrast affect the library chrome and adapted specimens; density and text scaling apply to the adapted component stage. Native game specimens deliberately preserve their recovered palette and canvas geometry; motion preferences apply to both. The separate native yellow/peach comparison remains available.

## Business semantics

Monetary fields use a BigInt coefficient and an explicit decimal scale. Group separators appear during entry; either decimal key inserts the locale's decimal separator without confusing generated grouping with input. Fractions are valid for both IDR and USD. There is no artificial whole-number-digit or fractional-precision input cap. Prices have no stepper. Both currencies have a nearby Rp/$ toggle and retain independent drafts and saved values. Conversion shows its illustrative rate and makes reverse-division precision and rounding policy explicit. See `adapted-money-guide.md` and its behavioral tests.

Measured material quantities and whole pack counts are different controls; a planning target does not limit completed output. Form errors stay local. Routine saves are temporary feedback. Approval-required business events persist in the fixture tray, with separate read and resolved states. Inspecting a workflow stage does not advance its current state. Transfer confirmation preserves total stock. Review is invalidated when a document changes. Browser dialogs provide Escape and focus containment; connected input focus stays inside the component.

`adapted-feedback.js` reuses the existing notification queue and recovered common-toast entrance/exit curves and artwork, with an independent in-memory center. The source curve subset is supplied by `adapted-feedback-data.js`; pausing while hidden or being read is an explicit browser adaptation. Routine saved feedback and validation errors never create retained business tasks.

Locale and currency changes repaint existing fixture models. They do not remount the specimen or discard unrelated edits. Monetary and line-item examples retain a separate amount draft for each currency; choosing another currency does not silently convert a price. Returning to the earlier currency restores its amount. Names, quantities, selections and workflow state remain intact.

Fixtures cover checkbox comparison, price, measured quantity, whole count, percentage, stock allocation, exchange, text/notes, dates, shifts, record selection, multi-select, draft filters, sorting, global search, data tables, pagination, line items, document revision, validation, confirmation/undo, notification retention, stage inspection, stock transfer, multi-day production, BOM, attachments, progress/cancel, permissions, recovery states and display output. Closely related behaviors are grouped into 30 families, not counted as 30 claims of native Endfield components.

## New reusable surfaces

`mountDailyProgress` in `daily-progress.js` supplies the daily-task milestone states, independent inspection ring and source ripple curves. The native specimen is vertical and bottom-to-top. Approval and production use the documented horizontal/vertical ERP adaptation; the business caller alone advances or completes a stage.

The separate **Loading studio** tab provides twenty general waiting indicators organized by task type. The letter-trail and mascot collection was removed at the user's request; its earlier studies remain historical source material. `mountLoadingIndicator` in `loading-indicators.js` supplies the shared renderer, and `loading-motion.js` owns pause, visibility, reduced-motion and disposal behavior. `loading-studio.js` provides the comparison gallery. These general designs are explicit ERP/browser adaptations, not claimed Endfield source geometry. Native Endfield retains its original loader for reference; adapted report preparation uses a general open-ring spinner.

Text constraints reuse the approved customer-reference limit of 60 and internal-note limit of 500. Counters use the native input's UTF-16 length to match HTML maxlength behavior. A real backend should publish its actual field schema to this same UI. These text storage limits do not restrict monetary precision.

`reserved-scrollbar.js` owns the shared rail policy. Tables use a flush full-height line in their reserved rail when content fits. A dropdown with one visible section and no overflow has no scrollbar and reserves no gutter; rows and their highlight extend to the right edge. Separate visible selected-options and available-options sections retain a flush line in each fitting section. Every overflowing section uses the approved padded moving thumb. The outer dropdown width stays stable through full-option measurement as its inner rail appears or disappears. These rules apply to both dropdown appearances; compact menus with one combined scroll owner follow the one-section rule. Tables derive a stable five-row viewport from actual rendered row measurements. Family navigation retains its list nodes and changes only the active state, preserving the user's scroll and focus. Selected quantity text is clipped to the source capsule's actual visible diameter, independently of font ascent/descent.

## Verification boundaries

Automated combination tests cover 5,184 combinations of the core preference axes and browser capabilities, plus exact large-money handling, locale validation, overnight shifts and pagination boundaries. Browser inspection is still required for visual layout and interaction. Physical HDR brightness and monitor migration cannot be measured by an SDR cloud browser; the runtime listens to capability changes and reconfigures without reload, and reports its actual fallback.

The 14 December revision has browser observations of the shared switches, sidebar boundary, dropdowns, selection paint, tables, progress and loading gallery, plus source/behavior/dependency verification. The office monitor and Legion HDR output were not available to this browser; no physical luminance or cross-monitor result is claimed. See revision-notes-2026-12-14.md for the recorded scope.

The approved ERP gallery is the curated `erp-icons.json` collection of finished, smooth SVG reconstructions, source-controlled runtime states and explicit ERP adaptations. The wider recovered asset inventory remains separate historical/source data; unfinished raster traces, unavailable assets and franchise-specific artwork without an ERP use are not approved gallery icons. A reconstruction is never described as an original authoring SVG. Font rasterization and unsupported game shader/camera data retain their stated limitations.
