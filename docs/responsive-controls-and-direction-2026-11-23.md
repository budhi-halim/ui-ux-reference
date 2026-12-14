# Responsive controls and spatial motion — 23 November 2026

This revision supersedes the closed recipient-tray layout and immediate dropdown dismissal documented in `searchable-controls-2026-11-23.md`. The demo remains an inspiration/adaptation reference, with browser-local sample data. The approved comparison snapshot remains unchanged.

## Mobile layout

KPI grids choose their columns from a usable minimum card width. Full rupiah values stay visible; cards stack on narrow screens, and display typography responds to each card's width. This applies to shared ERP statistics, Finance aging cards, and Reports statistics. No monetary value is silently truncated or hidden. Very long values can wrap as a final fallback. Sales and Stock Movements date fields wrap before the calendar affordance crowds the date text, and the report filter layout responds to its actual panel width.

## One-line multi-select fields

The Sales product filter is one ordinary field, not two stacked areas. Its closed value joins selected names with commas and uses CSS ellipsis when they do not fit. The full string is retained in its accessible name/title. Other compact categorical filters retain their name/count summaries. All multi-selects show complete removable selections only within the open searchable popup. Selection never changes the closed field height.

## Viewport and keyboard lifecycle

The previous implementation closed a dropdown on every window resize and every outside document scroll. Mobile browsers can produce those events while showing the keyboard and revealing a focused search field. Treating that geometry as an outside user action dismissed the dropdown and keyboard together.

The revised policy distinguishes intent from geometry:

- Outside pointer, wheel, touch-move, focus, scroll-key and route actions dismiss.
- Internal option/selection scrolling stays open.
- Window and visual viewport resize/offset changes reposition the popup.
- A bare page scroll while the popup owns focus repositions it; explicit outside scrolling gestures still dismiss through their own handlers.
- No guessed delay after opening, viewport-resize suppression timer, or disabled keyboard is used.

Calendar popups follow the same policy. Choosing a date after opening with its icon returns focus to the icon, avoiding an unsolicited keyboard reopen. Opening from the editable date's Arrow Down shortcut returns focus to that editor instead.

## Content-sized popups and persistent rails

The popup width is set before measuring the actual wrapped option and selected-chip content. There is no fixed 440px overall cap or 66px selected-tray cap. If either side fits all content, use a fitting side; otherwise use the larger available side. On very short screens or when a keyboard puts the trigger outside the visible viewport, use an inset viewport panel. Measurements use `visualViewport` bounds when available.

Search and actions retain their own space. Selected chips receive their natural height when everything fits; when constrained, space is shared with the option list so both remain accessible. Search and selection changes remeasure the content. The frame is clamped to the visible viewport.

Scrolling remains native, with the existing theme scrollbar styling. If content fits, a noninteractive decorative thumb fills the reserved gutter, so the rail remains visible. It is removed when native scrolling is needed. The selected-region border is included in height allocation to avoid a spurious one-pixel scroll range.

## Every close uses the exit lifecycle

Outside interaction, Done, Escape, single selection, route changes and other normal dismissals use a short exit animation. The panel becomes inert immediately, so it cannot block the action underneath while fading. Focus is released/restored with `preventScroll` before leaving the top layer. Completion guards prevent an old animation from hiding a rapidly reopened panel. Normal exit is 140ms with a small movement; reduced motion uses an 80ms opacity fade. Switching to a new dropdown finalizes the old shared surface before reusing it.

## Direction follows the actual controls

The shared motion layer measures rendered control rectangles at interaction time. Same-row controls imply a horizontal primary axis. A vertical arrangement or a move to another wrapped row implies a vertical axis. The sign follows the target's actual position relative to the current control, and reverses for previous/back.

This is applied to workspace routes, table pagination, Purchasing Table/Workflow, Finance Invoices/Payment ledger, Planning modes and week arrows, Reports tabs, production stage inspection and calendar month changes. Main module navigation uses its vertical arrangement. Smaller cross-axis accents remain, but the primary movement is dominant. Sorting/filtering retain their existing record-position transitions. Calendar titles and arrow controls stay still while the days grid changes. Reduced motion retains brief opacity feedback without translation.

Key APIs: `TerminalMotion.direction.between`, `.forRoute`, `.forUpdate`, `.translation`, and `SuiteUI.enter`. Callers should use the shared geometry/intent model rather than hard-code a desktop X or Y assumption.

## Verification

- 26 assertions against actual dropdown functions cover natural heights above the former caps, wrapped measurements, side choice, viewport constraints, scrolling intent, exit animation and rapid reopen.
- 26 assertions against actual calendar functions cover keyboard viewport changes, lifecycle, focus destination, reduced motion, forward/reverse month movement and responsive/reversed arrow arrangements.
- 13 assertions against actual motion direction functions cover horizontal/vertical/reverse layouts, wrapped rows, differing control sizes, responsive remeasurement and dominant-axis translations.
- Browser preview confirmed a 340px CSS layout with no horizontal page overflow and a full `Rp128.835.000` value fitting its card.
- Opening a search at 340×234 and changing to 454×312 retained the open popup, query and focus, with its frame inside the viewport.
- Purchasing's three statuses and selected chips fit without scrolling when room permits. A longer product popup used 492px of the available above-trigger space, exceeding the former cap while staying inside the viewport.
- Inventory Materials → Stock Movements used X+16px; the reverse used X−16px. Module navigation used Y. Finance paging exposed dominant horizontal transforms and retained the page's scroll position.
- Entry HTML mirrors, changed JavaScript syntax, diff whitespace and all 68 approved-snapshot hashes were checked.

The automated and desktop-browser checks exercise the mobile geometry contracts, but are not a claim of testing a physical Android/iOS keyboard. Validate production-device combinations against the ERP support matrix.

Primary references:

- [MDN VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport)
- [Chrome viewport resize behavior](https://developer.chrome.com/blog/viewport-resize-behavior)
- [MDN inert](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/inert)
- [MDN Animation.finished](https://developer.mozilla.org/en-US/docs/Web/API/Animation/finished)
