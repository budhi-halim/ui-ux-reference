# Searchable controls and categorical filters — 23 November 2026

This is a browser-local ERP demonstration and adaptation reference. Preserve real ERP data contracts, authorization, validation and business rules when adapting these controls. Do not blindly copy demo state or sample transactions.

## Selection design

All revised-demo select fields use the shared searchable option panel in `dist/demo/search-controls.js` and its stylesheet. The original native select remains the source for form serialization, validity, selected values and change events. Record fields that assign one supplier, customer, product, assignee or status remain single selection. Categorical list/report filters accept multiple selections.

Compact multi-select filters retain a fixed field height: no selections show “All suppliers” or the appropriate unrestricted label; one selection shows its name; several show “2 suppliers selected” or the corresponding category. The accessible name and title include every selected name. Opening the panel exposes a bounded, scrollable tray of removable chips. The Sales product filter demonstrates a recipient-style chip tray that remains visible when closed. Its reserved area keeps the records table in place as selections change.

Multi-select categories include Purchasing supplier/status, Sales status/channel/customer/products, Finance invoice status, Planning stage/assignee, Contacts relationship/status, Team request status, Movements material/type, and Reports channel/product. Sorting, period presets, chart metrics, grouping and other mutually exclusive configuration choices remain single selection.

Filter semantics are OR within a field, AND between fields. No selections mean no restriction. Overlapping status groups do not duplicate records. Report product filters allocate units/value to the matching order lines; ordinary Sales product filters retain full-order values, unless opened from a report with matching-lines mode. Report drill-through, totals and CSV metadata preserve the selected categories.

## Popup lifecycle and keyboard behavior

The manual popover is placed directly under the owning dialog or body, avoiding clipped intermediate containers. Positioning chooses below/above the trigger, or an inset viewport panel on a very short screen. Search remains available even for short option lists. Selected items survive search changes.

Outside pointer, focus, wheel, touch-scroll, scroll, route, resize, window blur and hidden/removal events close the option panel. Scrolling inside the options or selected-chip tray keeps it open. Selection and Escape restore trigger focus with `preventScroll`; outside dismissal does not intentionally restore focus. Escape closes the nested control before its parent modal/router. Arrow keys move the active option; Enter selects/toggles. Multi-select has Clear and Done actions and keyboard exit boundaries. Disabled choices cannot be toggled or removed by Clear.

Normal opening uses a short fade and four-pixel movement. Reduced motion keeps a brief opacity transition, without translation. Selected-state feedback remains visible. Styling includes option dividers, theme hover/selection, inset chevrons and themed popup/chip scrollbars. No native blue option highlight is used in supported browsers. The enhancer feature-detects the Popover API; unsupported browsers keep native controls as a functional fallback.

## Date fields

`date-controls.js` and its stylesheet provide a themed editable date and calendar while retaining each native input's ISO value, name, required/min/max/step constraints and form contract. The visible format is explicitly DD/MM/YYYY; ISO paste is also accepted. Invalid calendar dates produce an inline error and block submission. Programmatic presets synchronize the visible editor.

The calendar uses the theme font, peach selected-date styling, six stable week rows, shared directional controls and a scrollable body on short screens. Arrow keys, Home/End, Page Up/Down, year navigation, Enter and Escape are supported. Its outside-dismissal policy matches the searchable controls. It coordinates with select panels so only one is open. This custom calendar is necessary to control the panel's typography and selected-date visuals consistently; platform-native date widgets expose limited styling.

## Other corrections

- Planning card headers reserve the same badge slot whether LIVE is present or absent. Overdue styling uses an inset stripe instead of increasing border width. Live, ordinary and overdue cards keep equal geometry.
- Report Include and other compact select treatments use the same square field frame and inset chevron as surrounding controls.
- Sharp Center Bloom focus stays sharp. Shape variants retain their own corner geometry, including the detached focus ring. Core bloom/rotating-border behavior is unchanged.
- Sort indicators have one fixed-width glyph slot driven by `aria-sort`. JavaScript no longer inserts a duplicate arrow.
- Detached focus remains controlled: 2px outline, 3px offset and the shared 6px clearance. Focus does not change layout dimensions. Selected chip removal buttons also receive the shared clearance.

## Verification performed

Chrome browser checks covered light/dark presentation, keyboard selection, nested modal controls, scrolling, invalid dates, report drill-through and very short/narrow viewports. The initial page enhanced all 29 selects and 10 date inputs; dynamically created form controls were also exercised.

- Purchasing: two suppliers and two statuses correctly intersected the record set and total, with compact summaries and removable chips.
- Sales: two selected products retained a fixed table position; opening the field at scroll Y=600 did not move the page. Internal option scrolling stayed open; outside scrolling closed it and let the page move. A larger outside wheel gesture also closed without snapping back to the trigger.
- Reports: two channels and two products yielded 19 records and Rp14,080,000; opening those records in Sales retained both category sets and the same matching-line total.
- Calendar: keyboard selection updated native ISO and visible DD/MM/YYYY values. Entering 31/02/2026 blocked form submission. Escape closed only the calendar, leaving its modal open.
- Planning: all seven tested cards, including LIVE, measured the same 185px height at the desktop test width.
- Reports comparison checkbox: sharp radius, 2px outline and 3px offset. Sorting showed one arrow per sortable heading.
- At a 340×234 CSS viewport, dropdowns and a modal calendar remained within the viewport with internal scrolling and no horizontal page overflow.
- Reduced-motion mode retained visible selected states and the non-translating popup variant.

Focused assertions also covered actual calendar parsing/leap dates, Commerce union/intersection filtering, Operations/Movements filters, and Analytics-to-Sales totals including multi-product and narrowed-product drill-through. JavaScript syntax and diff whitespace checks passed. This is not a claim of exhaustive assistive-technology or cross-browser certification; verify those against the production ERP's support matrix.

The approved comparison snapshot is unchanged: all 68 recorded baseline hashes still match. Root and demo entry HTML match apart from the root's required base URL.

## Primary implementation references

- [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- [WAI-ARIA date picker combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/)
- [MDN Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using)
- [MDN advanced form styling](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Advanced_form_styling)
