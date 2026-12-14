# ERP icon collection

The demo now exposes **174 selected icons**: **166 reconstructions of recovered native sprites**, **one native runtime direction state**, the **Rp / $ currency adaptations**, and **five explicitly labeled ERP direction counterparts**. The collection includes the production, food, plant, packaging, stock, facility and logistics symbols that are useful for Sweet Times, alongside common application controls.

Every selected entry has a ready-to-use, standalone SVG. There are no on-demand traces, bitmap images inside SVGs, unresolved source entries, or font dependencies in this collection.

## What is included

| Group | Typical uses |
| --- | --- |
| Actions | Add, subtract, edit, copy, paste, delete, save, confirm, cancel, close, exchange, start and pause. |
| Navigation & selection | Search, filter, applied filters, both sort directions, menu, grid, more actions and paired direction indicators. |
| Status & feedback | Selection, success, attention, warning, contextual help, time and prohibited actions. |
| People & access | User accounts, locked and unlocked records, and settings. |
| Records & communication | Folders, record lists, messages, locations, document import, export/share and business collections. |
| Inventory & packaging | Warehouses, carried stock, finished goods, raw materials, component categories, bottles, packages, bags, stock holdings and receiving goods. |
| Production & equipment | Workshop tasks, maintenance, assembly, grinding, mixing, filtration, heating, concentration, evaporation, sheet processing and throughput. |
| Food, ingredients & plants | Food and beverage categories, ingredients, leaves, botanical materials, cultivation, seed collection, irrigation, recipes, kitchen roles, prepared products and serving. |
| Facilities & utilities | Production premises, kitchen and shop locations, work tables, water, gas, vapor, tanks, pipes, pumps, power and humidity. |
| Transfers & logistics | Full/partial stock transfer, transfers to warehouse or production, conveyor flow, merging and splitting routes, loading/unloading ports, cargo and fragile handling. |
| Finance & analytics | Rupiah and US-dollar marks on the adapted bill frame, capacity comparisons, proportions and direction of change. |

Labels describe a proposed ERP use. They do not change the original source identity. The details panel records the recovered game path, bundle, object ID, original hash, dimensions and reconstruction method.

Use a text label with an icon whenever the meaning is not obvious in context. The native circular action suffixes are useful inside the source-style action buttons; their presence does not change the associated business operation.

## Ascending and descending: the actual source rule

Endfield has both directions. `SortNode.RefreshIncremental` does not load a separate ascending PNG: it sets the direction image's Y scale to **−1 for ascending** and **+1 for descending**. This reflects both the arrow and the ordering of the three bars. The recovered SortNode view binds `icon_order01.png`, a **50 × 50** sprite. The gallery exports both native states as **Sort selector · ascending** and **Sort selector · descending**.

The earlier gallery icon is a distinct **52 × 52** action-suffix sprite, `icon_suffix_sort_down.png`. Its approved descending geometry is unchanged. **Sort suffix · ascending** is the matching reflected ERP counterpart. Its detail panel states that the reflection follows the native SortNode rule while the 52 × 52 suffix orientation is an adaptation. It is not presented as a recovered ascending PNG.

The native Lua, view reference, Image object and sprite identity are recorded in `erp-icon-evidence.json` under `pairAudit.nativeAscending`. The original source image remains unchanged. When inspecting a reflected variant, the source comparison applies the stated reflection to the original pixels and labels that orientation.

## Counterpart audit

| Pair | Current collection |
| --- | --- |
| Sort selector ascending / descending | Both native runtime orientations of the 50 × 50 source image. |
| Sort suffix ascending / descending | Approved 52 × 52 descending sprite plus its explicit ERP reflection. |
| Dropdown caret up / down | Approved downward geometry plus an ERP upward reflection. |
| Back / forward arrow | Approved backward geometry plus an ERP forward reflection. |
| Double chevron up / down | Approved upward geometry plus an ERP downward reflection. |
| Trend up / down | Approved profit/loss triangle plus an ERP downward reflection. Caller owns semantic color. |
| Copy / paste | Both recovered native sprites; Paste has been reconstructed and added. |
| Import / export-share | Native blueprint suffix and native share symbol, labeled for their proposed ERP actions. |
| Add/subtract, confirm/cancel, lock/unlock, start/pause, filter/applied filter | Already present; retained. |
| Assembly/disassembly, converging/splitting flow, loading/unloading port, liquid inlet/outlet, empty/held stock | Already present; retained. |

Each listed entry has `counterparts` in the manifest. Direction variants are generated from the original model with a reflection offset derived from its canvas dimensions, so a later correction to the base geometry also changes its counterpart. Pre-oriented variants do not replace the underlying native registry binding: native callers still own their state transforms. Control outlines and disabled styling remain component states rather than duplicate icons.

## What was removed from the demo collection

Character and combat art, franchise-specific emblems, controller keycaps, painted three-dimensional item illustrations, decorative labels, control-background layers, duplicate aliases, missing resources and non-image records are not exposed as ERP icons. The challenge-completion insignia is an example of an excluded franchise emblem. Native package, category, factory, plant and food symbols remain appropriate because they have recognizable ERP uses. These remain in the original evidence or runtime dependencies where needed by the native reference.

The source calendar with a prominent yellow question-mark badge was considered and excluded: it implies an uncertain date rather than ordinary date selection. The similarly named calendar-time sprite is an hourglass with a small clock. Neither is relabeled as a generic calendar.

Useful source semantics determine the scope. It is not limited to generic website navigation icons, and additions do not need to meet a target count.

The full raw archive is not a second gallery or a fallback view in the demo. A new ERP icon should meet the same relevance and geometry review before being added.

## Reconstruction method

Original authoring SVGs were not supplied. The recovered sprite dimensions and RGBA pixels are the primary evidence for these reconstructions.

The geometry is built from mathematical circles and arcs, rectangles, measured straight edges, and short smooth Bézier paths where needed. We do not preserve a bitmap's anti-alias stair steps as hundreds of polygon vertices. The source bounds and padding are retained.

The pass includes specific corrections beyond the earlier broad auto-traces:

- True circles and right-angle handle geometry for search.
- Straight centered quantity marks and clean check/cross geometry.
- A clock whose ring and hands are fitted separately to their source positions.
- The small inset slot in the save glyph.
- A continuous warning-triangle apex and the source's rounded triangle corners.
- Smooth question-mark curves with the source proportions.
- Correct negative spaces and rounded lower corners in the receiving-goods icon.
- Consistent rectangular basket bars, sort bars and pencil-cap edges.
- A pause glyph measured independently of its broad soft shadow. The shadow is a separate smooth SVG layer; it is not a contour of blurred pixels.
- Mathematical circles for stock splits, inventory category marks, droplets, conveyor rollers, process particles, utility ports and inspection marks.
- Explicit rectangles and straight edges for warehouse sub-boxes, stock holdings, package/cargo slots, factory frames, pitcher handles, supply ports and food containers.
- Separate food silhouettes and rounded frames with transparent negative spaces, including prepared-meal and soup categories.
- Native multicolor layers for the cake category and humidity badge.
- A dollar mark whose vertical bar is centered on the bill aperture and whose stroke weight derives from the Rp letter stem. Both currency marks are SVG paths, with no font dependency.

The native green success color and the multicolor cake/humidity badge layers are preserved. Most other native source glyphs are white, including the direction variants. The currency variants use `currentColor`, and the icon gallery initially shows them on a light backdrop. Their original Wuling motif is a design comparison, not a claim that the Rp or dollar mark exists in the game.

## Reuse in the ERP

The selected metadata lives in [`erp-icons.json`](erp-icons.json). The SVG files are in `vector-assets/erp/`; their friendly filenames remain stable.

For a decorative icon beside a visible label:

```html
<button type="button">
  <img src="./reference/vector-assets/erp/save.svg"
       width="24" height="24" alt="" aria-hidden="true">
  <span>Save purchase</span>
</button>
```

For a standalone meaningful image, give it a descriptive alternative. For an icon-only button, the button needs an accessible name; the image itself can remain decorative.

Each SVG also contains a reusable `#icon` group:

```html
<svg viewBox="0 0 52 52" aria-hidden="true">
  <use href="./reference/vector-assets/erp/save.svg#icon"></use>
</svg>
```

Read `w` and `h` from the manifest rather than assigning the same `viewBox` to every icon. For example, subtract is intentionally a 28 × 4 sprite. Display it inside a centered outer icon box instead of stretching that thin glyph to a square. Native source owners keep their own layout and stretch rules.

The root SVG has `preserveAspectRatio="none"` to preserve the original bitmap behavior when an existing native owner intentionally stretches a sprite. A general ERP icon box should preserve the intrinsic aspect ratio with `object-fit: contain` or an outer SVG with the correct `viewBox`.

White monochrome source glyphs can be used as CSS masks when their source owner uses a tint. Keep the original SVG for multicolor or shadowed glyphs. Do not indiscriminately recolor the green success icon, cake tile, humidity badge or dark pause shadow.

Internal masks and filters are named per icon. Downloaded SVGs are self-contained and refer only to their own definitions. External `<img>` / `<use>` references are preferable when the same icon appears repeatedly.

## Shared native bindings

The existing runtime registry owns native source resolution. The selected icons that were already enabled in that registry use these curated files through the same owner. Their original bundle/object identity, file aliases, dimensions, border metadata, PPU, pivot and caller tint remain separate.

A catalogue entry does not automatically activate a replacement in every native scene. `source.runtimeBindings` and `source.runtimeFiles` record the existing bindings. `vector.runtimeSafe` records whether that source was already enabled for native replacement; a false value does **not** mean the standalone SVG is missing or unusable in an ERP component.

## Rebuild and verify

The reviewed authoring geometry and measured parameters are committed in:

- `scripts/vectors/erp-icon-models.json`
- `scripts/vectors/curate-erp-icons.py`

The builder uses Python's standard library. It reads the recovered source inventory, verifies original hashes, and writes the SVGs, public manifest and evidence record. The Rp and dollar primitive aliases are generated from the same canonical models; their derived transport hashes in the source inventory are refreshed together. Original images and original hashes are unchanged:

```sh
python scripts/vectors/curate-erp-icons.py
python scripts/vectors/curate-erp-icons.py --check
```

The check verifies exact output bytes, source hashes, native viewBoxes, XML element allow-lists, unique internal IDs, local resource resolution, absence of bitmap / script / external resources, and the reusable `#icon` group. It also rejects stale SVG files in the curated output directory.

[`erp-icon-evidence.json`](erp-icon-evidence.json) records each source, reconstruction method, fitted parameters, hashes and original-size comparison metrics. All selected source / vector pairs were visually inspected enlarged. The glyphs were refined when the first fit introduced incorrect corners, incomplete holes, or confused foreground pixels with source shadows.

The native reconstruction metrics are measured with librsvg at the original sprite dimensions. Currency substitutions deliberately have no native pixel-match score: Rp and dollar are ERP adaptations of the bill motif. A thin antialiased edge can cross the alpha threshold and affect silhouette overlap even when its RGBA error is small. These metrics and visual comparisons support the specific reconstruction; they are not a claim of identical output from every browser, screen, scale, Unity shader or material.
