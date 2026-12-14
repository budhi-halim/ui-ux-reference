# Integrated ERP demo: implementation and verification

10 December 2026. Current entries: `/` and `/demo/`; notification testing:
`/#/notifications` or `/demo/#/notifications`.

## Baseline and scope

The starting point is ERP Interface Studies **Site version 19**, source commit
`441dd215f57e43d17a7bfeff292c16342a685e32`. Its complete 16-route ERP suite remains
the application: Sales, Purchasing, Finance, Production, Planning, Recipes,
Inventory, Movements, Contacts, Team, Reports, Activity, and the original detailed
order/batch workflows. The new Notifications route sits in the same navigation,
command search, themes, and interaction system.

The integration preserves existing business calculations and browser-local
data contracts, native form validation, searchable selects, date controls,
modal-owned popup boundaries, stable tables, detached focus outlines, and the
original Center Bloom checkbox. It remains a browser-local demonstration with
fictional data, not a production ERP backend or a server audit trail. A separate
Site origin has its own browser storage.

## Endfield behavior and ERP decisions

The implementation reads the decoded game Lua and linked prefab/animation
evidence. It does not infer behavior from a component name or a visually similar
clip alone. Game presentation and ERP business retention have different jobs.

| Element | Source behavior retained | ERP adaptation |
| --- | --- | --- |
| Common feedback | Five visible messages; FIFO overflow; matching visible text restarts at the newest position; 2.5-second lifetime includes entry; 250ms center expansion and 166.667ms exit | Bounded pending queues; persistent inline field errors; pause while hidden or being read; reduced motion removes text pulses and travel |
| Material acquisition | Separate feed, 100ms arrival spacing, five visible items, distinct entry/exit | Item meaning comes from a receipt; the tray stores one delivery record rather than one record per item |
| Compact HUD notices and operational alerts | Pale incoming-mail family, native four-second lifetime, separate persistent warning channel | Explicit incoming-work and unresolved-task policies; actionable issues survive dismissal of their banner |
| Completed results | Full-width hatched success ribbon, original white emblem, center-to-top header reanchor at 1.050–1.066667s, and staged item/value pulses | Native dialog remains until acknowledged; explicit ERP destinations use native action capsules because the game result itself closes through a full-surface BtnClose |
| Quantity selection | Immediate ±1 followed by the decoded snap/acceleration progression | Native editable integer inputs, task bounds, 44px end controls, pointer/keyboard cancellation; prices and fractional material inputs are excluded |
| Hover information | Common 300ms pointer delay and 333.333ms alpha-only in/out curves | Opt-in text, immediate keyboard focus, no touch hover, viewport bounds and modal ownership |

The actual game shader and its final HDR display output are not claimed to have
been recovered. Semantic colors, layering, timing, and verified material features
guide the web reconstruction. Sweet Times branding and usable ERP density remain
part of the accepted adaptation. Historical source notes stay in `docs/`.

## Retention and the notification tray

| Event | Delivery | Retention |
| --- | --- | --- |
| Invalid field, draft save, copied reference | Inline error and/or common feedback | Never stored in the tray |
| Approval request, overdue work, material shortage, blocked process | Context notice or operational alert | Retained while action remains necessary |
| Receipt, completed batch, background export | Acquisition feed, result sheet, or context notice | One meaningful related record |
| Routine service progress | Temporary system strip | Not retained |
| Service failure followed by recovery | Alert, then recovery feedback | The existing issue resolves; recovery does not create another task |

Marking a task **read** does not resolve it. Closing a banner dismisses its visual
presentation without deleting its underlying issue. Clearing read informational
history preserves unresolved actionable work. Existing business conditions are
reconciled with current stock, purchase, finance, and team state; the Activity
workspace continues to record business changes separately.

Test events carry a `test:` entity scope. Reset clears that scope, its queued
presentations, and test history while preserving ERP records and business
notifications. Test action dialogs identify their simulated effect.

## Native HDR and SDR behavior

`dist/demo/hdr-renderer.js` shares one native WebGPU device across bounded opaque
graphic surfaces. Text, native inputs, tables, focus, and interaction remain HTML.
Canvas configuration prefers `rgba16float`; extended output requires a successful
configuration with `toneMapping: { mode: "extended" }`. Returned configuration is
checked so silently ignored options cannot be reported as confirmed HDR.

`(dynamic-range: high)` and `(color-gamut: p3)` are independent. The renderer
supports HDR/SDR and Display P3/sRGB combinations, uses the browser's exposed
signals, and reacts to media-query changes, viewport/display changes, and
visibility restoration without a reload. It cannot force OS HDR or infer a
physical monitor change that the browser does not report.

Authored colors are decoded into linear Display P3. Output converts to the
selected primaries and applies the appropriate transfer encoding. SDR uses a
continuous luminance shoulder plus chroma compression toward neutral, preserving
highlight distinctions instead of clipping each RGB channel independently.
Ordinary base surfaces retain their normal appearance. CSS uses OKLCH for new
semantic tokens where appropriate.

The baseline remains visible on missing WebGPU, unavailable adapters, unsupported
configuration, or device failure. Reduced motion uses a stable effect frame;
forced-color mode keeps HTML/CSS. Rendering pauses while hidden and uses explicit
frame-rate, pixel-ratio, and total-pixel limits. **HDR configured** describes the
accepted API state and browser capability signal; it is not a measured display
brightness or a promise of a particular number of nits.

## Verification recorded for this integration

| Verification | Observed result |
| --- | --- |
| Notification core | 21 deterministic tests passed: routing/retention, timing, duplicate refresh, queue release, pause reasons, read/resolution, persistence fallback, feed/results and test-scope isolation |
| HDR mathematics/configuration | Eight tests passed: transfer and primary conversions, color parsing, luminance shoulder, gamut mapping, HDR/SDR separation, capability combinations, and ignored-configuration rejection |
| Quantity arithmetic | 59 assertions passed against shipped functions, including source sequences, gear boundaries, offset-preserving steps, task limits and invalid values |
| Static integration | Root/demo mirror matched after removing the root base tag; 408 unique HTML IDs with no duplicates; original labels had no multiple labelable controls; linked script syntax and asset references were checked |
| Desktop light/dark | Combined workspace and notification presentation inspected in both themes |
| Duplicate scenario | Twelve identical triggers produced one visible common message; the tray did not grow |
| Invalid quantity | Zero produced an inline field error and temporary feedback; tray unchanged |
| Held stepper | Holding increase for approximately 800ms from 1 produced 10 |
| Modal feedback | Feedback remained within the SuiteUI dialog; input correction remained available |
| Completed result | Two item tiles represented 120 packs; View result reopened the same completion from the tray without adding a record |
| Read versus resolve | Marked-read actionable work remained in Needs action; resolving a test issue did not change real ERP records |
| Incoming notice action | With delivery clocks paused, Review request opened its related detail successfully |
| Real demo Sales workflow | A 12-pack draft saved without a new tray record (count remained four); confirmation opened the source-based result and retained exactly one record (count five); the order was confirmed at 12 packs and Rp240,000 |
| Reduced motion | The result title's computed animation name was `none`; the replay control displayed Replay fade |
| Compact layout | Responsive iframe widths of 390px and 320px had no horizontal document overflow |
| Compact result dialog | At 320px, the dialog measured 308px wide without horizontal overflow; its 844px height contained 970px of scrollable content, with Acknowledge reachable |
| Mobile navigation | Notifications → Sales → Notifications worked through the compact menu |
| Reset tests | With no dialog open, Reset cleared the test presentations and retained test scope |

Run `node --test tests/notifications.test.mjs tests/hdr-renderer.test.mjs` for the
two shipped unit suites. The arithmetic assertions and browser observations are
separate checks; none establishes physical display output.

The compact checks used responsive browser iframes, not a physical mobile device
or its software keyboard. The preview browser did not provide a WebGPU adapter,
so its observed rendering used the functional HTML/CSS fallback. Native GPU
shader rendering, actual HDR luminance, and switching between physical HDR/SDR
monitors have **not** been verified. Earlier desktop zoom/mobile checks in
historical documents belong to the older baseline and are not represented as
verification of this new integration.
