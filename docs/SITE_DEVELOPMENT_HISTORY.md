## Endfield UI / UX reference — 10 December 2026

The **Endfield UI / UX** navigation tab opens an independent reference application. The same application is available directly at `/reference/`.

It reconciles all **82 original-video observations and 95 decoded-source findings**, grouped into **49 working specimen families**. The evidence total is not a count of unique or fully reconstructed game components. Every original video observation has a family link. The app includes25 original reference frames,70 decoded evidence files, source bindings and numeric contracts, plus65 scoped ERP comparison checks.

Use **Interactive specimens**, **Evidence catalog**, **ERP fidelity audit**, and **For Codex**. The downloadable reference kit includes the standalone app and dependencies, evidence, and implementation rules. Start with [the reference guide](docs/reference/README.md) and [the current ERP audit](docs/erp-reference-audit-2026-12-10.md).

The reference uses isolated in-memory fixtures and its own preference keys. It does not import the ERP store, create transactions or write to the ERP notification tray. Native yellow and Sweet Times peach are independently selectable in the reference; the ERP keeps its peach highlight.

# Sweet Times ERP — Endfield interface and notification demo

**Current implementation: 10 December 2026, fidelity correction pass.** The
[current fidelity record](docs/fidelity-revision-2026-12-10.md) supersedes earlier
authored motion and approximate controls. It records the native selector
geometry/states, separate page-entry tracks, native popup background reveals,
distinct confirmation ribbon, and corrected notification/result presentation.
The peach/pink accent replaces the corresponding Endfield yellow.

This combined demo starts from the
latest ERP Interface Studies release, Site version 19, source commit
`441dd215f57e43d17a7bfeff292c16342a685e32`. It retains the complete 16-route ERP
suite and adds **Notifications** at `/#/notifications` (also
`/demo/#/notifications`). The new workspace tests temporary feedback, incoming
work, operational alerts, material receipts, completed results, field validation,
source-based controls, and the current display configuration.

The decoded Endfield Lua, prefab references, and animation curves now inform
queue behavior, timing, held quantity input, hover feedback, and result staging.
ERP retention is explicit: validation and routine saves stay temporary;
actionable work and meaningful completed records remain in the tray. Read,
resolved, dismissed, and archived are separate states. Labeled test scenarios
do not change business records.

Native WebGPU renders the design's luminous graphic surfaces with floating-point
output, independent HDR/gamut detection, live capability changes, and mapped SDR
fallback. The normal HTML/CSS interface remains functional if graphics
initialization fails. Endfield fidelity guides the effect placement; the accepted
Sweet Times branding, responsive ERP controls, light/dark themes, focus geometry,
and original Center Bloom checkbox remain part of the baseline.

See [current implementation and verification](docs/implementation-verification.md)
for scope, adaptation decisions, and observed checks; detailed records cover
[notification policy](docs/notification-source-and-policy.md),
[quantity and hover controls](docs/source-controls.md), and
[HDR rendering](docs/hdr-rendering.md). Run `npm test` for the notification and
HDR unit suites. Physical HDR brightness and real monitor switching have not been
verified; the current preview used the functional HTML/CSS fallback because the
browser did not provide a WebGPU adapter.

## Historical implementation records

The sections below retain the earlier ERP development history. Their comparison
editions, earlier navigation behavior, and verification counts describe those
dated revisions, not the current release. The current entry points load one
combined runtime; the record linked above is authoritative for this integration.

## Visual and motion pass — 23 November 2026

The current pass applies measured official website foundations through the priorities of the actual game interface: a stable expandable navigation rail, contrasting reading/work/inspector planes, clearer selected rows, readable operational typography, capsule commit actions, compact save receipts, and a broader result for completed workflows. Sweet Times retains its peach accent, existing routes and business behavior, native controls, detached focus geometry, and approved checkbox motion.

The [implementation note](docs/endfield-ui-implementation-2026-11-23.md) distinguishes measured values from ERP choices and records the retained interaction requirements. Supporting records cover [official website source measurements and font/asset licensing](docs/endfield-web-assets-2026-11-23.md) and [additional official game screenshots, GIFs, and decoded footage](docs/endfield-game-evidence-2026-11-23.md). The main homepage's live WebGL scene failed in the inspection environment; its source measurements are not a claim of complete live interaction verification.

**Visual/motion-pass verification completed:** desktop light/dark workspaces, compact and expanded navigation, 150%/300% browser-zoom reflow, purchase draft/save/place/receive flows, report filters, manual reduced-motion results, detached field focus, and shared outside-click dismissal were checked in the managed preview. All 16 demo JavaScript files pass syntax checks, and the root HTML matches `/demo/` after its required base element is removed. The [implementation note](docs/endfield-ui-implementation-2026-11-23.md#verification) records scope and limits. The revision 4/5 validation sections below are historical. This remains a browser-local demonstration, not a production ERP deployment.

## Approved/revised comparison and layout repairs — 23 November 2026

The comparison strip lets reviewers switch between the current revision and the previously approved implementation while staying on the same workspace route.

| Version | Entry points | Source |
| --- | --- | --- |
| Revised | `/` and `/demo/` | Current implementation, including the navigation and responsive layout repairs described below |
| Previously approved | `/approved/` | Full baseline from commit `237869221acfe45a71622fda7a241a0cc749d0af`, with only the comparison strip integration and support for keeping focused controls clear of that strip |

`/approved/` contains the actual baseline implementation and its assets. Its original markup, styles, and behavior remain the comparison reference; it is not the current application with an older skin applied.

Switching versions preserves the hash route and theme. Both versions use the same origin and saved demo data, so saved records remain available when comparing them. Unsaved input and transient filters are not serialized between documents. Switching uses normal document navigation and retains the existing browser unload guard for unsaved changes.

The revised navigation now has visible **Collapse menu / Expand menu** controls on desktop and **Hide menu / Show menu** controls on mobile. The **S/T** brand control keeps its existing Home action. **Continue production** is a compact, padded action with its text and icon adjacent; the obsolete mobile rule that stretched them to opposite edges has been removed.

The responsive repairs address the available workspace width, including the space used by expanded navigation:

- **Analytics:** reset the mobile Channel mix donut and legend to the same single column; let report, chart, and heading controls wrap; keep supporting chart cards at a readable intrinsic minimum width before they stack. Chart controls retain the approved detached-focus spacing.
- **Purchasing and Finance:** collapse filter rows earlier, use one column for narrow-phone filters, adapt workflow-board columns to their available width, and move aging buckets to two columns sooner. Section headings and financial totals can wrap within their existing surfaces.
- **Production and Recipes:** move the recipe index above the formulation earlier, constrain and wrap output/action controls, and let week navigation, headings, and action groups wrap. Interactive groups use the existing 12px focus-separation token.
- **Stock movements:** switch to two filter columns earlier so the expanded navigation does not squeeze the three remaining fields; retain the narrow-phone single-column arrangement.
- **Page and modal actions:** let heading groups wrap without squeezing short labels onto multiple lines; on narrow modals, remove the decorative connector and size actions from their content so labels and result icons remain readable.

These changes are owned by `experience-layout.css`, `suite-shell.css`, and the existing Analytics, Commerce, Operations, and Movements stylesheets. Native controls, saved values, business actions, and reduced-motion behavior retain their existing contracts. The baseline assets under `/approved/` do not receive the revised layout rules.

**Comparison-pass verification completed:** browser review covered **1363, 1090, 909, 779, 681, and 340 CSS pixels** using browser zoom, with screenshots and rendered geometry checks. Home, Sales, Purchasing, Finance, Production, Planning, Recipes, Inventory, Contacts, Reports, Team, and Activity were sampled across those widths; narrow charts, form fields, modal actions, and menu controls were inspected directly. Both directions of the version switch retained Home/dark and Finance/light; the approved baseline retained the same saved batch output. Outside-click modal dismissal and manual reduced motion were checked, and detached input focus remains 2px with a 3px gap. This is a responsive desktop-browser review, not a claim of native-device testing or exhaustive bug elimination. Static checks verified all 65 approved snapshot files and manifest hashes, both entry-point mirrors, 164 entry dependencies, 14 local CSS resources, syntax of all 33 linked scripts, and comparison URL construction across all 16 routes. The source checkout is ready for publication; the Sites deployment result is the publication record.

## Application and routes

The root and `/demo/` are equivalent entry points. The root HTML is an exact mirror with `<base href="demo/">`. Hash routing keeps the outer shell stable, supports browser Back/Forward, restores scroll/focus, and closes transient dialogs on navigation. A global command search (Ctrl/Cmd K) finds workspaces and records; the attention queue links to unresolved materials, expected receipts, overdue collections, and team requests.

| Route | Workspace |
| --- | --- |
| `#/home` | Operations terminal, current batch, priorities, business summaries, module links |
| `#/sales` | Full order register, multiple filters, sorting, selection, pagination, creation, and CSV |
| `#/sales/SO-261116-042` | Original detailed sales-order editor |
| `#/sales/SO-261116-042/review` | Original order review and confirmation |
| `#/purchasing` | Purchase orders, workflow board, material receipt |
| `#/finance` | Invoices, receivable aging, payments, printable invoice |
| `#/production` | Current production register and workspace links |
| `#/production/PB-261116-03` | Original instrument, batch output, packing checks, and release |
| `#/planning` | Production board, week schedule, list, assignments, stages |
| `#/recipes` | Recipe library, output scaling, bill of materials, versioned editing |
| `#/inventory` | Materials, stock balances, readiness, material inspector |
| `#/movements` | Stock movements, filters, balance adjustments with reasons |
| `#/contacts` | Customer/supplier master data, editing, and related records |
| `#/team` | Availability, shifts, weekly capacity, leave and shift decisions |
| `#/insights` | Sales intelligence, linked source records, CSV |
| `#/activity` | Combined event history across original and expanded workflows |

## Connected tasks

- Sales: create a multi-line draft, inspect/edit it, confirm, move to packing, complete, and create the linked invoice. The original current-order editor is preserved. Selection supports bulk movement of eligible confirmed orders and selected-row export.
- Purchasing: create a multi-line PO, place it, verify its delivery with Center Bloom checks, and receive the full order. Receipt updates the same stock used by the original batch workspace and writes signed material movements. Repeated receipts are rejected.
- Finance: create an invoice once from an eligible order, inspect immutable invoice line snapshots, record a partial or full collection, inspect its history, and print/save a browser PDF. Amounts and dates are validated; overpayment and zero-value invoices are rejected. These actions record demo collections; no money moves.
- Production: plan a batch from a scaled recipe, assign it, view board/week/list, edit its schedule, and advance its stage. The live original batch appears once and keeps its original release conditions.
- Recipes: requirements scale by output, packaging rounds up to whole pieces, bulk quantities round to three decimals, and shortages reflect current stock. Recipe changes increment a version.
- Inventory: receipts, production issues in seed history, and corrections retain signed quantities and references. Balance adjustment requires a reason. Inventory reset records “Sample reset” corrections and reconciles the ledger instead of silently replacing balances.
- Relationships: customer/supplier edits preserve historical document names while maintaining ID links. Inspectors lead to related sales or purchasing records.
- Team: approve or decline leave and shift requests. Approved changes apply only to the specified dates; base shifts remain separate.

## Reporting and data presentation

The report uses the same order/invoice records as the operational screens, with 90 days of fictional order history across Wholesale, Online, and Retail. No separate chart-only dataset is seeded.

| Presentation | Controls and interpretation |
| --- | --- |
| Sales trend | Area, line, or columns; sales value, units, or orders; daily/weekly/monthly grouping |
| Comparison | Equivalent preceding period, with KPI deltas and a dashed comparison curve |
| Channel mix | Animated donut and selectable legend |
| Contribution | Ranked products or customers; selecting a row opens matching sales orders |
| Daily demand | Heatmap with zero-sales days and keyboard-accessible day drilldown |
| Fulfillment | Distribution of confirmed, packing, and completed orders |
| Receivables | Outstanding balance by invoice age; Finance has directly actionable aging filters |
| Source records | Sort, paginate, inspect, and export the records behind the current report |

Period presets, custom date ranges, channel, product, and committed/completed scope can be combined. Booked sales includes confirmed, packing, and completed orders, before tax/shipping; drafts and cancelled orders are excluded. This is an order-value measure, not accounting revenue recognition.

A report product filter allocates value and units to matching lines and counts each matching order once. Its Sales drilldown carries `valueMode: matching-lines`; summary, rows, value sorting, and exports reconcile to that allocation, with explicit labels. Opening a record still shows its full canonical order. Normal Sales “Contains product” filtering retains full-order amounts. Invoice balances stay at whole-invoice level; the report explains this distinction.

## Revision 5 motion and shared primitives

- `suite-ui.js` supplies native accessible dialogs, focus restoration, Enter submission, escaped presentation helpers, safe CSV, and bounded keyed row transitions.
- Chart geometry interpolates from its current displayed state when filters interrupt an animation. Counters, donut segments, rankings, status bands, and aging bars update with the real data.
- Filtering and sorting move keyed rows into place. Native control focus is preserved; text inputs are not rebuilt while typing. Dialog openings settle gently into their context.
- Successful writes precede save receipts or milestone results. There are no fake processing delays and no backend calls.
- Normal motion retains directional travel and stage emphasis. OS/manual reduced motion switches charts to endpoint geometry and retains short fades, readable selected states, and the full result composition. Existing Center Bloom uses its original 150 ms endpoint crossfade and constant 1.6 px border.
- Repeated command searches bind keys to replaceable content, preventing stale listeners from accumulating.

## Source organization and persistence

The ordered scripts are the original navigation/motion/app/workflow layers, then `suite-store.js`, `suite-ui.js`, Sales, Analytics, Commerce, Operations, Movements, and the Suite shell. HTML fragments remain as authoring references; the complete markup is included in both actual entry pages. No runtime fragment fetching is required.

The new store key is `sweet-times-erp-suite-v5`; the original order, production, and workflow keys remain intact. A persisted commit clones the state, applies a validated change, writes localStorage, then publishes it. Invoice lines are snapshots. Purchase receipt and balance adjustment coordinate with the original stock adapter and roll back on save failure. This browser-local demonstration is not a server transaction system or a production audit trail.

The seed is fictional and dated 16 November 2026. Planning does not reserve or consume material automatically; stock adjustments and purchase receipts are explicit. Purchasing demonstrates full-order receipts, not partial receipts. Finance demonstrates receivables and collections, not general-ledger accounting or tax. There is no backend, real money transfer, access-control system, or external document submission.

## Revision 5 validation

Independent arithmetic checks cover reporting exclusions, date windows, product allocations, comparison periods, invoice aging, receipt deltas, partial/full payment balances, recipe scaling, and scoped team availability. Integration checks cover all scripts/assets, duplicate IDs, route targets, and startup order. Browser checks exercised the actual record, form, filter, and navigation controls: purchase receipt increased labels and pouches, a partial payment reduced the balance by the entered amount, a 240-pack recipe scaled to 16.8 kg and a 4.2 kg shortfall, a new batch advanced to fermenting, a shift approval changed only its scheduled date, and Enter saved a multi-line order once. Product drilldown matched Rp9,280,000 and 464 units between Reports and Sales. A downloaded 10-row CSV reconciled to its filtered report. Narrow layouts were inspected at approximately 454 px and 340 px using browser zoom; table scroll containment and 16 px form inputs were checked. Both light/dark and normal/reduced motion were inspected. Final visual captures are retained under `design-previews/`.

The accepted revision 4 visual/motion foundations and source notes follow.

## Visual direction and typography

The unified terminal uses cool neutral canvas gradients, smoky translucent inspectors, pale reading planes, selective bright capsule actions, contour details, registration rules, and compact technical labels. The Sweet Times signature color remains **#FDCFBB**, used for current selection, progress, important values, and result accents. Light and dark modes keep the same content and geometry.

The interface uses locally hosted **HarmonyOS Sans** for primary UI text and **Archivo** for stronger, wider display numbers. Official English website font aliases and the briefing's live computed family confirm HarmonyOS Sans; the website also declares Novecento Sans Wide display faces. Game Font Library's annotated game-font study remains separate third-party game identification. Archivo is an OFL-licensed approximation for the Novecento display role, **not the exact game numeral font**. The thin, condensed Nimbus numeral treatment has been replaced in the active terminal theme.

- Primary font: `dist/assets/fonts/HarmonyOS_Sans.ttf`; license in `LICENSE-HarmonyOS-Sans.txt`.
- Display font: `dist/assets/fonts/Archivo-Variable.ttf`; SIL Open Font License in `LICENSE-Archivo.txt`.
- Font declarations: `dist/assets/terminal-fonts.css`.
- `terminal-theme.css` and `terminal-shell.css` refine the unified material and control system.
- `experience-layout.css` styles the home, registers, review, release, and activity screens.

Keep the HarmonyOS license, unmodified font, and linked in-product typography notice under its [official license conditions](https://github.com/openharmony/resources/blob/master/LICENSE_Fonts). Retain Archivo's [foundry OFL](https://github.com/Omnibus-Type/Archivo/blob/master/OFL.txt). The research did not obtain an exact Novecento webfont package with verified ERP coverage. Earlier font/style files remain in the repository for the retained component reference and source history; their presence does not introduce selectable variants. No font binaries taken from Endfield's CDN, game artwork, or game audio are bundled by this pass. Decorative graphics are original.

## A complete interaction journey

### Sales

Open the sales register, inspect the current order, edit values, then either save a draft or continue to the dedicated review screen. Validation preserves entered data and identifies fields needing attention. Confirming a valid order records the local confirmation state before showing its result. The result includes record identity, actual quantities/value, and actions to open the linked batch or return to Sales.

Changing a confirmed order returns it to draft state so the edited values can be reviewed again. A browser unload warning protects unsaved form changes. Search/filter state remains in the mounted register when navigating away and back.

### Production and contextual material resolution

The batch register leads to the detailed workspace. Release requires the target output, all four packing checks, and sufficient material balances. A readiness row can open the relevant material directly; the stock inspector offers **Use batch requirement** to prefill the needed quantity. Saving returns focus to the relevant workspace control and updates the linked readiness state.

Reaching the packing target alone does not mark the entire batch completed. **Complete batch** becomes available after all requirements are satisfied. Completion is persisted before its result screen appears. Returning to an incomplete state invalidates the prior completion state. The result offers Activity and the batch register as next destinations.

### Activity

The activity view records successful draft saves, confirmations, material adjustments, output changes, and batch completion. Entries link to their source records and display Jakarta time (WIB). Replaying a result animation does not add another event or repeat the business action.

## Motion and feedback hierarchy

`experience-motion.js` exposes `window.TerminalMotion`. `navigation.js` calls its transition hook after showing the destination; `workflow.js` invokes save/completion feedback after the related data operation succeeds. The motion layer never fabricates processing, writes business state, or blocks navigation until an animation finishes.

| Event | Feedback |
| --- | --- |
| Route change | Semantic heading/work/inspector settling with a stable outer shell; editable planes stay stationary and fully opaque |
| Small state update | Local accent cue |
| Routine save | Nonblocking receipt with record identity and relevant saved values |
| Order confirmation | Dedicated result composition with metrics and next actions |
| Batch completion | Dedicated completion result with verified output, checks, and material readiness |

The milestone result is a native dialog: context dim/blur, a wide smoke-gray plane, centered original geometric emblem, title and record, pale metric tiles, and explicit next actions. **Skip animation**, next actions, and Close are available immediately; after the reveal, Skip becomes **Replay animation**. Close and Escape dismiss immediately and restore focus. Replay only repeats decoration. Routine save receipts do not take over the screen. Global receipts normally expire after 4.8 seconds and remain while their dismiss control has focus. When a save opens an inspector, its receipt sits inside the native dialog body and remains until dismissed or that surface ends.

Exact ERP timings are adaptation choices, not official game constants; easing families are supported by measured website source. The current result reveal settles within 600ms, and route decoration has a 500ms lifecycle. Only noninteractive chart-heading text below the fold receives a small first-visibility cue; scrolling remains native. There are no continuous decorative animation loops. Optional synthesized interface sound is **off by default** and can be enabled in Preferences; it uses no game audio assets.

Both OS reduced-motion preference and the manual setting retain the composition and state information with **130ms endpoint fades** (120ms for the optional chart-heading cue), removing travel and stagger from the experience layer. Editable planes remain stationary. Changing the preference during a reveal settles it. The distinctive result hierarchy remains visible.

### Center Bloom remains independent

Center Bloom #206 is unchanged: native checkbox, **constant 1.6px border**, 360ms quarter turn, and 280ms center fill after 40ms. Its reduced-motion route remains the existing **150ms endpoint crossfade**, preserving the static 1.6px border. Do not replace this component when refining the surrounding interface.

## Local state boundaries

All sample data is fictional. This is a frontend demonstration with **no backend, no live ERP integration, and no external order submission**. Confirming an order or completing a batch changes demo state only in the current browser. The order draft, production/material state, workflow/activity records, and interface preferences use local browser storage.

Persistence must succeed before success choreography is shown. If storage is unavailable, report that limitation while preserving the current editable page. Sample reset actions restore their relevant sample data. Route changes preserve the working form in memory; reload persistence is limited to saved state. The application is not a substitute for server validation, authorization, transactions, or an audit trail in the production ERP.

## Revision 4 validation

Verified in browser before publication:

- Routine save receipt and form validation, with values preserved.
- Order review and confirmation, immediate animation skip, Escape dismissal, and focus restoration.
- Linked navigation from a confirmed order to its production batch.
- Material stock 120, packed output 120, and all four checks enable batch completion.
- Activity records the five tested successful changes without duplicating them on animation replay.
- Saved workflow state survives reload.
- Reduced-motion result retains its information and has no transform travel.
- At a 390px mobile viewport, the form and batch screens have no horizontal document overflow; the 375px content width plus 15px scrollbar fits the wrapper. Input text remains 16px.
- At 390 × 900px, the result screen has no horizontal overflow and its metrics and actions remain visible. The third metric spans the full mobile row. **Open linked batch** navigates correctly and focuses the batch heading.
- The dark-form order total resolves to the intended `#FDCFBB`; the dark material inspector remains readable and returns focus after saving.

Integration checks found no duplicate IDs or missing local assets in either entry page. JavaScript parse checks and `git diff --check` passed. Delegated navigation is scoped to links/buttons so root route metadata cannot intercept ordinary control clicks, and register entries retain native link semantics.

Revision 4 proof captures:

- [Terminal home](design-previews/endfield-terminal-v4-home.jpg)
- [Terminal dark](design-previews/endfield-terminal-v4-dark.jpg)
- [Order confirmation](design-previews/endfield-terminal-v4-confirmation.jpg)
- [Batch completion](design-previews/endfield-terminal-v4-batch-complete.jpg)

## Research evidence and limits

### Primary interface evidence

The official Progression Overview GIF was downloaded and inspected as **48 frames over 24 seconds (2fps)**. It directly shows stable selection/navigation chrome, changing right-side content, contextual goal selection, and local wishlist confirmation. Its sampling is too sparse to identify exact easing or short transition durations.

The official stage-result screenshot establishes the composition of outcome cards, completion metadata, and paired retry/exit actions. It intentionally dims most of the screen to highlight the new completion-time feature; those darkened pixel values must not be treated as the normal palette. Official preview material may differ from the shipped client.

The official UX notes also support continuity: direct stage switching, return without another loading screen, and in-place feedback while adjusting a selection. These inform route/history restoration and contextual correction in this ERP.

### Community reconstruction evidence

Fan motion demonstrations were inspected for save feedback, page transitions, and dialogs. Their directional wipes, separated surface/content stages, and completion contrast are useful implementation references. Their numerical parameters are **fan choices**, not measured client constants. Marketing-site motion, cloud-web UI, fan reconstructions, and in-game UI remain distinct evidence categories.

YouTube reference pages/metadata were available in the research session, but playable menu-video frames were unavailable. Do not claim frame-perfect video verification or exact reproduction of game timing. The official low-frame-rate UI GIF supplies direct movement/state evidence for this revision.

### Sources

- [Game Font Library: Endfield font identification and annotated captures](https://www.gamefontlibrary.com/games/arknights:-endfield).
- [Official OpenHarmony font license](https://github.com/openharmony/resources/blob/master/LICENSE_Fonts).
- [Archivo foundry SIL Open Font License](https://github.com/Omnibus-Type/Archivo/blob/master/OFL.txt).
- [Archivo official Google Fonts metadata](https://github.com/google/fonts/blob/main/ofl/archivo/METADATA.pb).
- [Official Dreamscape DEV Comm: progression, navigation continuity, and results](https://endfield.gryphline.com/en-us/news/4481).
- [Inspected official Progression Overview GIF](https://web-static.hg-cdn.com/upload/image/20260821/bf17eaa2f06a3b1fc8810fe15a392a52.gif).
- [Official result composition](https://web-static.hg-cdn.com/upload/image/20260821/16256f8c0daef6f106750741a061ca11.png).
- [Official At the Wake of Spring DEV Comm: material shortcuts and preselected quantities](https://endfield.gryphline.com/en-us/news/4494).
- [Official Homecoming update: contextual tracking and continuity](https://endfield.gryphline.com/en-us/news/5200).
- [Official release UI preview](https://endfield.gryphline.com/en-us/news/4499).
- [Official Homecoming selection and production improvements](https://endfield.gryphline.com/en-us/news/7017).
- [Mission completion gameplay capture](https://gamewith.net/akendfield/72795).
- [Fan motion demonstrations and source](https://github.com/hhikr/endfield-ui-skill).
- [Fan desktop navigation implementation](https://github.com/DDDuoDuo/EndfieldHUD).
- [Fan game-style dialogs](https://icaruszezen.github.io/endfield-ui/design/game/dialog-and-select/), [confirmation surfaces](https://icaruszezen.github.io/endfield-ui/design/game/confirmation-alerts/), and [completion feedback](https://icaruszezen.github.io/endfield-ui/design/components/feedback/).
- [Community game-client evidence limits](https://icaruszezen.github.io/endfield-ui/design/surfaces/game-ui/).
- [Harry Huang's UI analysis](https://blog.harryh.cn/Design/UI-Philosophy-Of-Endfield/).

Source and publication use Sites. The production ERP and Checkbox Atlas remain separate projects.

## Center Bloom shape comparison — 17 November 2026

`/checkbox-shapes.html` adds five **subjective shape alternatives** alongside the unchanged #206 reference. It is linked from `/checkbox.html`; the accepted ERP screens and their existing checkbox component are unchanged.

| Number | Shape | Geometry |
| --- | --- | --- |
| 207 | Rounded box | 4.4px circular corner radius at the 24px reference size |
| 208 | Squircle | Actual `corner-shape: squircle` with `border-radius: 50%` |
| 209 | Circle | Circular border and fill; opposing border openings keep the turn visible |
| 210 | Soft square | 2px circular corner radius at the reference size |
| 211 | Cushion | Actual `corner-shape: superellipse(1.5)` with `border-radius: 50%` |

All five share the same native checkbox behavior and Center Bloom motion: constant border thickness, 360ms quarter-turn, 280ms center bloom after 40ms, and a 150ms complete-state crossfade for reduced motion. A 120px internal stage scales to the reference 24px visual so the 8px internal border produces the original nominal 1.6px thickness. The two opposing openings also match the original gap width. Neither rotation nor selection thickens the border.

Unsupported CSS corner shaping falls back to the rounded box; support is identified on the comparison page. These variants are aesthetic options, **not evidence of objective superiority** over the existing ERP checkbox. A future merged source/prompt handoff must keep that distinction explicit. Shared improvements justified by usability or accessibility, such as dropdown-arrow clearance, are a separate decision from adopting this checkbox style. This revision does not regenerate or send the merged handoff files.

The page includes light/dark appearance, 20/24/28px form sizes, enlarged 72px samples, motion controls, and a realistic independent-selection form. Shape changes preserve existing inputs and checked states. Browser checks verified native squircle/superellipse rendering, constant border geometry, rotation and center-fill endpoints, reduced-motion layers, independent circle selections, keyboard Space and visible focus, disabled state, selection retention, and form reset. Original #206 source assets were verified unchanged.

Proof captures: [Light shapes](design-previews/center-bloom-shapes-light.jpg), [Dark shapes](design-previews/center-bloom-shapes-dark.jpg).

CSS reference: [MDN corner-shape](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/corner-shape).

## Historical revision: modal dismissal and internal focus indicators — 17 November 2026

The internal-focus appearance below is superseded by the detached-focus revision that follows. Modal dismissal requirements remain in force.

All six modal dialog elements now use `demo/modal-dismiss.js`. A deliberate primary-pointer click on the backdrop activates that dialog's existing header Close button. This includes the four static dialogs, the shared forms/confirmations/drawers, and the completion-result screen. The result dialog covers the viewport, so its visible frame defines the inside boundary. The helper does not create an independent save, cancel, or business-mutation path. Disabled Close buttons remain disabled; future close guards belong in the same shared Close action.

Clicks inside a modal and drags that begin inside it do not dismiss it. A backdrop pointer press must also end outside with minimal movement. The current demo has no unsaved-change close guard; the production adaptation must preserve any actual ERP guard and invoke it equally from Close and the backdrop.

`assets/control-focus.css`, loaded after all other control styles, keeps focus paint inside the existing control. Border width, padding, and dimensions remain constant; contextual focus colors and keyboard visibility are retained. Checkbox focus offsets are also corrected directly in both standalone component stylesheets. Interactive hover halos are inset, chart hit-region focus avoids an outward stroke, and forced-color active styling no longer increases the border width. Older style layers remain archived, but this final stylesheet is authoritative for the published pages.

The actual original ERP already meets this focus-geometry requirement. The handoff must say to preserve that behavior, rather than presenting it as a newly required redesign. Cushion #211 is the user's selected subjective checkbox style for the future adaptation; the finalized ERP demo remains a faithful reference using its #206 checkbox geometry, now with the corrected internal focus indicator.

Browser verification covered static stock forms, the attention drawer, an unsaved sales form, confirmation dismissal without committing, and the completion screen during replay. Interior clicks and inside-to-outside drags preserved the modal. Representative dismissal paths restored their opener focus. Light/reduced-motion and dark/full-motion form controls retained their exact 42px height, border width, padding, and width while showing a 2px focus outline at a -2px offset. Both #206 and #211 checkbox visuals retained 24 × 24px bounds under keyboard focus. Forced-colors provisions were reviewed in source; touch and assistive-technology testing remain integration checks.

Proof capture: [Modal form with internal focus](design-previews/erp-modal-inset-focus.jpg).


## Detached focus, shared alignment and controlled thickness — 17 November 2026

This is the latest focus decision. It supersedes the earlier inset-only demo guidance and the instruction to leave the original ERP focus appearance unchanged. The actual original ERP has not been inspected here; its prior focus appearance is not established. The user says it already avoids focus-induced resizing. Codex must retain that behavior while implementing detached outlines in BOTH future ERP styles.

`assets/control-focus.css` now owns the ordinary controls' shared geometry: a 2px outline with a positive 3px gap. The approved demo thickness remains 2px. Permanent layout clearance is 6px, accounting for the 5px paint extent plus the existing 1px press travel; compact groups use a shared 12px separation. Labels, field borders and headings retain their content alignment. Focus never changes field dimensions, border width, padding or text position. Replaced focus declarations have been consolidated instead of adding another `!important` override.

Navigation, grouped actions, search results, recipe controls, chart controls and other compact layout owners reserve their clearance directly. The chart's external frame identifies the focused plot while the existing cursor and point highlight identify the active datum. At narrow widths the plot retains inline clearance inside its clipped card. Checkbox #206 and the curved shape family retain their animation geometry inside a dedicated permanent focus slot: the standard 24px visual occupies a 34px slot, with a 2px ring and 3px gap. The inner animation can remain clipped independently of the external focus paint. Cushion #211 remains the explicitly selected subjective production checkbox choice; the demo's historical #206 consumers are retained as reference.

`demo/focus-visibility.js` brings the complete focus footprint into view on focus, viewport changes and shared dynamic-content updates. It respects native modal and fixed-surface ownership, does not move unrelated document content when a fixed navigation target receives focus, and does not fight ordinary manual scrolling. CSS padding/gaps create the physical room; scroll hints and visibility handling do not substitute for it. `SuiteUI.refresh()` preserves focus and avoids translating the focused row during a keyed update.

Shared modals use separate grid rows for the header, scrollable body and footer. The footer no longer overlaps a focused form field. Backdrop interaction continues to use the existing header Close route, with no new business action or dismissal bypass.

For the original production ERP, CONTROL is the key: use restrained, clearly visible ring thickness appropriate to its typography, density, geometry and light/dark palette. It may match 2px when appropriate, but matching is not mandatory. Derive clearance from the actual chosen thickness/gap/motion budget. Do not use heavy, doubled or glow-heavy focus treatments merely to attract attention. The detached appearance and Cushion shape are subjective preferences; stable geometry, alignment and visible unclipped focus are implementation requirements.

Targeted browser checks verified identical 42px field height, 436px width, 1px border and 10px/12px padding before and during focus, with label and input left edges both at 151px in the desktop sample. Both themes show the 2px detached ring at a 3px offset. Responsive checks at 390px and 320px frame widths (375px and 305px content widths after the scrollbar) retained label alignment and no horizontal document overflow. At 305px content width the focused chart plot had 7px clearance to each card edge. Multi-line modal form content scrolled independently of its footer, backdrop dismissal returned focus to Create order, and focusing the fixed desktop brand left the page's 151px scroll position unchanged. Cushion retained its 24px visual / 34px focus slot, native keyboard Space behavior, superellipse(1.5) frame and 150ms complete-state reduced-motion crossfade.

These are bounded demo checks, not proof of every future layout, browser or production accessibility state. Actual ERP adaptation must test its own control families, overflow ancestors, zoom, forced colors, touch, validation, mixed checkbox state and modal guards.

Proof capture: [Detached focus with aligned fields](design-previews/erp-detached-focus.jpg).
