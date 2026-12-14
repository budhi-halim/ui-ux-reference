# Revision 10 — Shared dropdowns, scrollbar comparisons and ERP domain icons

This revision continues the existing reference and ERP demo. It preserves the
source-first fidelity policy, native and adapted separation, and in-memory
business fixtures. The loading collection remains at twenty general indicators.

## Dropdown selection and search

The default dropdown treatment now follows its surrounding controls. Sharp form
fields use the approved rectangular ERP selector with divider rows. Standalone
selectors and capsule/slider groups use the Endfield capsule. The nearby style
override remains available for comparison; changing appearance preserves the
original select and its value.

Applicable adapted selectors expose three search policies:

| Policy | Search field |
| --- | --- |
| Automatic | Visible when the total selectable option count reaches the configured threshold |
| Always | Visible even for a short list |
| Never | Hidden; keyboard option navigation remains available |

The threshold is a positive integer and defaults to eight. This is an explicit,
configurable ERP choice, not a recovered Endfield constant. Filtering does not
change the threshold count. Changing the policy cannot leave a hidden search
query or focus inside a hidden field. Local configuration can override the
preview preference. Read [dropdown-context-guide.md](dropdown-context-guide.md)
for the reusable API, attribute precedence and context rules.

The original native Shop/Gear specimens keep their source behavior. Search and
business records belong to the adapted selector, not an invented native owner.

## Precise capsule/menu connection

The source hierarchy has a disabled Image on `List`; the enabled `List/BG`
provides the actual menu surface. Painting the disabled square created the
overshoot in the native reference. Detaching the adapted popup from its capsule
created the opposite error: a gap before the capsule.

Both now use the enabled background and their owning capsule geometry. The
adapted menu and live trigger share a top-layer owner while the original select
stays in its form. Up and Down keep their distinct recovered layouts. Automatic
direction chooses available space; explicit Above and Below remain available.
The source reconstruction and original recording at 11:45 are documented in
[sort-attachment-guide.md](sort-attachment-guide.md).

On narrow screens, the adapted sort control shortens its extensible middle
while retaining usable touch height and cap proportions. Long criterion labels
truncate inside their reserved area; option rows can wrap. The full native
inspection composition remains separate from this browser adaptation.

## Scrollbar endpoints and the reference shell

The reference document and its browser-owned navigation, settings and inspection
surfaces use the shared reserved scrollbar treatment. Native game ScrollRects
retain their source controls.

The nearby **Scrollbar ends** switch compares **Inset** and **Flush**. Inset
retains the approved vertical spacing; Flush removes only that spacing. Both
reserve the same rail width. A list or table that fits paints a full-height line;
once content overflows, the same rail carries the moving thumb. Changing the
comparison does not move the content or reserve a different gutter.

Read [scrollbar-ends-guide.md](scrollbar-ends-guide.md) for exact approved
dimensions, local overrides, browser limits and cleanup, and
[reference-shell-scroll-guide.md](reference-shell-scroll-guide.md) for shell
ownership. The two-option unit selector and the data-table fixture provide
convenient no-overflow comparisons. A longer record picker demonstrates the
transition to scrolling.

## ERP domain icon collection

The gallery contains **165 finished SVGs: 163 native sprite reconstructions and
2 currency adaptations**, including **117 additions** in this revision.

| Category | Icons |
| --- | ---: |
| Food, ingredients & plants | 28 |
| Production & equipment | 26 |
| Inventory & packaging | 23 |
| Facilities & utilities | 17 |
| Transfers & logistics | 15 |
| Actions | 14 |
| Status & feedback | 12 |
| Navigation & selection | 10 |
| Records & communication | 9 |
| People & access | 6 |
| Finance & analytics | 5 |

This restores packages, warehouses, stock categories, ingredients, cultivation,
food preparation, machinery, maintenance, utilities, logistics and quality
symbols. Franchise-specific insignia and combat emblems without a clear ERP
meaning remain excluded. Source names, original assets, semantic names, usage
notes and comparison evidence are retained.

The reconstructions use intended geometric lines, circles and smooth curves;
they do not encode raster stair steps as authoring geometry. Transparent holes
remain transparent, source colors and canvas bounds remain intact, and already
enabled bindings use the same canonical SVGs as the gallery. Original asset
bytes and source hashes are unchanged. See [erp-icon-guide.md](erp-icon-guide.md).

## Currency and workflow glyphs

The dollar mark is an **SVG path**, not a font glyph. Its vertical bar is now
centered in the Wuling-frame currency opening, and its stroke uses the same
weight as the Rp construction. Monetary fields, curated files and existing
primitive aliases share one canonical model; no caller keeps a separate dollar
approximation.

The daily-task completion circle/check is reconstructed from its actual source
sprite using concentric geometry and joined straight check arms. Approval and
production progress reuse this glyph. The native reference retains its original
sprite/halo. The adapted disk, business labels and workflow state remain ERP
adaptations. See [daily-progress-guide.md](daily-progress-guide.md).

The shared quantity wrapper also relinquishes its fixed intrinsic width before
fitting the native scene. This allows narrow form columns to contain the control
without changing its source geometry or enlarging the page.

## Verification scope

The current automated results and rendered interaction checks are recorded in
[evidence/revision-verification.json](evidence/revision-verification.json).
The portable reference kit includes the updated modules, guides, SVGs and
unchanged original source evidence.

These checks do not establish whole-game pixel equality, identical Unity/browser
font rasterization, physical phone performance, or physical HDR luminance.
This revision does not add new HDR output claims.
