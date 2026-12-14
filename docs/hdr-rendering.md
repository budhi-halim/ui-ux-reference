# Endfield ERP HDR surfaces

Revised 14 December 2026. Implementation module: `hdr-renderer.js`.

## Why ordinary controls looked identical

The adapted library's price fields, checkboxes, dropdowns, tables and other ordinary controls are CSS. Their authored colors did not change when the former HDR quick switch changed the canvas configuration. The adapted library registers a dedicated `data-hdr="panel"` surface only in its Display section. Configuring a WebGPU context elsewhere did not turn ordinary HTML into HDR.

The previous label, “HDR output configured”, reported the accepted canvas configuration even when no marked surface was visible. That was technically about configuration but misleading as feedback about the visible page. The revised renderer separately reports:

| Field | Meaning |
| --- | --- |
| `mode` / `extendedConfirmed` | Available, accepted WebGPU configuration; not proof of visible HDR pixels |
| `registeredRegions` | Marked surfaces known to the renderer |
| `visibleRegions` | Connected marked surfaces currently eligible to render |
| `renderedRegions` | Visible, configured surfaces for which this renderer has submitted a frame |
| `presentation` | `standard-ui`, `sdr-surfaces`, or `hdr-surfaces` |
| `scope` | Plain-language boundary between canvas highlights and ordinary CSS |

The reference toolbar now restricts HDR controls to the Display sample. An ordinary UI section does not show an HDR switch that has no effect on its controls. Main-demo diagnostics use `presentation` and `renderedRegions` before saying an HDR canvas is active. Neither those fields nor browser feature queries measure panel luminance.

Extended canvas tone mapping does not inherently recolor existing SDR content. Chrome's primary documentation specifies the same standard/extended result for input colors inside the SDR `[0,1]` range. The visible difference requires deliberately authored above-white highlight energy, a suitable output path and a display with available headroom. Gamut remains a separate capability and preference.

### The renderer does author different highlight output

The `panel` shader uses `energy = 1.45 + sweep × 2.1`: before its strength multiplier, the light ranges from 1.45 to 3.55 times the authored linear tint. Only marked surface highlights use this calculation. The underlying background bypasses the highlight shoulder, and HTML text retains its CSS color.

A deterministic mathematical example, with the existing peach `#fac5ae`, dark `#232323` background, Display P3 output, panel peak (`sweep=1`), strength 1 and glow disabled, produces these **linear-light canvas values** after 80% light/background coverage:

| Output path | P3 R | P3 G | P3 B | Relative luminance Y |
| --- | ---: | ---: | ---: | ---: |
| Mapped SDR | 0.803361 | 0.799902 | 0.798476 | 0.800581 |
| Extended HDR | 2.556899 | 1.772553 | 1.449174 | 1.926509 |

This verifies that the two shader paths do not emit identical numerical highlight colors: this example's luminance ratio is about 2.41. It is not a prediction of a measured monitor brightness ratio or a nit specification. The output compositor, OS, display headroom, calibration and surrounding content still affect the observed result. The highlight is narrow; this calculation does not imply that an entire UI card becomes that bright.

### What can be concluded about Endfield itself

The supplied collection was searched in two layers: the previously portable decoded UI evidence, then the original asset manifest and newly recovered game-settings Lua. The additional files are packaged under `evidence/source/hdr_settings/`, with original-range hashes and verified decoded provenance. They include `GameSettingCtrl`, `GameSettingUtils`, `GameSettingConst`, `GameSettingLoadBar`, `GameSettingItemCell`, and `PhaseGameSetting`.

Those settings controllers delegate setting IDs and values to C# helpers and data. They do not contain a verified alternate HDR UI palette, paper-white conversion, HDR compositor, or final output transform. The supplied UI prefabs contain normal tint values. One UI camera's `m_HDR=false` is not evidence that the final composed game interface cannot be processed by a later HDR stage. The collection does not establish the complete game rendering pipeline.

A targeted follow-up also located the original `UI/Default`, `UI/Default_WatermarkUI`, `UILinearLight`, and `HG_TMP_SDF` shader bundles (targets 1900, 1867, 1870, 1890). Their bundle containers and raw hashes were recovered, but UnityPy could not decode the custom Shader type trees (`read_j_array out of bounds`). No pixel/HLSL-level conclusion is drawn from an undecoded shader or from a search of its compressed binary strings. This is an interpretation limit, not evidence that an HDR branch is absent. `hdr-ui-evidence.json` records the exact targeted files and outcome for subsequent inspection.

The supported conclusion is therefore **no separate native HDR UI palette has been verified from these supplied files**. It is not “Endfield definitely uses identical UI luminance in HDR and SDR.” The web reference keeps ordinary UI colors stable and makes its experimental output sample explicit rather than claiming a game behavior the source subset does not prove.

## Integration

```js
import { createHDRLayer } from './hdr-renderer.js';

const hdr = await createHDRLayer({
  root: document,
  onStatus: status => updateOutputInspector(status),
});
```

Mark real, **opaque** visual surfaces. The text and controls stay in normal HTML.

```html
<section class="result-heading"
  data-hdr="result"
  data-hdr-color="#26BBFD"
  data-hdr-background="#232323">
  <h2>Production completed</h2>
  <p>Batch ST-261210-01 is ready for inspection.</p>
</section>

<span class="notification-accent"
  data-hdr="sweep"
  data-hdr-color="oklch(88% 0.19 98)"
  data-hdr-background="#232323"
  aria-hidden="true"></span>
```

The marker accepts `line`, `panel`, `sweep`, `result`, and `button`. Optional settings:

| Attribute | Meaning |
| --- | --- |
| `data-hdr-color` | Hex, rgb(), oklch(), color(display-p3 ...), or semantic role yellow/cyan/red/white/mint/gold |
| `data-hdr-background` | Explicit solid background; recommended for precise fidelity |
| `data-hdr-edge` | `top`, `bottom`, `left`, `right`; button defaults bottom, other types top |
| `data-hdr-strength` | Authored radiance multiplier, 0.25–2, default 1 |
| `data-hdr-opacity` | Effect coverage multiplier, 0–1, default 1 |
| `data-hdr-motion` | Set `none` for a static accent |

CSS custom properties `--hdr-color` and `--hdr-background` can supply the colors, so normal theme switching can control them without duplicating theme logic. Default inferred background recursively composites ancestor background colors. It cannot reconstruct background images or scene blur; use a dedicated solid strip within a glass notification rather than painting over its reading surface.

The canvas is a positioned child at z-index -1 within an isolated region. The region's existing text stays above it. Static regions receive `position: relative`; preexisting nonstatic positioning is retained. The module restores styles when an element is unregistered or the renderer is destroyed. Parent border radius/clip applies to its visual canvas. Do not put a marker on a void element such as input or img; mark its opaque wrapper/strip instead.

API:

- `refresh()` updates regions after app changes (also observed automatically).
- `getStatus()` returns capabilities/configuration, registered/visible/submitted region counts, and the scope of the visible output.
- `setPreviewMode('sdr')` compares the mapped SDR version; `setPreviewMode('auto')` restores automatic capability selection. There is no force-HDR mode.
- `setEnabled(false)` compares the underlying HTML/CSS; `true` restores effects.
- `retry()` retries initialization after a failure.
- `destroy()` releases device/resources/observers and removes all injected surfaces.
- `hdrstatuschange` is dispatched on the root with `event.detail`.

### Failure diagnostics

`getStatus().diagnostic` distinguishes the stage at which graphics became unavailable. It contains a stable `code`, `stage`, plain-language `detail`, an optional whitelisted error `type`, and an optional shader line/column. The instance's `lastError` is a concise version suitable for the developer console. Raw browser/driver error text, GPU identity, paths, and URLs are not exposed.

| Code | Meaning |
| --- | --- |
| `insecure-context` | Page is not a secure context |
| `api-unavailable` | `navigator.gpu` is absent |
| `adapter-unavailable` | Both a low-power hint and ordinary default selection returned no adapter |
| `adapter-request-failed` | Adapter request rejected |
| `device-request-failed` | Adapter exists, but device creation rejected |
| `canvas-unavailable` | Browser did not create a WebGPU canvas context |
| `canvas-configuration-failed` | All tested configurations were rejected or did not report the requested options |
| `shader-compilation-failed` | The application's WGSL failed compilation |
| `pipeline-creation-failed` | The rendering pipeline could not be created |

The initial adapter request uses a low-power preference. If that returns null, the renderer tries the browser's normal default selection before falling back. It never forces a software/fallback adapter, browser flag, or OS graphics setting. Shader compilation occurs inside a WebGPU validation-error scope so a general uncaptured-error callback cannot obscure the more precise shader stage.

The combined demo awaits `createHDRLayer(...)` before reading the instance or registering its inspector controls. Its developer-facing `ERPDisplay.status()` exposes the same sanitized diagnostic object. A browser with no adapter never reaches the shader-compilation stage; such a result is a graphics-access limitation, not evidence of an invalid shader.

## What is actually implemented

One shared GPU device, shader, and pipeline render bounded visible regions. The full interface is not rasterized. Canvas configuration tries **rgba16float** first. The shader uses f32 arithmetic; the output render target is 16-bit floating-point. Optional WGSL shader-f16 is unnecessary for this requirement.

HDR and gamut are independent. All four HDR/SDR × Display P3/sRGB combinations are supported. The renderer tries the new linear color-space variants, then established encoded variants, and performs the sRGB/P3 transfer encoding itself when a nonlinear canvas is selected. It verifies the browser's returned `getConfiguration()` for format, color space, opaque alpha, and extended tone mapping. A dictionary member silently ignored by an older implementation cannot result in an HDR status claim.

Color is authored in linear Display P3 after decoding CSS colors. Actual effect radiance exceeds 1.0 in the HDR path. The output pass converts primaries to the selected gamut. On SDR, a continuous highlight shoulder starting at linear luminance 0.62 maps bright values below 1 while preserving their order. A constant-luminance chroma compression brings out-of-gamut colors toward the neutral axis until they fit, instead of independently clipping RGB channels. Ordinary surface background is not run through the highlight shoulder, keeping normal UI whites and grays stable.

The compositor uses **opaque bounded canvases**. The current WebGPU specification leaves visible compositing of out-of-gamut premultiplied RGBA undefined. Merely setting `alphaMode: 'premultiplied'` on a full-page floating-point overlay is therefore not a reliable basis for this implementation. The shader combines the effect and its solid background in linear light and writes alpha 1. Glass/backdrop blur remains a separate CSS layer, consistent with the decoded Endfield layering.

Media-query change listeners handle OS/browser exposure changes without reloading. Resize, focus, pageshow, visibility restoration, and a 1.5-second visible-page capability check also catch changes in the browser's reported capability/device-pixel ratio. No script can override or independently verify the OS HDR setting. If the browser never updates its media-query result on a monitor move, this page cannot infer an unreported physical change.

The label **HDR canvas active** additionally requires a visible marked surface with a submitted frame. With no visible marked surface, the renderer reports availability separately and `presentation: 'standard-ui'`. Neither state claims physical luminance has been measured. W3C defines the HDR query as a capability signal and explicitly notes that it need not prove an HDR operating mode is presently active on every platform. The OS/browser/display ultimately determine output headroom.

Rendering is visibility-aware, pauses while the page is hidden, caps animation at 30 fps by default, caps device-pixel ratio at 1.75, and shares a 2.2-million-pixel budget across visible regions. Reduced motion renders a stable frame, and forced-color mode uses HTML/CSS. Device loss/failure reveals the baseline; one automatic device recovery is attempted after a reset. No UI action depends on GPU success.

## Endfield fidelity boundaries

This module reproduces narrow highlight lines, restrained panel edge light, a moving ribbon, and the source's stable-tint two-layer disturbed result decoration. It does not add random stars, neon everything, or hue-cycling to the result effect. The inspected `M_sixstar_bg_b` material has two UV disturbances and its color-loop keyword disabled. Its 15.4 tint-intensity parameter is **not** converted to display nits. The underlying complete game shader was not recovered, so the WGSL is a web reconstruction from observed/source-supported behavior, not a claim of byte-identical shader code.

The exact final placement and geometry belong to the ERP demo, not this generic enhancement layer. Ordinary text, table cells, inputs, focus rings and the base visual hierarchy remain HTML/CSS and should use the established Endfield design tokens, including OKLCH where appropriate.

## Verification

`node tests/hdr-renderer.test.mjs` passes eight focused tests: extended transfer round trips; primary conversion round trips; supported CSS color parsing; shoulder continuity/monotonicity; gamut mapping without independent channel clipping; above-SDR HDR versus mapped SDR output; all independent capability combinations; and rejection of silently ignored canvas configuration.

`node --check dist/demo/hdr-renderer.js` passes. These checks verify color mathematics and configuration decisions. Browser GPU shader compilation, physical HDR luminance, and movement between real monitors must be separately observed. Do not describe the unit tests as physical HDR validation.

`tests/hdr-visible-scope.test.mjs` also covers configuration with no surfaces, visible-but-unsubmitted surfaces, submitted visible surfaces, disconnected regions, a hidden document, and disabled rendering. It prevents an accepted capability probe from being presented as visible HDR output.

Six additional initialization-branch checks using API doubles verified absent API, insecure context, null adapters, adapter rejection, device rejection, and successful progression into configuration. They also verified that a raw exception containing a URL/path does not appear in `lastError`. These are control-flow tests, not native GPU tests. No standalone naga/tint CLI or wgpu/dawn Python validator was available in the implementation environment; no native WGSL compilation result is inferred from their absence.

## Primary references

- [WebGPU — color spaces and encoding](https://gpuweb.github.io/gpuweb/#color-spaces): WebGPU numeric textures are not automatically color managed; the output encoding matters.
- [WebGPU — canvas configuration](https://gpuweb.github.io/gpuweb/#canvas-configuration): rgba16float support and returned-configuration feature detection for toneMapping.
- [WebGPU — canvas alpha mode](https://gpuweb.github.io/gpuweb/#enumdef-gpucanvasalphamode): out-of-gamut premultiplied visible compositing is undefined.
- [Chrome 129: HDR canvas tone mapping](https://developer.chrome.com/blog/new-in-webgpu-129): extended tone mapping and rgba16float canvas.
- [Chrome 155–156: linear color spaces](https://developer.chrome.com/blog/new-in-webgpu-155-156): srgb-linear and display-p3-linear additions.
- [Media Queries Level 5 — color gamut and dynamic range](https://www.w3.org/TR/mediaqueries-5/#dynamic-range): independent capability queries and the HDR capability-versus-active-mode caveat.
- [CSS Color 4 sample conversions](https://www.w3.org/TR/css-color-4/#color-conversion-code): D65 primary matrices and the extended sRGB/P3 transfer function.

Local Endfield evidence: `analysis_part1/visuals/VISUAL_RESOURCE_FINDINGS.md`, especially semantic colors, separate blur/readability layers, and actual six-star material references.
