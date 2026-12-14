# Revision 12 — crisp capsule surfaces and final dropdown rules

This revision corrects shared dropdown surfaces and preserves the approved source attachment, state colors, typography and interaction owners. It also adds the comprehensive Codex handoff in `docs/CODEX_HANDOFF.txt` at repository root.

## Solid contour and authored shadow

The previous revision replaced the menu panel's fitted shadow, but the capsule trigger and native sort halves still used Gaussian reconstructions. Their fitted solid top edge also left the first straight row partially transparent. The live capsules now combine smooth SVG surfaces constrained by the source's opaque bounds with separate native shadow coverage, preserving the source slice geometry. The original Shop/Gear sorts and generic adapted capsule selectors use these same corrected assets.

The menu panel and capsule are separate source layers. The panel already has an opaque solid contour and source-derived shadow coverage; its low-opacity exterior tail is present in the native sprite and remains visible against a light background. There is no new CSS blur, arbitrary replacement radius or extra box shadow. Shadow Off removes the shadow layers without removing the fill or changing geometry. Read [capsule-shadow-guide.md](capsule-shadow-guide.md) and its reconstruction evidence for the measured bounds, source hashes and comparison results.

## No option-inventory footer

The native SortNode source and supplied recording show options and selection state without a total-options footer. The added `3 options` style row is removed from shared single-select business menus. A multi-select still exposes its useful selected count and Clear/Done actions, without an option-inventory total. Removing the footer also removes its layout height and intrinsic-width contribution. Search remains a code-owned policy over the full selectable option set.

## Final idle-scrollbar policy

| Surface | Content fits | Content scrolls |
| --- | --- | --- |
| Dropdown with one visible option section | No scrollbar and no reserved gutter; option highlight reaches the full content edge | Approved padded moving thumb |
| Dropdown with separate visible selected/options sections | Flush full-height line in each fitting section | Approved padded moving thumb per overflowing section |
| Table | Flush full-height line | Approved padded moving thumb |

The no-gutter rule is the user's latest explicit correction. It supersedes revision 11's transparent reserved gutter for single-section fitting menus. Preserve the menu's outer size and source insets; removing an idle rail must not resize the whole popup, alter arrow/check padding or produce a false overflow loop. Keep the shared native scroll owner and section classification.

## Codex handoff and publication

The handoff consolidates the user's final decisions across typography, geometry, motion, forms, quantities, money, dropdowns, navigation, notifications, icons, progression, loading and display preferences. It distinguishes source evidence, video estimates, ERP adaptations and unresolved limits. It explicitly prohibits naming a production ERP design option **Endfield**; that name remains valid for reference attribution.

The GitHub export preserves the source layout, decoded source/evidence, current runtime, tests, reconstruction tools and portable reference kit. GitHub Pages continues from `master`, as selected by the user. Its root entry opens the static app under `dist/`; repository-relative asset links preserve the approved comparison at that subpath.

## Verification

Executed checks and their scope are recorded in [evidence/revision-verification.json](evidence/revision-verification.json). Source regeneration verifies the capsule's opaque straight rows and authored shadow coverage. Rendered checks cover native/adapted menus, themes, shadow on/off, footer removal, no-gutter fitting lists and padded overflowing lists. This is a bounded component correction, not a claim of universal game-screen identity or physical HDR validation.
