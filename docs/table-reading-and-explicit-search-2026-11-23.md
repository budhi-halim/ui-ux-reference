# Explicit dropdown search and stable table reading

This is an ERP demonstration and inspiration implementation. Adapt the shared
contracts to the actual ERP's components, data sizes and accessibility support;
do not copy the demo blindly. These interaction improvements are applicable to
both visual styles. The frozen approved comparison is intentionally unchanged.

## Dropdown focus is intentional

Opening a picker by tapping, clicking, Enter or Space focuses its non-editable
options list. It does not focus the search input or request a software keyboard.
This applies to single-select and multi-select fields throughout the demo.

Selecting multiple options keeps existing focus. Removing a selected chip
focuses an adjacent surviving chip or the list; Clear returns to the list.
Clearing search preserves an existing editing session, but does not start one.
Tapping the search input, or explicitly typing a character from the trigger/list,
starts search. Arrow keys, Home/End, Enter/Space, Tab and Escape remain usable.
The list announces its active option through aria-activedescendant. Its existing
inset active-option keyline supplies keyboard focus feedback.

The viewport fitting, outside-interaction exit animation and reduced-motion
rules from responsive-controls-and-direction-2026-11-23.md still apply.

## One semantic table, one stable scroll area

Table headers and rows remain in the same native table and share one column
grid. Existing suite-scroll/table-scroll wrappers own native vertical and
horizontal scrolling; the opaque thead stays at the top of this scroll area.
The header is not a separate copied table, and tbody is not changed to a block.

The scroll area reserves its vertical scrollbar gutter before scrolling is
needed. Its height cap uses the viewport plus the measured application and
comparison bars. Short tables keep their natural height. Explicit
data-table-viewport="register" on Sales, Finance and report record tables keeps
the reading area's height constant through paging, including a short last page.

Each register has deliberate column widths and a minimum readable table width,
so different records or sort orders do not recalculate its column layout.
Narrow screens scroll the table horizontally instead of squeezing amounts or
letting the whole page overflow. Table scroll areas have accessible names and
keyboard focus; native scrolling is preserved.

Header height is measured for scroll padding. Focus visibility accounts for
the sticky header's actual occlusion, so focused row controls and their detached
outlines are revealed below it. Existing outline thickness and clearance remain
unchanged. Printed tables return to natural height and nonsticky headers.

Shared behavior covers Finance invoice/payment registers, Sales, report source
records, Purchasing, inventory/materials, movements, contacts, production lists,
BOM and team tables. Order preview/review and report order-detail tables also
use the shared wrapper. Print-only invoice documents remain exempt.

## Sorting and paging without transient overflow

Previously, translated native rows could enlarge scrollable overflow during an
animation, then shrink it when the animation ended. Automatic table column
sizing also changed widths between sort orders.

The actual table now always owns its final layout. Table motion is painted in
a bounded decorative layer with paint containment. This layer cannot extend
the real scroll area, intercept input, or replace the semantic table. It is
aria-hidden and inert. IDs, form names and application hooks are removed;
interactive controls become visual-only representations. Live editable grids
use a brief fade instead of duplicating editors.

Sorting retains row movement and paging retains the actual control direction.
Rapid updates cancel the previous projection and start from the displayed row
positions. Route changes, resizing, reduced-motion changes and interaction with
a live row clean up the projection and restore the original opacity. Reduced
motion uses the live table's short opacity transition.

## Verification

- 24 checks against actual dropdown functions cover explicit focus and keyboard
  navigation, including selection, chip removal and clearing.
- 26 existing popup geometry/lifecycle checks still pass.
- 18 checks against actual table-motion functions cover projection bounds,
  scroll offsets, unchanged live geometry, sanitization, directional movement,
  interruption/cleanup, checkbox visuals and editable-grid exclusions.
- Browser: opening single/multiple pickers, choosing options, removing chips
  and clearing selections kept focus on a non-editable element. Explicit search
  still filtered the options.
- Browser: Finance sort changes kept the same 1185px content width, 655px scroll
  area height and column widths, including during active row animation.
- Browser: Finance paging from eight-row pages to its one-row final page kept
  the table bottom and pager position identical.
- Browser: a 50-row report scrolled 3636px to its last row while its header stayed
  at the scroll area's top. Dark-mode header contrast was also checked.
- Changed JavaScript syntax, HTML entry parity, whitespace and all 68 approved
  baseline file hashes were checked.

Viewport tests are not a claim of physical iOS/Android keyboard testing. The
focus contract itself now avoids focusing any editable element on picker open.

Primary references:

- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/scrollbar-gutter
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position
- https://www.w3.org/TR/css-overflow/
