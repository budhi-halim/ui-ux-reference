# Number selector and action fidelity — 10 December 2026

## Evidence and scope

This correction compares the decoded prefab and its actual referenced animator with the original recordings. Lua behavior alone does not establish visual geometry. Endfield's yellow is mapped to the ERP peach/pink highlight; the neutral surfaces and icon shapes retain their source roles.

The primary native recording crops are `endfield-deep-study/part1_analysis/numbers/f0001.jpg` and `f0030.jpg`. The extraction script crops `460:270:1830:1130` without resizing. The first shows the lower bound; the latter shows an engaged plus button. They show one full-height charcoal capsule, a numeral directly on that surface, and inset pale discs. They do not show the old demo's narrow connecting rail, separate rectangular input, or concentric button outlines.

Recorded action references are the Craft button in those same frames, Purchase in `part4_analysis/purchase_entry/frame_012.jpg`, and Cancel/Confirm in `part2_micro_analysis/retry_confirmation_096.3.png`.

## NumberSelector

Primary decoded files:

- `checkpoint/lua_analysis/prefabs/numberselector.json` and its externals file.
- `analysis_part1/prefabs/equiptechpanel.json` and its externals file.
- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua`.
- `checkpoint/unity_decode/numberselector_controller/*_actual_AnimationClip.json` and `actual_numberselector_selected_bindings.json`.

The shared prefab root is 450 × 80 canvas units; its MainBG is 312 × 68, endpoint button rects are 66 × 66, their center positions are x ±121.2, and NumberText is 180 × 66 with a 48-unit font. Its minus icon is a centered 28 × 4 rectangle; the plus is centered in a 28 × 28 rect. These are sprite geometry, not text glyph metrics.

The recorded crafting variant is under `EquipTechPanel/Main/Content/RightProduceNode/AnimationNode/BottomNode/MakeNode/NumberSelector`. Its root is 400 × 105, endpoint button rects are 60 × 60 at x ±93.5, and its background is 281.6 × 68 with local scale 0.8823529. Min/Max actions are inactive. The native frame's visible capsule is approximately 356 × 58 pixels, endpoint discs about 48 pixels, and the plus mark's measured dark bounds are 27 × 26 pixels. These measurements are approximate because the recording is compressed.

### Applied browser geometry

The wrapper is the continuous charcoal surface. The editable input is transparent with no border, inset shadow, or independent rectangle. The 48-pixel endpoint hit areas contain 40-pixel visible discs. The centered SVG marks use a 28 × 28 viewport: the minus occupies y 12–16; the plus has matching four-unit bars intersecting at (14,14). The SVG viewport is 28/60 of the hit area, matching the actual crafting variant rather than the different shared widget. Track width is bounded to 296 pixels and can shrink with its form column.

The source marks now have exact geometric centers independent of a font baseline. Neither interaction state moves, scales, or adds a ring to the disc. Browser focus indication remains a separate accessibility treatment.

The high-specificity input rule covers `.game-dialog.dialog .field .source-quantity-track input.source-quantity-input`, including focus. This is necessary because the generic dialog input material previously restored the unwanted rectangle after component styles loaded.

### Actual referenced animator

All four shared widget endpoint actions reference controller object **6552666432251093382**, external **CAB-e2039bfdabb20b928022d052293c3420**, target **17257**, asset `f_white_commom_btn.controller`. A similarly named `numberselector_button.controller` exists but is not the referenced controller for these buttons.

| State | Background tint | Icon tint | Source timing |
| --- | --- | --- | --- |
| Normal | RGB 1, alpha 1 | RGB 0.266667, alpha 1 | 100 ms fixed blend into Normal |
| Highlighted | RGB 1 → 0.6, alpha 1 | RGB 0.266667 → 1, alpha 1 | 83.333 ms authored clip |
| Pressed | RGB 0.478431, alpha 1 | RGB 0.266667, alpha 1 | 100 ms fixed blend into Pressed |
| Disabled | RGB 0.647059, alpha 0.3 | RGB 1, alpha 0.2 | Immediate transition |

The zero-slope two-key curves map to `cubic-bezier(.333333,0,.666667,1)`. The implementation applies these tint relationships to the pale disc material and preserves the disabled source opacities. The displayed neutral material is calibrated to the reference's approximate `#ededed` disc and `#454545` capsule. Compression, texture filtering, and the game's display pipeline mean sampled video RGB is not an exact colorimetric specification.

The selected clip is not an active referenced state here; no extra selected treatment is invented. Reduced-motion settings suppress the browser color transitions on both the button and its disc.

### ERP behavior retained

The integer selector enhances `#new-quantity`, `#output-input`, `#signal-quantity`, and `form.ops-form input[name="quantity"]`. Native input nodes, form listeners, labels, required/min/max constraints, direct entry, and accessibility are preserved. The output minimum remains 0 because zero completed packs is valid ERP data. Fractional prices and weights are not converted into this integer widget.

The arithmetic was not changed by this visual correction: immediate ±1; repeats 1–3 snap to the next/previous ten; repeats 4–6 change by 100; 7–9 by 500; 10 onward by 1000. Repeat interval is 500 ms through repeat 12 and 250 ms thereafter. Holds stop at bounds, lost capture, blur, hidden/inactive context, and invalid input. Min/Max controls and an optional slider are not added where the source variant and ERP workflow do not call for them.

## Native suffix masks

The action icons are original decoded RGBA sprites, copied to `dist/assets/native-ui/`. They should be used as alpha masks, so the existing action color supplies the visible ink.

| File | Target and sprite object | Source asset | Export |
| --- | --- | --- | --- |
| `icon_suffix_interactive.png` | 5482; −133638748864550219 | `common/button/suffixicon/icon_suffix_interactive.png` | 44 × 44 RGBA; 1,137 bytes |
| `icon_suffix_confirm.png` | 10483; −857789033820651021 | `common/button/suffixicon/icon_suffix_confirm.png` | 44 × 44 RGBA; 902 bytes |
| `icon_suffix_cancel.png` | 10618; −4508002104649960582 | `common/button/suffixicon/icon_suffix_cancel.png` | 44 × 44 RGBA; 939 bytes |

Purchase and the common Confirm action reference the same interactive icon: two opposing curved arrows cut out of a filled disk. Craft references the checkmark cutout; Cancel references the X cutout. The transparent RGB plane contains broad white regions, so a viewer that ignores alpha is misleading. The alpha masks match the recorded shapes.

The source icon node is 52 × 52, anchored at x −53.5 and y +4 relative to the right-center of the action root. The trimmed visible disk is 44 × 44 inside that rect. Do not size the trimmed export to the entire 52-unit node without accounting for the original inset.

The Craft action root is 402 × 96. Its normal material tint is `#f2f1ef`; icon tint is `#444444`; inset outline is `#3f3f44` at alpha 128/255. The left connector uses `#444444` at alpha 128/255. In the authored Craft layout, the connector is 161.99 × 10 with center x 131.995 from the left and y −44 from the top; the 30-unit text sits to its right. Runtime text layout changes the connector's available width for localized labels. The source glyph is a filled disk with a cutout, not the previous outlined arrow disk.

## Popup entry/exit source references

The exact CommonPopUp and ShopItemPopUp prefabs were decoded during this audit into `number_fidelity/decoded_popups/` in the analysis workspace. Their animation references resolve to the existing animation JSON files below. These are independent background and content tracks, not whole-window scaling.

### Confirmation ribbon

`CommonPopUpPanel` wrapper object **−7963223438230069562** binds in object **6626525792691172910** and out object **7179991843037561953**. Files are `15785_6626525792691172910.json` (`commonpopuo_in`, source spelling) and `12457_7179991843037561953.json` (`commonpopuo_out`).

- Entry lasts 416.667 ms. `Main/Content/BG` width delta changes −1920 → 428 in the first 200 ms; BG opacity changes 0 → 1 over the same span. Its pivot is (1,0.5), so the right edge stays fixed while the band reveals toward the left.
- The mask reaches alpha 0.5 in 166.667 ms. Buttons fade in and shift x +10 → 0 during 200–416.667 ms. Decorative layers use the same later phase.
- Main question and subtext have an authored brief alpha sequence: 0 at 233.333 ms, 1 at 250 ms, 0 at 266.667 ms, 1 at 283.333 ms, then remain visible. The content is not scaled or moved vertically.
- Exit fades Main over 166.667 ms; buttons and subtext disappear in the first 33.333 ms.

### Purchase / ordinary utility popup

`ShopItemPopUpPanel` wrapper **4991292454161311244** binds `13819_-4352448352386148904.json` (`shopitempopup_newin`) and `13820_8204666347630769695.json` (`shopitempopup_newout`).

- Entry lasts 416.667 ms. The sibling BG width expands 164.3866 → 1696 in 200 ms; BG opacity reaches 1 in 83.333 ms. BG pivot is (1,0.5), anchored x 848: right edge fixed, reveal toward the left.
- Mask alpha reaches 0.7 in 166.667 ms. `Main/AnimationNode/Content` fades in and shifts x +10 → 0 during 166.667–416.667 ms. It is a sibling of BG, not a child that must scale with BG.
- Exit lasts 133.333 ms. Content fades and moves x 0 → 10 in 33.333 ms. BG contracts during the full exit, then fades during 100–133.333 ms. Mask fades over 133.333 ms.

### Manual crafting popup

The prefab wrapper binds `14050_-3916686901167591202.json` (`manualcraftpopups_in`) and `13882_-2028286029488218316.json` (`manualcraftpopups_out`). Entry is 500 ms: CommonBgNode width delta −1742 → 0 and opacity 0 → 1 over 200 ms; normal content fades and shifts x +10 → 0 during 166.667–500 ms; selection content fades during 250–500 ms. Exit is 133.333 ms, with normal content fading in 50 ms and selection content in 33.333 ms.

For these width expansion tracks, the authored weighted zero-slope curve maps to `cubic-bezier(1,0,.666667,1)`. The later +10 → 0 content tracks map to `cubic-bezier(.333333,0,0,1)`. Opacity uses smoothstep `cubic-bezier(.333333,0,.666667,1)` unless its individual key schedule above specifies the brief flash.

## Reproduction limits and verification

Canvas units cannot be treated as universal CSS pixels: prefab variants, ancestor transforms, runtime text layout, and responsive ERP screens affect their displayed size. The implementation preserves the observed proportions and source state roles while keeping usable native form controls. Exact source shape and timing evidence is separated above from measured video colors and browser sizing adaptations.

The changed selector JavaScript passed `node --check`. Its arithmetic was retained unchanged. Root browser QA should inspect the output dialog, order-line dialog, notification quantity test, bound-disabled states, held buttons, narrow-screen wrapping, focus behavior, and the winning computed input background/border. These notes do not claim browser or HDR hardware validation that this component audit did not perform.
