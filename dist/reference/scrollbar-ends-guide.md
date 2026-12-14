# Idle and moving scrollbar endpoints

The chosen ERP behavior depends on the surface:

| Surface | Content fits | Content scrolls |
| --- | --- | --- |
| Table or other browser surface that reserves a visible rail | Flush full-height line | Approved padded moving thumb |
| Dropdown with one visible option section | No scrollbar and no reserved gutter; options use the full available width | Approved padded moving thumb |
| Dropdown with separate selected-options and available-options sections | Flush full-height line in each fitting section | Approved padded moving thumb in each overflowing section |

Both Endfield and ERP business dropdown styles follow this policy. The current visible section count owns the decision; a selected-options tray that is hidden does not count as a visible section. If a compact viewport combines the menu into one scrolling sheet, that sheet follows the single-section rule.

A single-section fitting menu reserves **zero** scrollbar space. Its row background and selection highlight extend through the released space to the normal content edge, retaining the source list insets and checkmark padding. Native `overflow-y: auto` and `scrollbar-gutter: auto` allocate a rail only when real scrolling is needed. This replaces the earlier transparent-but-reserved gutter.

The outer popup width remains stable: it is measured from the full option set and the existing caption, option, arrow and search/action requirements, independently of the current filter results. The invisible native-width probe continues to reserve a real rail so a later overflow state remains correctly sized. Filtering changes the usable **inner** width, not the popup or field width. Tables and multi-section menus continue to reserve their rail. The earlier Inset/Flush preview comparison is removed; appearance settings and links do not control this decision.

## Geometry and provenance

The previously approved ERP scrollbar uses a 12px reserved rail, 3px lateral transparent thumb border, 6px visible ink, 2px track-end margin and a 32px minimum moving thumb. These values come from `demo/scrollbars.css` and `demo/search-controls.css`. They are approved browser design values, not game constants.

| Property | Content fits and uses an idle line | Content scrolls |
| --- | --- | --- |
| Reserved vertical rail | 12px | 12px |
| Visible ink width | 6px | 6px |
| Lateral ink inset | 3px | 3px |
| Vertical track margin | 0 | 2px at each end |
| Vertical thumb inset | 0 | 3px at each end |
| Visible end gap for an idle/full-height line | 0 | Not applicable; thumb follows scroll position |

When the content fits, the shared owner paints the full-height line in the existing native gutter only if the owner requests `idle: 'line'`. A single-section dropdown requests `idle: 'hidden'`, which uses native automatic overflow and releases the entire gutter while idle. The idle line is hidden; there is no invisible replacement strip. When content grows, the browser allocates an interactive moving thumb with the approved padding. The outer owner width remains unchanged in both modes; only a single-section menu's inner usable width grows when its rail disappears. Horizontal scrollbar geometry is unchanged.

The owner writes `data-scrollable` and `data-scrollbar-state-ends` from real geometry. The CSS and fallback line use that same resolved state; they do not infer overflow from content count. Resize, option/filter changes and table pagination refresh the measurement. No recurring animation loop is used.

Wheel, touch, keyboard, track clicks and dragging remain native. Source-rendered game ScrollRects retain their source owners. Engines supporting only standard scrollbar properties control their own moving-thumb endpoint geometry; forced-color mode retains system styling.

## Reuse

```js
import {mountReservedScrollbar} from './reserved-scrollbar.js';

const scrollbar = mountReservedScrollbar(scrollOwner, {
  host: scrollOwner.parentElement,
  signal: lifetime.signal,
  idle: 'line' // Tables and multi-section menus; single-section menus use 'hidden'.
});

scrollbar.setIdle('hidden'); // One section: no scrollbar AND no gutter while fitting.
scrollbar.setIdle('line'); // A selected-options section is also visible.
scrollbar.refresh(); // After a synchronous content/layout change when needed.
```

The retained `ends` / `setEnds()` code API controls the **idle line only** and defaults to `flush`. A local `data-scrollbar-ends="inset"` is available for a deliberately different embedded context; the demo does not use that override. It never removes the padding from a moving thumb. No appearance setting writes the document override.

Disposal cancels measurements, disconnects observers/listeners and restores controller-owned local overrides without overwriting later external changes.

## Verification

`tests/reserved-scrollbar-ends.test.mjs` verifies single-section fitting/overflow/filter-back transitions, zero-versus-reserved native gutter metrics, stable outer width, multi-section flush idle rails, preserved scroll position, local overrides, restoration and cleanup. Its layout boundary models native gutter allocation; browser review separately verifies actual `offsetWidth - clientWidth` after subtracting borders, row highlight extent, and unchanged popup width. Document and popup tests cover the other owner types. This is not a cross-engine pixel-equality claim.
