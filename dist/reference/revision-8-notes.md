# Revision 8 · Capsule consistency and font-outline loading study

**Historical record.** The letter-based study described below was removed from the current demo and portable kit in revision 9 at the user’s request. The shared capsule correction remains. See [revision-9-notes.md](revision-9-notes.md) for the current general loading and ERP icon collection.

## Shared component correction

The mobile preview toolbar was applying a 44px minimum height to the same button that bounded its source artwork. At 0.8px per source unit, the 44-unit source track should occupy 35.2px. The local minimum expanded the track while the cap slices and selected surface retained their smaller dimensions. Stage/Inline did not have that local override.

`source-toggle.js` now places the complete artwork inside one fixed source plane. The single native button independently owns the minimum touch target. `source-toggle.css` owns the geometry and semantic theme mapping for every caller. The conflicting toolbar override and the obsolete two-button approximation styles were removed. Appearance, Motion, Shadows, the currency switch, orientation and preview-size switches use this owner.

The review is documented in [shared-control-audit-2026-12-14.md](shared-control-audit-2026-12-14.md). It traces shared controls, source-owner distinctions, popup boundaries, scroll rails, confirmation, progress and feedback. It is an implementation ownership review, not a claim that every game pixel has been verified.

## General loading options

Six new options join the original four: Signal relay, Record scan, Tile exchange, Signal wave, Page fan and Balance. The general renderer now exposes only these ten general options. The rejected brand sketches and their centerline ST drawing were removed from its public registry and rendering code.

## Sweet Times outline study

The replacement uses Playlist Script, Cormorant Garamond Semibold Italic, Outfit Medium and Bender Bold. Playlist Script is verified from Sweet Times’ original links-site font declaration and the byte-identical copy in the poster repository.

FontTools and HarfBuzz extract and shape the actual glyphs. Vector union removes internal construction overlaps while preserving closed exterior contours and counters. Paths retain their curves. There is no bitmap tracing, hand-drawn lettering or font fallback at runtime.

Ten presets cover ST and Sweet Times. Controls independently select the typeface, phrase, synchronized/sequential/staggered/loose timing, speed curve, palette, solid/spatial/time-changing color, duration, tail length, direction and track visibility. These motion and palette choices are new creative adaptations, separate from exact font geometry and recovered Endfield controls.

Editing a preset synchronizes the main stage, its gallery card and the compact phone preview. A customized label makes that state clear. Reset preset restores its original configuration. Theme changes update palette variables without replacing the SVG or restarting its phase. Reduced motion presents complete stationary letter contours, including when the normal-motion preset hides its track.

Copy settings produces the renderer configuration. Download SVG produces a self-contained animated SVG with the selected contours and styling. Font sources, extraction inputs and a reproducible extraction script are included in the portable reference kit. The study and its extraction inputs remain in the revision 8 source history.

## Verification scope

Chromium checks covered desktop rendering, the source-art/touch-target separation, light/dark phase continuity, normal/reduced motion, hidden tracks, actual font and phrase changes, synchronized card/phone edits, preset restoration, shared dropdown operation, settings copy and successful SVG download. The mobile harness used 393px and 320px iframe viewports with the production 44px coarse-pointer minimum applied. This is responsive layout and touch-target geometry verification, not testing on a physical Android phone.

The same shared lifecycle pauses general indicators and outline trails when offscreen, hidden, inactive or explicitly paused. The native Endfield loading specimen remains separate. No HDR behavior changed in this revision; the studio artwork is CSS/SVG output.

Automated checks cover existing ERP/reference behavior, source evidence integrity, switch behavior and cleanup, shared loading ownership, valid closed glyph geometry, local SVG references and letter timing schedules. Test success does not establish pixel equality with the game.
