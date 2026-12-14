# HDR/SDR: what the demo changes and what the game source proves

Reviewed 14 December 2026.

## Why the ordinary UI looked unchanged

Price fields, checkboxes, dropdowns, tables and ordinary typography are HTML/CSS. Their authored colors are the same in both output modes. The adapted library has a bounded WebGPU `panel` surface in its dedicated Display sample; the other component sections do not become HDR just because a canvas configuration succeeds.

The former “HDR output configured” label was therefore misleading on a section with no visible HDR surface. It described an accepted configuration, not the visible UI. The renderer now reports `registeredRegions`, `visibleRegions`, `renderedRegions` and `presentation` separately. `presentation` is `standard-ui`, `sdr-surfaces`, or `hdr-surfaces`; an active canvas label requires a submitted frame on a connected, visible surface. A hidden or unrendered surface cannot produce that label.

HDR controls now belong to the Display sample. Ordinary component sections omit a switch that would not change them. Their colors stay stable, while light/dark and other applicable controls remain live.

## The dedicated canvas sample really has different numerical output

Chrome's primary documentation states that extended tone mapping matches standard tone mapping for colors inside the SDR `[0,1]` range. Above-white light must be authored explicitly. HDR capability and Display P3 gamut are independent.

The sample's `panel` shader uses `1.45 + sweep × 2.1` as its linear light multiplier before the strength setting. At a peak of the existing peach `#fac5ae`, with a `#232323` background, Display P3, strength 1, glow disabled and 80% light coverage, the existing shader mathematics produces:

| Mode | Linear P3 R | Linear P3 G | Linear P3 B | Relative luminance Y |
| --- | ---: | ---: | ---: | ---: |
| Mapped SDR | 0.803361 | 0.799902 | 0.798476 | 0.800581 |
| Extended HDR | 2.556899 | 1.772553 | 1.449174 | 1.926509 |

The two paths are not numerically identical. The luminance ratio in this mathematical example is about 2.41. This is neither a nit measurement nor a promise of a 2.41-times physical display brightness difference. Browser/OS composition, panel headroom and calibration still matter. The effect is a narrow highlight; it does not recolor the entire card or the text.

SDR output uses the existing continuous luminance shoulder and chroma compression. HDR uses accepted `rgba16float` extended output. The renderer verifies the returned configuration and respects browser capability queries; it cannot override or measure the OS display pipeline.

## What the recovered Endfield source establishes

The review covered the portable UI evidence, the original asset manifest, and newly recovered settings controllers. Their original byte-range hashes and Lua plaintext catalog MD5 were verified. Public evidence includes:

- `GameSettingCtrl.lua`, `GameSettingUtils.lua`, and `GameSettingConst.lua`;
- `GameSettingItemCell.lua`, `GameSettingLoadBar.lua`, and `PhaseGameSetting.lua`;
- the original daily-task prefab/controller recovered during the same source investigation.

The settings code delegates setting IDs and values to C# helpers and tables. It does not establish a separate HDR UI palette, paper-white conversion or final compositor transform. Ordinary UI tint values and an individual UI camera's `m_HDR=false` do not prove how a later composition/output stage treats the interface.

Four targeted shader bundles were also located: `UI/Default`, its watermark variant, `UILinearLight`, and `HG_TMP_SDF`. The containers and original hashes were recovered. The custom Shader type trees could not be interpreted by the available UnityPy decoder. A compressed-byte string search is not shader analysis; no conclusion about the presence or absence of an HDR branch follows from it. Exact bundle IDs, hashes and decoder outcomes are in `hdr-ui-evidence.json`.

The supported conclusion is **no separate native HDR UI palette has been verified from the supplied files**. It would be inaccurate to claim that the game definitely keeps all UI colors or luminance identical. A complete output/compositor analysis or a controlled capture of the game in both modes would be needed to answer that stronger question.

The web reference consequently preserves the ordinary UI palette and confines its HDR experiment to a clearly identified display surface. It does not imply that the experimental highlight radiance reproduces Endfield's final renderer.

## Reuse and verification

The implementation is `dist/demo/hdr-renderer.js`; the ordinary main-demo diagnostic is in `dist/demo/signals.js`. Reference controls use the renderer's `presentation` and surface counts. `scope` provides a ready-to-display explanation for the output inspector.

`tests/hdr-renderer.test.mjs` verifies transfer functions, primaries, gamut compression, tone-map continuity, above-white versus SDR output, independent capability combinations and returned-configuration validation. `tests/hdr-visible-scope.test.mjs` covers unrendered, rendered, detached, hidden and disabled regions. These checks do not measure physical HDR output. The cloud review environment cannot validate a Legion panel's actual luminance or movement between the user's HDR/SDR monitors.

## Primary web references

- [Chrome 129: HDR canvas tone mapping](https://developer.chrome.com/blog/new-in-webgpu-129): standard and extended behavior within `[0,1]`, `rgba16float`, and extended output.
- [WebGPU specification](https://www.w3.org/TR/webgpu/): canvas configuration, color spaces and compositing.
- [Media Queries Level 5: dynamic range](https://www.w3.org/TR/mediaqueries-5/#dynamic-range): capability exposure and its limits.
- [Chrome 155–156: linear color spaces](https://developer.chrome.com/blog/new-in-webgpu-155-156): linear color-space variants and compatibility.

Source evidence is indexed under `evidence/source/hdr_settings/`. The complete implementation notes remain in `docs/hdr-rendering.md` in the project source.
