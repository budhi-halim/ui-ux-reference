# Revision 11 — dropdown policies, table sizing and navigation intent

This revision continues the existing approved demo. It changes shared owners rather than adding a second selector, scrollbar or navigation implementation.

## Search is configured in code

`dropdown-search-policy.js` remains the shared policy for both business dropdown appearances. Installation defaults, per-select data attributes and `configure()` provide `auto`, `always` and `never`. Automatic uses the full selectable count before filtering and shows search at or above the configured threshold; the default remains eight. The mode and threshold are absent from nearby and advanced preview controls, settings exports and newly generated links. Legacy saved values cannot override component policy.

Read [dropdown-context-guide.md](dropdown-context-guide.md) for the API and precedence. Small page-size menus use the default non-searchable behavior while larger record lists still expose search.

## Idle rails follow the visible sections

| Surface | Content fits | Content scrolls |
| --- | --- | --- |
| Table | Flush full-height line | Approved padded moving thumb |
| Dropdown with one visible option section | Hidden idle ink; transparent reserved gutter | Approved padded moving thumb |
| Dropdown with separate visible selected/options sections | Flush full-height line in each fitting section | Approved padded moving thumb in each overflowing section |

The current visible sections own this decision. A hidden selected-options tray does not count, and a compact menu combined into one scrolling sheet follows the one-section rule. Both Endfield and ERP business dropdown styles use this policy. The rail stays 12 px wide with 6 px ink where visible; moving thumbs retain the approved 2 px track-end margin and 3 px vertical thumb inset. These are existing ERP design values, not claimed game constants. Reserved widths remain stable, with no contrasting empty idle strip. The earlier comparison toggle and its saved/URL overrides have been retired.

Read [scrollbar-ends-guide.md](scrollbar-ends-guide.md) for ownership, code reuse and engine limits.

## Sidebar intent

Incidental pointer entry during a held mouse button or keyboard key cannot open the rail. Releasing that input while still over the trigger does not promote the visit; fresh leave/re-entry is required. An explicit outside click or keypress dismisses an expanded panel against its actual bounds, even inside its scrollbar-targeting buffer. Drag gestures remain distinct, and scrollbar-origin drags retain protection. Keyboard focus into navigation and the explicit open control remain available.

The host and same-origin embedded reference share the same gesture classification. A drag that begins in a search field cannot become a navigation-scrollbar drag merely by crossing the panel. Native text-input capture may delay pointer entry until release; that delayed event also remains blocked. The existing scrollbar-sized release buffer and existing drag tolerance are reused. This is a browser interaction adaptation, not a claim about game input code. Read [navigation-intent-guide.md](navigation-intent-guide.md) for lifecycle and keyboard details.

## Table selector and source shadow

The standalone page-size selector uses the same native selector owner as other business menus. Its shared width calculation accounts for both the caption and the complete option row, including the selected marker and checkmark. It measures the full option set in the actual rendered fonts, rather than letting the selected value “5” dictate a menu too narrow for “10” or “20.” Any code-enabled search field and footer also contribute to intrinsic width. Viewport containment remains active. The source marker, capsule and font geometry retain their owning values. The width probe measures the rendered scrollbar gutter, and the idle-hidden WebKit reset preserves custom rail geometry rather than changing to a platform-sized rail.

The recovered SortNode shadow is encoded in the active background sprite; the owner has no separate shadow component or authored blur-radius value. The active renderer now combines the **original black-shadow alpha samples** with the existing smooth SVG fill. It preserves the **98 × 98 canvas and 45-unit nine-slice borders**, original tint and padded owner offsets. Both native and adapted menu surfaces use this shared treatment. The prior Gaussian reconstruction remains historical evidence and is no longer used by these renderers.

This preserves the source's actual softness rather than promising a new, arbitrarily sharper shadow. The bitmap is used only for authored soft shadow samples; the solid contour remains scalable vector geometry. Read `precision-sort-assets/menu-background-evidence.json` under `activeRendering`, alongside [sort-attachment-guide.md](sort-attachment-guide.md).

## Icon counterparts

The icon collection now has **174 finished SVGs**: **166 native sprite reconstructions**, **one native runtime state**, **two currency adaptations**, and **five ERP direction counterparts**. All **165 previously approved SVG files remain byte-for-byte unchanged**.

Endfield's `SortNode.RefreshIncremental` uses the 50 × 50 `icon_order01` sprite and a vertical local-scale flip for ascending. It reflects the arrow and the bar order together. The gallery exposes this native pair as **Sort selector · ascending/descending**. The existing 52 × 52 action-suffix descending glyph remains separate; **Sort suffix · ascending** is its explicitly labeled ERP counterpart.

The other additions are an upward caret, forward arrow, downward double chevron, downward trend indicator, native Paste, and native Export/share. Eighteen counterpart relationships are recorded, including the existing lock/unlock, add/subtract and production/logistics pairs. Direction exports derive from their approved base geometry and do not replace untransformed native bindings, so callers cannot accidentally reflect an already reflected source twice. Source comparisons distinguish native runtime orientation from an ERP direction adaptation. Read [erp-icon-guide.md](erp-icon-guide.md) for the exact ownership and reuse details.

## Verification scope

All **179 automated tests pass**, along with reproducible icon and native-shadow checks. Desktop and phone-width browser checks cover the reported selection gesture, actual navigation scrollbar dragging, fitting/overflowing menu transitions, page-size text and stable table dimensions. Detailed executed results are recorded in [evidence/revision-verification.json](evidence/revision-verification.json). This document records implementation and source findings; it is not itself a claim that every described browser state has passed. The publishing pass records final desktop/mobile integration and package results there. The icon builder check and seven targeted icon tests passed during this work, and the nine additions received enlarged source/vector comparison. Original source bytes remain unchanged. Browser and Unity antialiasing can differ, and this work does not certify every game screen or physical HDR behavior.
