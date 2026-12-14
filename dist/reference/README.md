## Current revision: code-owned dropdowns, navigation intent and complete icon pairs

The library has separate **Native Endfield**, **ERP adapted**, **Icon collection**, and **Loading studio** tabs. Theme, motion and shadows use shared adjacent controls; relevant checkbox, dropdown-style and menu-direction comparisons remain available. Other applicable preferences live in More settings, with HDR controls in the dedicated display experiment. Copy a combination link or export its requested/effective appearance settings for Codex. Dropdown search mode/threshold and idle scrollbar behavior belong to component code, not preview preferences.

Read [revision-12-notes.md](revision-12-notes.md) for the current capsule-shadow and dropdown-footer corrections, and [revision-11-notes.md](revision-11-notes.md) for the preceding search, rail and navigation changes. The collection contains **174 finished icons**: 166 native sprite reconstructions, one native runtime direction state, two currency adaptations and five ERP direction counterparts. Its 18 recorded pair relationships preserve the distinction between recovered geometry, source-controlled orientation and explicit adaptation.

Read [adapted-guide.md](adapted-guide.md) for the 30 functioning ERP/browser adaptations, their source analogs, domain semantics and reuse API. Native game geometry and values retain their own evidence. HDR capability/configuration is reported separately from measured physical output; unsupported requests are explicitly shown as SDR/HTML-CSS fallback.

Some large hosted evidence documents use verified gzip transport. Their original `.json` address contains a small transport record; the family links open a reader with a complete original-JSON download and integrity verification. The portable reference kit contains the original JSON directly.

# Endfield UI / UX reference

This is the independent reference inside the Sweet Times ERP demo. It combines the supplied recording, decoded game resources, source-owned browser implementations and a separate ERP adaptation audit.

The current reference has **50 component families and 179 evidence records**: the original 82 video observations and 97 source findings. These numbers are an index, not a fidelity score or a claim that all Endfield features have been reconstructed. Original observation IDs remain stable when an interpretation is corrected.

## Open and use it

Choose **Endfield UI / UX** in the ERP or open `/reference/` directly. Each family has an executable example or, where the complete scene depends on unavailable game runtime data, the original recorded composition with a source-layer inspector. The notes below every example identify its implementation, exact property evidence and remaining limits.

For the portable kit, preserve the directory structure and serve its `dist` folder:

```sh
python3 -m http.server 8080 --directory dist
```

Open `http://localhost:8080/reference/`. No build step, API key or application server is needed. Use HTTP rather than opening the HTML through `file://`.

The kit contains the reference and its dependencies. The full ERP remains in the main project checkout and published site.

## The evidence rule

For **each property**, use this order:

1. The correct owning prefab, its active runtime state and caller overrides. Follow the actual Animator, wrapper and Lua binding. A similarly named prefab or default state is insufficient.
2. The supplied video, measured at its actual resolution and frame rate, when the required value or asset is absent from the source. Record the time, crop, method and uncertainty.
3. An explicitly documented browser adaptation only after the source and recording have been checked and cannot establish the value.

Apply this rule to font identity, glyph metrics, size, weight, color, opacity, padding, gaps, margins, anchors, pivots, border texture, corner geometry, state colors, hover/press behavior, input logic and every animation track. Do not invent a plausible number and then label it native.

The recovered reference canvas is 2400 × 1500. The supplied 2304 × 1440 recording has a 0.96 scale relative to that canvas. Inspector zoom, phone containment and touch hit areas are separate browser choices. A source rect is not automatically its final on-screen pixel size.

## Latest native/vector and adaptation pass

The revision adds source-preserving SVG controls and endpoint orientation fixes; restores source hover-enable nodes, UGUI masks and signed TMP margins; corrects runtime reward-list sizing; preserves carried inventory size and native drop-hint/ripple clips; makes authority inspection interactive; and repairs progression local rotation with explicitly recorded camera calibration. Progression now includes source-driven connecting lines and the independent ability-detail owner: Combat, Attribute, Passive Talent, Base Skill, Elite and Equipment inspection, next-mastery preview, close and one reversible recorded Ultimate mastery result. Reduced motion retains visible notice hold states and keeps nested source layout measurable.

The icon collection now contains a curated set of ERP-useful symbols, with completed smooth SVG reconstruction, original comparison, semantic names, and explicit source identities. Game-specific artwork, controller prompts, unavailable resources, and unfinished traces are excluded from the gallery. Native source assets still required by the Endfield reference remain separate runtime/evidence dependencies. The ERP-adapted tab uses the recovered CommonBtn markup for action controls and the Wuling bill frame for clearly marked Rp/$ adaptations.

## Prior source-ownership corrections

### Connected controls and the 11:23 shop slider

The craft selector now uses the active **MobileAndPC** geometry. Its endpoints are at ±155; the 420 × 68 background has a local scale of 0.8823529481887817. The previously quoted ±93.5 positions and 281.600006 width belong to the Controller variant and remain documented as that variant only.

Plus and minus use their source-centered geometry and original sprite padding. Connected inputs and endpoint controls preserve keyboard/ARIA semantics without a detached rectangular outline or separate focus rings. The ERP quantity control was checked on desktop and a 393px phone viewport, including typing, Tab, Enter, Escape and focus return.

The slider is the actual **ShopDetailPanel** owner shown at 11:23: a 300 × 66 selector, 300 × 47 background, 51 × 50 handle and 251 × 47 fill region, with the native endpoint and range-label geometry. Quantity, cost, stock bounds and slider position stay coupled. The earlier claim of a distinct 180ms shop unit-repeat is withdrawn: the source uses the shared NumberSelector hold profile.

### Filter, typography and source rendering

The filter uses CommonFilterPanel’s authored hierarchy, three option columns, exact source padding, original border/check/watermark sprites, native font roles and independently timed plane/content/selection tracks. Its values are in `precision-filter-evidence.json`; unknown result combinations are not assigned invented counts.

Original recovered HarmonyOS Sans SC Medium, Bender Bold and Novecento Wide Bold font faces replace the former substitutes in their mapped roles. Browser text rasterization still differs from Unity TMP/SDF. The recorded bold appearance is a measured approximation with its fitting method and error recorded, not a fabricated CSS font weight.

The source-tree renderer preserves original nine-slice borders, untrimmed sprite padding, pivots, anchors and Image tint multiplied by controller color. Missing sprites remain explicitly missing instead of becoming white rectangles. Localized text states preserve a supplied fixture when the relevant language table is unavailable.

### Motion and the wider library

Recovered animation channels use their own key times, weighted tangents and stepped keys. Background planes and readable content remain separate. Unsupported shader/material channels are reported in the motion inspector; their mere presence is not treated as successful reproduction.

The revision covers the component families beyond the first 14: inventory, item information, exchange, recovery, reward choice, crate conversion, obtained rewards, result states, skill upgrades, HUD notices, acquisition feedback, mission tracking, stage banners, dialogue, progression, pass claims, authority rewards, achievements, search and investigation workflows. Each has a family-specific evidence file and scope.

Scene-dependent **quick menu, map and team formation** use original video excerpts plus decoded layer/property inspection. They are not presented as complete interactive recreations of the game’s 3D camera/runtime. The opening, loading and material examples likewise state exactly which source layers are available.

## Reading the reference

- **Interactive specimens:** operate the component, replay motion, inspect states and reset its in-memory fixture. Large scene modules load only when selected. Changing family disposes of owned timers, listeners, animations and overlays.
- **Evidence catalog:** search the original observation IDs, source files, owner names or behavior. Corrections update the existing record rather than inflating the count.
- **ERP fidelity audit:** 81 scoped checks distinguish corrected mechanisms, matching mechanisms, deliberate business adaptations, native families absent from the ERP and unverified output. A reference implementation does not automatically change an ERP audit entry to matched.
- **For Codex:** download the complete kit and follow the selected family’s actual module and property evidence.

The highlight selector compares native yellow with the requested peach role. Semantic red, improvement blue, classifications and source artwork are not indiscriminately recolored. Original video excerpts retain the original yellow. Motion follows the OS unless the reference control selects reduced motion.

## File map

| Path inside `dist/reference/` | Purpose |
| --- | --- |
| `index.html`, `reference.js`, `reference.css` | Independent reference UI and lifecycle. |
| `families.js`, `precision-index.json` | The 50 families, implementation paths, evidence paths and limits. |
| `native-components.js` | Lazy family dispatch, lifecycle and small shared inspection controls. It is not the source of every component’s geometry. |
| `precision-*.js`, `precision-*.css` | Current owner-specific implementations and source rendering helpers. |
| `precision-*-evidence.json` | Source object IDs, runtime overrides, measured fallbacks, clip bindings and unresolved details. |
| `precision-*-data.js`, `*-scenes.js`, `*-clips.js` | Extracted source trees and original animation-channel data. |
| `precision-*-assets/` | Original extracted sprites and explicitly identified recording crops. |
| `catalog.json` | 179 stable evidence records. |
| `source-contracts.json` | Canonical normalized contracts, including corrected input-platform and shop owners. |
| `erp-audit.json` | 81 scoped ERP audit checks. |
| `evidence/source-index.json` | Included original source-file paths, byte counts and SHA-256 hashes. Use its current count rather than an older prose total. Hosted documents are gzip-compressed; the reader verifies and restores their original bytes. The portable kit contains the originals directly. |
| `evidence/revision-verification.json` | Tested interactions, source integrity and explicit verification limits for this revision. |
| `evidence/frame-index.json`, `evidence/frames/` | 25 original selected recording frames and their timestamps. |
| `evidence/video-study.md`, `evidence/source-evidence.md` | Original studies. Later corrections are in the catalog and precision evidence; an early interpretation is not authoritative over a recovered owner. |
| `AGENTS.md` | Mandatory evidence and integration rules for continuing work. |

Required sibling dependencies are included under `dist/assets/` and `dist/demo/`. Keep them when moving the reference. The obsolete `extra-specimens.js` and its mock styles have been removed.

The repository scripts `build-source-contracts.py`, `update-reference-evidence.py` and `package-reference-kit.py` maintain the normalized contract, original source index and reproducible kit. The ZIP has a SHA-256 manifest and validates its local browser dependencies and evidence hashes. The separately browsable source documents are compressed on the hosted site and opened by a verified source reader. Their unchanged originals are retained in `reference-source/` and included directly in the portable kit. The published download is delivered in bounded parts and assembled into the same single ZIP only when requested; the portable kit omits those download parts. The complete local archive is generated under `artifacts/`, while the published parts are tracked with the project.

## Codex workflow

1. Read `AGENTS.md`, `precision-index.json` and the selected family’s complete evidence file.
2. Identify the actual owner and active platform/runtime state. Read its source files through the source index.
3. Check every relevant property and state against source; use a measured original video fallback only when needed.
4. Inspect the current implementation linked from the family. Do not reuse a superseded approximation from the historical study.
5. Preserve the game behavior where applicable. Adapt ERP transaction ownership, validation, persistence and narrow-screen containment explicitly.
6. Verify the actual affected interaction, including interruption, limits, return state and cleanup. Update the audit with the scope tested and remaining differences.

## Isolation and ERP semantics

This reference never imports SuiteStore, mutates ERP stock or orders, emits ERP transaction events, or writes to the ERP notification tray. Its workflow data is an in-memory inspection fixture. Display preferences use separate reference keys.

ERP validation, ordinary save/copy/filter feedback and similar temporary messages remain outside the notification tray. Actionable tasks and durable receipts follow the existing explicit retention policy. Read, resolve and dismiss remain distinct. Native appearance does not justify changing business semantics.

## Remaining reproduction limits

- Some dynamic artwork, localized tables and protected resource blocks are absent from the supplied decodable material. Their precise gaps and recording substitutes are listed by family. No protected-resource bypass is attempted.
- Unity shader output, SDF rasterization, 3D cameras and runtime-generated scene composition are not identical to browser HTML rendering. A source value alone does not prove pixel equality.
- Authority-reward inspection supports the source pager, snap and drag behavior while preserving current authority. Ability progression uses measured camera endpoints where the character-specific camera payload is absent. The character model and HG_UI_BEND vertex deformation remain unrendered; missing growth/localization tables, protected cost illustrations and keyword popups constrain further detail/upgrade behavior. The supplied detail layout expands its 148-unit preferred title, while the older recording uses tighter spacing; the authored source layout is preserved and the discrepancy is documented. Some database/document destinations retain the caller and explicitly expose a missing destination.
- Native canvas fitting preserves geometry but can make dense desktop compositions small on a phone. Inspector zoom is a viewing tool; ERP controls separately retain usable touch sizes.
- The existing WebGPU float16, HDR/P3 detection and fallback renderer remains an ERP browser extension. Physical HDR luminance and moving between real HDR/SDR monitors have not been verified in the available preview.
- Passing tests establishes the tested logic and packaging guarantees. It does not establish that every game screen, state, material or font pixel is identical.

## 14 December update

Read [revision-notes-2026-12-14.md](revision-notes-2026-12-14.md) for the earlier daily-task and loading update. Native Endfield now includes Daily task milestones. ERP adapted adds Stock allocation and uses exact typed discounts. Loading studio is a separate tab with twenty general indicators organized by ERP wait type. The letter-based collection has been removed. Whole-control switches, contextual comparisons, source shadows, dropdown direction/scrolling, reserved rails and selection paint are shared across affected specimens.

## Capsule consistency and outline-trail update

Read [revision-8-notes.md](revision-8-notes.md) for the shared touch-target correction and component ownership audit. Its font-outline study is historical and was removed in revision 9.

## General waits and curated ERP icons

Read [revision-9-notes.md](revision-9-notes.md) for this update. [loading-studio-guide.md](loading-studio-guide.md) describes wait-type filtering and the shared indicator API. The current icon selection is recorded in `erp-icons.json`; `erp-icon-guide.md` explains its source comparisons, reconstruction and reuse.

## Historical revision 10: shared dropdowns and restored domain icons

Read [revision-10-notes.md](revision-10-notes.md) as historical context. That revision established contextual dropdown appearance, added search-policy and scrollbar comparison controls, and restored domain icons to a 165-entry collection. Revision 11 removes the search and endpoint preview controls, resolves idle-rail behavior and expands the gallery to 174 entries. The source attachment correction remains; [sort-attachment-guide.md](sort-attachment-guide.md) identifies the owner, and `precision-sort-assets/menu-background-evidence.json` separates the current authored-shadow rendering from the historical Gaussian reconstruction.

## Code-owned search and deliberate navigation intent

Search uses code/markup configuration: `auto`, `always` or `never`, with a configurable threshold of eight by default. Small native selectors account for their full option-row geometry. Tables keep flush idle lines. A dropdown with one visible option section hides idle ink in its transparent reserved gutter; a menu with separate visible selected/options sections keeps flush idle lines per fitting section. A compact single-scroller menu follows the one-section rule. Every overflowing section retains the approved moving-thumb padding. See [dropdown-context-guide.md](dropdown-context-guide.md) and [scrollbar-ends-guide.md](scrollbar-ends-guide.md).

Pointer drags and held keys cannot accidentally expand navigation; releasing inside a blocked trigger visit does not open it. Explicit outside interaction dismisses an expanded panel even inside its buffer, while scrollbar drags and intentional keyboard access remain supported. [navigation-intent-guide.md](navigation-intent-guide.md) describes this shared browser interaction owner. The icon collection adds source-identified direction pairs, and the active sort shadow preserves original source alpha samples and nine-slice geometry. Executed checks and remaining limitations are recorded in [evidence/revision-verification.json](evidence/revision-verification.json).
