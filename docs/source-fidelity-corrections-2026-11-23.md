# Source fidelity and regression corrections — 23 November 2026

This record supersedes the earlier pass's claims about current navigation, material visibility, and motion. The earlier [implementation note](endfield-ui-implementation-2026-11-23.md) remains a historical record. This is an independently authored ERP demonstration, not an exact reproduction of the game client.

## What regressed, and why

The audit compared the revised implementation at `096299a38a302ba2443da1b4f36d915d606965dd` with the approved reference from `237869221acfe45a71622fda7a241a0cc749d0af`. These are code differences, not an inference from screenshots.

| Area | Measured regression | Revised correction and rationale |
| --- | --- | --- |
| Canvas texture | Contour opacity fell from `.15` light / `.20` dark to `.035`. The previous 7px dot texture at `.10` opacity became a 30px stripe repeat at `.018`. | Restore contour visibility at `.15` / `.20`; give grid, contour, and selected-row hatching distinct roles. These opacity choices restore the approved visual weight; they are not measured game tokens. |
| Layering | Glass gradient alpha increased from about 61% / 51% to 86% / 82% in light mode, and 64% / 58% to 85% / 81% in dark mode. More opaque surfaces and blur further obscured the weakened background. | Restore the earlier alpha ranges and reduce the blur that erases linework. Maintain readable pale work surfaces and contrasting dark inspectors. Neutral anchors are source-informed; the combined ERP material is authored. |
| Route entry | A landmark containing any input, select, or textarea received `animation:none`, suppressing most ERP work planes. Remaining entrances were reduced from approximately 18px / 420ms to 5–10px / 260–320ms. | Keep semantic heading/context/summary/work/inspector groups. Form planes receive a stationary 380ms opacity entrance once per route; read-only planes regain bounded directional travel and stagger. Typing and filtering do not replay route entry. Interaction settles the entrance immediately. |
| Primary hover | Generic `.suite-button:hover` used the `background` shorthand, clearing the primary button's contour image. The primary rule restored only its color. | Change the hover fill through `background-color`, preserving the image. Keep the double contour and action medallion on primary controls; secondary controls remain simpler. |
| Routine save | A layered receipt, 16px arrival, and highlight became a nearly solid fill, 6px arrival, and a short bottom rule. | Restore a smoke gradient, readable arrival, and one highlight pass at the existing top-center position. A receipt inside a dialog fades in place. Persistence still precedes feedback. |
| Completed workflow | Broad reveal/lock/tile staging became small fades. A background-color pulse sat beneath a 94–96% opaque gradient and was largely hidden. | Rebuild the observed order: identity/rule → broad translucent plane and circle/cross geometry → metric tiles → acknowledgment. Animate decorative layers independently; live actions are available immediately. |
| Navigation | Click-persisted expansion, workspace reflow, and horizontal mobile navigation diverged from the official header. | Replace those mechanics in the revised version with hover expansion over a fixed workspace and a portrait hamburger/menu plane, using the measured source sequence below. |

The regression was not evidence that weaker motion or less visible texture was more faithful. The source references distinguish component roles; they do not prescribe one faint texture level or one short fade for every ERP event.

## Official interaction measurements and their implementation

Measurements come from the official [shared header CSS][header-css], [header JavaScript][header-js], [scroll CSS][scroll-css], [scroll JavaScript][scroll-js], [briefing CSS][briefing-css], and [briefing JavaScript][briefing-js]. The detailed research extraction is `endfield-source-research/exact-interaction-findings-20261123.txt` in the session research files.

| Component | Source measurement | Implemented behavior / explicit ERP adaptation |
| --- | --- | --- |
| Desktop trigger | Immediate mouse enter expands; mouse leave collapses. Source skips this on devices exposing `ontouchstart`. No hover timer, label stagger, or stored expansion preference. Bottom switcher is separate; brand goes Home. | Preserve immediate hover and separate Home/switcher actions. Use hover capability and pointer type rather than the source's touch-property heuristic. Add keyboard focus expansion and Escape collapse. |
| Desktop choreography | Compact footprint stays fixed. A backing plane translates over the page; row widths expand. Geometry uses **300ms `ease`**, label opacity **200ms `ease`**, label travel **−1rem → 0** over 300ms; icons stay anchored. Active selection is a single moving backing. | Workspace stays at **x = 80px** while rail presentation expands **80 → 240px**. Those readable ERP dimensions replace the viewport-scaled source canvas. A 6px focus clearance is reserved. |
| Portrait menu | Right hamburger; full-screen plane enters **from the left**, `translateX(-105%) → 0`, **300ms `ease`**; closing reverses it. Hamburger/X crossfade **200ms ease-out**, rather than line morphing. Logo translates/scales with the composition. | Preserve direction, times, icon crossfade, and brand movement. A native modal owns focus and background inertness. The scrollable module list, Sweet Times branding, and extra `max-width:760px` breakpoint are ERP adaptations. |
| Modal | Briefing backdrop fades over **240ms**. Panel opens with opacity and **scale .98 → 1**, **420ms `cubic-bezier(.16,1,.3,1)`**. Exit is **240ms `cubic-bezier(.4,0,1,1)`**. | Shared suite dialogs use these open/close constants. Drawer travel, reduced-motion endpoints, immediate business-flow replacement, generation guards, and settling on form interaction are application-specific safeguards. |
| Scrollbars | The official custom component has an inset proportional thumb, 300ms opacity, and a 2000ms auto-hide delay. Its default track is unpainted; some call sites disable its bar. | Style native scrollbars across every application-owned scrolling surface: document, desktop/mobile navigation, dialogs, tables, lists, and textareas. Use a 12px rail with a 6px visible inset thumb in Chromium, standard thin-scrollbar fallback, theme/context colors, and system forced-color handling. Native scrolling and dragging are retained; this does **not** copy the source's JavaScript auto-hide component. Browser/OS-owned select and date popup internals remain outside CSS control. |

`ease` above is CSS `cubic-bezier(.25,.1,.25,1)`. Official `rem` dimensions use a scaled promotional canvas; transplanting them as fixed 16px units would misrepresent the source and compromise ERP density.

## Evidence limits and design boundaries

- **Observed live:** the shared desktop News navigation, the portrait mobile navigation, and the briefing modal. The main homepage failed to initialize WebGL in the inspection environment. Its linked source remains measurable, but its full live scene choreography was not observed.
- **Correction to material authority:** the briefing's 120-degree dark gradient and related light gradient belong to `imagePlaceholder` fallback styling. The image-present `.TQ6sqd` class removes that background and its `::after`. They are not proof of the normal artwork-backed surface and are no longer the terminal's principal skin. See the [source measurement correction](endfield-web-assets-2026-11-23.md#latest-briefing-1).
- **Game evidence:** the official [Control Nexus GIF][control-nexus] establishes the visible title/rule, translucent plane, circle/cross geometry, tiles, and acknowledgment ordering. Sampled GIF frames establish composition and order, not exact native easing or frame timing. Other operational references and their limits are recorded in the [game evidence matrix](endfield-game-evidence-2026-11-23.md).
- Route, receipt, and completion distances/durations are authored ERP choices. Completion decoration settles within 980ms; it does not delay actions or simulate a transaction. Reduced motion retains materials, geometry, selection, and short opacity changes without travel, wipes, stagger, or looping ambient motion.
- Sweet Times content, peach `#FDCFBB`, readable field sizes, detached focus geometry, licensed font files, actual save ordering, and backdrop-to-Close behavior remain application requirements. No source artwork, logo, game icon set, or proprietary font binary is added. HarmonyOS Sans is source-supported; Archivo remains the declared display approximation.

## Approved reference and verification boundary

`dist/approved/` remains pinned to the full approved implementation from **`237869221acfe45a71622fda7a241a0cc749d0af`**, with its previously documented comparison-strip integration. This correction pass does not change that directory or its scrollbars. The comparison switch continues to load two separate implementations rather than changing a skin on the current application.

Live revised-preview checks reported so far: workspace x = 80px during 80 → 240px expansion, continuity when moving into revealed labels, pointer-leave collapse, and keyboard Escape collapse. Portrait/compact checks used **955×972**, **477×486**, and **318×324 CSS-pixel** browser windows, including zoom-constrained layouts. Menu route selection returns focus to the destination heading; Close/Escape returns it to the trigger after exit. These are browser-window checks, not physical-device or cross-browser certification. Additional compact checks used 1090×749, 681×468, and 340×234 CSS-pixel layouts. All five compact-header actions remain available.

## Final preview and source checks

- Desktop hover/leave, pointer continuity into expanded labels, fixed workspace position, keyboard Escape, brand focus clearance, and selected-row placement across breakpoint changes were checked. The mobile plane can reverse an outgoing transition on a rapid second tap.
- Mobile menu route selection, Close, Escape, background inertness, focus restoration, and reduced-motion endpoints were exercised. At 340px width, search, attention, theme, preferences, and hamburger remain visible without document overflow. Portrait inspection uses the viewport sizes above; no physical-device claim is made.
- Native scrollbar dragging was exercised on the document, desktop navigation, a scrolling dialog body, and a horizontal sales table. A permanent gutter was removed from the small full-bleed output dialog after it produced an unused pale strip beside its header. Its actual scrollbar remains styled when content overflows.
- Report period filtering, area-to-bar chart switching, source-record sorting, routine output save, completion replay, light/dark forms, and the unchanged approved/revised switch were exercised. Primary button contour artwork remained present during hover.
- Shared modal Close, outside click, and Escape were checked, including opening search from an open Preferences panel. Background Preferences no longer consumes modal Escape; focus restoration preserves the summary element's keyboard tab stop. Form focus retains the 2px detached outline and 3px offset, with no control size change.
- Reduced-motion menu planes have no spatial transition. The completion screen retains its final materials, geometry, and metric contrast without travel, wipes, or staging. The normal-motion preference was restored after checking.
- The shared modal lifecycle passed 14 isolated lifecycle checks covering interrupted/replaced animation, stale callbacks, immediate business-flow dismissal, route cancellation, missing animation support, focus restoration, and reduced motion. These are JavaScript lifecycle checks, separate from browser rendering observations.
- All linked JavaScript passes syntax checking; local asset references and icon symbol references resolve; the two revised HTML entry points match apart from the root base path; no duplicate HTML IDs were found. `git diff --check` passes. `dist/approved/` and `dist/comparison/` have no changes against the starting revision.

This is a focused regression and integration review, not a promise that every browser or every ERP workflow is defect-free. The source constants, adaptations, and limitations above should remain explicit in future refinements.

[header-css]: https://web-static.hg-cdn.com/endfield/official-v4/_next/static/css/a8a281f6cf474553.css
[header-js]: https://web-static.hg-cdn.com/endfield/official-v4/_next/static/chunks/150-609a78ca4d250c68.js
[scroll-css]: https://web-static.hg-cdn.com/endfield/official-v4/_next/static/css/24ecbf4175c4801c.css
[scroll-js]: https://web-static.hg-cdn.com/endfield/official-v4/_next/static/chunks/3407-efea5949cb1afee6.js
[briefing-css]: https://web-static.hg-cdn.com/endfield/webview/_version_briefing/v1d7/version-v1d7.0f2add.css
[briefing-js]: https://web-static.hg-cdn.com/endfield/webview/_version_briefing/v1d7/version-v1d7.a592e8.js
[control-nexus]: https://web-static.hg-cdn.com/upload/image/20260411/7f79bb0f0fdcf13485d53b0978573a66.gif
