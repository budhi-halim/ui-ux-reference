# Official Endfield web study: source measurements and reuse boundaries

Research date: 23 November 2026. Scope: the public English homepage, the current version briefing, their linked public stylesheets and JavaScript, and several additional official pages. This is an implementation research record for Sweet Times. It does not contain copied site code or branded art for deployment.

## Implementation decision

Keep HarmonyOS Sans for functional text and Archivo for the wide display treatment. The official web sources confirm HarmonyOS Sans, so the existing choice has stronger support than a visual approximation. Archivo remains an explicitly identified substitute for Novecento Sans Wide. Build new CSS geometry, separators, surface textures, and transitions for Sweet Times. Do not ship Endfield CDN font files, illustrations, logos, videos, custom icons, backgrounds, or page bundles.

The main website and the latest briefing are related but distinct systems. The main website combines pale industrial panels, a compact vertical navigation rail, broad black typography, and strong fluorescent yellow accents. The briefing uses denser dark panels, layered content tabs, warm highlights, and shorter motion details. Some briefing surfaces are background artwork; CSS fallback gradients are useful implementation references but do not explain every visible texture.

## Source inventory

| Official page | What was verified | Useful study direction |
| --- | --- | --- |
| [English homepage](https://endfield.gryphline.com/en-us#home) | Public HTML, linked CSS, font registry, dynamic font aliases, responsive scaling code | Navigation, typography hierarchy, pale surfaces, decorative hatching, section transitions |
| [Latest briefing](https://endfield.gryphline.com/version_briefing/latest) | Public HTML and current `v1d7` bundle; English font map; CSS surfaces and easing | Layered dark content panels, information strips, focus states, content changes |
| [Operators](https://endfield.gryphline.com/en-us/operator) | Distinct route and its additional stylesheet | Filter dropdowns, selectable inventory cards, compact metadata |
| [News](https://endfield.gryphline.com/en-us/news) | Distinct route and stylesheet | Category/date metadata, readable list hierarchy |
| [Video library](https://endfield.gryphline.com/en-us/video) | Distinct route and stylesheet | Thumbnail collections and category/date grouping |
| [Over the Frontier](https://endfield.gryphline.com/special/over-the-frontier) | Linked by current homepage bundle; public page and stylesheet available | Separate promotional microsite, heavy headline treatment, grouped content controls |
| [Endfield Industries Creators](https://endfield.gryphline.com/special/creators-application/) | Linked by current homepage bundle; public page and stylesheet available | Application-oriented structure, typography for explanatory content and form controls |
| [Talos-II Photographer](https://endfield.gryphline.com/activity/talos_photo) | Public page and stylesheet; independently linked in [official announcement](https://endfield.gryphline.com/en-us/news/1335) | A distinct editorial/photo-event treatment; serif headings show the brand is not one uniform sci-fi style |
| [Official social media activity](https://endfield.gryphline.com/activity/social-media) | Public page and stylesheet; independently linked in [official announcement](https://endfield.gryphline.com/en-us/news/7029) | Large type and compact repeated action/status groups |

The auxiliary microsite notes above come from source inspection. They should not be represented as a complete visual or interaction audit. The parent workflow separately inspected the live browser pages. Search extraction alone produced no readable text for the client-rendered microsites, but their public HTML and linked stylesheets were accessible through ordinary HTTP requests.

### Creators page: reading after the hero

The live inspection observed a top collage followed by a light reading grid. The [creators stylesheet](https://web-static.hg-cdn.com/endfield/special/creators-application/commons.b6b2f7.css) supports that observation: separate desktop/portrait hero backgrounds, a wrapping content group, and a repeated grid image over a vertical white-to-`#f2f2f2` gradient. Desktop grid tiles are 9.375rem square; portrait tiles are 6.75rem. The desktop gradient stays white through 74rem and reaches gray at 136.5rem; the portrait transition spans 97.375–155.375rem.

The document enables vertical scrolling and normal two-axis touch panning. A bottom sticky element uses a 300ms opacity transition; explanatory copy includes HarmonyOS Sans Regular at 1.125rem with 2.125rem line-height. Dropdowns have a bounded internal scroll area. These declarations support a long reading flow with separate local controls; they do not prove all JavaScript scroll behavior.

For Sweet Times, adapt the progression from a compact overview into a light, structured operational workspace, and create a fresh CSS grid texture. Keep reading copy selectable; the source's global text-selection restriction is inappropriate for an ERP. Do not reuse the creators page's collage, grid bitmap, illustrated title bands, or other image decoration.

## Exact font findings

### Main English website

The [font registry stylesheet](https://web-static.hg-cdn.com/endfield/official-v4/_next/static/css/24ecbf4175c4801c.css) registers these names:

- `Novecentosanswide-Medium`, `Novecentosanswide-DemiBold`, and `Novecentosanswide-Bold`.
- `Gilroy-Light`, `Gilroy-Medium`, and `Gilroy-ExtraBold`.
- `SpaceGrotesk`.
- `Roboto-Regular`, `Roboto-Black`, and `ProtestStrike-Regular`.

Registration does not establish that every family is visible in the current viewport. Functional styles mainly use the aliases `SansRegular`, `SansMedium`, `SansBold`, and `SansBlack`. The [main layout bundle](https://web-static.hg-cdn.com/endfield/official-v4/_next/static/chunks/app/%5Blang%5D/(main)/layout-fac6c8941a8d3337.js) resolves the English aliases to the corresponding `HarmonyOS_Sans` files. Gilroy appears in section dividers, display words, and small technical decoration. Novecento Sans Wide appears in pagination, large background display type, and selected uppercase labels.

The site registers some distinct weight files as separate font-family names with CSS weight `400`. This is a site implementation detail, not evidence that the underlying Bold or DemiBold design is regular weight.

### Latest briefing

The [briefing bundle](https://web-static.hg-cdn.com/endfield/webview/_version_briefing/v1d7/version-v1d7.a592e8.js) maps `en-us` to `HarmonyOS_Sans`, sets `--briefing-language-font`, and supplies Medium and Bold font files for its standalone page. Japanese, Korean, and Thai use corresponding Noto families; Chinese uses HarmonyOS regional variants. The live browser inspection independently confirmed the English family.

### Additional official systems

The creators stylesheet explicitly registers HarmonyOS Sans Regular/Bold/Black and regional equivalents. The social-media microsite includes Novecento Sans Wide Medium. The photography microsite names Source Han Serif CN Bold, Unbounded Sans, and Novecento Sans Wide UltraLight in addition to its sans aliases. These are observations about that page, not permission to reuse its bundled binaries.

## Measured proportions and geometry

### Interpret `rem` correctly

The main site computes its root size from a reference desktop canvas of 2560 × 1440 and a portrait canvas of 1080 × 1920. It does not use the browser's default 16px `rem` at every viewport. At 1920 × 1080, the desktop calculation gives `1rem = 12px`. Source values below are therefore design-canvas units. Sweet Times should use normal responsive layout with readable text minimums rather than reproduce this viewport-scaled canvas.

| Main-site element | Source measurement | At 1920 × 1080, for comparison |
| --- | --- | --- |
| Collapsed left navigation | 7.5rem wide | 90px |
| Expanded navigation item | 22.5rem wide | 270px |
| Navigation item height | 4.5rem | 54px |
| Active selection panel | 5rem high; 0.75rem left border | 60px high; 9px border |
| Navigation label | HarmonyOS Sans Medium; 1.125rem; line-height 1.25 | 13.5px |
| Section title | HarmonyOS Sans Bold; 3rem; line-height 1 | 36px |
| Standalone page heading | HarmonyOS Sans Bold; 4.5rem; 5.125rem line-height | 54px / 61.5px |
| Operator name | HarmonyOS Sans Bold; 4.875rem; line-height 1 | 58.5px |
| Section divider display | Gilroy Medium; 3.75rem | 45px |

Evidence: [shared layout CSS](https://web-static.hg-cdn.com/endfield/official-v4/_next/static/css/a8a281f6cf474553.css), [shared content CSS](https://web-static.hg-cdn.com/endfield/official-v4/_next/static/css/fd32f07c82d83f76.css), [operator CSS](https://web-static.hg-cdn.com/endfield/official-v4/_next/static/css/59e12d49a3713979.css), and [root-size calculation](https://web-static.hg-cdn.com/endfield/official-v4/_next/static/chunks/4449-f8ffc38b17071a31.js).

The recurring geometry is more varied than universal clipped corners: rectangular panels, small 2–5px corner radii, circular/pill auxiliary groups, thick left selection bars, interrupted divider rules, narrow arrow or chevron forms, brackets, hatched strips, and text or metadata aligned to panel edges. The briefing also uses a right-edge notch: its CSS has an action cutout beginning at 82% width and spanning 80–92% of panel height. That is a measured reference, not a request to duplicate that silhouette everywhere.

For ERP adaptation, use a compact 76–90px rail with a deliberate expanded state, clear selected-page fill, category tabs, and grouped actions. Use brackets and hatching only where they communicate grouping, selection, or a transition. Keep tables, labels, and input edges simple enough to scan.

## Surface and color measurements

### Main website

| Role | Values observed |
| --- | --- |
| Primary dark ink | `#191919`, with nearby `#141414` |
| Fluorescent accent | `#fffa00` |
| Primary pale surface | White and `#f2f2f2` |
| Selected navigation fill | `#e6e6e6` |
| Muted or disabled details | `#d9d9d9`, `#b3b3b3`, `#999` |
| Secondary dark button | `#383838`, with `#424242` hatch lines |
| Small signal decoration | Magenta `#ff00f0`/`#ff1aac`, green `#00ffa2`, yellow |

One lore label uses 45-degree repeating hatching with 3px ink and 3px transparent spacing. Other textures use 0.5rem repeat tiles. The source commonly changes surfaces by hard color boundaries or low-contrast striped overlays; it does not rely on a universal soft glow. The small magenta/green/yellow strips are accents, not a semantic status system for an ERP.

### Latest briefing

The [briefing CSS](https://web-static.hg-cdn.com/endfield/webview/_version_briefing/v1d7/version-v1d7.0f2add.css) contains these measured treatments:

**Follow-up correction, 23 November 2026:** the gradient panels below belong to `imagePlaceholder` fallback styling, identified in the [briefing JavaScript](https://web-static.hg-cdn.com/endfield/webview/_version_briefing/v1d7/version-v1d7.a592e8.js). The image-present `.TQ6sqd` class removes the placeholder background and its `::after`. These values are valid fallback measurements, but are not evidence that the normal artwork-backed UI uses this gradient as its principal material. See [source fidelity corrections](source-fidelity-corrections-2026-11-23.md) for the revised implementation boundary.

- Dark fallback panel: a 120-degree gradient from `#202324` through `#414647` at 48% to `#17191a`; a radial `#555b5a` highlight centered at 78%/58% fading by 31%; very faint white stripes at 115 degrees.
- Lighter fallback panel: a 125-degree progression from `#3d4142` through `#85898a` at 52% to `#343839`.
- Metadata strip: a horizontal fade between `rgba(65,70,70,.95)` and `rgba(65,70,70,.2)`.
- Information strip: horizontal white opacity 0.30 to 0.04.
- Specific accents include `#f1ee00`, `#fff100`, and `#f1ca41`; `#ffe36b` is used for focus outlines.

These roles matter more than raw color-frequency counts. In particular, the frequently occurring `#ffe36b` should not be misreported as the site's general brand accent. The source also references bespoke raster backgrounds and textures; no permission to reuse them was found.

## Motion findings

| Reference behavior | Measured source values | ERP translation |
| --- | --- | --- |
| Main rail expansion/selection | 300ms transform, width, and height | Keep a short, coordinated layout transition |
| Main hover and surface changes | Usually 200ms `ease` | Use for clear hover/press feedback |
| Main section-title reveal | 300ms `ease`; staggered delays of 400/500/600ms | Remove long waiting; reserve a short stagger for initial overview entry |
| Briefing content entrance | 400ms, `cubic-bezier(.22,1,.36,1)` | Useful for one content reveal, not every table cell |
| Briefing tab/label movement | 200ms, `cubic-bezier(.33,1,.68,1)` | Suitable for selected tab underline or small content shift |
| Briefing scale stages | `cubic-bezier(.16,1,.3,1)` appears in entrance sequences | Use sparingly for a panel or confirmation |
| Accessibility | Briefing includes `prefers-reduced-motion: reduce` rules that disable transitions/animations | Provide the same functional equivalent with immediate state changes |

Main-source evidence is the shared and operator stylesheets linked above. Briefing evidence is its linked CSS. No native `scroll-snap` rule appeared in the inspected briefing stylesheet; that does not establish the absence of JavaScript-controlled scrolling. Avoid claiming a complete scroll implementation from CSS alone. The main website's promotional sequencing and viewport scaling should not be transplanted into a data-heavy ERP.

## Font licensing and existing repository files

| Candidate | Verified evidence | Practical disposition |
| --- | --- | --- |
| HarmonyOS Sans | [OpenHarmony license](https://github.com/openharmony/resources/blob/master/LICENSE_Fonts) permits embedding/bundling unmodified copies under its conditions | Keep existing TTF and license; preserve the prominent usage notice; do not subset or convert without suitable permission |
| Archivo | [Author repository OFL](https://github.com/Omnibus-Type/Archivo/blob/master/OFL.txt) | Existing OFL family is suitable for the wide-display approximation with copyright/license retained |
| Space Grotesk | Registered by Endfield; [author OFL](https://github.com/floriankarsten/space-grotesk/blob/master/OFL.txt) independently available | A possible exact-family addition from the author repository if its visual role is useful; no need to use the Endfield copy |
| Novecento Sans Wide | [Foundry page](https://typography.synthview.com/novecento-sans-font-family.php) identifies six free Wide weights; [free fonts page](https://typography.synthview.com/free-quality-fonts.php) advertises free desktop/web licenses through MyFonts or Fontspring | Exact family is potentially obtainable independently, but no anonymous licensed webfont package was verified; retain Archivo for now |
| Gilroy | [Fontfabric licensing](https://www.fontfabric.com/help/licensing/) distinguishes webfont and app licensing | Not cleared by merely finding it in Endfield's CSS; obtain the appropriate license before adding it |

### Novecento requires particular care

The six advertised free faces are Wide Light, Book, Normal, Medium, DemiBold, and Bold. The directly advertised author package on DaFont says desktop installation only and refers to [this restrictive free-font EULA](https://typography.synthview.com/pdf/eula-free-font-dafont.pdf); it is not a substitute for a webfont kit.

The [authorized MyFonts listing](https://www.myfonts.com/collections/novecento-font-synthview) shows the free faces at $0 and separates license types. Its current [Webfont EULA](https://www.myfonts.com/pages/license-agreement?id=eula_2277) ties use to the licensed term/pageviews and excludes embedding in web-based customer products such as SaaS. An ERP may therefore need different coverage. Foundry and Fontspring page fetches returned 403 during this session; no account, checkout, or purchase flow was entered, and no font package was taken from a game CDN. Do not label the exact family universally free for ERP use.

### Existing files inspected

- `dist/assets/fonts/LICENSE-HarmonyOS-Sans.txt` contains the Huawei agreement. `dist/demo/index.html` and `dist/index.html` already show a linked “Typography: HarmonyOS Sans” footer notice.
- `HarmonyOS_Sans.ttf` identifies itself as version 2.040, with weight axis 40–900. Its SHA-256 is `72d5adb60242fae60686ca94c27e10b89cb7ed2008531390d3f22ac61ad64593`. This inspection recorded the existing asset; it did not replace it or establish a new upstream byte match.
- `Archivo-Variable.ttf` identifies itself as version 2.001, includes OFL metadata, and has weight 100–900 plus width 62–125. Its SHA-256 is `0e094a7d3c7c4c25cf1310c4b30014f1dae9332220b1c2c88f4fa996f0b05053`. The separate license file is present.

## Brand-asset boundary

The [official fan-content guidelines](https://endfield.gryphline.com/en-us/news/4497) limit their general fan-work permission to individual or unincorporated non-profit activity and direct organizations or uses outside that scope to contact the company. They also disallow direct reuse of official material that lacks clear originality. Those guidelines do not provide a general commercial asset license for Sweet Times.

The briefing CSS itself has a GRYPHLINE copyright/all-rights-reserved header. Public availability of the page, font files, or image URLs is evidence of delivery to browsers, not an open-source or asset-reuse license. The implementation can study generic layout relationships, geometry, contrast, and timing while independently authoring Sweet Times components and content. Reuse a font only under its own verified license and from an appropriate distribution source.

## Research files and reproducibility

Temporary downloaded public HTML/CSS/JS remains outside the repository at:

`/workspace/scratch/05656c61ed41/endfield-source-research/`

Useful manifests are `home-resources.json`, `briefing-resources.json`, `css-inspection.json`, `js-inspection.json`, and `additional-css-inspection.json`. The full page bundles are research inputs only. This document is the sole repository artifact from this research subtask; no production source or deployed assets were changed.
