# Source-based quantity and hover controls

This enhancement is limited to native integer quantity fields: `#new-quantity`,
`#output-input`, `#signal-quantity`, and the production planning form's
`form.ops-form input[name="quantity"]`. It does not modify prices, fractional
material measurements, table columns, or existing date/select controls.

## Decoded source used

- `UI/Widgets/NumberSelector.lua`: immediate unit change, repeat coroutine,
  arithmetic, source minimum/maximum, disabled state and cancellation at bounds.
- `Const/UIConst.lua`: three repeats per gear and the interval/amount table.
- `UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua`: touch suppression, cancellation
  of pending requests, separate owner/cursor placement and source hover lifecycle.
- Actual linked `common_hover_tip_in` / `common_hover_tip_out` clips in the decoded
  animation corpus: root alpha 0–1 / 1–0 over 0.333333 seconds; zero endpoint
  tangents and no translation. The shared common hover delay is 0.3 seconds.

## Quantity behavior

| Phase | Interval before that repeat | Arithmetic |
| --- | --- | --- |
| Press start | Immediate | ±1 |
| Repeats 1–3 | 500 ms | Next/previous multiple of 10 |
| Repeats 4–6 | 500 ms | ±100 |
| Repeats 7–9 | 500 ms | ±500 |
| Repeats 10–12 | 500 ms | ±1,000 |
| Repeat 13 onward | 250 ms | ±1,000 |

For example, starting at 1 gives 2 immediately, then 10, 20 and 30. Starting at
20 and reducing gives 19, 10 and the field's minimum. Starting at 12 and
increasing gives 13, then 20. The serialized 0.3-second native button long-press
setting is not added to the repeat delay.

The existing native input remains editable and keeps its value, name, form
ownership, required/min/max/step constraints and existing input/change listeners.
The component only enables its integer buttons when the current value is a safe
integer. Blank or fractional invalid input remains available for normal native
validation rather than being silently replaced. Bounds are reread each time.
The source look uses connected circular ends and a centered quantity, with web
44px hit targets and the demo's permanent detached focus clearance.

Web lifecycle additions stop a held action on pointer release/cancel, lost
capture, keyboard release, button blur, window blur, hidden tab, route change,
disabled/read-only fields, removal and a hidden/closed owning surface. Keyboard
Space/Enter can be held, while native input arrow keys remain untouched.
Assistive-technology click activation still performs a single step. Repeats do
not catch up after a suspended tab. All buttons are `type="button"`.

Implicit field labels are kept as the original label node, linked to the retained
input with `for`. A field wrapper inherits their layout classes. End buttons are
siblings outside that label, avoiding multiple labelable elements inside one
HTML label. No checkbox behavior is changed.

## Opt-in hover information

Set `data-source-tip="Short title"` and optionally
`data-source-tip-detail="Supporting explanation"` on a suitable control. This is
separate from existing native titles and select/calendar popovers. Pointer hover
uses a 300ms delay; keyboard focus is immediate. Mouse tips follow the cursor,
keyboard tips use the owner, and both clamp to the visual viewport. Touch never
opens hover content. The tooltip is noninteractive and uses textContent.

The visual uses a separate charcoal reading layer and a restrained local browser
blur. The native Heavy blur enum does not establish a CSS radius; 8px is an ERP
approximation. The source alpha curves become a 333.333ms smoothstep fade.
Reduced motion retains a short fade. Native popover support places the tooltip in
the top layer, under its owning modal in the DOM; a non-popover fallback retains
the correct modal ownership. Essential information must also remain in the
normal form or its clicked detail view.

Opening a tooltip preserves existing aria-describedby IDs. Dismissal removes
only the generated tooltip reference. Escape consumes the tooltip dismissal
before it can dismiss the parent surface. Route changes, outside pointer actions,
scrolling, hiding/removal and focus loss clean it up.

## Integration and checks

Load `source-controls.css` after shared control styling and defer
`source-controls.js` after the main form modules. Dynamic planning forms are
observed and enhanced without replacing their input nodes. `SourceControls`
exposes `refresh()`, `stop()`, `hideTooltip()` and the pure arithmetic `math`.
In a non-DOM runtime the same arithmetic is available as `SourceControlMath` for
verification. Root/demo entry markup parity remains the integrator's responsibility.

The shipped arithmetic passed 59 focused assertions covering the observed
sequences, every gear boundary, offset-preserving coarse steps, task-specific
bounds, invalid-value handling and safe-integer endpoints. JavaScript syntax
checking passed. Browser integration and physical pointer/keyboard rendering are
the owning demo's separate verification step.
