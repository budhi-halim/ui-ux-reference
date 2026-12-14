# Endfield-informed ERP implementation — 23 November 2026

Status: the visual and motion pass is implemented in the existing revision 5 demonstration and has passed the focused integration checks below. Earlier README validation describes earlier revisions; this note records the current pass separately.

**Subsequent correction, 23 November 2026:** this document records the earlier pass and its checks. The [source fidelity correction record](source-fidelity-corrections-2026-11-23.md) supersedes its current-state navigation, texture, and motion descriptions without rewriting this history. In particular, the briefing gradients cited below are image-placeholder fallbacks, removed when the source's image-present class applies; they must not be treated as the normal rendered material foundation.

This note connects the [official web measurements](endfield-web-assets-2026-11-23.md) and [additional game evidence](endfield-game-evidence-2026-11-23.md) to the current implementation. Those records contain exact source URLs, asset provenance, observations, and limitations.

## Evidence and priority

The official website supplies measurable foundations: English HarmonyOS Sans aliases, Novecento Sans Wide display declarations, pale `#f2f2f2` reading surfaces, `#e6e6e6` navigation selection, dark neutral gradients, hatching, broad rectangular planes, and short easing families. The [briefing stylesheet](https://web-static.hg-cdn.com/endfield/webview/_version_briefing/v1d7/version-v1d7.0f2add.css) includes a 120-degree `#202324` → `#414647` at 48% → `#17191a` fallback gradient, 400 ms entrances with `cubic-bezier(.22,1,.36,1)`, and 200 ms tab movement with `cubic-bezier(.33,1,.68,1)`. These are website source measurements, not game-client constants.

Game evidence takes priority for operational behavior. The official Gear Plan, Shift Rotation, Regional Overview, Quick Stash, and Control Nexus references support stable navigation, clear current selection, light summary strips, dense working lists, contextual inspectors, capsule commit buttons, circular utilities, compact local receipts, and a broader result only at a completed milestone. This favors a persistent ERP workspace over full-page promotional scene changes.

The creators page provides a useful progression from its opening collage into a light reading grid. The implementation translates that relationship into an overview followed by readable working surfaces; it does not reproduce the collage or its grid bitmap. The latest briefing's navigation, operator controls, and media overlay were inspected live. The main homepage failed to initialize WebGL in the live inspection environment, so its interactive scene behavior was not fully verified. Its public HTML/CSS/font measurements remain source evidence, separate from that live limitation.

Official screenshots establish composition; sampled GIFs establish visible state ordering. Neither proves exact native game timing or easing. Trailer cuts and the website's long promotional sequences are unsuitable timing specifications for routine ERP work. No claim of a frame-perfect game reconstruction is made.

## Implemented layout and controls

Both `/` and `/demo/` retain the same application, with the root entry adding `<base href="demo/">`. Existing hash routes, records, local persistence, command search, and connected tasks remain the functional basis. The full route table is in the [README](../README.md#application-and-routes): Home; Sales and its order/review detail; Purchasing; Finance; Production and its batch detail; Planning; Recipes; Inventory; Movements; Contacts; Team; Insights; and Activity.

| Area | Current adaptation |
| --- | --- |
| Navigation | Explicit compact/expanded control; 96 px compact and 224 px expanded rail; saved browser preference; default expanded from 1180 px. At 760 px and below it becomes horizontal navigation. These dimensions are ERP choices, not copied website canvas units. |
| Work planes | Cool neutral canvas, pale reading areas, contrasting smoky inspectors, stronger summary/section strips, and aligned table/list content. The Home current-batch plane remains light in both page themes. Module panels use shared reading/selection tokens instead of unrelated decorative treatments. |
| Hierarchy | Normal-case readable headings and labels; wider display numbers; restrained registration marks, rules, and hatch detail. A selected surface is clearly inverted or filled, with an additional accent marker. |
| Actions | Priority capsules combine a thin inset contour, small line/dot detail, and circular action glyph. Secondary actions and circular utilities remain simpler. Sweet Times peach `#FDCFBB` retains its brand role. |
| Density | Core shared fields and tables use 14 px text, 12 px supporting labels, and 44 px minimum shared field/button height. Narrow form inputs use 16 px. These are component rules, not a claim that every legacy control has identical dimensions. |

`terminal-theme.css` owns the shared material tokens; `suite-shell.css/.js` own the navigation adaptation and shared suite controls. Layout and module styles apply those foundations to each workspace. Broad working planes, selectable rows, and adjacent consequences matter more than decorative texture.

## Motion and feedback

`experience-motion.js/.css` retain `window.TerminalMotion`. The navigation shell stays in place. Route entry identifies semantic headings, context, summaries, primary work, inspectors, and supporting content rather than staggering arbitrary child indexes. Any landmark containing native editable fields stays stationary and fully opaque. Route decoration ends within a 500 ms lifecycle; controls never wait for it. Only below-fold, noninteractive chart-heading text receives a small first-visibility cue; ordinary document scrolling remains native.

| Event | Feedback and boundary |
| --- | --- |
| Local change | Short cue on the affected region; data and controls remain available. |
| Routine successful save | Compact receipt with record identity and actual saved values, after persistence succeeds. Global receipts normally expire after 4.8 seconds and remain if their Close control has focus. |
| Save followed by an open inspector | Receipt lives inside the native dialog's reading body, where the top layer can display it. It remains until dismissed or the surface ends; timed removal cannot move an active modal form. |
| Order confirmation or completed batch | Native result dialog with centered identity, a broad smoke plane, pale metric tiles, thin rules, and explicit next destinations. The reveal settles within 600 ms; actions, Close, and Skip are available immediately. Replay repeats decoration only. |

These durations are authored ERP choices. Website easing families inform the feel, while the game evidence informs the feedback hierarchy. Success is never simulated before the business write, and animation does not add events or block navigation.

Manual and operating-system reduced-motion settings retain information with short endpoint fades: generally 130 ms, and 120 ms for the optional chart-heading cue. Travel and stagger are removed; editable planes remain still. A preference change settles active decoration. The existing native Center Bloom #206 remains independent: constant 1.6 px border, 360 ms quarter-turn, 280 ms fill after 40 ms, and its established 150 ms reduced-motion endpoint crossfade. The separately selected Cushion #211 production preference is not substituted into this historical demo.

## Preserved interaction requirements

- Detached focus remains **2 px outline + 3 px gap**, with **6 px permanent clearance** including press travel and **12 px separation** in compact groups. Focus changes paint, not border thickness, field size, padding, or text alignment. Local light planes use a suitably dark focus color. `control-focus.css` remains the final shared control layer.
- Native inputs, selects, checkboxes, form submission, and dialogs retain their semantics. Shared modal header/body/footer rows keep the body independently scrollable and the footer outside its content flow.
- Backdrop activation still invokes the existing header Close button through `modal-dismiss.js`; it does not introduce a separate save/cancel path. Interior clicks and inside-to-outside drags do not dismiss. Existing Escape/Close handling and focus restoration remain in place. Any future production close guard must belong to that common close action.
- Focus visibility handling and physical layout clearance remain complementary. Motion stops or avoids translating interactive content; it is not a substitute for sufficient space around the ring.

## Typography and asset rights

HarmonyOS Sans remains the functional face. Its identification is supported by official web font aliases and the briefing's live computed family; that does not establish that the bundled variable file is byte-identical to the website's font. The existing file and Huawei agreement are retained. The [OpenHarmony font license](https://github.com/openharmony/resources/blob/master/LICENSE_Fonts) permits specified unmodified use and software bundling subject to its notice, attribution, and distribution conditions. Keep the bundled license and linked in-product typography notice; do not modify the font or distribute it alone.

Archivo remains the explicit approximation for the Novecento Sans Wide display role. Its [foundry OFL](https://github.com/Omnibus-Type/Archivo/blob/master/OFL.txt) and bundled license support its existing use. Exact Novecento Wide faces are advertised as free, but no anonymously downloadable webfont package with verified ERP coverage was obtained; a $0 listing alone does not establish the necessary license. No exact Novecento or Gilroy binary was taken from Endfield's CDN.

No Endfield artwork, logos, backgrounds, custom icons, audio, video, or page bundles are shipped by this pass. Public source availability is not an asset license. Sweet Times geometry and textures are authored locally. See the web evidence record for the [official fan-content restrictions](https://endfield.gryphline.com/en-us/news/4497) and full licensing distinctions.

## Verification

The root entry was exercised in the managed browser preview on 23 November 2026. These are current-pass observations:

- **Layout and navigation:** desktop 1363px viewport, expanded 224px and compact 96px rails, multiple module/submodule routes, and no document-level horizontal overflow in the inspected workspaces. Browser zoom at 150% produced a 909px CSS viewport with a working rail toggle; 300% produced a 454px CSS viewport with horizontal mobile navigation and a usable internally scrolling purchase dialog. Zoom was reset afterward. This is browser-zoom/reflow coverage, not a claim of testing physical mobile devices.
- **Materials and selection:** inspected home, purchasing, reports, planning, recipes, finance, and team. Light/dark selected recipe surfaces invert correctly. Report filters changed the visible data, and the active chart type remains pale on its dark utility strip in either theme.
- **Actual local workflow:** created a purchase draft, saved it, placed an order, received materials after checking all three receipt conditions, and observed the resulting actual record identity and totals. Replay changed decoration without repeating the transaction. All mutations were confined to the local preview's fictional browser data.
- **Routine acknowledgment:** reproduced and fixed the initial notice-behind-dialog bug. A saved draft opens its detail inspector with the confirmation inside `.suite-modal-body`, in the native dialog top layer. The notice remains until dismissed or its surface ends; closing the inspector cleans it up. Its placement does not focus or move the active control.
- **Focus and dismissal:** a focused purchase reference field retained its detached 2px ring and 3px gap with unchanged box dimensions at the narrow viewport. Outside-click dismissal closed the result through the same existing Close path. The shared 6px clipping clearance and 12px control spacing remain the layout contract; this pass does not claim an exhaustive audit of every possible dynamic content combination.
- **Reduced motion:** the manual Reduced setting produced a 130ms opacity-only save receipt, a completed milestone with its metrics/actions immediately available, and the Replay fade alternative. Returned to System afterward. OS media-query branches were inspected in source; an operating-system preference switch was not emulated.
- **Source verification:** all 16 `dist/demo/*.js` files passed `node --check`. The root HTML is exactly the demo HTML plus its required `<base href="demo/">` element. `git diff --check` passed. No application-origin errors appeared in the inspected browser error log; extension metadata errors were unrelated to the demo.

Remaining limits: the official homepage's WebGL scene could not run in the inspection browser, so its live scene choreography is not claimed as watched. No full screen-reader, physical-device, or cross-browser audit was performed. Public site measurements, inspected game evidence, and ERP adaptations remain distinguished in the supporting records.
