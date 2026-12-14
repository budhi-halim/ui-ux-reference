# Checkbox comparison and adjacent preview controls

## Open the comparison

Open `index.html#adapted=checkboxes` over HTTP and choose **ERP adapted → Selection → Checkbox comparison**. Both candidates remain visible together. Each column contains real native checkbox inputs for document settings and a material selection list. Selecting a material, changing tax/reservation options, or using Select all/Clear updates the same in-memory fixture in both columns.

The user selected **Center Bloom** as the form/bulk default and **Endfield checkmarks** for selectable record/tag rows. The **Checkbox style** control appears only in checkbox-bearing families and still permits comparison. Bloom is the approved sharp **Center Bloom #206**. The adjacent detail and accessible description name it in full. Cushion #211 belongs to the separate alternative interface and is not included here.

The comparison begins with a mixed Select all state, two selected materials, one unselected material, and a disabled checked document option. The theme and motion controls affect both candidates together. Style changes switch decorative layers on the existing input; they do not recreate inputs, clear edited values, or submit a record. The reference has no ERP persistence or notification-tray connection.

## Source ownership

| Candidate or layer | Owning source | Preserved details | Explicit adaptation |
| --- | --- | --- | --- |
| Endfield option | `assets/beyond/dynamicassets/gameplay/ui/prefabs/common/commonfilterpanel.prefab`, TagCell; `precision-filter-evidence.json`; `precision-filter-option.js` | CommonFilter ring and check artwork, 29-unit ring, 26.5-unit check inset 1.25, source selection tracks | Native HTML checkbox semantics, business labels, semantic theme colors, standalone placement and mixed-state bar |
| Center Bloom | Approved `dist/assets/center-bloom.css` and `center-bloom-markup.js`, Checkbox Atlas #206; identical to the recovered `erp-interface-studies-budhi` sources | Sharp brackets, center square, quarter turn, fill timing and reduced-motion endpoint fade | Integration into shared ERP form rows, theme roles, text scaling and a mixed-state bar |
| Quick preview pairs | CommonToggle prefab and `precision-foundations-evidence.json → toggle`; existing `precision-foundations.css` | Source vertical geometry, sprite9-slice radii, timing, text box and autosize bounds | Appearance/motion/output/style labels, one native-button switch, safe measured horizontal travel for long labels, utility theme colors, responsive fit and surrounding toolbar layout |

The Endfield choice is specifically the **CommonFilter TagCell selection indicator**. It is not a claim that every checkbox in Endfield uses this design. CommonPopUp's square reminder checkbox remains a separate owner in the native library; it is not a third candidate in this comparison. Full CommonFilter option cards retain their complete source selection treatment rather than being converted into isolated Center Bloom marks.

The existing source evidence establishes the native geometry and tracks. No video-derived replacement values were needed for these layers. The side-by-side business comparison and settings toolbar have no recovered game counterpart; their responsive layout, focus/hit targets, labels, preference storage, and business state are browser adaptations. This avoids assigning invented game-source provenance to the surrounding web layout.

The approved Center Bloom copies have SHA-256 `be677514a12bc8d1de8bd0062710fac1aef4ad04e8d4381d7134f5db34389629` (CSS) and `d3148331e2abb92a17498c18e1e8e20ec30032ad1f953519c007a17cd6876f92` (markup). Both files are already present in this project's `dist/assets/` dependencies; the original copies were not modified by this comparison.

## Sharp Center Bloom details

The approved artwork is reconstructed directly from its vector source, with a `24 × 24` view box. The brackets are `M9 4H4V20H9` and `M15 4H20V20H15`. They use a `1.6` stroke, square caps and miter joins. The center is a `10 × 10` square at `(7,7)`. Brackets turn `90deg` around `(12,12)` over `360ms`; the center grows over `280ms` after `40ms`. Both use the approved `cubic-bezier(.2,.7,.18,1)`.

Reduced motion uses the approved finished off/on vector endpoints and a `150ms` opacity fade. The partial-selection endpoint is an explicit ERP extension: a horizontal `M7 12H17` bar uses the same 10-unit center width and 1.6 stroke, with the rotated brackets. The off/checked source states are unchanged. The input's native `indeterminate` property supplies the browser accessibility state.

The 2px keyboard focus outline and 3px offset are retained inside a permanent slot. The slot remains present for either design, so the adjacent label does not move when switching the preview style. The surrounding native-input hit target follows the existing adapted density settings. Browser text scaling scales the visual; it does not reinterpret the approved SVG coordinates. Forced colors use the operating system's text, highlight and disabled colors.

## Integration API

Load `adapted-checkboxes.css` after `adapted-components.css`, which imports the existing choice primitives. Import the module:

```js
import {
  checkboxMarkup,
  installCheckboxComparisonStyling,
  mountCheckboxComparison,
} from './adapted-checkboxes.js';
import { installAdaptedChoicePrimitives } from './adapted-choice-primitives.js';
```

For existing adapted forms, keep the native checkbox produced by `sourceCheckboxMarkup`, or call `checkboxMarkup` with the same options. Install the decoration enhancer once for the owning specimen:

```js
const lifecycle = new AbortController();
const styling = installCheckboxComparisonStyling(host, {
  signal: lifecycle.signal,
});
const choices = installAdaptedChoicePrimitives(host, {
  signal: lifecycle.signal,
});

// Set the native properties whenever business state changes.
input.checked = allSelected;
input.indeterminate = someSelected && !allSelected;
choices.refresh();

// Dispose when the specimen is replaced.
lifecycle.abort();
```

The enhancer observes newly inserted `.a-source-check` owners and adds its decoration once. It never replaces the input or changes input attributes/listeners. Calling `styling.enhance()` is available when immediate enhancement is needed. The animation controller remains the existing shared `installAdaptedChoicePrimitives`.

Global selection uses `document.documentElement.dataset.checkboxStyle = 'endfield'` or `'center-bloom'`. `installPreviewSettings` also sets the equivalent `data-checkbox` value and emits `referencepreferenceschange` with requested/effective preferences. Record/tag selection owners use `data-checkbox-role="selection"` to retain Endfield checkmarks even while ordinary form/bulk controls use Bloom. A specific comparison specimen can pin a visual by using `checkboxMarkup({style:'endfield', ...})` or `{style:'center-bloom', ...}`. This override is how both comparison columns stay visible together.

The complete comparison owns both installers itself:

```js
const dispose = mountCheckboxComparison(host, {
  preferences: () => previewSettings.get(),
  onStatus: text => { status.textContent = text; },
});
// Do not install a second choice animation controller inside this owner.
// Later, when changing family:
dispose();
```

Pure `checkboxGroupState(rows, selected)` and `updateCheckboxSelection(rows, selected, id, checked)` exports implement the material selection logic. Select all excludes disabled records, preserves already selected locked records and handles an empty group without an incorrect checked or mixed state.

## Adjacent preview pairs

One settings host moves immediately above the active specimen. **Light/Dark** and **Normal/Reduced** are always available. The owner calls `previewSettings.setContext({checkboxes, dropdown, popupDirection, shadow, hdr})` with booleans. Only applicable checkbox-style, dropdown-style, popup-direction, shadow, and HDR options appear, including inside More settings. Context changes preserve every stored preference and active business input. If `popupDirection` is omitted, it inherits `dropdown` for existing callers. A source-only sort menu uses `{dropdown: false, popupDirection: true}` so placement remains inspectable without showing a style switch that cannot change that specimen.

The dropdown choice uses `dropdown: 'native' | 'approved'`; popup placement is independent as `popupDirection: 'auto' | 'down' | 'up'`. Shadows use `shadow: 'on' | 'off'` in both light and dark themes. Center Bloom is the new checkbox default. Version2 stored preferences migrate with that new default while explicit URL preferences remain inspectable. The dropdown and shadow values are not claimed as original game settings.

CommonToggle's recovered root is `183 × 44`, with a `112 × 52` selected surface. Its on/off left positions are `−4` and `75`, a travel of `79`. The two source layout cells are `(2,3,100,40)` and `(81,3,100,40)`, which intentionally overlap by21. The internal text box is `76 × 40`, with source autosizing between `18` and `26`. Native short On/Off text fits; directly inserting long English labels into those overlapping cells caused the reported collision.

`toggleLayout` retains the source autosize bounds and measures both labels at the shared selected font. The selected width grows only if the text exceeds76 at the minimum18 font. Its source9-slice corners and height stay fixed. Center-to-center travel becomes the greater of79 or half the sum of the selected width and measured longest text, rounded upward. This keeps the opposite settled capsule outside the actual text bounds. Root width follows the selected width plus travel minus the two source4-unit overhangs. These horizontal adjustments are explicit long-label browser adaptations; they are not presented as authored native constants. Native On/Off geometry stays unchanged when its actual text fits.

The button hit area and the source artwork have separate owners. `sourceToggleMarkup` places every visible layer inside `.source-toggle-art`, whose height is always44 source units. The native button centers that plane and supplies a44 CSS pixel minimum hit height on coarse pointers. For example, at0.8px per source unit the track stays35.2px tall and the selected surface stays41.6px tall, even though the button accepts touches over44px. The earlier toolbar-only minimum incorrectly stretched the track while retaining the smaller cap slices. Responsive callers may set `--native-unit`, margins and theme roles; they must not set an internal capsule height or a second border radius. Toolbar and specimen theme roles now share the same implementation in `source-toggle.css`.

The shared `source-toggle.js` exposes:

```js
host.innerHTML = sourceToggleMarkup({
  label: 'Currency',
  values: ['IDR', 'USD'],
  labels: ['Rp', '$'],
  value: 'IDR',
  ariaLabels: ['Rupiah', 'US dollars'],
});
const controller = mountSourceToggle(host.querySelector('[data-source-toggle]'), {
  value: 'IDR',
  onChange: currency => selectCurrency(currency),
  signal: lifecycle.signal,
});
controller.setValue('USD'); // updates appearance without firing onChange
```

The returned controller provides `getValue`, `setValue`, `refresh`, and `dispose`. The complete pill is one native `<button role="switch">` and one tab stop. Clicking anywhere reverses its state, including the currently selected half. Space/Enter use native button activation exactly once; Left/Right/Home/End select a side without moving focus. `aria-checked` exposes the selected boolean and `aria-description` names the current semantic value. For native On/Off, pass `checkedValue: "on"`; paired business values default to the second option as the checked state. Reuse does not require global preference storage; the currency example keeps its own draft state.

`data-value` is the source animation's `on|off` state. The actual semantic value is `data-toggle-value`. Callers must not use an unscoped `[data-value]` selector for unrelated amount output. The optional light variant's incoming/outgoing text tracks are source-backed, while the standalone evidence does not establish every light-fill binding; it must not be described as a fully verified native light owner. Preview toolbar colors are explicitly mapped to browser theme roles.

## Output and other preferences

`preview-settings.js` adds contextual applicability plus dropdown, placement and shadow preferences. Snapshot exports identify schema version4 and include the active applicability context. Copying a combination link preserves the active family and every independent setting. The display experiment cycle covers eight light/dark × normal/reduced × HDR/SDR requests. Ordinary UI cycles four appearance/motion combinations without changing hidden HDR requests, dropdowns, checkbox style, locale or other preferences.

HDR and P3 capability signals remain independent. HDR controls and the renderer are enabled only for a context that actually renders HDR artwork. The status distinguishes a configured canvas from a visible surface with a frame submitted; a requested HDR mode does not pretend that an SDR display became HDR. The renderer continues to require accepted float16/extended output and to retain tone/gamut-mapped or HTML/CSS fallbacks.

The compact status follows actual output state, independently of the range request. Explicit CSS, no adapter, a disabled renderer, and forced colors report `HTML / CSS`. A pending graphics module reports `Checking graphics output…`. An accepted configuration with no submitted visible region reports `HDR ready · HTML/CSS visible` or its SDR equivalent. Only matching renderer mode, presentation type, and a positive submitted visible-region count produce `HDR canvas active` or `SDR canvas active`. `tests/preview-output-status.test.mjs` exercises these cases using the actual `HDRLayer.getStatus()` contract.

Glow is now a separate decoration flag. `HDRLayer.setGlowEnabled(false)` removes the diffuse halo contributions while keeping the luminous edge, rendering enablement, requested gamut/range and canvas configuration. The shader receives this flag through the previously unused `options.w` uniform. Disabling glow therefore does not silently disable a requested HDR output. Physical luminance remains unmeasured.

## Source shadows

Load `source-shadow.css` after the shared action styles. CommonBtn's `DecoShadow` uses source sprite6510046744264207605 (`btn_common_bg_shadow`),116×96 with56-unit left/right slices. Its visible pixels are black and contain108 distinct nonzero alpha levels, up to108/255. The prefab's white Image tint multiplies those black pixels; it does not turn them white.

The earlier implementation used a white CSS fill through a simplified single-opacity vector mask. That inverted the shadow into a white halo and lost its softness. The corrected implementation uses black through the original three RGBA source slices, retaining the exact soft alpha profile and existing layout. It introduces no guessed CSS blur/opacity. Shadows can be shown or hidden in either theme with `data-shadow="on|off"`; no layout space changes. Other separable shadow layers can mark themselves with `data-shadow-layer`. The source sort/menu renderer owns its own source-specific shadow assets.

## Verification scope

`tests/checkbox-preview.test.mjs` covers selection/mixed/locked-state transitions, preference round trips, all eight core combinations, shared label fitting and escaped markup. `tests/source-toggle-settings.test.mjs` covers settled text/capsule separation, one-control activation, disabled/disposal behavior, deterministic keys, and contextual settings applicability. The glow test verifies independence from range/gamut configuration.

These tests establish interaction/geometry contracts. Browser rendering and physical HDR validation are reported separately by the integrating owner; mathematical text bounds alone do not establish pixel equality or actual display luminance.
