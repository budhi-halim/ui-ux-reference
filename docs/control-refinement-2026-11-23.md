# Controls and dialog refinement — 23 November 2026

## Accepted comparison baseline

The user accepted the release at source commit
`9c451e30b9d377fc22d344e6eb34c7c72e7edbc8` as the new comparison baseline.
Its 68 published files were copied into `dist/approved/` before changes to the
revised implementation. `accepted-baseline-2026-11-23.json` records their hashes.
Only the comparison script's edition changes from `revised` to `approved` in the
two frozen HTML entrypoints. Every other byte is preserved.

The comparison bar now distinguishes `data-st-edition` (which edition is being
viewed) from `data-st-version` (the implementation's existing style scope). The
accepted release retains its original scope so its navigation, scrollbar, and
mobile styling cannot be disabled by promotion. Revised component files are
not loaded in the accepted copy. Route and theme continue across the switch.

## Source observations and interpretation

The official News page shares the main site's navigation and footer:
<https://endfield.gryphline.com/en-us/news>.
The language menu was opened and examined directly. Its pale surface, inset
row dividers, compact type, and separated trigger/menu establish the option
menu structure. The ERP keeps its existing narrow chevron. Hover, focus, and
selected-row colors are explicit ERP improvements; the source does not supply
the same feedback.

The official navigation footer uses a small direction triangle and horizontal
rules, with no visible action label. Its control moves with the expanded plane
over 300 ms. This revision draws that simple geometry in SVG, retains a 44 px
interaction target, and uses an accessible name and tooltip instead of visible
words. No raster game logo or decorative source lettering is copied.

The user specifically requested that S/T have no action. The desktop brand,
mobile topbar brand, and expanded mobile-menu brand are noninteractive elements:
no link, route handler, button role, pointer cursor, or tab stop. The actual
Terminal navigation entry still opens the terminal. Hover expansion of the
navigation remains unchanged.

The supplied Korean purchase-detail screenshot was reviewed alongside these
additional in-game captures:

- Protocol pass/detail: <https://gamewith.net/akendfield/72616>
- Mission confirmation: <https://gamewith.net/akendfield/72812>
- Reward selection: <https://gamewith.net/akendfield/72754>

The common utility-window grammar is a compact pale title rail with
`{module icon} // {title}`, a four-arm separated X, thin framing, a distinct
reading surface, and a dark diagonally hatched action footer with capsule
buttons. Confirmations use a more centered message/action arrangement.
These screenshots establish shapes and hierarchy, not exact timing curves.
Existing modal entrance/dismissal choreography is retained, with its existing
reduced-motion treatment. Full-screen navigation and completion ceremonies are
separate archetypes and are not given the utility-dialog skin.

## Implementation

### Native styled option menus

`select-options.css` enhances single-selection fields with
`appearance: base-select` and `::picker(select)`, behind feature and
forced-colors checks. The browser keeps value, form ownership, validation,
input/change events, dynamic option lists, keyboard selection, typeahead,
top-layer positioning, viewport flipping, and scrolling.

The popup has light/dark tokens, inset horizontal dividers, a theme-matched
hover, a separate selected row, native selection checkmark, an inset keyboard
focus keyline, and themed scrollbars. The closed field keeps its narrow arrow
and detached outline. Opening uses a 170 ms opacity transition; reduced motion
uses 100 ms without spatial travel. Compact auto-sized analytics controls have
stable widths to avoid selection-dependent layout shifts.

**Compatibility:** browsers without customizable-select support retain the
existing native OS option menu. Its hover colors cannot be controlled with
these CSS rules. Forced-colors mode also retains the native picker. This is
deliberate progressive enhancement, not a JavaScript replacement for native
form semantics. The current QA Chrome rendered the enhanced menus correctly.

Primary implementation reference:
<https://developer.chrome.com/docs/modern-web-guidance/guides/forms/branded-select-styling>.

### Continuous selection movement

`segmented-selection.js` and `.css` add one decorative selection plaque to:

- Purchasing: Table / Workflow.
- Finance: Invoices / Payment ledger.
- Planning: Board / Week / List.
- Reports: Overview / Source records.
- Chart presentation: Area / Line / Bars.
- Production routed views: Batch register / Planning / Recipes & BOM.
- Inventory routed views: Materials / Stock movements.

The same plaque translates and resizes over 300 ms, with stationary controls.
Selection changes retarget the running transition. Hidden groups, fonts,
resizing, and dynamic controls are remeasured. Related routed strips preserve
the prior selected position in the destination layout, while content enters
separately. Reduced motion places the selected endpoint immediately with a
brief 130 ms fade. Existing ARIA, link/button semantics, focus, and handlers
are preserved. The production stage inspector uses a moving underline while
stage completion colors retain their separate meaning.

### Shared utility dialogs

`game-dialog.js` and `.css` cover all 24 dynamic SuiteUI opening call sites and
four legacy dialogs (product, order preview, packing output, material balance).
The SuiteUI integration decorates fresh dialog markup before binding/showing.
Legacy content nodes are moved, not cloned, so input values, IDs, form ownership,
listeners, and dynamic title/context updates survive.

Headers and footers remain visible while the body scrolls. Existing Close,
Escape, and backdrop-close ownership is unchanged. The 2 px detached outline
with 3 px offset retains at least 6 px clearance; borders do not change size.
Light/dark material tokens stay local to the dialog. Mobile fields use 16 px
type. Capsule actions size from content and available width; decorative
connectors yield before labels and disappear on narrow screens.

## Additional defects corrected during review

1. A focused native customizable option is an `option` descendant, so the
   original Escape route-back check missed it. The router now checks the
   containing form control. Escape closes the option menu without navigating.
2. Chart tooltip Escape now claims its own event rather than also triggering
   page-back.
3. The legacy material quick action had hardcoded light-theme text, nearly
   invisible on a dark dialog. It now uses the dialog ink/muted/rule tokens.
4. Legacy footer action text could wrap despite sufficient space because its
   anonymous flex item competed with the connector. A dedicated label and
   natural content sizing fix the cause.
5. Secondary footer controls received local pressed/hover tokens so inherited
   light surfaces cannot flash under white text.

## Verification

Browser checks used the managed preview with the actual application UI:

- Light purchasing and dark finance option menus: dividers, hover, selected
  state, keyboard commit, and narrow field arrow.
- Dropdowns inside purchase/invoice modals: selection still updates the form;
  Escape closes only the picker; long menus scroll and fit available viewport
  space using native placement.
- Table/Workflow, Finance, all three planning views, report presentation,
  chart types, and both routed subnav families: aligned moving plaque and
  retained original behavior.
- Reduced-motion setting: plaque has no spatial transition and retains its
  selected endpoint; the system setting was restored afterwards.
- Purchase and invoice forms in light/dark; tall purchase form at 454×312 CSS
  viewport: body scrolls independently, header/footer remain within viewport,
  no horizontal overflow. Keyboard focus showed the full 2 px +3 px outline.
- Legacy material dialog: updated record title/code/balance on reuse, readable
  dark quick action, one-line Save balance label. Order preview preserves
  details, table, total, and footer disclaimer; product dialog retains fields.
- Backdrop closes through the existing lifecycle and returns focus to opener.
- Desktop S/T click preserves route; mobile S/T click preserves the open menu
  and route; all three brand elements have no interactive role or tab stop.
- Desktop collapse control is icon-only and changes accessible label with
  expansion; mobile right-side trigger and dismissal continue to work.
- Comparison switch opens the newly accepted release on the same route/theme;
  revised assets are absent from the accepted document.

Static integration checks: all 68 accepted files match the recorded source
hashes after only the documented HTML edition normalization; root HTML mirrors
demo HTML plus its base element; 170 CSS/JS entrypoint references and 14 CSS
asset references resolve; 45 JS files and four inline scripts pass syntax
checks. The observed browser error logs were extension transport messages,
not application errors. No business sample records were added during this
refinement QA.

The result remains a browser-local ERP demo and design reference. It is not a
production ERP implementation or a claim that every browser or device was
tested. No email or replacement TXT handoff was requested in this refinement.
