# Modal-owned popup containment

The latest demo no longer exposes the earlier comparison editions. The root and
`demo/` entry points load the same current runtime. Archived source remains
untouched and is excluded from the final Codex handover.

## Root cause and correction

Searchable select and calendar panels use the browser's top layer. Moving their
DOM under a dialog gives the correct modal ownership, but does not constrain
their painted geometry. The former positioning functions considered only the
visual viewport; a panel could therefore cover a modal footer or escape below
the modal, especially with a mobile keyboard open.

`demo/popup-boundary.js` is now the shared layout contract. It intersects the
visual viewport with the owning modal and its body client box, excluding borders,
scrollbar space, header/close control and action footer. Outside a modal, the
logical workspace or explicit `data-popup-boundary` region owns the popup. The
trigger's label or table cell is deliberately not the boundary.

Both controllers measure content at its actual width, use available space below
or above the trigger, and use a contained body sheet when neither side is useful.
At very short heights, the entire panel becomes one styled scroll surface so
search, choices, chips and footer remain reachable. A collapsed owner releases
the popup instead of painting outside a zero-size area. This is geometry-based
containment, not clipping away overflow or raising z-index.

Active owner movement, resizing, scrolling and visual-viewport keyboard changes
recompute bounds. Observers are released after exit; they also cover the fading
panel. Focus restoration uses preventScroll. Opening a select still focuses its
non-editable list; search typing remains an explicit action.

## Verification scope

Actual helper/controller functions passed 111 targeted Node VM assertions:
30 select geometry/lifecycle/modal-integration checks; 30 date equivalents;
24 explicit search-focus checks; and 27 shared owner, client-box, offset,
placement, resize/transform-watch, cleanup and focus-reveal checks. These include
a 90px modal body and a fully collapsed boundary. Syntax and entry parity pass.

Desktop browser checks confirmed both popup families remain inside the modal
body, with header/footer visible, option-list focus on opening, and Escape
closing the calendar while the parent remains open. Compact live-site checks
are recorded in the handover's final verification report. Responsive simulation
is not a substitute for testing a physical mobile browser and software keyboard.

The final handover consolidates all previous requirements and known failures.
It contains only the current runtime and selected Cushion component, and does
not prescribe the actual ERP's business layout, routes, data or branding.
