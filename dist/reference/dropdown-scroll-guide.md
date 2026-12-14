# Dropdown placement and reserved scrollbars

## Native evidence

The supplied source contains both **SortNodeUp** and **SortNodeDown**. Their
serialized ScrollRects enable vertical movement, disable horizontal movement,
reference real vertical scrollbar objects, and have no horizontal scrollbar.
The owning Gear instance caps the option viewport at 250 native units. The Shop
instance uses 300. `dropdown-scroll-evidence.json` records the exact source files,
object IDs and fields; `precision-sort-evidence.json` retains the complete
source bindings, option geometry, colors and animation provenance.

The recovered `GameSettingCtrl.lua` also implements **position-aware direction
in the game itself**. Every dropdown-open callback calls
`_DropdownAdjustExpandDirection(itemCell)` and then `ScrollToSelected()`.
The method transforms the cell's top edge into the settings scroll-view's local
coordinates and tests whether subtracting the list height stays above the
viewport's lower bound. It uses Downward when that fits, otherwise Upward;
changes the pivot, anchors and masks; and brings the active item to the front.
The mask padding comes from settings configuration, not a numeric margin in
that method. This is a settings-screen owner; it does not change the fixed
upward composition of the recorded Shop owner.

The Native Endfield Shop specimen keeps its original upward opening composition.
The adapted Gear control opens in the browser top layer, so a transformed
specimen, overflowing ancestor, or iframe content container cannot clip its menu.
The popup still fits the current document viewport and the logical modal body.

## Source direction and browser containment

`data-popup-direction="auto"` is the normal business behavior. A complete menu
opens below if it fits; otherwise it chooses the side with sufficient or greater
room. Explicit `up` and `down` preview settings let the user inspect both paths.
If the requested side cannot hold a useful row, a contained sheet keeps all
choices reachable. A forced direction never creates an offscreen inaccessible
menu. Viewport changes, ancestor scroll, and modal entrance transforms update
the measured placement.

The conditional direction and reveal-selected behavior therefore have an
authored game precedent. Choosing the larger remaining side when neither fits,
forced preview directions, contained-sheet fallback and browser top-layer
placement are explicit extensions for browser and modal accessibility.

The compact source-sort popup and its live capsule share one top-layer owner.
The active List/BG reaches behind the capsule; the disabled rectangular List
Image is not rendered. Up anchors the menu bottom to the capsule bottom, with
viewport top15 and total allowance105. Down anchors the menu top to the capsule
top, with viewport top91 and total allowance137. These are distinct source
layouts, not mirrored15/27 edge spaces. Read [sort-attachment-guide.md](sort-attachment-guide.md)
and the revision10 attachment evidence before changing this connection.

Compact ERP fitting shortens the extensible center to preserve a readable44px
browser target where the fixed source segments fit. Native source inspection
retains uniform canvas scaling. Top-layer ownership, narrow-screen fitting and
contained sheets are explicit browser adaptations.

## Dropdown appearance

The adapted reference supports `data-dropdown="native"` and `"approved"`.
Native mode reuses SortNode label geometry, source option colors, checkmark,
selection marker, arrow, capsule cap shapes, viewport limit and alpha timing.
Generalizing the connected criterion capsule into a standalone selector uses
the same two recovered cap constructions. Search, selected chips, the multi-select
selected count and Clear/Done actions, keyboard semantics, business labels and a
44px minimum touch target come from the approved ERP adaptation. These are not
represented as game-source features. Single-select menus have no count footer;
no menu displays an option-inventory count.

Approved mode retains the existing divider menu and inset arrow. Search is a
separate **code-owned** policy available in both styles: Always, Never, or
Automatic at a configurable total selectable-option threshold. No search-policy
configuration controls appear in the demo UI. Both modes retain the real
`select` element as their form/value owner.
Changing the appearance does not replace the selection model or erase values.
Compact unit selectors size their owning column from the longest available option
measured in the rendered font plus the existing source label/arrow insets.
Changing kg to g therefore keeps a stable column width. The approved minimum
5em remains a floor; no fixed replacement width is invented.
Preview selectors follow the same surrounding-control rule: the quick capsule
control group uses native capsules, while the advanced settings form uses the
approved rectangular family. The preview style override applies to business specimens, preserving
the contextual policy of the configuration controls themselves.

Read [dropdown-context-guide.md](dropdown-context-guide.md) for search-policy
configuration, per-control overrides, keyboard behavior and selection retention.
The source-only native SortNode remains its distinct non-searchable game owner.

The source option palette remains pale gray / charcoal selected in both shell
themes, like its recovered owner. The shadow layer is separately switchable.
The live capsule uses smooth surfaces constrained by the original opaque sprite
bounds, with native shadow coverage in a separate layer. It does not use the
old fitted Gaussian or soften the solid contour. Both capsule and panel shadow
provenance are explained in [capsule-shadow-guide.md](capsule-shadow-guide.md).

## Scrollbars and reusable integration

Native source menus contain vertical scrollbar bindings. The approved browser
policy applies to both dropdown styles:

- A single visible option section has no scrollbar **and no reserved gutter**
  when all options fit. Its rows and selection highlight use the entire inner
  width within the original list insets and checkmark padding.
- Separate visible selected/options sections always reserve their rails. A
  fitting section shows the flush full-height line; an overflowing section shows
  the interactive moving thumb.
- All moving thumbs retain the approved vertical padding. Tables also retain
  their flush idle rail. A compact menu combined into one scrolling sheet uses
  the single-section rule.

The shared owner uses native automatic overflow for the single-section case.
The popup's outer width stays based on its full option set, independently of
filtered results. An invisible measurement probe retains the native rail only
for stable intrinsic sizing; the fitting live list does not reserve that space.
The 12px native drag rail and6px visible ink are reused from the approved ERP
scrollbar design. No Inset/Flush comparison control remains in the demo; see
[scrollbar-ends-guide.md](scrollbar-ends-guide.md).

The full idle thumb is decorative, pointer-transparent and hidden from
accessibility APIs. It never overlays content or adds a second interactive
scroll owner. Wheel, touch, keyboard and dragging remain browser-owned.

```js
import {mountReservedScrollbar} from './reserved-scrollbar.js';

const scrollbar=mountReservedScrollbar(scrollOwner,{
  host:scrollOwner.parentElement,
  signal:lifetime.signal,
  idle:'hidden' // One visible section; use line for tables/multi-section menus.
});
// The owner decides its height and whether horizontal table scrolling is needed.
// No wrapper is inserted, preserving existing grid/flex sizing.
scrollbar.refresh();
// Explicit disposal is also supported; abort performs the same cleanup.
scrollbar.dispose();
```

Load `reserved-scrollbar.css`. The dropdown styles already import it. The helper
observes content and geometry, follows preference/font changes, and releases its
observers, animation frame and element when disposed. The table and family
navigation can use exactly the same helper on their real scroll owners.

## Verification

The placement tests cover automatic and forced directions, short owners, and
viewport containment. Scrollbar tests cover transition between no-travel and
overflow states, single-section gutter removal, multi-section/table rail
retention, unchanged outer owner dimensions and cleanup.
Source-contract tests validate the evidence JSON. These checks alone do not
establish browser pixel equality; rendered interaction checks belong to the
integration pass.
