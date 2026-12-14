# Endfield fidelity corrections — 10 December 2026

This pass responds to the reported diagonal page entry, incorrect quantity
control, and vertically misaligned plus/minus marks. The supplied recording,
decoded prefabs, referenced animator controllers, and actual animation curves
take precedence over the earlier approximate website-inspired controls.

## Source-backed corrections

| Area | Correction | Evidence |
| --- | --- | --- |
| Page entry | Removed injected cross-axis offsets, arbitrary role staggering, and scroll-triggered heading replays. Heading, left/right content, and stationary center planes use distinct tracks. | EquipTechPanel wrapper references and `equiptech_in_part_1`; [route source record](route-motion-fidelity-2026-12-10.md). |
| Quantity selector | One continuous charcoal capsule, transparent numeral input, plain inset discs; no rectangular central field, thin connecting rail, double rings, or moving button states. | Original recording `part1_analysis/numbers/f0001.jpg` and linked NumberSelector prefab/controller. |
| Plus/minus | Centered SVG bars replace font glyphs. Source geometry is 28×4 for minus and two four-unit bars for plus. | Referenced sprites and controller; [control source record](source-controls-fidelity-2026-12-10.md). |
| Button states | Native normal/hover/pressed/disabled tints and alpha; 83.333 ms highlighted clip and 100 ms state blend. | Controller 6552666432251093382, rather than a similarly named unrelated controller. |
| Action capsules | Connector precedes the label; matching commit/confirm/cancel actions use original alpha-mask sprites. Pressing changes material without translating the hit area. | EquipTech BtnMake, ShopItemPopUp, and CommonPopUp prefab geometry and recording. |
| Utility dialogs | Pale purchase-family material remains pale in both shell themes. A separate background plane expands from its fixed right edge; real content fades/slides on a sibling track. | `shopitempopup_newin`: background 0–200 ms, content 166.667–416.667 ms; no root scale or vertical travel. |
| Confirmation | Headerless full-width pale ribbon, centered question/body, native Cancel/Confirm capsules on the lower edge. | Retry recording and `commonpopuo_in` referenced clip. |
| Common feedback | Flat translucent strip, four tiny registration dots, actual root expansion and delayed label pulse. | CommonToast PC prefab and directly referenced animation tracks. |
| Incoming work | Compact pale HUD/mail notice with source 4-second lifetime and separate background/text choreography. | CommonHudToastCtrl and MailToast. |
| Acquired items | Acquired heading/rule, unboxed icon, thin classification stripe, inline name × quantity. Item entry is 333.333 ms; 666.667 ms belongs to the group rule. | CommonItemToast prefab, clips, Lua, and original acquired-feed recording. |
| Completed result | Native artificing emblem, peach hatched acknowledgement band, source staging, and flat property rows. | EquipEnhanceResultPanel and artificing success recording. |

Detailed notification findings and ERP policy are maintained in
[notification-source-and-policy.md](notification-source-and-policy.md).

## Browser checks recorded in this pass

- At desktop width, the packing selector's plus and minus SVG centers differed
  from their button centers by only −0.0078125 CSS pixel on each axis (layout
  rounding). The real input background was transparent and its border 0 px.
- The same selector geometry passed in responsive iframes 390 and 320 CSS
  pixels wide. Desktop-style scrollbars made their document content widths 378
  and 308 pixels. Neither document had horizontal overflow; hit areas stayed
  48×48 pixels and symbols stayed within 0.01 CSS pixel of both centers.
- Direct typing 120 disabled increase; typing zero disabled decrease. A click
  on increase changed 84 to 85.
- A rendered-frame trace of **Continue production** at the 390-pixel iframe
  recorded heading X=0 throughout, batch-detail Y=0 throughout, and stationary
  output/support planes. No sampled plane had simultaneous X/Y translation.
- The confirmation ribbon was edge-to-edge, its utility title rail hidden,
  and the question/action controls remained available in the native dialog.
- Twelve identical temporary save messages produced one visible strip and did
  not increase the retained-tray count. A material receipt added one retained
  record for its multiple items.

Final checks before publication:

- Utility dialogs use a transparent, untransformed, unclipped root with a
  separate measured pale background plane. The source content/plane tracks
  settle at their final values. Closing during entry cancels immediately.
- Desktop Cancel/Confirm capsules each measured 48 px high with 24 px suffix
  boxes. In the 320-pixel responsive frame, both were 131×48 px and remained
  inside the 308-pixel content viewport. The pale confirmation material also
  remained pale with the shell in dark mode.
- Result actions on desktop each measured 48 px high at the same Y position.
  On a narrow phone, they stacked and remained reachable; long labels may
  increase their own height. The 320-pixel-wide result had no horizontal
  overflow and fit its 844-pixel viewport.
- Mobile Replay/Skip was moved clear of the central emblem. At the narrow
  check, its right edge was 98 px and the emblem's left edge 108.703125 px.
- The dynamically created purchase-quantity test now uses the same native
  selector. Its invalid initial value produces an inline error plus temporary
  feedback while the dialog remains open.
- In reduced mode, confirmation background/buttons and the result header had
  computed animation name `none`; the header transform was also `none`.
- All 21 notification tests and eight HDR mathematics/configuration checks
  passed. Root/demo entry points matched, 408 IDs were unique, all 58 linked
  local assets existed, all active demo JavaScript passed syntax checks, and
  the final browser console had no application errors.

The temporary responsive/trace harness was removed from the published output.

## Scope and precision

The native geometry, referenced animation tracks, and recovered generic UI
sprites are used where the ERP has the corresponding interaction. ERP labels,
business content, portrait/mobile reflow, accessible hit areas, and browser
interaction are deliberate adaptations. Recorded video RGB is not a
colorimetric specification; compression, rasterization, and fonts prevent a
claim that the entire browser ERP is pixel-identical to the game renderer.

Ordinary validation/save feedback remains temporary. Reading a retained task
does not resolve it, dismissing a banner does not delete the task, and simulated
tests remain separate from business records. The existing HDR renderer and its
independent range/gamut detection are retained. Its mathematics/configuration
tests do not measure physical HDR output; the preview browser provided no GPU
adapter, so browser inspection used the functional HTML/CSS fallback.
