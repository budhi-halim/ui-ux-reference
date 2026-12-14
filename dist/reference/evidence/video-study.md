> **Revision notice — 10 December 2026:** This historical study is preserved for traceability. For current implementation decisions, start with `../precision-index.json` and the selected family's property evidence. Recovered owning-source and runtime-state facts take precedence over earlier visual interpretations. The craft MobileAndPC selector overrides the Controller default geometry; the slider at 11:23 belongs to ShopDetailPanel and uses the shared NumberSelector hold profile. Those corrections are recorded in `../catalog.json` and `../precision-controls-evidence.json`.

# Endfield: complete recording design inventory

Study date: 10 December 2026. Primary source: the user's original four-part, 2304 × 1440 recording, covering approximately 00:00–12:18. [YouTube reference](https://www.youtube.com/watch?v=VrDJQ5SauQs).

This inventory records **82 distinct design aspects learned from the recording**. It is a source study, not an implementation checklist for the ERP or notification playground. Its standard is whether the notes would support reconstructing the visible interfaces and their state changes, excluding the illustration and 3D assets themselves.

The entire timeline was indexed at 1–2-second intervals. Short interactions were then inspected at denser frame intervals; the center warning and artificing-header change were also checked at every original frame around the critical transitions. Timestamps are approximate navigation aids. Dimensions describe this recording, not responsive design tokens. Exact font identity, source opacity, shader parameters, easing equations and internal input logic remain unverified unless explicitly stated.

## A. Visual foundations and the opening sequence

**01. Opening composition and registration marks** · [00:00–00:05](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=0s)

The title screen uses a pale field, a framed wordmark, a yellow horizontal band, edge-anchored utility controls, small crosses and graphic blocks, and faint perspective geometry. A narrow light band moves across the central artwork. The small marks belong to a larger alignment system; they are not random decoration scattered over every surface.

**02. Typography changes with the information's role** · [00:24–00:39; 01:00](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=24s)

Body copy is a readable sans serif; micro labels, titles, quantities, level numerals and denominators have different scales and weights. The weapon screen's large “90” is comparatively light, while other important figures are heavier. Reconstructing this requires a hierarchy of font treatments, rather than making all text narrow, technical or bold.

**03. Color carries several independent meanings** · [00:35–00:39; 03:39–03:55](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=35s)

Yellow marks emphasis and progression; blue/cyan marks improved values and particular semantic terms; red identifies insufficient quantities; item classification has its own colored footlines. Gray and white also distinguish availability and interaction. A gold item stripe can persist when nothing is hovered, so it must not be mistaken for a hover-only accent.

**04. Surfaces have deliberately uneven depth and texture** · [00:55–01:14; 05:04; 10:33](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=55s)

The selected object often occupies a brighter atmospheric region, with darker reading/action regions around it. Contours, hatching, dot matrices, giant faint symbols, gradients and hairlines occupy different areas and depths. Blur can cover a full parent scene or only the surface of a local panel. One uniform translucent gray overlay would lose these distinctions.

**05. Shape is assigned by purpose** · [00:24–01:14; 11:18](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=24s)

Circular portraits and skill nodes, rectangular catalog slots, capsule actions, round quantity-control ends, straight statistic bands and angular background planes coexist. Some item surfaces have mild rounding. Endfield's consistency comes from repeating shapes in comparable roles, not imposing either sharp corners or pills everywhere.

**06. Actions have several related constructions** · [00:36; 03:19; 11:18](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=36s)

Major capsules use a double perimeter, a tiny line with endpoint marks at the left, a label and a circular action glyph at the right; some add contour texture. Utility pills can use restrained gray hover feedback, while prominent actions may turn yellow. The close X is built from separated diagonal strokes; its circular backing varies by context.

**07. Scene changes are assembled from layers** · [00:22–00:24; 03:59–04:01](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=22s)

World-to-menu and stage-to-team transitions briefly retain old and new scenes through separate rectangular or angled reveal planes, with hatching between them. Text, graphics and content do not all enter as one bitmap. The intermediate frames establish layered construction, although they do not reveal the exact masking implementation.

**08. Loading has its own visual and motion hierarchy** · [00:08–00:18; 04:04–04:07](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=8s)

Loading screens use a dark field, large subdued lettering or art, gray lighting gradients, technical textures and a fine bottom progress line. The explanatory tip remains anchored while progress advances. This is distinct from the short transitions between ordinary menus; the source does not manufacture a long loading sequence for every action.

## B. Character navigation, crafting and artificing

**09. A persistent shell preserves orientation** · [00:24–00:34](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=24s)

When switching characters, the portrait rail, breadcrumb region and icon navigation remain while dependent information and the central character clear and re-enter. The character's entry animation may continue after the information becomes readable. This separates navigation, readable UI and animated subject presentation into different timing layers.

**10. Browsing does not automatically change selection** · [02:09–02:17; 03:00–03:08](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=129s)

The portrait rail can scroll while the current character remains selected. Likewise, the gear catalog can scroll away from the selected item without replacing its detail. Scroll position and committed selection are separate states; passing a record during browsing is not treated as an instruction to open it.

**11. Rapid input interrupts unfinished arrivals** · [00:28–00:30; 05:40–05:46](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=28s)

During rapid character switching, the selected portrait and breadcrumb continue responding while the central presentation may remain mostly clear. An incomplete arrival can be superseded by a newer selection. The recording supports responsive replacement rather than queuing every intermediate animation; the underlying cancellation mechanism is not visible.

**12. Related character pages retain vocabulary, not identical layouts** · [00:35–00:41](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=35s)

Weapon, gear and potential pages use different compositions. Weapon information has diagonal staging and a separate statistics column; gear slots vary in size by purpose; potential uses a different tabletop-like arrangement. Familiar navigation and actions remain recognizable across those changes. A single generic dashboard layout would miss this task-specific composition.

**13. Entering the ability matrix changes spatial focus** · [03:15–03:18](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=195s)

Overview widgets clear before the yellow progression plane emerges at an angle. The composition then rotates or moves toward a frontal skill view, with the detail pane arriving separately. It communicates movement into a deeper task through spatial relationships, rather than replacing the entire page with one vertical slide.

**14. Catalogs combine grouping, local controls and stable detail** · [00:55–00:59; 01:07–01:12](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=55s)

Crafting uses grouped item grids; artificing uses taller item rows with enhancement markers and equipped portraits. Headers, icon filters, slim scrollbars and bottom sorting controls organize the catalog. The selected-object stage and detail regions remain separate. Short groups retain empty space rather than stretching a few cards to fill the column.

**15. The selected object is staged like a technical specimen** · [00:55–01:14](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=55s)

Thin circles, offset ticks, crosshair-like lines, a faint wireframe or silhouette, a lower locator and an owned-count label frame the item. These elements occupy different depths and contrasts. They focus attention without surrounding the entire detail area in a conventional rectangular card.

**16. Hover, selection, pressing and limits are separate states** · [00:55–01:14; 10:55–10:58](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=55s)

An item can acquire a snug hover rim, then persistent detached corner marks when selected. Selected material cards can invert to pale surfaces and gain numbered badges. Pressed actions darken; unavailable actions retain their geometry and use subdued styling or explanatory text. These states cannot be reproduced accurately with one shared color change.

**17. The gear quantity field is a connected circular stepper** · [00:59–01:02](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=59s)

The round minus and plus controls form the ends of a dark horizontal track, with a centered numeral. The minus remains present but dim at the lower bound. Pressing changes its surface, not its size. Required materials update alongside the quantity while the control and neighboring actions stay in place.

**18. Held input uses context-specific stepping** · [01:03–01:06](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=63s)

The demonstrated gear hold goes **1 → 2 → 10 → 20**, and the reverse goes **20 → 19 → 10 → 1**. There is an initial unit change and a short pause before coarser changes. This is visibly different from rapidly repeating +1. These examples do not establish a universal acceleration formula or every higher range.

**19. Recipe quantities use a compact zero-based variant** · [01:42–01:51](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=102s)

Recipe rows embed their own minus/count/plus track in the row header and can begin at zero. Beneath it, the output item, conversion arrows, ingredient cards and remaining quantities explain the recipe. The same quantity concept is composed differently for bulk assembly and selection of ingredients to consume.

**20. Preparation exposes the proposed transaction** · [01:10–01:14](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=70s)

Auto-Fill selects seven cards with numbered badges, updates selected count and cost, and displays the current versus projected attribute: for example, **+32 → +35**. Match labels and a guaranteed-success strip explain suitability and progress. The action changes from “No gear selected” to an enabled confirmation before anything is committed.

**21. Progress caps change the whole local state** · [01:15–01:38](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=75s)

Attempts advance toward 9/9, improved values and marks accumulate, and an action eventually becomes “Limit Reached.” Its former emphasis is reduced while the achieved values remain clear. Completion is communicated by the combination of count, value, markers and action state, not merely a grayed-out button.

**22. Artificing success has a staged acknowledgment and result** · [01:14–01:16](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=74s)

The parent blurs and darkens; a centered yellow hatched band and emblem expand; the acknowledgment then recomposes into a top heading. Reticle, item/name, changed stat, expenditure and returned items follow. The header is already at the top in the next original frame about 36 ms later, so a long upward glide would be an invented motion.

**23. Results explain leftovers and preserve the working context** · [01:15–02:49](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=75s)

Result payloads change between returned gear and returned material stacks. Larger returns use bounded grids; smaller returns do not acquire unnecessary empty rows. Dismissal returns to the same target and task with updated attempts and attributes, clears consumed selections and shows the next requirement. The result is part of a repeatable operation, not a dead-end celebration screen.

## C. Ability details, materials and quantity variants

**24. The progression matrix uses several reinforcing signals** · [03:17–03:39](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=197s)

Circular skill nodes connect to segmented rank lines, named column milestones and mastery shapes at the far edge. The active node has a ring, light and dotted bloom. Completion is visible through position, segments and symbols as well as color; the bottom progression chain uses a related but distinct arrangement.

**25. Skill details change independently from the progression plane** · [03:36–03:55](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=216s)

The right pane updates its icon, title, rich-text explanation, alternating statistic rows, costs and action while the matrix remains recognizable. Stat names align separately from values. The cost strip can scroll horizontally with partial edge items. On reaching the final state, the action becomes Max and the costs disappear.

**26. Skill Upgrade uses a different success family** · [03:21–03:23; 03:38](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=201s)

A thin white center bar expands vertically, revealing a large upward-chevron graphic before settling into a dark header and pale body. The skill and compact old/new statistics occupy the panel, with a faint watermark and small continuation caption. This is materially different from the yellow artificing acknowledgment and its item-centered result sheet.

**27. Material information has progressive disclosure layers** · [03:32–03:44](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=212s)

A small hover label is followed by a larger clicked information panel beside the cost area. That panel has a classification-colored upper rule, dark-to-pale body, item art, description and owned footer. Expanding Source adds divided icon-and-chevron rows and adjusts the panel's placement. The underlying matrix is not globally blurred merely to show this local information.

**28. Acquisition returns to the originating task** · [03:42–03:51; 05:18–05:35](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=222s)

The path proceeds from ability cost to material source, crate, acquired result and back to the same ability with updated stock. A longer instance excursion also returns to the original character/ability context. The source is demonstrating retained task state across several layers, not simply several attractive screens linked together.

**29. The crate modal visualizes conversion** · [03:44–03:47; 06:04–06:12](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=224s)

The input crate sits in a specimen ring with owned stock; double chevrons connect it to output slots, including disabled placeholders. Quantity and the yellow Open action occupy a fixed hatched footer. Its centered icon/title and Back capsule form a different header family from Purchase's icon, slashes and X.

**30. Four-button crate quantity adds explicit endpoints** · [06:07–06:11](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=367s)

The outer controls jump to the demonstrated minimum/maximum, surrounding the inner minus/value/plus track. The visible sequence includes **1 → 2 → 1**, **1 → 100**, and **100 → 1**. Endpoint controls dim at the relevant bounds. Owned stock is 226 here, so this maximum is a batch limit, not automatically “all owned.”

**31. Team composition has its own spatial indexing** · [03:59–04:01; 07:20–07:22](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=239s)

Four subject positions sit on perspective floor circles, with angled name/level tags and a large team number. Broad polygonal previous/next controls flank the scene, while compact team indices and Edit/Enter actions remain along the bottom. Subject placement, team browsing and commitment are separate visual layers even without reproducing the character models.

## D. Notifications, mission feedback and reward interactions

**32. The insufficient-material warning is a small centered strip** · [03:25–03:28; 03:40–03:43](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=205s)

At the recorded 2304 × 1440 resolution, it is approximately **392 × 42 px**, horizontally centered near y = 221 px. It has sharp ends, centered white text and four tiny pale registration marks. Its dark transparent fill looks olive over yellow. That composite appearance does not establish an olive source color or an exact opacity.

**33. The warning opens and closes around its center** · [03:25–03:28](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=205s)

A narrow vertical seed expands horizontally, decelerating into the final width; the label resolves after the backing has largely formed. It remains readable for roughly 2.3 seconds in the measured instance. Text fades first, then the backing contracts and disappears. There is no visible vertical drift, stretched text, leading icon, close button or progress bar.

**34. The mission HUD is persistent status, not a toast** · [04:07–04:43](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=247s)

An emblem and title sit on a dark strip fading toward its end; objective text and a counter occupy the line below. “Touch the light” becomes the combat objective, and the counter updates in place. Completion changes the local treatment to yellow. This anchored information coexists with temporary event feedback.

**35. Stage banners use directional graphic choreography** · [04:14–04:16; 04:40–04:43](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=254s)

Stage start converges angled orange strokes around an emblem. Completion brings in a large yellow angled/check stroke, contracts it into a compact emblem, then resolves title and a long horizontal rule. On exit, the text/rule fade while a diagonal sweeps upward-right. The long line belongs to this banner, even when it passes behind another notification.

**36. Right-side dialogue is a restrained reading channel** · [04:14–04:19; 04:41–04:47](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=254s)

A small portrait and wrapping, left-aligned text fade into a fixed upper-right position over subtle dark backing. A second message appends below without moving the first. No large offscreen slide is visible. Both later fade together during a HUD-context change, so this footage does not establish their independent timeout or flood behavior.

**37. Left portrait cut-ins animate within a mask** · [04:18; 04:29–04:31; 04:40–04:42](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=269s)

The band stays attached to the left edge while artwork moves rightward within sharp top/bottom bounds, with angled translucent planes and a fading tail. An uninterrupted example lasts roughly 1.5 seconds, settling and then fading in place. It is not a conventional rectangular toast sliding in and reversing out; the exact trigger is not proven by its appearance alone.

**38. The Acquired feed is a bounded animated list** · [04:07–04:11](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=247s)

The heading and underline remain anchored; icon/name/quantity rows arrive in a quick stagger. New entries move existing rows upward, oldest rows fade beneath the header and incoming rows fade in at the bottom. Roughly three rows remain visible. Repeated acquisitions remain separate records in the footage, rather than automatically merging by item name.

**39. Reward options are large radio rows** · [04:49–04:53](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=289s)

The ×1/×2 choices combine package imagery, text and a right-side circular marker. Selection adds a pale-to-yellow wash and a large faint check motif behind the actual state marker. Cost and the Claim action update in reserved positions. Unselected, selected and insufficient-resource states are visibly distinct.

**40. Resource recovery previews the effect before commitment** · [04:53–05:01](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=293s)

The nested dialog shows **123/360 → 163/360 → 203/360 → 163/360** as selections change. Local tabs replace the body while retaining header and footer; item cards include ownership and expiration information. Separate clocks describe one-unit/full recovery, and an unselected state explains “Choose Sanity item to use.” Completing recovery returns to the same reward choice.

**41. Acquired results stage their payload after acknowledgment** · [03:46–03:48; 05:00–05:05](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=300s)

Icon/title first appear centrally and a fine rule extends outward; the heading then resolves near the top as reticle geometry and content arrive. The three reward cards enter left-to-right with a short stagger and yellow luminous reveal before art and labels settle. Bottom actions appear after the payload, rather than every element fading in simultaneously.

**42. Reward metadata and actions remain independent** · [05:04–05:09](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=304s)

Fixed/Random tags, quantity, name and classification footline occupy separate positions on each reward card. Retry cost and Exit countdown sit above their respective capsules. A red insufficient Retry cost does not make the action inert: clicking it opens a warning. Color alone therefore does not establish an action's availability.

**43. Confirmation can be a full-width ribbon** · [05:09–05:12](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=309s)

The retry warning begins as a pale plane at the right edge and grows leftward before text and actions resolve. Its shallow ribbon has a centered question, secondary explanation and optional reminder checkbox; Cancel/Confirm straddle its lower edge. It has no icon/slash title header. This is direct evidence against treating one modal layout as universal.

## E. Backpack and depot interaction states

**44. Paired inventory panes have distinct proportions and roles** · [06:23–06:57](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=383s)

The depot and backpack use unequal grids—eight columns and five columns—with independent scrolling, capacity information and fixed utility controls. Pale-to-dark local glass blurs the world inside the window while the outside remains clear. Empty backpack slots retain their positions, and content edges fade within the scrolling regions.

**45. Inventory entry resolves the surface before its contents** · [06:23–06:24](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=383s)

A narrow vertical plane opens into the frosted window; the right/backpack region resolves before the left/depot details finish appearing. The surface, headings and item content have separate arrival phases. The visible effect is not simply the entire completed inventory fading from transparent to opaque.

**46. Pickup preserves the source while creating a carried item** · [06:34–06:41](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=394s)

The dragged item becomes a separate ghost with its quantity. Its original slot remains occupied and dim during the drag, and capacity does not change yet. This keeps the original location, identity and amount visible while showing that the transfer remains uncommitted.

**47. The destination is highlighted at container scale** · [06:34–06:41](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=394s)

The whole depot receives a bright double outline, faint outer echoes and a dark “Drag to place in Depot” instruction band. This is stronger and broader than ordinary item hover. It explains that the container accepts the transfer, even when the user is not pointing at a single exact empty cell.

**48. A matching stack has a separate local cue** · [06:39–06:41](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=399s)

The existing flower stack remains outlined while the carried item moves nearby. The depot scrolls until that stack is visible while the drag continues. That establishes a matching-item highlight and scrolling during a drag; the recording alone does not prove whether the scrolling was automatic or caused by the user's wheel.

**49. Commit updates quantities, capacity and feedback together** · [06:40–06:41](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=400s)

The example transfers 27 flowers into an existing 76, producing 103; backpack capacity changes from 24/40 to 23/40 and the source clears. The destination briefly brightens, then settles; the large target treatment disappears. Adjacent items do not immediately compact into the empty source cell. Feedback remains local to the transfer.

**50. Invalid destinations are explained proactively** · [06:34–06:41](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=394s)

The hotbar receives a hatched unavailable treatment, prohibition symbols and an explicit message that non-AIC facilities cannot be placed there. This is visible while carrying the item, before any demonstrated failed drop. The footage does not establish a bounce-back animation or cancellation sequence for an invalid release.

**51. Alternate transfer methods and scroll state are visible** · [06:26–06:57](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=386s)

Contextual hints describe Ctrl for matching items, Shift for quick movement and Alt for half. They communicate alternatives without proving which keyboard commands were used. Late backpack movement around 06:54–06:57 is scrolling: rows translate and the thumb moves. It should not be misreported as an automatic rearrange/compaction animation.

## F. Events, progress, documents and navigation

**52. Event navigation separates active, new and completed states** · [07:05–07:28](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=425s)

The event rail combines thumbnail rows, foreground plaques, directional marks and edge brackets. A small attention diamond is separate from a completion check. The active theme can change from yellow/white to red/white for another event. Long row labels truncate while the main title has more room; the selected row need not become taller.

**53. Multiple selection axes retain their own anchors** · [07:16–07:20](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=436s)

Horizontal enemy tabs and a vertical difficulty list remain independent. Changing either updates the relevant mechanics, recommended level and record details while retaining the shell. Difficulty hover produces a red illuminated streak; selection uses additional markers. The arrangement makes both the current subject and its chosen difficulty visible at once.

**54. Task completion has more than one visual treatment** · [07:26–07:37](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=446s)

Event rows combine requirement, fraction, progress and reward tiles; completed rewards acquire circular checks and reduced emphasis. Pass rows instead add a large subdued COMPLETED watermark. Categories and week tabs remain outside the scrolling task body. Attention markers on an unselected week remain distinct from the current selection.

**55. Progress advancement and reward collection are separate events** · [07:33–07:42](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=453s)

Claim All advances the pass bar through **55 → 56**, with a brief localized yellow emphasis around the new numeral. Returning to Rewards exposes newly claimable items; collecting them produces a separate receipt. The interface distinguishes earned progress, an available consequence and the final collected result.

**56. Unavailable radial choices explain their restrictions** · [07:55–07:58](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=475s)

The tool wheel highlights a ring sector and updates a central label. Unavailable choices show a prohibition symbol and “Cannot Switch”; an available camera choice shows “Release to confirm.” A cancel hint stays separate. The environmental restriction message can coexist above the wheel without being confused with the current selection.

**57. The main menu is spatially assembled, then locally browsable** · [08:00–08:01; 09:05–09:07](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=480s)

Small tilted elliptical reticles enlarge and reorient into a circular shell; navigation tiles, counters and the central presentation then resolve. Later, scrolling to additional destinations moves only the right tile rail. The central scene and other controls stay anchored. Initial scene assembly and subsequent list browsing therefore use different motions.

**58. New-information emphasis settles into a durable marker** · [08:17–08:33](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=497s)

Wide yellow UPDATE bars retract toward compact right-side “Updated Comment” indicators. Opening a comment fills the existing right column and changes its marker to a reviewed gray state. The document tiles can retain separate NEW flags. The transient attention animation, persistent unread state and reviewed state are three different stages.

**59. Submission changes the workflow, not only its message** · [08:18–08:25; 08:37–08:44](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=498s)

Submit leads to “Analyzing intel,” a progressing line and small data marks, then a reader, a reward receipt and an Archived investigation. View Report replaces Submit; overview counts change from 10/10 to 9/11 and then 8/12. The footage does not reveal whether the processing line represents measured work, presentation timing or both.

**60. Long-form reading has its own measure and boundary** · [08:21–08:25; 08:32; 08:39–08:42](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=501s)

Reports use a relatively narrow central text column, fine vertical rails, a title band and a long slim scrollbar over a textured gradient backdrop. Lower content fades at the scroll boundary. Close and Back change according to the current layer: the investigation's comment subview uses Back where its ordinary state uses X.

**61. A long list retains search, sorting and actions around its body** · [08:55–09:01](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=535s)

Friends keeps its search/header, capacity and footer controls while only the row stack scrolls. Cards separate identity/status, banner imagery, character summaries and icon actions. Initial loading retains the structural frame and a small indicator. Online/offline state has its own capsule and marker rather than replacing the row's main visual identity.

**62. A reward timeline separates current level from the level being inspected** · [09:06–09:11](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=546s)

Authority rewards form a diagonal chain tied to a vertical ruler. Scrolling moves the chain and ruler together around a fixed focus. Actual level 60 remains separately visible while earlier levels such as 48 are inspected. Claimed checks belong to individual rewards. The central distinction is current state versus historical browsing, beyond the perspective styling.

**63. Compact help has a stable reading frame** · [09:13–09:17](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=553s)

Exploration Level uses a dark gradient title area, pale scrollable text body and fixed footer action, with the custom X. The outer menu remains dimly recognizable. This is another purpose-specific modal anatomy: a reading surface with a controlled body, distinct from a transaction preview or item-acquisition result.

**64. Currency exchange shows input, output and ownership separately** · [09:20–09:24](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=560s)

Two large numeric blocks are connected by double chevrons, each with its owned balance. Endpoint controls demonstrate **1 → 697 → 1**, followed by smaller changes; the output and spend sentence update together. Owned balances remain unchanged because no exchange is committed. This is another concrete use of the four-button quantity family.

**65. A curated achievement summary differs from a full collection** · [09:26–09:29](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=566s)

Path of Glory displays an interlocking cluster of hexagonal medals, a total, category counts and a separate Medal Album destination. Color/material and small internal marks distinguish medal types. The recording shows the summary composition; it does not establish every medal's hover, selection or editing interaction.

**66. Record notices use a separate left-side notification channel** · [09:35–09:42](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=575s)

A dark plate reveals horizontally from a fixed left anchor, then resolves its square thumbnail, title, gray subtitle, top hatch and micro marks. On exit, the content fades before the plate retracts. Two records use the same slot sequentially with a brief gap. The Acquired feed below coexists and expires independently; there is no demonstrated growing record-card stack.

**67. Map navigation changes representation and preserves the selected place** · [09:46–09:53](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=586s)

Interior schematic, regional silhouettes and detailed city map are different levels with corresponding labels. Region hover follows the irregular boundary. Selecting a teleport point opens a right detail pane while shifting the map left so the point remains visible. Entering another map level has a stronger transition than selecting a point within it.

**68. Persistent context and local action hints use different anchors** · [10:09–10:33](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=609s)

The mission/minimap stay attached to the screen while movement changes the world. Location captions are temporary; nearby objects receive local brackets and interaction prompts. The furnishing prompt follows its object without moving the persistent mission information. This separates ongoing task context, current location and the immediate actionable object.

## G. Furnishing, database, shop and filtering

**69. Furnishing information uses a local technical-glass surface** · [10:33–10:36](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=633s)

The world stays clear outside the panel and blurs within it. A pale header transitions into a dark readable body, with asymmetric text and schematic zones, construction lines, hatching and a large ratio. Move/Stash remain operational controls. Its icon/divider/title header also differs from Purchase's icon/slashes/title; these are distinct modal families.

**70. Database navigation preserves a visible return path** · [10:36–10:59](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=636s)

A folder/category/object breadcrumb identifies the current depth. Search changes the top-right close action into a back arrow. Returning from search restores the prior database object, then closing returns to the furnishing information. The changing back/close semantics correspond to different layers of navigation.

**71. Search supports heterogeneous records in one stable frame** · [10:47–10:58](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=647s)

The query produces grouped Gear, Weapon, Facility, Item and Tutorial results. Items use thumbnails; tutorials can use text rows. The left result region scrolls independently while the right detail keeps its position and lower action. Different record types change content without forcing every result into an identical card presentation.

**72. Hover information does not replace committed detail** · [10:55–10:58](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=655s)

Selected armor retains detached white/yellow selection marks while another item receives a transient hover treatment. After a brief dwell, a compact dark tooltip appears with a colored upper rule, white title and muted type, without a speech-bubble tail. The selected detail remains unchanged. The exact delay and cursor-following rule are not established.

**73. Deliberate conversation switches into a reading mode** · [11:05–11:16](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=665s)

NPC conversation suppresses much of the ordinary gameplay HUD and uses a centered speaker/subtitle area near the bottom, with compact dialogue controls elsewhere. This is different from the small right-side combat dialogue that coexists with ongoing activity. Both display speech, but their attention demands and surrounding state are different.

**74. Shop cards and their surrounding surface form a different composition** · [11:17–11:33](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=677s)

Pale item cards stand over a dark world backdrop beneath a yellow/white angular header with contours and fine colored marks. Stock, NEW, name, price and classification stripe have separate locations; currency occupies its own capsule. The design leaves substantial empty space rather than filling every area with panels.

**75. Purchase separates item presentation from transaction controls** · [11:18–11:24](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=678s)

The header uses cart icon, “// Purchase” and the separated-stroke X. A broad specimen ring and registration marks frame the left item; description, stock, ownership and price occupy the right. A dark quantity/cost strip and a separately hatched footer establish two further levels. The modal has internal hierarchy beyond one outer border.

**76. Shop quantity combines a slider with exact stepping** · [11:20–11:24](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=680s)

The quantity, circular minus/plus, pill slider, range labels and total price update together. Dragging demonstrates **1 → 4 → 5 → 3 → 2 → 1**; the held-button example repeats individual units toward the bounds. This differs from the coarse gear stepping. The numeral changes directly; the slider provides the continuous positional feedback.

**77. Quantity controls simplify when the amount is fixed** · [11:25–11:27](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=685s)

For Stock 1, the quantity/cost strip remains but the slider and minus/plus are absent. The interface removes an unnecessary choice while retaining the transaction summary. There is also an incidental flaw in the multi-stock example: “Purchase QTY” wraps at some values. That is an observed quirk, not a design virtue to copy.

**78. Modal entry and exit separate the plane from its contents** · [11:17–11:24; 11:47–12:03](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=677s)

Purchase and Filter reveal a mostly blank plane from a fixed right edge toward the left, then resolve content. Exit clears content first and retracts the plane toward the right more quickly. Text does not visibly squash with the growing surface. The same construction can support different modal shapes and contents.

**79. Sort controls encode hover, selection and direction separately** · [11:29–11:33](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=689s)

The bottom-left control combines criterion, triangle, divider, ASC/DESC and a compact sort glyph. Its menu opens upward: normal rows are pale gray, hover is brighter, and selection is dark with a check and slim edge marker. Changing order replaces the grid content while the control and surrounding header remain anchored.

**80. Filter options use redundant selection cues** · [11:47–12:03](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=707s)

The Filter modal has a centered plain uppercase title, dark body, group bars and a faint funnel watermark. Options combine rectangular frames with round markers. Unselected is dark/hollow, hover becomes gray/hollow, and selected becomes pale with dark text and a checked circle. Multiple choices can be distinguished without relying only on accent color.

**81. Filtering keeps the action frame stable while content scrolls** · [11:48–12:03](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=708s)

Counts update live, including 84, 0 and later 14 → 31 → 39. Reset clears selected states. Only the option body scrolls; the title, count, Reset and Save remain anchored, with a narrow custom thumb and bounded clipping. The observed counts establish live feedback, not the precise Boolean query rules.

**82. Changing task tabs choreographs individual regions** · [12:04–12:06](https://www.youtube.com/watch?v=VrDJQ5SauQs&t=724s)

The top navigation stays fixed, the selected tab becomes pale, the object reticle moves left, artwork changes independently, the left list resolves in a cascade and right-side controls arrive separately. Background diagonal planes contribute direction. This preserves familiar anchors while reorganizing the working area instead of applying one entrance transform to the whole screen.

## Reference comparison and evidence limits

### Quantity families at a glance

| Family | Context | Demonstrated behavior | Important distinction |
| --- | --- | --- | --- |
| Connected circular minus/value/plus | Gear assembly, 00:59–01:06 | Single steps; held sequence 1 → 2 → 10 → 20 and 20 → 19 → 10 → 1 | Coarse repeat in this context; minimum 1. |
| Compact connected stepper | Consumption recipes, 01:42–01:51 | Per-row quantity begins at 0; ingredient accounting updates | A variant of the same family embedded in a recipe. |
| Four controls, including endpoints | Crate, 06:07–06:11 | 1 ↔ 2; minimum/maximum jumps 1 ↔ 100 | Maximum 100 despite 226 owned; hold rule not demonstrated here. |
| Four controls plus conversion preview | Currency exchange, 09:20–09:24 | 1 ↔ 697 endpoint jumps; smaller quantities update output/spend | Same broad input family, different transaction context. |
| Slider plus circular minus/plus | Shop, 11:20–11:24 | Slider 1 → 4 → 5 → 3 → 2 → 1; unit-repeat toward bounds | Bound to stock 5 in this example; quantity controls omitted for stock 1. |

### Evidence limits

The recording provides strong evidence for the visible geometry, materials, phase order and demonstrated states. It does not reveal exact font files, original color/opacity tokens, blur radius, easing equations, underlying masks, internal event code, every hold-repeat range, or which motion is implemented in a shader rather than an animation clip.

It also does not demonstrate notification floods, arbitrarily long messages, mobile layout, keyboard-only navigation or reduced-motion settings. Those remain explicit adaptation requirements, not properties to attribute to the game without evidence. Hover/selection outlines in the recording must not be mislabeled as verified keyboard-focus behavior.

Finally, source fidelity and suitability for the ERP remain separate judgments. The game's edge-straddling confirmation buttons, tiny decorative text and other presentation choices do not override the ERP's previously agreed containment, focus-space, accessibility and layout-stability requirements. This document records what the source does; it does not authorize copying every behavior into a business application.
