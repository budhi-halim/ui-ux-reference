# Dropdown capsule surface and shadow correction

Revision 12 corrects the remaining softened dropdown **capsule**. The menu panel and capsule have separate source owners and separate shadow assets; changing the panel alone did not correct the trigger.

## Native evidence

`precision-sort-assets/btn_leftdrop_bg.png` and `btn_rightdrop_bg.png` are the original 34 × 63 source sprites used by the SortNode criterion and direction controls. Their source image material is the default material and their shadow is baked into the RGBA texture. There is no recovered Gaussian blur radius to copy into CSS or SVG.

The source straight edge is fully opaque white at rows 5–6 and 57–58. It contains a two-pixel white keyline around the gray surface. The previous joint surface/shadow fit placed its top at 5.247 and its bottom at 58.644, and generated a Gaussian shadow. At original resolution its first straight surface row had approximately 0.77 alpha, where the source is fully opaque. That softened the visible contour as well as approximating the shadow falloff.

The new reconstruction separates these jobs:

- The visible surface uses smooth circular ends and straight edges constrained by the opaque source spans: top 5, exclusive bottom 59, radius 27, two-pixel keyline. These are reconstructed source-pixel measurements, not claimed original vector-authoring parameters.
- The shadow uses the native black coverage recovered from the grayscale RGBA sprite. With alpha `A` and grayscale channel `C`, white foreground coverage is `F = C × A`; uncovered black shadow coverage is `S = (A − F) / (1 − F)`. Hidden opaque interior samples do not contribute. Every unoccluded black shadow alpha sample is preserved.
- The shadow is a separate small PNG layer. Solid contours remain SVG; no raster image is embedded in the SVG and no Gaussian, CSS blur, or additional box shadow is applied.

The complete standalone capsule joins those same source end caps with a constant center strip. This is an ERP composition of source geometry, not a newly inferred shadow style.

## Shared implementation

`precision-sort.js` and `sort-capsule-surface.css` share the correction across the original ShopPanel specimen, original gear sort, and adapted ERP sort. The left/right native slices remain `0 1 0 31` and `0 31 0 1`; both layers inherit the same dimensions and uniform owner scale.

`adapted-selects.css` uses the complete capsule surface and shadow for every native-style standalone/contextual selector. The normal, hover and pressed colors and transition timings are unchanged. Shadow Off hides only the shadow layer, with the same surface and geometry in light and dark appearances.

The menu panel continues to use `sort-menu-background.css`: a smooth SVG fill over exact native shadow coverage from the active 98 × 98 `List/BG` sprite, with 45-unit slicing. It has no additional CSS box shadow or inferred blur. Its low-opacity native shadow tail is retained; the panel must not be sharpened by inventing a replacement blur number.

## Reproduction and validation

Run `python scripts/vectors/reconstruct-sort-capsule-surface.py --check` to verify source hashes, the fully opaque straight edge, shadow samples, generated assets and source comparisons. The generator uses the supplied PNGs and produces `precision-sort-assets/capsule-surface-evidence.json` with paths, hashes, geometry qualifications and comparison metrics.

At native resolution, premultiplied RGBA RMSE against the original sprite improves from 0.031670 to 0.008325 for the left cap and from 0.030733 to 0.008571 for the right cap. Both first and last straight surface rows are fully opaque. The remaining error is the intentional smooth circular reconstruction of source raster antialiasing, not an added shadow blur.

The historical fitted full SVGs remain in the archival icon data for provenance; the live specialized dropdown renderers no longer use them. Their existence is not a reason to reintroduce the old Gaussian into a production dropdown.
