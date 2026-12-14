# Adapted integration pass · 14 December 2026

This pass uses the recovered component that owns each interaction. Native source constants, source-derived geometric reconstruction, previously approved ERP behavior, and new business semantics are separate evidence categories. The published application remains a reference with in-memory business data; it has no ERP database or upload endpoint.

## Source and adaptation map

| Area | Source or previously approved implementation | Adaptation in this pass |
| --- | --- | --- |
| Checkbox comparison | CommonFilter `TagCell` indicator and state tracks; approved Center Bloom #206 from `dist/assets/center-bloom.css` | Two simultaneous columns share the same selected records. Center Bloom is the form/bulk default; Endfield checkmarks remain on selectable record/tag rows. Contextual comparison preserves selections. Rounded Cushion is not used. |
| Adjacent controls | `CommonToggle` 183×44 frame, 112×52 selected layer, 79-unit travel and independent label tracks | Theme and motion pairs sit immediately above the active specimen. Long labels widen the travel using measured font extents, and one whole switch handles every activation. Checkbox, dropdown, shadow and output controls are contextual; HDR is scoped to the actual display experiment. More settings retain the independent gamut, renderer and other axes. |
| Sidebar release | Existing ERP hover navigation and its scrollbar-track dimension | Only retraction receives a spatial tolerance equal to the measured track width. Native scrollbar dragging keeps the expanded rail open until release; keyboard focus still keeps it open. Same-origin embedded-reference pointer coordinates are translated into the parent viewport, so crossing its buffer into an iframe no longer strands the expanded rail. |
| Quantity | Active Gear `NumberSelector` MobileAndPC hierarchy, 400×105 container, source endpoint dimensions, source hold acceleration | BigInt input supports arbitrarily large whole pack counts. Genuine stock availability supplies transfer bounds. A production target is a planning value, not a maximum output. |
| Slider | ShopDetail source selector and source parent backing | Whole-pack stock allocation uses the available stock as its genuine bound. Discount is direct exact-decimal input without a slider. Source geometry is uniformly fitted as one control. |
| Money | Recovered Wuling bill frame; CommonToggle currency pair | Rp/$ glyph substitution, live grouping, exact decimal coefficient/scale arithmetic, decimal keys `.` and `,`, preserved caret/selection/IME/undo, and separate currency drafts. No whole-IDR, 30-digit or two-fractional-digit input limit. |
| Business dropdowns | Previously approved `demo/search-controls.js`, `popup-boundary.js`, and `search-controls.css` | The same dividers, inset chevron, explicit search focus, keyboard selection, outside dismissal and containment are ported to the isolated reference. The approved design is the default beside sharp form fields; native capsules are the default for standalone selectors and capsule/slider groups. Both remain available as local comparison overrides. Both source directions and source vertical scrolling are recovered; settings source explicitly chooses expansion direction from available space. |
| Sort | `EquipTechPanel/Main/Content/LeftBarProduce/AnimationNode/EquipList/Main/BottomBar/SortNode` | Source Gear geometry, menu and independent criterion/direction are reused with supplier/amount/date labels. The original ShopPanel native specimen remains unchanged in purpose. Both instances now omit the disabled List Image and retain the enabled BG behind the live capsule, sharing source-aware Up/Down placement. |
| Calendar and pagination | Approved ERP directional pair based on the official website Pagination family (`demo/directional-controls.css`) | The existing circular-face pair replaces the invented tall rounded month buttons. Calendar copy is consistently English. Calendar selection and business dates are explicit adaptations, not claimed in-game controls. |
| Search rows | ItemTips source `ObtainCell/.../JumpHint/NormalIcon` (24×25 source rectangle, 90° clockwise rotation) | The source double-chevron is bounded, aligned and reconstructed with straight segments. Business search groups and record data are new; hover changes the background and all row text together. |
| Confirmation | CommonPopUp recovered background, centered copy/action band, independent entrance/exit tracks | The actual source component is reused for archive and transfer confirmation. Business wording, browser modal focus containment and a responsive reading layout are adapted explicitly. |
| Workflow milestones | Recovered AdventureDailyPanel and AdventureDailyCtrl: Normal, LightUp and Rewarded layers, separate inspection ring, 300 ms fill, authored ripple tracks | Native vertical points are available separately. Approval and production adapt the same circular hierarchy horizontally or vertically; inspection never advances the business workflow. |
| Feedback | CommonToast source backing, text geometry, queue, entrance/exit and lifetimes | Validation and routine saves use the temporary channel across families. Only actionable business events enter the isolated retained tray. Related vertical actions share their largest required width; horizontal actions may keep their own width. |
| Loading | Source loading scale/rhythm and the general ERP motion vocabulary | Adapted ERP uses a general open-ring indicator. A separate Loading studio provides twenty general designs grouped by wait type. Letter and mascot studies have been removed. Original game-specific artwork stays in Native Endfield. Report progress measures actual record serialization and cancellation discards the partial result. |
| Attachments | CommonBtn action layers | Styled choose-files control invokes the browser file picker. Local file metadata, duplicate detection and removal have no invented size cap. Upload transport is outside this static reference. |
| Used icons and capsules | Component-owned source sprites plus `demo-vector-refinement-evidence.json` | Smooth circles/arcs/straight segments replace raster-contour stair steps for the icons used in the demo. Cap centers and ring offsets are derived together. Where the source raster itself had a small asymmetry, the geometric regularization is identified rather than described as an authored source value. |

## Shared implementation fixes

`adapted-components.css` excludes source quantity inputs/buttons from generic field geometry and detached focus painting. Source controls own their internal font size, field width, hit areas and state visuals. Responsive layout acts on their wrapper.

Related vertically stacked action buttons measure all labels as one group and adopt the largest resulting width. Resizing, font loading, label changes and text-size changes repeat that measurement. Toasts stretch to their shared column. Table columns use a fixed browser layout so changing pages does not move the reading positions. The table widths and responsive label layout are business/browser choices because a matching native ERP table is not present in the supplied source.

Searchable dropdowns preserve the actual native select as the form/value owner. The custom panel is an interaction adapter; it does not mirror an unrelated value store. More-settings dropdown popovers carry an ownership marker so selecting an advanced setting does not accidentally dismiss the containing controls.

The original Native Endfield dropdown can be opened at `#specimen=sort`; this is the ShopPanel instance with its Default/Price/Quality options. The Gear instance is used at `#adapted=sort`. Business selectors follow the contextual dropdown rule, with Native and approved ERP comparison overrides preserving selection. Automatic/down/up can be inspected beside the specimen. See dropdown-scroll-guide.md for owning-source evidence and browser containment.

## Verification scope

This revision is verified by source comparison, numeric/interaction-model tests, syntax checks, dependency validation and the reproducible reference-kit check. These checks do not certify rendered pixel equality. A browser preview was used for this pass; revision-notes-2026-12-14.md records its checked scope. This does not certify every pixel, actual office-monitor font rasterization, physical HDR brightness or migration between real displays.

Run `npm test` for the behavioral suite. Run `python scripts/package-reference-kit.py --check` after packaging to validate the current portable input snapshot. Source loading and vector reconstruction include their own asset checksums and evidence records.

## Reuse guides

- [Checkbox comparison and adjacent preview controls](checkbox-comparison-guide.md)
- [Exact decimal money entry and currency behavior](adapted-money-guide.md)
- [Source confirmation and current/inspected stage reuse](adapted-source-reuse-guide.md)
- [Original loading sequence, lifecycle and progress ownership](source-loading-guide.md)

## Revision 10 shared corrections

Read [sort-attachment-guide.md](sort-attachment-guide.md) for the verified popup/capsule connection, and [reference-shell-scroll-guide.md](reference-shell-scroll-guide.md) for document, navigation and inspection rails. `dropdown-context.js` defines the form-versus-standalone policy; saved preferences migrate without discarding unrelated settings. Currency fields reference the same finished SVG assets as the icon collection. The dollar mark is path geometry, not text: its vertical bar is centered in the bill opening and its stroke matches the Rp stem. Approval and production use the shared source-measured completion glyph documented in [daily-progress-guide.md](daily-progress-guide.md).
