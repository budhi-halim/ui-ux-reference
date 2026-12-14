# Notification and result fidelity revision

10 December 2026. This revision compares the supplied recordings with decoded
Lua, prefab hierarchies and linked AnimationClip curves. It corrects the earlier
generic notification cards and the result composition. Business retention and
inline validation stay in the ERP notification policy.

## Direct evidence and implemented corrections

| Surface | Evidence | Correction |
| --- | --- | --- |
| Common toast | `part1_analysis/toast_entry_original/f0012.jpg`; `commontoastpanel_pc.json`; `CommonToastCtrl.lua` | Flat translucent strip, regular centered white type, four tiny registration dots; the complete root scales, with no separate unscaled-label interpretation. |
| Common toast entry | Root AnimationClip `toast_in`, linked by PC ToastCell | X 0→1 in 250ms; weighted Bézier `.530972,0,0,1`; label pulse at 216.667, 233.333, 250 and 266.667ms. |
| Common toast exit | Linked `toast_out` clip | X 1→0 in 166.667ms; label 1→0→1→0 at 0, 16.667, 33.333 and 50ms. |
| Incoming notice | `CommonHudToastCtrl.lua`; CommonHudToast MailToast subtree; `mailtoast_in` object `6491855051297484863` in `CAB-3132fc2d1aa100a031274696e2332f34` | Compact pale strip with black content; native four-second lifetime, 250ms backing expansion and delayed content pulse. The whole strip opens its ERP action. |
| Acquisition feed | `part2_micro_analysis/acquired_feed/frame_024.jpg`; `commonitemtoastpanel.json`; `CommonItemToastCtrl.lua` | Acquired heading, thin rule, unboxed item icons, vertical peach strip, inline item name × quantity. Removed the old individual dark cards, boxed cyan icons, second-line metadata and right-aligned +quantity. |
| Feed row entry | `common_item_toast_in`, object `-8933131711076743961`, `CAB-2aa61c8d99060fcc620dac4fa9ce0a2f` | 333.333ms anchored-X change −25→20 and alpha 0→1. The browser uses the equivalent 45-source-unit travel at its UI scale. |
| Feed group heading | `common_toast_panel_in` / `common_toast_panel_out` | Rule 20→148 canvas units over 666.667ms; heading pulses independently. Empty list waits 500ms before the 216.667ms heading exit. |
| System strip | CommonToast SystemToast subtree; `systemtoast_in`, object `5789713908853613625`, `CAB-50aabf3bb2f628b0b5b7c67de25d0806` | Separate three-second animation: X expansion 0–250ms at Y=.1; Y expansion to 333.333ms; hold to 2.833333s; Y collapse by 2.916667s, X collapse by 3s. Gray `#DBDDDD` text and separated icon node replace the generic small snackbar. |
| Result | `part1_analysis/full_074.50.png`, `success_lift_original/f0010.jpg`; `equipenhanceresultpanel.json` | Full-width hatched success ribbon, native white emblem and soft glow, title below the ribbon, fine barcode detail, dark item tiles and flat property rows. Removed the cyan framed check, boxed metric cards and centered framed gray plane. |
| Result motion | `equipenhanceresult_in02`, object `-3304208306162292839`, `CAB-b79c98f9922c32d63c0cce57952afab1` | Emblem and title settle over 666.667ms; the complete header reanchors center→top in the authored 1.050–1.066667s interval. Item region pulses at 1.083333–1.183333s and number region at 1.233333–1.333333s. There is no invented diagonal travel or 45ms per-item stagger. |
| Result actions | EquipEnhanceResultPanel `BtnClose` anchors `(0,0)`→`(1,1)`; full result recording | The native result dismisses through the full surface. Explicit ERP destinations remain, but use the native capsule family with extracted confirm/interactive suffix masks instead of vertical arrow-and-label tiles. |

The earlier `feedEnter: 666.667` constant confused the group rule growth with
the individual row animation. It is now `333.333`. The incoming notice policies
for approval, new order and export use 4000ms. All other queue and retention
logic remains unchanged.

## Original result assets

Two RGBA sprites were extracted from the supplied prefab bundle
`Data/Bundles/Windows/main/c31097de3bf3981f4dcc798e.ab` (source MD5
`3573611231c589e074f457269b77b5f3`) and copied without image repainting:

| File | Source sprite object | SHA-256 |
| --- | --- | --- |
| `dist/demo/source-assets/icon_equip_enhance_result.png` | `854069307505974122`, 151×100 | `df635524ba0f823297ac3ca4380e919c009c3874ef0d7cd8609ff7595742a3cb` |
| `dist/demo/source-assets/bg_equip_enhance_result_4.png` | `4427206078757644572`, 318×257 | `fa4047c453741515c2773498ee9d16e1e9949c8102dbbee9d55c99530d5e1c39` |

The emblem's alpha silhouette was checked against a recording detail. Its RGB
plane alone is not a valid preview: transparent pixels contain white RGB. The
glow is recolored with a CSS alpha mask; yellow highlights become the same
`--peach` token used by Sweet Times. HDR accent metadata uses `#FDCFBB` as well.
Native error red remains a semantic error color; generic receipt/results no
longer invent an all-cyan accent theme.

## ERP and browser adaptations

- Incoming notices retain their full message in accessible text, action detail
  and the notification tray. Persistent operational warnings keep visible
  detail and manual dismissal because they represent unresolved ERP work.
- Receipt units that are count labels are omitted from the visual multiplication
  shorthand; measurement units such as kg or L remain. The live announcement and
  durable receipt retain units.
- The native feed controller calls `ScrollToIndex` when rows expire. Browser
  rows collapse vertically within the list; no native individual X-exit curve
  is claimed. The source `common_item_toast_out` has no authored curves.
- Icon artwork for ERP products and services remains ERP content. Native game
  rarity values are not assigned to business stock. Peach is the shared accent.
- The result's header displacement is measured from the actual viewport and
  current header bounds; the old fixed 110px offset is removed. Portrait screens
  retain readable, scrollable result content and explicit destinations.
- The success barcode is a CSS reconstruction of the source decoration. The
  result ribbon uses CSS hatch masking plus the HDR layer where available.
- Native modal focus, Escape, Skip/Replay and focus return remain. Reduced motion
  removes source scaling and text pulses. System animation pauses with its
  delivery clock, hover and focus.

## Review surfaces and verification

The notification route exposes common feedback, duplicate/burst delivery,
incoming notices, operational alerts, three/eight-item acquisition, results,
service progress, inline validation, nested modal feedback and a separate
**Open confirmation** scenario. The confirmation test uses the source headerless
ribbon; its Confirm action emits a temporary acknowledgement and never changes
business records.

`node --check dist/demo/signals.js` and `node --check
dist/demo/notifications-core.js` pass. All 21 deterministic notification tests
pass after the four-second notice lifetime and feed constant corrections.
Browser verification is recorded by the integration pass, not inferred from
these syntax and core tests. Actual physical HDR output is a separate validation
from source UI fidelity.
