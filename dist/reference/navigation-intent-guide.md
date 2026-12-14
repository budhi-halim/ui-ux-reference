# Desktop navigation intent

The outer ERP navigation keeps the previously approved Endfield website motion and the fixed workspace footprint. The rules below are browser adaptations requested for text selection and comfortable scrollbar targeting; they are not claimed as game-client constants.

## Entry and dismissal

| Interaction | Result |
| --- | --- |
| Fresh pointer entry with no button or key held | Expand immediately, with the existing animation. |
| Enter while any mouse button or keyboard key is held | Stay collapsed for that whole visit. Releasing inside does not expand it. Leave the trigger and re-enter to request expansion. |
| Select text in an embedded reference input and finish the drag over the trigger | Keep the selection and input focus; stay collapsed. Captured pointer coordinates are translated to the host before the release is processed. |
| Move just beyond the expanded panel | Retain the existing scrollbar-width release buffer. |
| Click outside the actual expanded panel, including within its buffer | Collapse. The buffer does not absorb the click or prevent its intended action. |
| Drag a scrollbar, then release within the buffer | Keep the panel open until the pointer leaves the buffer. A drag release is not treated as an outside click. |
| Type or press a key while focus is outside the panel | Collapse, without changing focus or canceling the key. |
| Tab into a navigation link or use the explicit toggle | Open as intentional keyboard/control access. The hover guard does not disable it. |
| Escape within the expanded navigation | Keep the existing collapse and focus-return behavior. |

The same interaction state observes the host document and its same-origin reference iframe. It records the origin of a press, so a drag that started in a search field cannot acquire scrollbar ownership merely by crossing the navigation. A blocked visit also stays blocked if native text-input capture postpones `pointerenter` until after release.

## Shared ownership and unchanged values

`demo/navigation-pointer-boundary.js` owns geometry, frame-coordinate conversion and the testable interaction state. `demo/terminal-navigation.js` binds that state to the DOM. No new hover delay, new hit area, animation, layout dimension or workspace reflow is introduced.

The release distance still comes from the measured scrollbar rail, with the existing 12 CSS-pixel fallback. The click/drag distinction uses the existing ERP modal-backdrop tolerance of 8 CSS pixels (`demo/modal-dismiss.js`), rather than introducing a second interaction threshold. Movement beyond that tolerance stays classified as a drag even if the pointer returns to its starting point.

The motion provenance remains the official-site source observations in `docs/source-fidelity-corrections-2026-11-23.md`: 300 ms geometry, 200 ms label opacity, fixed compact footprint, and keyboard/touch adaptations. This revision changes interaction intent only. Native game prefabs and the supplied game recording do not establish DOM text-selection, iframe or keyboard-hover rules; those rules are explicitly the ERP/browser adaptation above.

## Lifecycle

Events are observed in capture phase without preventing their defaults. Each iframe connection owns an abort controller, and a reload aborts its old listeners before connecting the new document. Pointer cancellation, HTML drag completion, page visibility loss and actual application blur clear held-input state. Moving focus between the host and its iframe does not clear an in-progress gesture. A normal button-free move recovers an OS scrollbar release that was not delivered to the DOM. Clearing input state never promotes a previously blocked hover visit.

## Verification scope

`tests/navigation-pointer-boundary.test.mjs` covers the geometry, a selected-text drag, delayed entry after capture, every mouse-button bit, held-key chords/repeats/modifiers, outside clicks within the buffer, scrollbar ownership, drag return-to-origin, cancellation, missed releases, iframe coordinate translation and native drag cleanup. Browser inspection is still required for the actual input selection, keyboard focus and native scrollbar paths on the deployment target; these behavioral tests do not certify every browser/OS event implementation.

Integrated Chromium checks confirmed selected text and focus preservation in both reference tabs, fresh-entry expansion, click/key dismissal inside the buffer, and an actual native scrollbar drag released inside the buffer. See [revision verification](evidence/revision-verification.json) for the observed geometry and scope.
