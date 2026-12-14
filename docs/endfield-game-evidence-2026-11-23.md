# Additional Endfield game UI evidence — 23 November 2026

This supplements the revision 4/5 README research. It adds direct official screenshots, four additional official game GIFs, and decoded frames from a publisher-hosted video. It does not change application code.

## Scope and confidence

- **Observed:** pixels in the official screenshots and sampled/decoded game footage described below.
- **Described:** interaction behavior explicitly stated in the official development communications or release notes.
- **Inference:** the ERP translation, not a claim about the game's implementation.
- The official development screenshots and GIFs carry a demonstration/reference disclaimer. Features can be confirmed as released in update notes; exact screenshot details are still preview evidence.
- The November 22 communication describes a November 25 release. Shortage-first material ordering is therefore **announced, not shipped as of this research date**.
- No exact easing, color tokens, typography licensing, or client timing was inferred from screenshots. GIF frame delays describe the distributed GIF, not necessarily a native client recording.
- YouTube UI-only video https://www.youtube.com/watch?v=PcG2xHzBYfc was found (published February 9, 2026), but its playable frames were unavailable. **It was not watched.** The Steam video segment below was actually decoded and inspected.
- Fan implementations in the existing README were not used as primary evidence here. No game images should be bundled into the ERP; these are study references.

## Evidence matrix

| Evidence | Direct observation or official statement | Confidence and limit | ERP translation |
| --- | --- | --- | --- |
| **Gear Plan**, official October communication [S1, I1] | A bright current-gear strip sits above a dark, numbered list. A persistent right column contains current stats, a name field and Save. The top operator strip keeps selection visible. A compact top-center receipt communicates that a plan was applied. | High confidence for visible composition. One preview screenshot; it does not prove the receipt's timing or whether a particular gray button is disabled. Released feature confirmed by S2. | Use a light record-summary strip, dense list/work area, and contrasting persistent inspector. Keep status and current record visible while changing related choices. Routine saves can use an anchored receipt. |
| **Shift Rotation**, official October communication [S1, I2] | Two A/B columns each have an explicit heading, estimated capacity, Edit/Delete actions and a separately scrollable roster. The active side has a bright blue heading/edge treatment and an Assigned status. A white Activate Shift capsule belongs to the resting shift; yellow Auto-Rotate occupies a distinct bottom action rail. | High composition confidence; preview screenshot. Manual and automatic shift behavior confirmed released by S2. | Model team planning as compared shift/work plans with visible capacity. Give contextual edits local placement; reserve a separate, prominent rail for the final workflow action. Retain ERP business rules rather than inventing automatic scheduling. |
| **Regional Overview**, official May communication [S3, I3] | Large pale section headings divide dark tabular rows. Each row aligns identity, level/cost, current status, and location action. Colored left identity bands and warning symbols carry meaning. A slim right scrollbar and breadcrumb-like header establish the page hierarchy. | High composition confidence; preview screenshot. Official text explicitly describes direct navigation from reminders to the relevant trade screen. | Stronger register/attention-queue reference than a grid of equally weighted cards. Keep explicit columns, status text with icons, and a direct action to resolve each issue. |
| **Gear consume selection**, official release preview [S4, I4] | Two-column selection list on the left; one selected item becomes pale against dark alternatives. Right work area shows cost, current-to-next stat change and progress. Filter/sort controls sit at the list footer. Cost and Confirm are paired at bottom right. | High visible-state confidence; January preview, not current-client proof. | Separate selection, consequences and commitment. Put the expected business delta near confirmation. Selection should be unmistakable through surface inversion plus an additional marker, not only a hairline. |
| **Bulk Auto-Fill**, official May communication [S3, I5] | Selected items carry numbered yellow badges, not just a global count. Selection count/cost and reset/Auto-Fill/Confirm are grouped near the lower edge. The screenshot dims most of the frame to highlight Auto-Fill. | High geometry confidence. **Do not sample its dimmed palette as the normal UI.** Official text describes returning unused inputs after early success. | Bulk selection can show order/count locally and a transparent aggregate before commit. Distinguish autofill from commit. Preserve a reset control without making it compete with the primary action. |
| **Quick Stash**, official March GIF [S5, M1] | A two-pane inventory surface stays on top of the game world. A small filter panel opens directly above its owning footer control. Changing the category filter and stashing updates inventory contents locally. The category/sort rails remain stable. | Visually inspected 3 keyframes from 38 frames, distributed duration 3.04 s, 800×450. Text and sequence support local updating; exact animation timing is not established. | Keep a filter popover anchored to its list. Local transfer/receipt changes should update existing rows and counts without re-entering the module. |
| **Control Nexus reward result**, official April GIF [S6, M2] | Products action leads to background blur, a centered icon/title with a long thin horizontal rule, then a broad translucent results layer. Reward tiles settle in a centered row over faint circle/cross-line geometry, with a small circular acknowledgement below. Returning restores the same hub; Products action disappears while Clues remains. A subsequent Clues action shows the corresponding smaller reward result. | Observed 9 frames sampled every 0.5 s from 42 frames / 4.2 s / 800×450. This establishes state ordering and layered composition, not exact native timing or easing. | A completed batch/order can use a wide result plane with record identity, verified metrics, and explicit next destinations. Keep the underlying work context. The transition must follow the successful write, not substitute for it. |
| **Reception Room Quick Add**, official August GIF [S7, M3] | The surrounding layout remains fixed as available cards populate the center. A compact receipt appears above them. The yellow next-stage Start Exchange action becomes available, while Quick Add loses its primary emphasis. | Observed 3 keyframes from 19 frames / 1.52 s / 800×450. Local action-to-next-stage relationship is clear. | After material autofill/checklist completion, cue the changed content locally and emphasize the next valid action. Avoid showing the same full-screen celebration used for completed workflows. |
| **Batch box selection**, official August GIF [S7, M4] | The selected area grows with a blue fill and clear boundary while the size readout updates. When selection exceeds the blueprint limit, a contextual message gives actual count/limit. Selection remains editable. | Observed 6 keyframes sampled at 0.5 s from 30 frames / 3 s. S7 explicitly says users can adjust selection without restarting. | Live selected-count/limit and editable selection support batch operations. Error messages should name the specific failed condition and preserve the user's current work. |
| **Innkeeping game HUD and result**, publisher Steam trailer [V1] | In the embedded game viewport, six compact tickets run across the top, with an active ticket in gold. Serving uses a local order bubble and compact positive feedback while the restaurant remains visible. A later event-specific result passes through a red/gold reveal into two pale summary planes under a dark operator capsule. | 18 frames inspected from 4:18–4:36 of a 1920×1080, 30 fps source. Native keyframes additionally decoded at 4:24.000 and 4:28.800. **The surrounding white Sanctuary of Ink presentation frame is trailer graphics, not game UI. Trailer cuts cannot establish client timing.** | A production/order queue can keep compact numbered task tickets visible. Use local feedback for individual line service; reserve a broader summary for the end of the run. Do not copy the red/gold event theme as the core ERP palette. |
| **Shortage priority**, official November announcement [S8, I6] | Official text says insufficient materials will automatically move first on Ability Matrix upgrade prompts. Preview shows the main matrix and a narrow right requirements/commit panel. | Text is high-confidence **future behavior** for November 25. Preview has fictionalized glyphs, so do not infer textual labels from it. | Readiness/exception lists can place insufficient materials first while preserving item identity and a clear route to fix the shortage. Treat the ordering as a justified adaptation, not already-shipped game behavior on November 23. |

## Exact control grammar visible in the game references

1. **Priority actions are capsules.** I2's Auto-Rotate has a pale vivid yellow fill, charcoal label, thin double contour with a narrow gap, faint topographic texture, a short line with a dot at each endpoint on its left, and a dark circular medallion containing the action glyph on its right. I4's Confirm uses a white/near-white version of that same grammar. Yellow is not mandatory for every primary action.
2. **Secondary actions are simpler.** I2's Activate Shift is a white capsule with dark label and a small people/action glyph. Edit is a dark capsule with white label and outlined pencil; Delete and Close are circular controls. Utility actions do not all need the main action's double-contour/medallion treatment.
3. **Color has several roles.** Yellow marks priority/selection/readiness in several screens, while blue identifies the active shift and teal identifies regional-development rows. The ERP's peach can take the main accent role, but status, selection and categorical meaning should remain distinguishable.
4. **Geometry is primarily broad rectangular planes plus capsules and circles.** Most content planes have square or subtly softened corners. Lists and tables are dense and aligned. This supports reducing generic floating-card treatment without turning every element into an angular cut-corner panel.
5. **Contrast carries hierarchy.** Pale section bars, dark working rows, and a darker inspector can coexist in one screen. An opaque/pale selected row sharply separates from alternatives. Topographic lines, grain, micro-markings and glows are subordinate to this contrast.
6. **Typography is readable first.** Text in the inspected screenshots uses normal-case sans-serif titles and labels. Widely spaced technical capitals are secondary. There is no primary evidence here for changing the existing licensed font pairing to an exact proprietary family.

## Priority over marketing-site behavior

These are resolution rules derived from directly observed game screens. They are not an independent audit of marketing-site motion.

- If a website-derived direction calls for full-page hero sections or scroll-driven scene changes, the game evidence favors a stable operational surface, current context, and local list/inspector changes.
- If a website-derived direction makes every control angular, oversized or banner-like, the game references favor capsule commit buttons, compact circular utilities, and broad rectangular working planes.
- If a website-derived direction uses the same dramatic reveal for every action, M2 and M3 demonstrate different feedback levels: broad completion result versus local fill/save receipt and next action.
- If website decoration reduces data contrast, I1–I5 support clear light/dark separation, stronger selected surfaces, and restrained decoration around readable content.
- Marketing display lettering should not displace the game's readable normal-case labels in dense ERP forms.
- Exact route travel, delay, easing and reduced-motion behavior remain ERP implementation decisions. Preserve keyboard focus, a working Escape/Close route, stable form dimensions, user-entered values and the approved Center Bloom component.

## Sources and retrieval references

### Official pages

- **S1** https://endfield.gryphline.com/en-us/news/7014 — October 7, 2026 Sanctuary of Ink DEV Comm. Web refs: `turn809126156view0`, `turn442412311search0`.
- **S2** https://endfield.gryphline.com/en-us/news/9560 — October 15 release notes; confirms Gear Plan, Cabin Shift Rotation, and in-place Assembly/Auto-Fill. Web refs: `turn809126156view3`, `turn945435647view2`, `turn945435647view3`.
- **S3** https://endfield.gryphline.com/en-us/news/9577 — May 23 Sketches of Lost Heirlooms DEV Comm. Web ref: `turn828708820view0`.
- **S4** https://endfield.gryphline.com/en-us/news/4499 — January 17 Official Release Preview. Web ref: `turn295025283view0`.
- **S5** https://endfield.gryphline.com/en-us/news/2662 — March 2 Old Deep Water DEV Comm. Web refs: `turn809126156view2`, `turn182113564view0`. Also explicitly describes shorter repeated transitions, fewer red-dot prompts, specific restriction reasons and contextual weapon comparison.
- **S6** https://endfield.gryphline.com/en-us/news/4494 — April 13 At the Wake of Spring DEV Comm. Web ref: `turn295025283view1`.
- **S7** https://endfield.gryphline.com/en-us/news/4481 — August 22 Dreamscape DEV Comm. Web ref: `turn448207475view0`.
- **S8** https://endfield.gryphline.com/en-us/news/7011 — November 22 announcement for November 25. Web refs: `turn809126156view1`, `turn442412311search1`.

### Official image assets

- **I1 Gear Plan:** https://web-static.hg-cdn.com/upload/image/20261006/30d07faf313830886a9d1663f9be175f.jpg — `turn472489327view0`.
- **I2 Shift Rotation:** https://web-static.hg-cdn.com/upload/image/20261006/09cfa8318969eaf0d4f778ff6bdacb18.jpg — `turn472489327view1`.
- **I3 Regional Overview:** https://web-static.hg-cdn.com/upload/image/20260522/435a219da0c4fbf3965c6b0ae1167004.png — `turn522465723view0`.
- **I4 Gear selection:** https://web-static.hg-cdn.com/upload/image/20260116/59eec57ef2e4252b2ae73d858dfb4daf.png — `turn448207475view2`.
- **I5 Auto-Fill:** https://web-static.hg-cdn.com/upload/image/20260522/efee23231a31932cbc957c0cb529bd14.png — `turn522465723view1`.
- **I6 Shortage preview:** https://web-static.hg-cdn.com/upload/image/20261120/aa7f4755378a3724fb0d925b4f4c074a.png — `turn472489327view2`.

### Official motion assets

- **M1 Quick Stash:** https://web-static.hg-cdn.com/upload/image/20260302/9612cd840b75727c641c189cd5bbe20d.gif — S5 image link 9.
- **M2 Control Nexus:** https://web-static.hg-cdn.com/upload/image/20260411/7f79bb0f0fdcf13485d53b0978573a66.gif — S6 image link 8. Web tool reported unsupported GIF (`turn448207475view1`); file downloaded successfully and decoded locally.
- **M3 Quick Add:** https://web-static.hg-cdn.com/upload/image/20260821/365e2ea451eee0076ff154fb4c26771f.gif — S7 image link 12.
- **M4 Box Selection:** https://web-static.hg-cdn.com/upload/image/20260821/79c757c36b032d31718572edd662ad2b.gif — S7 image link 10.

### Actually decoded publisher video

- **V1 source page:** https://store.steampowered.com/app/4732690/Arknights_Endfield/ — `turn719589417view0`. Public page markup contained the trailer's HLS manifest; no signed-in browser session was used.
- **Exact manifest:** https://video.fastly.steamstatic.com/store_trailers/4732690/213859368/4cb680d514cce4eed5bf909802d8549ba8577425/1791978306/hls_264_master.m3u8?t=1792016084
- Selected the 1920×1080 H.264 variant (`hls_264_0_video.m3u8`), fetched its initialization fragment plus chunks 87–92, corresponding to source time 258.000–276.000 s; concatenated and decoded locally. FFprobe reports 1920×1080, 30/1 fps, first timestamp 258.000.
- The PlayCraft gallery led to this useful timestamp, but its analysis is not being adopted as primary evidence. We independently fetched the source Steam playlist and inspected the resulting frames.

## Local inspection files (scratch; sources above are durable provenance)

All are under `/workspace/scratch/05656c61ed41/endfield-research/`:

- `gear-plan.jpg`, `shift-rotation.jpg`, `regional-overview.png`, `artificing.png`, `autofill.png`, `ability-materials.png`.
- `quick-stash-contact-0.jpg`, `control-nexus-contact-0.jpg`, `quick-add-contact-0.jpg`, `box-selection-contact-0.jpg`.
- `official-trailer-258-276s.mp4`, `trailer-contact-0.jpg`, `trailer-contact-1.jpg`.
- `official-trailer-key-01.png` is source 4:24.000; `official-trailer-key-02.png` is source 4:28.800, selected by frame index 180 and 324 in the 30 fps extracted segment.

