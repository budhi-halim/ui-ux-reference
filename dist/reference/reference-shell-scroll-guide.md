# Reference-page scrollbars

The reference page itself uses the same approved scrollbar as the ERP. The
previous implementation applied the shared helper to selected tables, menus
and desktop sidebars, but left the document and several inspection surfaces
with browser-default scrollbars.

## One shared owner

`reserved-scrollbar.css` owns the existing approved 12px rail, 6px visible ink,
3px inset, 2px track end margins, 32px minimum moving thumb and theme colors.
These are earlier ERP/browser adaptations from `demo/scrollbars.css` and
`demo/search-controls.css`; they are not claimed as native game dimensions.

`reserved-scrollbar.js` keeps native scrolling in charge of wheel, touch,
keyboard, track clicks and thumb dragging. The real scroll owner supplies its
content extent. No second scroll position or synthetic drag loop is created.

When there is no vertical travel, the reserved gutter displays the approved
full-height line. In browsers with scrollbar pseudo-elements, the line is
painted inside the actual track. This also works for the document gutter,
which lies outside the page's paintable content area. A DOM overlay there
would be clipped or would cover content. The existing decorative fallback is
retained for element scrollers on other engines; standard scrollbar properties
and forced-color mode remain native browser fallbacks.

The reference document has its scrollbar class before its first paint. Its
reserved gutter therefore does not appear only after the catalog loads.

The default table/browser-surface rule is **flush idle, padded moving**. A single-section fitting dropdown instead removes both the idle rail and its gutter; a dropdown with separate selected/options sections keeps visible idle lines in each section. The full-height line
reaches both vertical endpoints when there is no travel. When content scrolls,
the moving thumb retains the approved 2px track margin and 3px thumb inset.
The rail remains 12px and the ink remains 6px; horizontal geometry is unchanged.
The retired comparison control is absent from preview settings. See
[scrollbar-ends-guide.md](scrollbar-ends-guide.md) for state ownership, reuse,
browser limits and behavioral tests.

## Which surfaces use it

`reference-scrollbars.js` registers the browser surfaces used across the tabs:

| Surface | Ownership |
| --- | --- |
| Standalone document and the embedded reference document | Reserved vertical rail with real document scroll measurements. |
| Family navigation | The sticky sidebar on desktop; the contained family list on mobile. |
| Source inspection viewports | Browser fit/zoom/pan wrappers outside the native scene. |
| More settings, source-property inspection and copy fallback | Their own scrollable browser panels. |
| Adapted textareas and outer confirmation viewports | Browser overflow around the adapted control/content. |
| Reference tab strip | Shared appearance only; no unused vertical gutter. |
| Adapted tables, option popups and icon comparison panes | Their existing component-owned instances of the same helper. |

This registration is explicit. It does not select every overflowing descendant
of a native scene. Inventory, filter, item-information and workflow ScrollRects
keep their source-owned masks, track artwork and bindings.

The registry follows lazy specimen mounts and responsive navigation changes.
It releases detached owners, observers and pending measurements, and restores
them when the document returns from the browser's back/forward cache. Changing
a family does not replace the navigation list merely to repaint a scrollbar.

## Verification scope

The document-owner tests cover no-travel/overflow transitions, real document
scroll events, unchanged viewport geometry, absence of a document overlay,
abort cleanup and retention of the first-paint class. Existing element tests
cover the no-travel line, reserved rail and cleanup. Browser review should also
check the standalone page, embedded reference, desktop/mobile navigation,
zoomed inspection, light/dark appearance and a dropdown/table with and without
vertical travel. These tests do not claim that all browser engines paint native
scrollbar pseudo-elements identically.
