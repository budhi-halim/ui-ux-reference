# Interaction stability and source-based control refinement

## Scope and baseline

This revision updates the revised ERP demo only. The 68-file accepted snapshot in `dist/approved` remains unchanged, with the comparison edition's documented HTML marker normalization. The Center Bloom checkbox, modal outside-click behavior, noninteractive S/T mark, and shared two-mode theme remain in place.

## Dropdown scroll cause and correction

The reported Contains product jump was reproduced with real pointer input at a 1090 × 749 CSS viewport. With the document at scrollY 539.2, opening the native customizable picker moved the document to 151.2: an unintended 388-pixel jump. This occurred when native option focus was brought into view in an above-field popup while the document retained a 128-pixel sticky-header scroll inset. The top-layer picker was incorrectly participating in that document inset. The shared focus visibility helper was not initiating the jump.

The correction gives an open top-layer select its own scroll geometry: the document's block-start scroll padding is zero only while a select is open, and the picker retains its own padding and bounded scroll area. Closing restores the ordinary header inset. No scroll lock, snap-back timer, canceled native focus, or duplicate select widget is used. Picker placement now prefers below the field, falls back above when necessary, and sizes against available viewport space.

The direct A/B test retained the same above-field placement and changed only the open-picker document inset. The document then remained at 539.2 throughout opening and Escape dismissal. Pointer testing matters here: a browser automation locator can itself scroll a field into view before the pointer event, which is distinct from the reported application behavior.

Dropdown rails and thumbs are styled explicitly on `::picker(select)`, including the supported chained WebKit scrollbar pseudo-elements. Styling ordinary element scrollbars alone does not reach this top-layer pseudo-element. Standard scrollbar color/width remains the fallback. Native select semantics and forced-colors behavior are preserved. Browsers without customizable-select support retain their native picker.

## Persistent workspace hierarchy

Production now has one persistent family selector above its changing contextual title: Batch register, Planning, and Recipes & BOM. Inventory uses the same structure for Materials and Stock movements. The selector is outside the animated route view, so title length and content height no longer reposition or recreate the selection indicator.

Sibling changes preserve the selector's viewport anchor and focus. They no longer use the main-module scroll-to-top rule. The indicator retargets its existing interpolated position, including rapid changes. A live status message announces the destination. Normal module navigation and explicit record drill-through still reveal the appropriate destination context. Browser history records and restores scroll/focus per entry; reload restores the current entry after deferred view setup.

This adapts the source's separation between stable selection controls and changing operator content. It does not copy the portrait selector or circular 2D/3D switch into text-based ERP navigation.

## Directional controls and distinct hover families

Planning week navigation and pagination in Sales, Purchasing, Finance, and Reports now use paired circular chevrons inside a compact hatched track. The controls have 44-pixel targets, restrained bevel rings, stronger SVG chevrons, and a 200-millisecond peach hover/focus fill. Native nodes, event handlers, accessible labels, and disabled states are retained. Date information and the Current week action remain separate from the arrow track.

Secondary Open inventory, View inventory, and View reports links use a separate More Intel-inspired treatment: dark contour surface, reserved leading marker lane, bar-to-triangle morph, short marker translation, and restrained background/corner changes. Primary submit/confirm actions remain a different control family. No proprietary source artwork was added for these controls.

Reduced motion retains selected, hover, focus, and marker-shape distinctions while removing spatial travel from the new marker and segmented indicator.

## Shape-correct focus and stable selection tools

The suite form controls had a two-pixel border radius, so their native outline also rounded. Their actual radius is now zero; the outline follows the control itself. Rounded, pill, and circular controls retain their own geometry. The shared detached outline remains two pixels thick with a three-pixel offset and six-pixel reserved clearance; focus does not alter control dimensions.

Two older workspace strips used fixed heights that left insufficient room for their detached rings. Their sizing now derives from control height and the shared focus-clearance token rather than a hard-coded row height.

Sales bulk actions occupy a permanent row. Zero selected displays the count with disabled actions; selecting rows changes the count, availability, and surface emphasis without inserting or removing layout. Selection synchronization updates the existing row controls instead of rerendering the table. Clear returns focus before its own action becomes disabled.

## Source evidence

- Official homepage: https://endfield.gryphline.com/en-us
- Official News: https://endfield.gryphline.com/en-us/news
- Source assets inspected from the official homepage: `fd32f07c82d83f76.css` (paired pagination), `a8a281f6cf474553.css` (shared button/More Intel treatment), `59e12d49a3713979.css` (operator selector), and `150-609a78ca4d250c68.js` (interaction structure).
- User-supplied captures of operator selection, arrow variants, More Intel, the ERP due-date controls, and the mismatched focus radius.

The official homepage's 3D layer failed in the cloud browser with a WebGL context error; the separate News page was accessible. Source timings and structure were checked in the actual styles/scripts alongside the supplied captures. This is not a claim of successful live playback of every homepage transition.

## Verification record

- Direct pointer dropdown test: 388-pixel unintended movement eliminated, including closing with Escape.
- Above/below picker placement, End/Enter keyboard selection, filter result updates, reopening the selected option, and Escape dismissal checked.
- Extremely short 340 × 234 dark-mode form viewport: product picker remained usable; document scroll did not change; modal body handled internal focus visibility.
- Production Batch → Planning → Recipes and browser Back: scrollY 41.6 and selector top 161.4 remained unchanged at 1090 × 749.
- Inventory Materials → Stock movements: selector remained at top 206 with focus on the destination link.
- Sales selection 0 → 1 → 2 → Clear: table top 494.015625, bulk row height 69, and document scrollY 468 remained unchanged.
- Sales pagination and Planning next/previous week actions updated correctly; disabled states retained.
- Normal-motion More Intel hover: 200ms treatment, marker travel, and constant button width checked. Reduced-motion marker and selection-indicator travel checked as disabled.
- Light/dark appearances and narrow layouts checked down to 340 CSS pixels. No horizontal document overflow in the checked narrow layouts.
- Focused square number field in the short modal retained a two-pixel outline, three-pixel offset, and at least six pixels of clearance inside the visible scroll area.
- Route reload preserved the recorded document scroll position. Outside-modal dismissal and noninteractive S/T checked.
- Final application console inspection found no application errors or warnings; extension metadata noise was excluded.

These checks cover the reported paths and adjacent changed controls in the available Chromium browser. They are not a claim of exhaustive cross-browser or assistive-technology validation.
