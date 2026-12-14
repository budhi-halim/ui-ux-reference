# Sort and native dropdown attachment

## Current revision 12 rules

The live capsule now uses a source-constrained smooth surface and a separate layer of exact native shadow samples, shared by native SortNode and adapted selectors. The earlier fitted Gaussian softened the trigger even after the panel shadow had been corrected. Read [capsule-shadow-guide.md](capsule-shadow-guide.md); do not restore the historical full shadow SVGs in live dropdowns.

The native menu has no option-inventory footer. Single-select business menus also omit the added count and its layout row; multi-select retains useful selected-count and Clear/Done actions. A fitting single-section business dropdown has neither visible scrollbar nor reserved gutter, so its option highlight reaches the full available right edge. Multi-section dropdowns retain flush idle rails, and overflowing sections retain the padded moving thumb. The menu's outer width remains stable. The sections below describe the earlier source-ownership and attachment findings; these current rules supersede older footer/gutter wording.

## Source attachment

Revision10 corrects the same ownership error in the native reference and the ERP adaptation. The original `List` has an Image component, but that component is disabled. The enabled `List/BG` provides both the rounded panel fill and its shadow. Rendering both produced a square overhang. Removing the entire capsule-height overlap produced the detached adapted popup.

The implementation now follows the enabled hierarchy. `precision-sort.js` keeps the real capsule in front of its full List/BG. In a compact ERP row, that live hierarchy moves into one top-layer owner while its original layout slot remains. `adapted-selects.js` uses the same connection for native selectors, preserving the original native `<select>` in its form and moving only its live trigger button. It restores the button before hiding the floating parent, including when keyboard focus is on it.

`sort-menu-geometry.js` is the shared placement owner. Up and down are distinct source layouts. Up anchors the menu bottom to the capsule bottom, with viewport top15 and total allowance105. Down anchors the menu top to the capsule top, with viewport top91 and total allowance137. Both use the source63-unit capsule,4-unit list inset, and active45-slice BG. Do not replace these with a universal8px popup gap or subtract the capsule height from the menu. Auto/up/down selection and the short-owner sheet are explicit browser containment behavior.

For generic native selectors, one source unit is the rendered trigger height divided by63. Caption size26 and option size30 share that unit. The native popup matches the trigger width. The search field, selected chips, footer, wrapped labels and minimum touch targets are ERP additions; they remain inside the source viewport. The approved rectangular ERP dropdown retains its separate existing layout and divider rules.

The shadow switch removes only the shadow layer from the shared `sort-menu-background.css` owner. The smooth vector fill remains present; hiding the BG would incorrectly remove that panel fill.

Evidence is in `precision-sort-evidence.json` under `revision10Attachment`, with all source object IDs, enabled states, Up/Down metrics and original-video timestamps. The inspected fully open gear menu is Part004 local73.0 seconds, global11:45.902767. `precision-sort-assets/menu-background-evidence.json` records the smooth SVG reconstruction and native-resolution comparison. Source geometry is not inferred from the screenshot or the inspector's display size.

## Compact ERP sizing

The native inspector keeps uniform source-canvas fitting. The compact ERP control keeps the existing44px browser target height where its fixed source segments fit, then shortens the stretchable center. Its source156-unit direction segment, source endcaps, caption/arrow insets and font ratios stay intact. The criterion caption may truncate with its full title and accessible name. On narrow owners, option labels wrap with the same source selected-label reserve in every state, preserving stable row heights across selection; the measured content uses the source viewport cap and approved scroller. This is an explicit responsive ERP adaptation, not a changed native prefab.

## Revision11: menu shadow and intrinsic width

The source does **not** supply a blur-radius parameter for this background. The active BG Image uses `bg_common_shadow_r10_p2.png`, with a black shadow baked into its RGBA pixels, a98×98 untrimmed canvas,45-unit sliced borders, Image PPU multiplier1 and tint0.8196078538894653. It has the default material and no separate Shadow component. The Shop CanvasScaler referencePPU100 matches the spritePPU100. Those values and the Up/Down padded rectangles were rechecked in ShopPanel, EquipTechPanel, SortNodeUp and SortNodeDown.

Revision10 approximated that shadow with an SVG Gaussian. The active renderer now preserves the actual shadow alpha samples beneath the existing smooth SVG solid contour. `scripts/vectors/reconstruct-sort-menu-shadow.py` derives the black layer from the original grayscale RGBA without introducing a blur constant. Both native sort and adapted selectors use `sort-menu-background.css`, the same98×98 source canvas, source45-unit slicing and the unchanged owning offsets. No extra CSS box-shadow or drop-shadow is applied to their menu surface. Native softness is intentionally retained; the source does not justify making it arbitrarily sharper. The old Gaussian SVG remains historical reconstruction evidence and is no longer used by these renderers.

The generic capsule's intrinsic width now accounts for **both** owners: the26-unit collapsed caption and the30-unit option text, including the source left28, check40, check-right20 and label/check gap20, the1-unit list padding,4-unit list inset and the existing reserved scrollbar rail. Code-enabled search and multiple-selection footer controls contribute their measured text and existing box insets. Measurements use the complete option collection, so selecting or filtering cannot resize the capsule. An invisible layout probe gives a shrinking grid/flex parent this real intrinsic width; it does not add another visible control. This fixes narrow selectors such as5/10/20 rows per page without changing the capsule connection or forcing every selector to a guessed common width.

`nativeSelectorWidth()` in `sort-menu-geometry.js` owns this calculation. Layout may still constrain a long option set to its available container; long labels then use the existing wrapping behavior. The source-native sort inspector is unchanged by this generic business-select sizing rule. Search policy is configured through installation defaults, select attributes or the controller API; preview preferences no longer override it.

Bounded checks cover caption versus option width, selected-check reserves, searchable/footer requirements, source-scale changes and connected placement. Shadow regeneration verifies every unoccluded original alpha sample exactly; combined native-size premultiplied RGBA error is0.002967, with residual error from the smooth vector fill edge. Final browser verification is recorded by the integrating revision.
