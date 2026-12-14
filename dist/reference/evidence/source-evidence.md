> **Revision notice — 10 December 2026:** This historical study is preserved for traceability. For current implementation decisions, start with `../precision-index.json` and the selected family's property evidence. Recovered owning-source and runtime-state facts take precedence over earlier visual interpretations. The craft MobileAndPC selector overrides the Controller default geometry; the slider at 11:23 belongs to ShopDetailPanel and uses the shared NumberSelector hold profile. Those corrections are recorded in `../catalog.json` and `../precision-controls-evidence.json`.

# Endfield source evidence and implementation contracts

Verified against the recovered Lua, serialized prefab/component references, actual controller bindings, and authored animation curves. Compiled 10 December 2026.

## How this reference should be used

The JSON catalog identifies independently reusable behavior, layout and motion contracts. It does not claim that each record is a complete feature in the game, that every record is implemented by the ERP demo, or that the recovered files establish the total size of the design system. A single working specimen can exercise several records. A record can also document behavior that a particular ERP screen does not need.

The evidence hierarchy is: owning Lua controller → actual prefab/component reference → resolved animation/controller asset → authored track values. Similar file names alone are insufficient. Generic configuration fields are not substituted for a bound clip's actual curves. Native canvas values should be scaled coherently for a browser viewport and must not be described as universal CSS pixels. Raw color channels do not prove absolute HDR luminance or display calibration.

The reference keeps source evidence distinct from browser adaptations. Keyboard semantics, focus containment, reduced-motion behavior, device pixel ratio, responsive wrapping, WebGPU, P3 and HDR output need browser-specific implementations. The source CommonHoverTip itself excludes touch, checks owner validity and uses a viewport-clamping placement helper; those are supported native behaviors. A browser's exact focus and pointer lifecycle are still adaptations.

## High-value corrections

The Craft quantity widget uses a connected capsule, precisely centered 28×4 and 28×28 signs, and the **actually referenced shared white button controller**. Held-repeat gears come from Lua, not the serialized long-press threshold. The ordinary common-toast timer starts with its entrance; the actual ordinary label settles at 266.667ms even though an optional sibling target has a later clip key. The acquisition row's 333.333ms entrance is distinct from the heading's 666.667ms entrance. Confirmation, purchase and manual-craft popups are separate families with different plane staging. EquipTech's readable panes use separate axes, and the active wrapper references `equiptech_in_part_1`, not the similarly named `equiptech_in`. Item rarity, selected, locked, empty, insufficient and unread states are independent.

Main action hover is not inferred from number endpoints. The Craft capsule binds `white_btn01`, confirm binds `yellow_btn`, and cancel binds `gray_btn_01`. Their resolved state curves are retained in the audit evidence. The theme may replace primary yellow with peach/pink, but it must preserve states and semantic classification colors.

## Files

- `source-findings.json`: searchable, evidence-linked contracts with stable IDs and related video findings.
- `source-contracts.json`: reusable numeric/behavioral parameters, 27 full native clip records with track keys, actual bindings, serialized configurations and geometry.
- `video-findings.json`: companion recording observations compiled separately.

## Limits and unresolved details

The source is a recovered subset, not an execution trace of every native UI screen. An authored last key is not automatically a complete component lifecycle or callback timestamp. Native wrapper internals and some original material/font pipelines remain outside these records. A decoded toggle is not evidence that every checkbox uses its animation. Browser fixture content is a representative example, while the source parameters are labeled separately. Native HDR/WebGPU output is not asserted by these UI files.

One explicit source/recording difference remains: video-076 shows the shop's held control repeating individual units, but it does not establish a numeric cadence. The recovered ShopItemPopUp controller initializes the shared NumberSelector, whose decoded held loop uses the coarse acceleration profile. The exact recording build or owning variant has not been reconciled. The browser shop specimen preserves the observed unit steps using an explicitly labeled 500ms initial delay and 180ms repeat; those cadence values are not presented as recovered native measurements.

The catalog deliberately does not inflate a number by counting every clip, repeated prefab instance, glyph, or channel as an independent game feature. Existing findings may overlap video observations because code explains behavior that a recording can only show.

## Catalog

### Controls

#### source-001 · Craft quantity selector geometry

The craft variant is a continuous capsule with inset circular endpoints and a directly centered value.

- Native widget root is 400×105 canvas units; endpoint rects are 60×60 at x −93.5 and +93.5.
- The background is 281.600006×68 with local scale 0.882352948; MinButton and MaxButton are inactive in this embedded variant.

Evidence: `analysis_part1/prefabs/equiptechpanel.json` · object -1722194179565927817; `analysis_part1/prefabs/equiptechpanel.json` · object 3470318610428543607.

Implementation: Use the embedded Craft variant for craft quantities. Do not replace it with a boxed number field or assume the standalone slider layout is identical. Scale all dimensions by the same reference-canvas factor.

#### source-002 · Mathematically centered plus and minus glyphs

The endpoint signs use centered geometry, independent of a text font baseline.

- Minus rect is 28×4; plus rect is 28×28.
- Both glyphs have anchored position (0,0) and pivot (0.5,0.5); plus/minus stay centered in their button rects.

Evidence: `analysis_part1/prefabs/equiptechpanel.json` · object -5841508348229041545; `analysis_part1/prefabs/equiptechpanel.json` · object -6247570225606081929.

Implementation: Use source masks or explicit centered bars; a text glyph line box is not equivalent. Retain horizontal and vertical centering at every responsive scale.

#### source-003 · Actual quantity button animator family

Quantity endpoints use the shared white-button state machine referenced by the prefab.

- Both AddButton and ReduceButton reference controller 6552666432251093382, f_white_commom_btn.controller.
- Highlighted changes background 1→0.6 and icon 0.266667→1 over 83.333ms. Normal/Pressed use 100ms fixed blends; Disabled is immediate.
- Disabled background alpha is 0.3 and icon alpha is 0.2. No position or scale motion is authored in these active states.

Evidence: `analysis_part1/prefabs/equiptechpanel.json` · object -4516504539428208009; `checkpoint/unity_decode/numberselector_controller/actual_numberselector_selected_bindings.json`.

Implementation: Do not substitute the similarly named numberselector_button.controller. A disabled control must also reject interaction; alpha alone does not express the full contract.

#### source-004 · Press begins with one immediate unit

Quantity changes occur on press start, before the held-repeat loop waits.

- Add press applies current+1; reduce press applies current−1.
- The initial refresh occurs before creating the coroutine; a now-disabled boundary button does not start a repeat.
- A secondary mouse-button state short-circuits this press path.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 33–46,65–78.

Implementation: Use a press lifecycle, not only a release click, for comparable tap and hold behavior.

#### source-005 · Five held acceleration gears

Holding quantity controls moves through explicit quantized gears.

- Repeat 1–3: 500ms, amount 10, snap to the next/previous multiple of 10.
- Repeat 4–6: 500ms amount 100; 7–9: 500ms amount 500; 10–12: 500ms amount 1000. These retain the remainder.
- Repeat 13 onward: 250ms amount 1000 with remainder retained.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 45–59,77–92,113–117; `analysis_part1/lua/decoded/Data/LuaScripts/Const/UIConst.lua` lines 533–566.

Implementation: The first unused one-unit table gear does not mean held repeats begin at one. The lookup adds 1 to the calculated gear. Use the increment/decrement formulas in source-contracts.json so non-multiple values behave correctly.

#### source-006 · Quantity boundaries disable corresponding actions

Range enforcement updates the value and action availability together.

- Every _Refresh clamps to m_min/m_max.
- Add and Max are interactable only below maximum; Reduce and Min only above minimum.
- Crossing a boundary clears the corresponding held coroutine.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 136–146,172–177,200–214.

Implementation: Keep UI state and business bounds synchronized when the range changes.

#### source-007 · Held input cancels on release or disabled input group

Repeat ownership belongs to the live press and enabled group.

- onPressEnd clears the relevant coroutine.
- Each repeat checks groupEnabled before changing a value.
- Starting a new press clears a previous coroutine before creating another.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 43–64,75–98.

Implementation: In a browser also cancel on pointercancel, lostpointercapture, hidden page, and component removal; these are web lifecycle adaptations.

#### source-008 · Slider and readout are one quantity model

The optional slider and endpoint buttons update the same current number.

- First-time setup shows the slider when USE_SLIDER or the existing force-slider flag is true.
- Slider change calls _Refresh; _Refresh sets slider value without notify, preventing a callback loop.
- NUMBER_USE_X optionally prefixes the numeric readout with ×.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 100–111,119–153,200–207.

Implementation: Do not build a slider whose value can disagree with the numeric buttons. Choose the prefab-specific slider variant deliberately. InitNumberSelector assigns its forceSlider argument after _FirstTimeInit; do not infer that this argument alone activates a previously unconfigured slider on first initialization.

#### source-009 · Optional minimum, maximum and remaining values

The shared quantity controller supports direct limits and contextual remaining capacity.

- MinButton and MaxButton refresh directly to the configured limits.
- Default minimum is 1; absent maximum becomes math.maxinteger.
- When requested, remaining text displays remainingCount−currentNumber; otherwise the node is hidden.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 25–31,119–134,164–170.

Implementation: The Craft embed hides Min/Max despite their presence in the shared widget. Do not expose every shared option in every context.

#### source-011 · Native action capsule anatomy

The action capsule has a defined connector, label and suffix composition.

- Craft BtnMake rect is 402×96. The suffix rect is 52×52 at right-center offset (−53.5,+4).
- The connector rect is 161.989960×10 at (131.994980,−44); label font size is 30 canvas units.
- The connector is left of the text and the circular suffix is at the far right.

Evidence: `analysis_part1/prefabs/equiptechpanel.json` · object 2359984191441551991; `analysis_part1/prefabs/equiptechpanel.json` · object -6092549142936993161; `analysis_part1/prefabs/equiptechpanel.json` · object -2463865601014873481.

Implementation: Use the original suffix alpha masks where available. The thin connector is not an arrow inserted after the label.

#### source-012 · Action suffixes encode distinct roles

The source contains distinct confirm, interactive and cancel suffix masks.

- Craft uses icon_suffix_confirm, a check cutout.
- Purchase and CommonPopUp confirm use icon_suffix_interactive, an opposing curved-arrow cutout.
- Cancel uses icon_suffix_cancel; each exported visible mask is 44×44 inside its native layout rect.

Evidence: `number_fidelity/source_sprites/icon_suffix_confirm.png`; `number_fidelity/source_sprites/icon_suffix_interactive.png`; `number_fidelity/source_sprites/icon_suffix_cancel.png`.

Implementation: Do not replace the interactive suffix with a currency symbol or a simple forward arrow.

#### source-013 · Craft white capsule interaction states

The main Craft capsule has its own actual controller, separate from quantity endpoints.

- The BtnMake Animator binds white_btn01 controller −5134658537234352715, target 17186.
- Normal background is RGB 0.933333, label 0.290196, icon 0.266667; hover background becomes 0.6 and label/icon become 1 over 83.333ms.
- Pressed background is 0.603922 with label 0.290196 and icon 0.266667; the controller uses a 100ms transition into Pressed.

Evidence: `analysis_part1/prefabs/equiptechpanel.json` · object 5035978831053275767; `codex-reference/audit-evidence/craft-button-resolved.json`.

Implementation: Apply the measured main-action family rather than a universal brightness filter or 1px physical push.

#### source-014 · Primary confirm capsule interaction states

The yellow confirm family changes both background and foreground colors.

- Common confirm binds yellow_btn controller −1109943407507537305, target 17073.
- Normal background is #FFF100; highlighted reaches #FFF768 with label/icon RGB 0.501961 at 83.333ms.
- Pressed background is #A8A118, label 0.117647 and icon about 0.116981.

Evidence: `number_fidelity/decoded_popups/commonpopuppanel.json` · object 8638229907366371014; `codex-reference/audit-evidence/confirm-resolved.json`.

Implementation: The ERP replaces this yellow family with peach/pink equivalents; the native reference can retain yellow to show the source. The theme substitution must preserve state distinctions and foreground contrast.

#### source-015 · Dark cancel capsule interaction states

The cancel capsule uses a dark state family with its own tonal response.

- Cancel binds gray_btn_01 controller −9157709773775377487, target 16858.
- Normal background is RGB 0.266667; hover reaches 0.32 over 83.333ms; pressed uses about 0.184906.

Evidence: `number_fidelity/decoded_popups/commonpopuppanel.json` · object -4077223319392854330; `codex-reference/audit-evidence/cancel-resolved.json`.

Implementation: Do not recolor secondary cancel controls as primary accent actions.

#### source-034 · Applied filter button exposes active tags and count

The FilterBtn changes presentation when any tags are active.

- Empty selection shows normalBtn; nonempty selection shows selectedBtn.
- Optional text joins selected tag names with /.
- An optional count node displays the number of tags. Both button states open the same filter panel.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/FilterBtn.lua` lines 5–11,36–56.

Implementation: Do not make the selected state merely a decorative color if the source also provides useful selection metadata.

#### source-036 · Sort criterion and direction are separate controls

Choosing a sort key and reversing its direction are independent operations.

- The direction button toggles isIncremental, refreshes its visual state, then invokes the sort callback.
- The callback receives current option data and the direction boolean.
- The arrow flips its Y scale between −1 and +1; text uses localized up/down labels.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/SortNode.lua` lines 23–46,143–175.

Implementation: Changing direction must not silently reset the selected criterion.

#### source-074 · Confirmation input validation remains local

The generic popup can show and validate text input without creating a notification history.

- Default character limit is 20, using real-language text-length helpers rather than a raw byte count.
- Empty input selects empty state; invalid input selects error state; both disable Confirm.
- A custom checkInputValid callback may return validity and a named input state.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonPopUp/CommonPopUpCtrl.lua` lines 42–47,189–190,581–598; `analysis_part1/lua/decoded/Data/LuaScripts/Const/UIConst.lua` lines 774.

Implementation: Inline invalid input is a local form condition. A persistent ERP tray entry is a separate and usually unnecessary adaptation.

### Selection

#### source-016 · Segmented boolean toggle uses left and right destinations

The shared CommonToggle maps true to the left selection and false to the right.

- isOn chooses common_toggle_to_left; off chooses common_toggle_to_right.
- The selected background moves its anchor minimum, anchor maximum and pivot together over 200ms.
- Ordinary variant offset changes +4→−4 for left selection and reverses for right.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/CommonToggle.lua` lines 5–8,26–33,55–61; `checkpoint/unity_decode/animations/14607_-1143228893632331623.json` · object -1143228893632331623; `checkpoint/unity_decode/animations/14708_-7505889070609625657.json` · object -7505889070609625657.

Implementation: This is a two-segment selector. It is not evidence for the geometry or animation of every checkbox.

#### source-017 · Light and dark segmented toggle families

CommonToggle chooses an authored family from IS_COLOR_LIGHT.

- Dark and light variants both move the selected background in 200ms.
- Dark labels change during the first 83.333ms.
- In the light variant, the old label loses emphasis in 0–100ms and the incoming label changes in 100–200ms; endpoint offset is ±5.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/CommonToggle.lua` lines 26–33; `checkpoint/unity_decode/animations/14691_-5331106861377649486.json` · object -5331106861377649486; `checkpoint/unity_decode/animations/14742_-2599800568354788534.json` · object -2599800568354788534.

Implementation: Do not apply the dark label timing to the light family just because both travel spans are 200ms.

#### source-018 · Silent toggle initialization does not replay a transition

Programmatic toggle setup can sample the correct final appearance without firing a user callback.

- InitCommonToggle with notCall updates animation and samples the end.
- SetValue with withoutNotify uses SetIsOnWithoutNotify and samples the final frame.
- Custom animation names are supported and re-sampled for current state.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/CommonToggle.lua` lines 34–45,55–61,73–92.

Implementation: A restored selection should not visibly animate as if clicked or repeat a business callback.

#### source-019 · Exclusive toggle-group marker cancels prior movement

A toggle group uses one shared selected background and replaces an in-flight tween.

- Only an isOn event invokes selection callback. Default index is 1 unless supplied.
- The selected background is initially parented to the default cell; later selection restores its shared parent before movement.
- A previous tween is killed before the next one; destruction also kills it. Duration is config.TWEEN_BG_DURATION.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/CommonToggleGroup.lua` lines 17–47,49–81.

Implementation: The recovered Lua does not establish one universal group-marker duration; use the owning prefab value.

#### source-029 · Filter editing uses a copied draft

Opening filters copies selected tags instead of immediately changing committed state.

- m_filterSelectedTags is a copy of args.selectedTags. A separate original copy supports change detection.
- Only confirmation invokes args.onConfirm with selectedTags or nil when empty.
- Closing clears panel-local draft structures.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 103–117,438–455,485–493.

Implementation: Keep Cancel/close behavior distinct from Apply.

#### source-030 · Filter tags support independent inclusion and removal

Filter tag toggles maintain a set-like selected list.

- A selected tag is added only if it is absent.
- Deselection removes its matching index.
- Matching uses FilterUtils.isSameTagInfo, not only visual text or DOM position.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 386–423.

Implementation: Use stable tag identities when labels or ordering change.

#### source-031 · Filter reset changes the active draft mode

Reset restores filter or sort defaults without committing the panel.

- In filter mode, selected tags become an empty table and results refresh.
- In sort mode, the first sort option becomes selected and its index resets.
- Both paths update modified marks.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 472–483.

Implementation: Do not make Reset close or automatically apply unless the calling workflow separately specifies that behavior.

#### source-042 · Selecting an item closes hover and activates selection backing

Selection is independent of hover and count states.

- SetSelected skips unchanged state unless forceUpdate is true.
- A selection change closes hover before toggling selectedBG.
- The selected background is its own child, not a new item-card layout.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 770–781.

Implementation: Do not hide contextual selection when the pointer leaves the item.

#### source-046 · Selection lists retain selected-first order

ItemSelectList tracks selection separately from the chosen sorting direction.

- Both configured sort key sequences begin with notSelected.
- Sort uses genSortFunctionWithIgnore so notSelected is not reversed with ordinary sort direction.
- Sorting hides current item details before updating the list.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/ItemSelectList.lua` lines 27–36,134–142.

Implementation: Selection continuity should not depend on the current numeric row index.

#### source-075 · Confirmation reminder supports square and circle styles

The reminder toggle has explicit selectable graphics.

- Square selects the square background with a checkmark graphic.
- Circle selects the circle background with a dotmark graphic.
- Square is the default; labels, current value and state-specific hint text come from the caller.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonPopUp/CommonPopUpCtrl.lua` lines 340–377,632–653.

Implementation: This establishes style and semantics, not a universal rotating-bracket or bloom animation.

### Navigation

#### source-020 · Tabs replace active presentation and invoke one tab callback

The simple Tabs widget keeps separate normal and active presentations for each tab.

- Selecting a tab restores the previous normal node and hides its highlight.
- The newly selected tab hides normal, shows highLight, then invokes its click callback with the index.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Tabs.lua` lines 58–74.

Implementation: Use tab semantics for content selection; page navigation is a separate host application decision.

#### source-021 · Optional tab icons are paired across states

Tab text and icons remain synchronized between normal and highlighted states.

- A provided name populates both name and nameHigh.
- A provided sprite enables icon and iconHigh; an absent sprite hides both.
- Every refreshed normal control clears old click listeners before binding its own index.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Tabs.lua` lines 23–55.

Implementation: Do not leave an empty icon placeholder or a stale click callback after refreshing the tab list.

#### source-038 · Controller filter mode combines sort and filter choices

The source adapts the filter panel for controller operation.

- For controller mode, each sort option expands into descending and ascending entries.
- When both sort and filter data exist, a two-mode title switches between the two lists.
- Selection-dependent action hints change between select and cancel-select; the already-default sort cannot be deselected.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 121–175,249–277,280–321; `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/SortNode.lua` lines 177–200.

Implementation: A browser need not mimic gamepad-specific hints, but equivalent keyboard access must preserve operation and state.

#### source-084 · Manual-craft navigation restores meaningful selection state

ManualCraftPopups serializes state for returning to the workflow.

- Saved state includes sortMode, sortIncremental, selected filter IDs and selected item ID.
- Restore looks up the item by ID, restores preview/selection indices and reopens its select view.
- The result is not tied to the previous list index.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ManualCraftPopups/ManualCraftPopupsCtrl.lua` lines 310–375.

Implementation: Use stable object IDs when returning from a subordinate view.

### Layout

#### source-026 · Tooltip placement rebuilds and clamps measured bounds

The shared placement helper measures the content before choosing a safe position.

- Layout is rebuilt before width and height are read.
- Canvas-to-screen scale and per-edge padding participate in the position calculation.
- The final content center is clamped so its measured bounds fit the padded viewport.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/Common/Utils/UIUtils.lua` lines 385–414,527–546,818–826.

Implementation: Use measured content bounds and available space; a fixed offset alone does not reproduce placement.

#### source-035 · Filter groups use conditional titles and modified marks

The filter panel adapts its structure to its data and current draft.

- Multiple tag groups show their title and full top padding. A single group hides that title and subtracts the title height from top padding.
- Sort and filter modified markers compare draft values with the original state.
- Navigation scrolls to the first selected tag group or the first tag when none are selected.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 205–245,325–383.

Implementation: Avoid reserving a redundant group-heading gap for single-group filters.

#### source-050 · Item details size their scroll region from measured content

Item detail height accounts for fixed header and action regions.

- The detail scroll resets to top before measurement.
- Content height clamps between configured minimum/maximum after subtracting fixed regions; scrolling is enabled only when content exceeds the visible area.
- Default bottom padding is 50 canvas units, plus 50 for controller; notch padding is added horizontally.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ItemTips/ItemTipsCtrl.lua` lines 457–499.

Implementation: Use a bounded scrolling body rather than letting a long detail panel exceed the viewport.

### Items

#### source-027 · Item hover rarity line is semantic and optional

Item hover content has a name, type and optional classification line.

- itemId retrieves name, item-type label and rarity from data.
- An explicit rarity argument can show the line without itemId.
- If neither itemId nor rarity is present, rarityLine is hidden; subText is separately optional.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua` lines 50–78.

Implementation: Generic text help need not show an item rarity line. Item hover should not lose its type metadata. Do not replace all semantic rarity colors with the global peach/pink accent.

#### source-028 · Hover conditionally includes contained fluid metadata

The tooltip can describe the liquid or gas inside a full container.

- Liquid/gas sections are refreshed from fullBottleTable or fullGasJarTable.
- Unknown, empty or non-container items do not produce the metadata.
- The item name remains the main label while contained material is supplementary information.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua` lines 158–199.

Implementation: Use this pattern for contextual metadata only when the referenced object has that property.

#### source-039 · Item counts support ordinary, required and infinite values

The item cell has an explicit count presentation model.

- A standalone count can display an infinite label.
- Required quantity uses %s/%s by default, with optional needCountFirst or custom formatter.
- When a required count exists, the icon remains fully opaque and the text indicates whether count is below needCount.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 728–768.

Implementation: Use one count formatter for cell, details and live quantity updates.

#### source-040 · Missing stock and empty slots are different states

A known item with zero stock is visually different from an unassigned cell.

- Missing count uses ITEM_MISSING_TRANSPARENCY=0.5; an existing count uses 1.
- Empty item initialization closes hover, clears selection and count, and may show a dedicated empty background.
- A limitId can retain a missing item silhouette even while the slot is empty.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 130–174,710–725; `analysis_part1/lua/decoded/Data/LuaScripts/Const/UIConst.lua` lines 778–779.

Implementation: Do not remove the known item identity merely because its available quantity is zero.

#### source-041 · Item rarity has normal, maximum and no-rarity states

The cell selects different structural rarity states rather than one universal tinted card.

- showRarity requires icon support and absence of FORCE_NO_RARITY.
- Rarity 6 selects 6Star; other visible rarities use Normal.
- NoRarity is used when rarity is disabled; rarity line and glow colors come from semantic item data.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 274–298; `analysis_part1/lua/decoded/Data/LuaScripts/Const/UIConst.lua` lines 1493.

Implementation: Preserve classification colors when applying the main accent theme.

#### source-044 · Item lock is a contextual independent addon

Instance items can show a separate lock indicator.

- A positive instance ID enables an ItemLock addon.
- The addon is anchored at the lower-left with position (15,20) and size 20×26 canvas units.
- Selection lists dim locked instance icons and remove their selected toggle when locked.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 329–347; `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/ItemSelectList.lua` lines 175–180,200–220.

Implementation: Do not treat lock as the same condition as selected, empty or globally disabled.

#### source-045 · New-item markers are read state, not decoration

Item red dots track whether an item has been read.

- The dynamic red dot anchors to the top-right using RED_DOT_TRANS_INFO.
- It binds to an explicit name, instance item or normal item identity.
- Read clears the unread state through the inventory API only when the marker is active.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 790–836.

Implementation: In a reference specimen, model unread as persistent state until explicit read.

#### source-066 · Acquisition rows expose item classification and destination

Feed content reflects what was gained and where it belongs.

- Normal rows show the item name, icon, rarity and formatted × quantity.
- Bag/depot destination indicators depend on storage space.
- Rarity light is enabled only at rarity 6 or above and uses alpha 0.0980392173; experience rows have a separate icon and no rarity strip.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonItemToast/CommonItemToastCtrl.lua` lines 324–368; `analysis_part1/lua/decoded/Data/LuaScripts/Const/UIConst.lua` lines 767–768; `analysis_part1/prefabs/configuration_values.json` · object 3273984245187134652.

Implementation: Do not make all rows equally luminous or recolor classification as the global accent.

#### source-095 · Result returned materials are optional and instance-aware

The result can show returned resources without reserving an empty reward region.

- Returned entry and instance counts are added; zero hides the whole return node.
- Ordinary entries use ID plus count, while returned equipment instances preserve their instance identity.
- A partial row adjusts its controller key hint to the first cell; mode determines the return-region title.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipEnhanceResult/EquipEnhanceResultCtrl.lua` lines 64–113.

Implementation: The reference should demonstrate both a result with returned items and a result without them.

### Overlays

#### source-023 · Hover dwell is cancellable and supplied by the caller

A delayed tooltip is owned by the current show request.

- A new request clears the previous delay coroutine.
- A positive numeric args.delay is waited before showing; no positive delay means immediate show.
- Hide cancels any pending delay. Item prefab configurations commonly pass 0.300000012 seconds.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua` lines 24–39,115–119; `analysis_part1/prefabs/configuration_values.json`.

Implementation: Keep pointer dwell separate from the fade duration.

#### source-025 · Hover follows cursor or a valid target owner

Tooltip placement chooses a tracking mode when shown.

- With a visible cursor, it converts mouse coordinates to canvas coordinates every frame and applies the configured X cursor offset.
- Without a cursor, it follows targetRect while owner remains active and in an enabled input group.
- Invalid owner hides immediately without out animation. Default position preference is RightTop; DEFAULT_OFFSET_X is 40 canvas units.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua` lines 83–112,148–155; `checkpoint/lua_analysis/prefabs/commonhovertippanel.json` · object -5696298635447586305.

Implementation: Do not claim a browser pixel offset equals the native 40-unit canvas value.

#### source-048 · Clicked item details replace the latest pending request

Detailed ItemTips use latest-request replacement while closing.

- A new show while visible stores the new args and closes the current tips.
- If already closing, any older cached request receives its close callback and is replaced.
- The request records its originating phase.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ItemTips/ItemTipsCtrl.lua` lines 145–167.

Implementation: Do not queue every hover-like detail request; rapid item changes should settle on the latest requested item.

#### source-049 · Detailed item actions are conditional

The detail footer exists only when the item has an available action.

- Use, place, split, jump and clear are calculated independently from context and item state.
- Split requires a stack with more than one item. Clear is limited to a full liquid/gas container with a positive count.
- The entire bottomButtons region hides when no relevant action is available.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ItemTips/ItemTipsCtrl.lua` lines 430–455.

Implementation: A small hover tip and actionable item detail are different components.

#### source-071 · Confirmation is a configurable content ribbon

CommonPopUp supports concise question, supporting content and contextual optional sections.

- Question content is always populated; subContent, warnings and reminder nodes are shown only when supplied.
- hideCancel switches between one-button and two-button backgrounds.
- Optional item and character lists activate only when data exists.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonPopUp/CommonPopUpCtrl.lua` lines 185–247.

Implementation: Keep the confirmation family separate from the titled purchase/utility popup.

#### source-076 · Confirmation optional help closes on focus loss

Reminder help is its own contextual disclosure.

- The tips button toggles a tipsInfoNode when toggleTips is nonempty.
- Controller activation focuses the disclosure group.
- Losing focus closes it; absent tip text hides the tips node.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonPopUp/CommonPopUpCtrl.lua` lines 105–122,368–377.

Implementation: Do not leave contextual reminder help covering unrelated content after focus moves.

#### source-079 · Purchase details suspend outside dismissal while nested tips are open

The item-details affordance owns a temporary nested overlay.

- Opening item tips from icon_Circle disables emptyClick.
- The detail onClose restores emptyClick if the popup is still alive.
- Cancel and emptyClick otherwise play the popup exit.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ShopItemPopUp/ShopItemPopUpCtrl.lua` lines 17–37,52–63.

Implementation: A click inside nested details must not also dismiss the parent purchase popup.

#### source-094 · Artificing dismissal covers the result surface

The result panel uses its native surface dismissal action.

- btnClose closes the panel and then invokes an optional closeCallback.
- The source BtnClose RectTransform spans the main surface with anchors (0,0) to (1,1).
- The result does not require invented vertically stacked circular action buttons.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipEnhanceResult/EquipEnhanceResultCtrl.lua` lines 25–30; `analysis_part1/prefabs/equipenhanceresultpanel.json`.

Implementation: A browser equivalent also needs a discoverable keyboard dismissal action and appropriate focus management.

### Feedback

#### source-032 · Filter result count is a conditional preview

Result count appears only when a meaningful filter preview can be calculated.

- The source hides the count if there is no getResultCount callback, no selected tags, or the current mode is Sort.
- Otherwise it calls getResultCount with the draft tags and shows the returned count.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 426–436.

Implementation: Keep the result count tied to the draft rather than the previously applied data.

#### source-033 · Zero-result filter can keep the panel open

A caller may block confirmation when a filter produces no results.

- cannotCloseOnNoResult plus resultCount==0 triggers a common toast.
- The handler returns before invoking the commit callback or closing.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonFilter/CommonFilterCtrl.lua` lines 438–441.

Implementation: This is contextual transient feedback. Persistence in an ERP notification tray is a separate policy and is normally unnecessary.

#### source-051 · Common toasts use a bounded showing queue

Ordinary transient feedback uses a separate common-toast queue.

- The active prefab sets MAX_TOAST_COUNT=5.
- When full, new unique messages enter a FIFO pending queue.
- OnShow tries to fill available slots from pending requests. The fallback code value 10 is not the active prefab limit.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonToast/CommonToastCtrl.lua` lines 24–60,80–100; `checkpoint/lua_analysis/prefabs/commontoastpanel.json` · object 1022961457624756541.

Implementation: Do not equate a transient queue with an ERP notification history.

#### source-052 · Visible toast duplicates move to newest and restart

A duplicate visible toast is recycled and re-appended.

- The comparison key is the processed display text.
- The matching cell is removed, its timer cleared and its current tween canceled.
- A reused/new cell is made the last sibling and gets a fresh expiry timer.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonToast/CommonToastCtrl.lua` lines 43–53,72–108.

Implementation: A duplicate should not occupy an additional visible slot.

#### source-053 · Toast lifetime starts alongside entry

The 2.5-second ordinary-toast timer includes its entrance.

- The cell is activated and immediately receives a SHOW_DURATION timer.
- Nil or zero caller duration uses the prefab default 2.5 seconds.
- There is no wait for entry completion before starting expiry.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonToast/CommonToastCtrl.lua` lines 92–108; `analysis_part1/audit/TIMING_RECONCILIATION.md`.

Implementation: Do not add 2.5 seconds after the entry animation. Native game-time scaling can affect actual scheduling.

#### source-054 · Toast exit completion admits pending messages

Ordinary toast teardown uses animation completion as a queue boundary.

- Expiry requests PlayOutAnimation.
- Its completion callback caches/deactivates the cell, removes it from showing, and then tries pending messages.
- Cached cells are kept in a stack for reuse.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonToast/CommonToastCtrl.lua` lines 115–142.

Implementation: Keep outgoing items in the visible capacity accounting until their completion boundary.

#### source-057 · HUD-gated toasts wait for the main phase

The shared Toast widget can defer showing until its allowed phase is on top.

- IS_MAIN_HUD_TOAST prevents presentation outside the main HUD and marks a request ready.
- Entering the main HUD shows a ready toast.
- Disable/destroy clears the timer and hides the widget.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Toast.lua` lines 15–30,33–57,112–120.

Implementation: A web adaptation can use route ownership, but should not accidentally show a stale message over an unrelated modal.

#### source-058 · Toast refresh policy is per family

Repeated shows do not all restart the same lifetime.

- The generic widget refreshes a running timer only when IS_NEW_TOAST_REFRESH_TIMER is true.
- Mail is 4 seconds with refresh disabled; Special is 5 seconds with refresh enabled; BattleWarning is 10 seconds with refresh enabled.
- All three HUD families are marked main-HUD-only in their actual prefab.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Toast.lua` lines 60–85; `checkpoint/lua_analysis/prefabs/commonhudtoastpanel.json`.

Implementation: Keep channel configuration explicit instead of one global snackbar timeout.

#### source-059 · Mail HUD notification has a contextual action

Mail, special text and battle warnings are separate HUD widgets.

- The controller initializes three Toast instances.
- Mail requires the system to be unlocked and is suppressed in focus mode.
- Clicking the mail action hides the toast before opening the Mail phase.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHudToast/CommonHudToastCtrl.lua` lines 16–44,83–107.

Implementation: A contextual notification can navigate; simple input warnings do not automatically need that structure.

#### source-062 · Acquisition feed has its own scheduler

Item acquisitions are scheduled independently of ordinary text toasts.

- Waiting items use a MinHeap; showing entries and expiry schedules use queues.
- The prefab allows 5 simultaneous rows, starts a new row after more than 0.1 real-time seconds, and gives each row 2.5 seconds.
- Admissions are blocked while the group is playing its exit.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonItemToast/CommonItemToastCtrl.lua` lines 156–162,248–286; `analysis_part1/prefabs/configuration_values.json` · object 3273984245187134652.

Implementation: Do not put acquisition rows into the common text-toast queue.

#### source-063 · Acquisition priorities and merging are explicit

The feed applies source priority logic and merges only in a defined state.

- The actual priority expression is math.min(MAX_ITEM_RARITY−itemData.rarity,1).
- A matching waiting item is merged only while common item-toast display is disabled.
- The lookup entry is cleared when an item is admitted; visible items are not universally merged.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonItemToast/CommonItemToastCtrl.lua` lines 270–273,395–429.

Implementation: Preserve the actual expression; do not describe it as a full descending-rarity sort. Do not invent unconditional duplicate merging.

#### source-065 · Acquisition expiry scrolls before group dismissal

Expired item rows are removed through the list scheduler.

- After SHOW_TOAST_TIME, the oldest schedule entry is popped and visible count decremented.
- The native list receives ScrollToIndex(scrollIndex).
- When both schedule and waiting heap are empty, the group waits 500ms before playing its 216.667ms exit clip.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonItemToast/CommonItemToastCtrl.lua` lines 195–244; `checkpoint/unity_decode/animations/13866_-311145484281320900.json` · object -311145484281320900; `analysis_part1/prefabs/configuration_values.json`.

Implementation: A browser height collapse is an adaptation; no authored horizontal row-exit motion is established here.

#### source-068 · First-discovery notifications run one specialized card at a time

First item and system-unlock cards have a separate serialized presentation route.

- A mainHudActionQueue request starts a card only when shown and no current card is playing.
- Otherwise the card enters a FIFO queue.
- Completion clears specialized animations and starts the next entry or hides the node.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonNewToast/CommonNewToastCtrl.lua` lines 59–71,90–99,227–238.

Implementation: Do not conflate first discovery cards with repeated acquisition rows.

#### source-069 · Discovery card states use content-specific layouts

CommonNewToast switches layouts according to the discovery type.

- Distinct states are Normal, StoryItem, PRTSInvest, Domain and Music.
- Investigation cards distinguish New, Update and CanFinish from collection progress.
- Domain cards compute newly unlocked descriptions and bind a destination action.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonNewToast/CommonNewToastCtrl.lua` lines 152–224,240–275.

Implementation: Choose a family according to the event rather than stretching one generic toast template over every event.

#### source-070 · Discovery queue interruption clears active animation state

An interruption stops the active specialized card without leaving stale content visible.

- Interrupt clears all specialized tween wrappers, sets current data to nil and disables the node.
- OnHide clears animations; OnClose removes registered discovery request types from the main HUD action queue.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonNewToast/CommonNewToastCtrl.lua` lines 49–57,123–150.

Implementation: Route changes and dismissals must clear active callbacks in the browser equivalent.

#### source-091 · Production validation uses transient common feedback

Source production and enhancement guards return local common-toasts for immediate blocking conditions.

- Full equipment depot posts LUA_EQUIP_TECH_EQUIP_DEPOT_FULL before returning.
- Insufficient enhancement cost posts LUA_EQUIP_ENHANCE_MATERIAL_NOT_ENOUGH before returning.
- Low-world-level production can separately request a confirmation with a daily reminder toggle.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipTech/EquipTechCtrl.lua` lines 523–554,3713–3722.

Implementation: Use event importance and follow-up needs to decide ERP persistence. A toast route alone does not imply notification-tray storage.

#### source-092 · Artificing result switches success and failure content

The result panel exposes the operation outcome and before/after information.

- stateCtrl selects success or fail from args.isSuccessful.
- Both paths show the equipment identity and pre-change attribute.
- Success shows the next value; failure can show a positive failure-count delta formatted +%d.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipEnhanceResult/EquipEnhanceResultCtrl.lua` lines 19–58.

Implementation: A generic green success toast is not a substitute for this dedicated result family.

### Motion

#### source-024 · Hover entrance and exit are authored alpha-only fades

The actual TipContent wrapper binds two 333.333ms opacity clips.

- Entry alpha is 0→1 over 333.333343ms; exit alpha is 1→0 over the same span.
- The Lua explicitly plays the wrapper and hides the content after out completion.
- The unused FADE_DURATION config of 0.3 is not the actual authored 0.333333 clip span.

Evidence: `checkpoint/unity_decode/animations/11886_-7676777568832740167.json` · object -7676777568832740167; `checkpoint/unity_decode/animations/11914_3883655418713249673.json` · object 3883655418713249673; `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua` lines 42–48,121–145.

Implementation: Do not add a translate or scale animation to this family.

#### source-043 · Item selection backing has bound entry and loop clips

Repeated item prefabs share an explicitly bound selected-background animation family.

- Actual SelectedBG wrappers bind itembig_selectedbg_in object −1913119986244732943 and itembig_selectedbg_loop object 1888504429743744791.
- Entry authored keys extend through 266.666681ms; loop keys through 1000ms.
- These are child selection animations, separate from page entry.

Evidence: `checkpoint/unity_decode/animations/13036_-1913119986244732943.json` · object -1913119986244732943; `checkpoint/unity_decode/animations/12979_1888504429743744791.json` · object 1888504429743744791; `analysis_part1/prefabs/motion_bindings.json`.

Implementation: Inspect the exact keyframes in source-contracts.json; duration alone does not specify a CSS effect.

#### source-055 · Common toast expands the whole root then pulses the label

The actual common-toast cell uses horizontal root scale and a short text pulse.

- commontoastnew_in scales root X 0→1 over 250ms while Y/Z remain 1.
- Label alpha keys are 0 at 216.667ms, 1 at 233.333ms, 0 at 250ms and 1 at 266.667ms.
- The ordinary Label is a child of the scaled root; a clip key on a different optional child does not extend this label sequence.

Evidence: `checkpoint/unity_decode/animations/13639_1833277935045673820.json` · object 1833277935045673820; `analysis_part1/audit/TIMING_RECONCILIATION.md`.

Implementation: Do not claim the source only scales the backing. The delayed text reveal masks most strong compression.

#### source-056 · Common toast exit differs from reversed entry

The ordinary toast has a separately authored fast exit.

- Root scale X collapses 1→0 over 166.667ms.
- Label alpha is 1,0,1,0 at 0,16.667,33.333,50ms.
- The root and label finish at different times; exit tangent weights differ from entry.

Evidence: `checkpoint/unity_decode/animations/13324_-950950281433222969.json` · object -950950281433222969.

Implementation: Reverse-play of the entrance is not an equivalent reproduction.

#### source-060 · Mail strip has a distinct authored reveal

The mail family is not an ordinary common-toast cell.

- mailtoast_in is bound to the MailToast wrapper and has keys through 250ms.
- The background expands horizontally while text/icon have their own 150/183.333/216.667/250ms pulse sequence.
- mailtoast_out is separately bound and has 166.667ms authored keys.

Evidence: `checkpoint/unity_decode/animations/13738_6491855051297484863.json` · object 6491855051297484863; `checkpoint/unity_decode/animations/13575_8251794090114917745.json` · object 8251794090114917745.

Implementation: Use the compact mail strip composition; do not add a generic card header or footer to every notification.

#### source-061 · System notice is a complete staged three-second animation

SystemToast performs a two-axis open, hold and collapse lifecycle.

- X opens 0→1 during 0–250ms while Y stays 0.1; Y reaches 1 by 333.333ms.
- The strip holds until 2833.333ms, collapses Y by 2916.667ms, then X by 3000ms.
- The actual root wrapper binds systemtoast_in object 5789713908853613625; the configured timer is 3 seconds.

Evidence: `checkpoint/unity_decode/animations/14381_5789713908853613625.json` · object 5789713908853613625; `checkpoint/lua_analysis/prefabs/commontoastpanel.json` · object -1190307523366112963.

Implementation: Do not interpret the clip as a three-second entrance or replace it with a right-slide snackbar.

#### source-064 · Acquisition row entry is separate from heading entry

The feed row and the Acquired heading bind different animations.

- ToastCell Animation component 6690615253879604412 directly autoplays common_item_toast_in.
- The row animation is anchored X −25→20 and alpha 0→1 over 333.333343ms.
- The panel heading rule uses common_toast_panel_in with authored keys through 666.666687ms.

Evidence: `checkpoint/unity_decode/animations/12237_-8933131711076743961.json` · object -8933131711076743961; `checkpoint/unity_decode/animations/13650_-4930556613294996536.json` · object -4930556613294996536; `analysis_part1/prefabs/commonitemtoastpanel.json` · object 6690615253879604412.

Implementation: Do not apply the 666.667ms heading duration to every incoming item row.

#### source-072 · Confirmation reveal is width-based with staged controls

The actual confirmation ribbon expands from a fixed right edge.

- BG pivot is (1,0.5); its width delta changes −1920→428 during 0–200ms.
- BG alpha changes 0→1 during 0–200ms. Buttons fade and move x +10→0 during 200–416.667ms.
- SubText uses a 233.333/250/266.667/283.333ms alpha pulse; no whole-root scale or vertical movement is authored.

Evidence: `checkpoint/unity_decode/animations/15785_6626525792691172910.json` · object 6626525792691172910; `number_fidelity/decoded_popups/commonpopuppanel.json` · object -2602920857726525754.

Implementation: Animate the relevant planes, not a diagonally translated whole modal.

#### source-080 · Purchase width reveal and content travel use sibling planes

The purchase popup animates background geometry separately from readable content.

- Background width is 164.386597→1696 in 0–200ms with right-edge pivot (1,0.5).
- Background alpha reaches 1 by 83.333ms. Content starts at 166.667ms, moves x +10→0 and fades in by 416.667ms.
- BG and Content are siblings in the prefab, not a single scaled root.

Evidence: `checkpoint/unity_decode/animations/13819_-4352448352386148904.json` · object -4352448352386148904; `number_fidelity/decoded_popups/shopitempopuppanel.json`.

Implementation: A scaleX animation on the complete popup would distort typography and is not equivalent.

#### source-081 · Purchase exit uses separate fast content and background tracks

Purchase dismissal collapses the plane after its content clears.

- Content moves x 0→10 and fades in the first 33.333ms.
- Background width collapses to 164.386597 by 133.333ms.
- Background alpha holds until 100ms then reaches 0 at 133.333ms.

Evidence: `checkpoint/unity_decode/animations/13820_8204666347630769695.json` · object 8204666347630769695.

Implementation: Do not simply reverse the full entrance timeline.

#### source-083 · Manual-craft popup has its own staged width reveal

The manual-craft utility family shares the width-reveal language with distinct content timings.

- CommonBgNode width delta is −1742→0 and alpha 0→1 during 0–200ms.
- The source node named Defalut travels x +10→0 and fades during 166.667–500ms.
- SelectPanel fades during 250–500ms; exit lasts 133.333ms.

Evidence: `checkpoint/unity_decode/animations/14050_-3916686901167591202.json` · object -3916686901167591202; `checkpoint/unity_decode/animations/13882_-2028286029488218316.json` · object -2028286029488218316; `analysis_part1/prefabs/motion_bindings.json`.

Implementation: Use this family for this content hierarchy; do not silently substitute purchase timings because the backgrounds look similar.

#### source-086 · EquipTech uses a bound multipart entrance

The gear page references the multipart entry rather than the similarly named full animation.

- Its actual wrapper binds equiptech_in_part_0 to initial state and equiptech_in_part_1 to easing.
- The latter clip contains ornament keys through 1000ms, while the major readable panes complete their motion by 416.667ms.
- The clip name equiptech_in alone is not the owning wrapper reference.

Evidence: `analysis_part1/prefabs/motion_bindings.json`; `checkpoint/unity_decode/animations/16404_-1022904433551408744.json` · object -1022904433551408744.

Implementation: Binding and per-track timing matter more than a similarly named animation asset.

#### source-087 · Readable page panes enter on separate axes

EquipTech entry uses independent top, left and right content motion.

- Top bar moves 80 source units vertically; left pane moves −200→0 horizontally.
- Right pane moves from x 200 to −26, equivalent to a +226 offset settling to rest.
- All three readable travel tracks complete in 416.667ms; no whole-page diagonal translation is required.

Evidence: `checkpoint/unity_decode/animations/16404_-1022904433551408744.json` · object -1022904433551408744; `motion_audit/verified_entry_tracks.json`.

Implementation: Match native axis roles. Responsive coordinate scaling is a browser adaptation.

#### source-088 · Page entry alpha is independently timed

Opacity is not forced to follow every position track.

- The center MiddleBar fade takes 83.333ms.
- Top content fade takes 166.667ms.
- The major side/top-bar alpha tracks last 416.667ms with smoothstep-type tangents, while position uses a different weighted curve.

Evidence: `checkpoint/unity_decode/animations/16404_-1022904433551408744.json` · object -1022904433551408744; `motion_audit/verified_entry_tracks.json`.

Implementation: Do not apply one eased translate-and-opacity keyframe to the entire page.

#### source-089 · Local page switches use smaller same-axis travel

Changing local content uses shorter travel than first entering the page.

- equiptech_content_left_in moves local X −80→0.
- equiptech_content_right_in moves local X +35→0.
- Both travel spans are 416.667ms; source position endpoint weights map to cubic-bezier(1/3,0,0,1).

Evidence: `checkpoint/unity_decode/animations/13275_2198161350654726228.json` · object 2198161350654726228; `checkpoint/unity_decode/animations/12755_5916550408610678378.json` · object 5916550408610678378.

Implementation: Avoid inventing a vertical offset or per-card stagger for the readable content.

#### source-093 · Artificing acknowledgment reanchors in one frame interval

The source uses a rapid reanchor between acknowledgment and detail presentation.

- SuccessContent anchor minimum/maximum and pivot Y change 0.5→1 between 1050 and 1066.667ms.
- SuccessContent anchored Y changes 48→0 in the same interval; FailContent also reanchors.
- Information child tracks are separately authored after approximately 1000ms.

Evidence: `checkpoint/unity_decode/animations/6900_-3304208306162292839.json` · object -3304208306162292839.

Implementation: Do not replace the observed reanchor with a long smooth whole-overlay slide.

### Workflow

#### source-010 · Quantity callback distinguishes user changes

Quantity updates carry their origin and refresh dependent information.

- onNumberChanged receives the number and isChangeByBtn.
- onBtnClick runs only for user-originated changes, and these changes post Au_UI_Slider_Common.
- EquipTech registers quantity changes to update all material-cost count functions.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/NumberSelector.lua` lines 154–162,179–181; `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipTech/EquipTechCtrl.lua` lines 1244–1260.

Implementation: Keep dependent costs live when quantity changes. Audio is a separate optional browser adaptation.

#### source-037 · Sort option can define explicit reverse keys

Descending behavior can use a supplied reverse key sequence.

- GetCurSortKeys returns keys for incremental sorting or if reverseKeys is absent.
- Otherwise it returns reverseKeys.
- Initialization supports noCallback to avoid an unwanted initial business operation.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/SortNode.lua` lines 92–115,157–164.

Implementation: Do not assume reversing a comparator is equivalent to every source reverseKeys configuration.

#### source-047 · Selection lists exclude equipped and ineligible instances

Eligible instance selection comes from inventory rules, not every visible item.

- The valuable-depot path skips equipped instances and the weapon valuable tab.
- Locked instances remain represented with their lock state.
- An empty node is shown when the resulting items array is empty.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/ItemSelectList.lua` lines 60–98,120–130.

Implementation: Translate the eligibility rules to the host domain; the standalone reference can demonstrate the source state combinations.

#### source-067 · Acquisition cache releases one positive net result

A caller can aggregate item-count changes before emitting the feed.

- Enabling cache initializes an item accumulator only once.
- Disabling cache removes it and emits a toast only if the accumulated count is positive.
- Items bound to locked systems or with invalid type/config are not admitted.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonItemToast/CommonItemToastCtrl.lua` lines 80–108,432–474.

Implementation: Use aggregation for multi-step operations instead of showing every intermediate inventory change.

#### source-073 · Confirmation closes before callbacks by default

Default confirmation executes the operation after its close animation.

- closeOnConfirm=false runs the callback while remaining open. Otherwise it plays out, hides, then calls onConfirm.
- Cancel similarly completes exit before its callback.
- A full-screen mask is enabled during the confirm close path; optional ignoreClickWhenPlayingAnimation prevents entry clicks.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonPopUp/CommonPopUpCtrl.lua` lines 523–578; `checkpoint/unity_decode/animations/12457_7179991843037561953.json` · object 7179991843037561953.

Implementation: Keep click ownership and callback order explicit to prevent double submissions or background click-through.

#### source-077 · Purchase quantity is bounded by wallet, stock and configured cap

Purchase quantity is computed from live transaction constraints.

- Maximum starts at max(1,floor(wallet/currentPrice)), then clamps to remaining stock and MAX_BUY_COUNT.
- The quantity callback updates total cost immediately.
- Insufficient funds colors the displayed cost with COST_COLOR_RED; locked goods switch to lockNode and disable Confirm.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ShopItemPopUp/ShopItemPopUpCtrl.lua` lines 86–105,132–140.

Implementation: The source deliberately retains a minimum display of one before final guards; do not treat that as transaction authorization.

#### source-078 · Purchase checks costs and capacity before submitting

The purchase handler revalidates state at confirmation time.

- Insufficient funds emits a common toast and returns.
- For bag items it calculates remaining capacity including partially filled existing stacks.
- If capacity is insufficient it emits a common toast; only a passing purchase calls BuyGoods and enables the wait animation.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ShopItemPopUp/ShopItemPopUpCtrl.lua` lines 143–178.

Implementation: Preserve final validation even when the slider was previously bounded. Transient validation need not become a durable ERP notification.

#### source-082 · Purchase success preserves stack and instance semantics

The reward payload depends on whether the purchased item is stackable.

- Total reward count is itemCount per unit times selected purchase quantity.
- Unstackable instance types become separate count-one entries.
- Stackable types become one entry with the combined count; the purchase popup closes before reward handling.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ShopItemPopUp/ShopItemPopUpCtrl.lua` lines 180–205.

Implementation: A completed operation can use reward presentation, while rejected input uses transient local feedback.

#### source-085 · Manual-craft sort gives available rewards priority

ManualCraftPopups applies domain priority before the selected sorting fields.

- Items with claimable rewards sort before items without them.
- Not-fully-claimed items sort before fully claimed ones.
- Only then do configured sort keys and ascending/descending direction apply; selection is recovered by item ID after sorting.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/ManualCraftPopups/ManualCraftPopupsCtrl.lua` lines 587–629.

Implementation: The host ERP needs its own meaningful priority rules, while the reference can reproduce this source example.

#### source-090 · Craft bottom actions reflect lock and shortage states

The right-side action region changes according to availability.

- The controller first hides bottom-node children, then shows makeNode only for an unlocked affordable formula.
- Affordable state initializes quantity within the material limit and updates material costs on changes.
- Shortage sets produce count to 0 and shows shortageTip; locked formula uses its own lock condition UI.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/EquipTech/EquipTechCtrl.lua` lines 1244–1272.

Implementation: Do not leave an enabled production action visible when its contextual source state is shortage or locked.

### Accessibility

#### source-022 · Hover requests are suppressed on touch devices

The source avoids relying on hover for touch input.

- _OnShowTip returns before opening the panel when DeviceInfo.usingTouch is true.
- Item also provides an explicit long-press route to its detailed tips.

Evidence: `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua` lines 19–24; `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Item.lua` lines 783–788.

Implementation: For the browser, make equivalent information available through focus or explicit activation. Keyboard accessibility is a web adaptation.

