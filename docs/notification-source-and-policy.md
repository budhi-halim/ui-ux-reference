# Notification integration and source basis

## API

```js
import { createNotificationCenter, NOTIFICATION_POLICY } from './notifications-core.js';
const center = createNotificationCenter({ storageKey: 'sweet-times.endfield.signals.v1' });
const unbind = center.bindDocumentLifecycle(document);
const unsubscribe = center.subscribe(render);

center.emit({ kind: 'validation', title: 'Check quantity', message: 'Quantity must be at least 1.' });
center.emit({ kind: 'approvalRequested', entityId: 'PO-2026-041',
  title: 'Purchase order approval', message: 'PO-2026-041 is ready for review.',
  action: { label: 'Review order', target: '/purchasing' } });
```

`emit` returns `{id,retainedId,channel,queued?,duplicate?}`. The visual ID and retained-record ID are separate. Feed/result IDs identify their parent event in this receipt; use snapshot child/page IDs to dismiss rendered children. `action.target` is inert data; the app router must validate and interpret it. No HTML is rendered by the core.

`subscribe` receives `{toasts,notice,system,banners,feed,result,tray,stats}` immediately and on state transitions. It does not publish timer ticks. Build each ordinary toast DOM node with the stable identity **`id + ':' + generation`**, or replay its animations only when generation changes. Never re-create every visible toast on each unrelated tray update. `.phase` changes to `exiting` before removal. `feed` entries have `.item`; `result` has `.items`, `.page`, `.pages` (at most six items/page).

Tag every simulator event with an `entityId` beginning `test:`. `clearScope('test:')` removes only those active, queued, and retained events, cancels their timers, and promotes unaffected queued work. It returns `{visual,queued,retained}` counts. Real business records, read/resolved states, and elapsed active timers remain intact. Empty prefixes are rejected as a no-op. `stats.delivered` counts individual presentations (including duplicate replays/feed rows/result pages); `stats.emitted` counts input events.

Optional clock injection: `{clock:{now,setTimeout,clearTimeout},now}`. `clock.now` is monotonic timer time; top-level `now` is event wall-clock time. Test suite uses fully deterministic time, not real waits.

## Routing and retention

| Kind | Presentation | Tray | Reason |
| --- | --- | --- | --- |
| `validation` | Common toast + app's inline field error | Never | Immediate correction belongs beside the field. |
| `saved`, `copied`, `filter`, `undo`, `info` | Common toast | Never | Immediate local acknowledgement adds no durable task. |
| `syncStarted` | System strip, 3s | Never | Progress acknowledgement. |
| `syncRestored` | System strip, 3s | No new record | Resolves the corresponding retained sync issue. |
| `approvalRequested` | Compact HUD notice, 4s | Needs action | A later review must remain available. |
| `orderReceived` | Compact HUD notice, 4s | Informational | A newly arrived business record should be revisitable. |
| `exportComplete` | Compact HUD notice, 4s | Informational | A background result should remain reachable. |
| `stockReceived` | Acquisition feed, 100ms stagger | One receipt record | Per-item visual feedback does not create per-item tray clutter. |
| `lowStock` | Persistent operational banner | Needs action | An unresolved stock issue outlives a toast. |
| `productionBlocked` | Persistent operational banner | Needs action | A blocked process needs an owner and action. |
| `syncFailed` | Persistent operational banner | Needs action | Unsaved/unsynced work must remain visible. |
| `batchComplete` | Result sheet, manual dismissal | One batch record | Deliberate review of an operational result. |

Unknown kinds safely use `info`, which never retains. Caller-provided `retain` or `needsAction` booleans cannot override policy. This prevents an ordinary input error from accidentally entering history. Additional kinds belong in the explicit registry, not severity-based blanket retention.

`markRead(id)` and `markAllRead()` affect unread state only. `resolve(id)` completes an actionable issue. `dismiss(visualId)` only hides a presentation; it does not mark read, resolve, or erase its history. `archive(id)` refuses unresolved actionable items. `clearRead()` preserves read-but-unresolved tasks. A resolved issue recurring later creates a new task; repeating an unresolved issue updates its existing tray record and occurrence count.

Use `eventId` for an exact business event (a receipt/export/job), `entityId` for an ongoing issue (one SKU, batch, or connection). Stable identities prevent rerunning the same simulator button from creating many copies. `emit(payload,{visual:false,read:true})` supports restoring accepted seed/demo records without replaying them.

Persistence is a local **demo history**, not an audit log or shared ERP database. At most 100 records are retained. The eviction policy removes older informational/resolved records before unresolved ones. If all 100 are unresolved, the oldest is evicted; `stats.historyEvicted` exposes that condition. The real ERP must use a durable server-side task/audit store. Local storage denial, corrupted content, or quota failures never block work; the center falls back to memory. Active popups are deliberately not restored after reload.

Transient pending queues cap at 60 by default (adjustable 5–200); oldest pending feedback is replaced on overflow and `stats.pendingDropped` increases. This bounded guard is an ERP addition, not an assertion about game source behavior. Actionable business records are retained independently of visual-queue admission. The work surface shows at most two persistent banners; remaining issues are still in the tray.

## Accessibility and lifecycle

- Use a separate offscreen `role="status" aria-live="polite" aria-atomic="true"` announcer for ordinary confirmations; validation should also have persistent inline text and focus the invalid field. Use `role="alert"` sparingly for a newly blocking issue. Do not put the entire tray or every re-render inside an assertive live region.
- Keep `aria-live` announcements independent of the short visual source timing. Never make a field's only error explanation disappear after 2.5s.
- Call `setItemPaused(id,'hover',true/false)` on pointer enter/leave and `setItemPaused(id,'focus',true/false)` on focus entering/leaving a transient actionable notice. Distinct reasons prevent pointer leave from resuming a still-focused message.
- `bindDocumentLifecycle` pauses remaining timers while hidden and during page suspension; no messages expire unseen in a background tab. The app may pause with `setPaused('modal',true)` while a blocking dialog covers its notification layer, then release only that reason. This is a deliberate browser/ERP adaptation.
- Result sheet: `role="dialog"`, accessible title, focus trap, Escape or explicit close as appropriate, and return focus to the invoking control. Core waits for dismissal. Do not replace a transactional form with a result modal before its write succeeds.
- Always respect `prefers-reduced-motion`; provided CSS removes the source label pulse as well as scale and slide. App preference may set `data-motion="reduced"` on a parent.
- Render user data with textContent or framework text nodes. Never interpolate notification strings through innerHTML.

## Directly read source

The implementation was derived from these decoded files, not inferred from clip names alone:

- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonToast/CommonToastCtrl.lua`: processed-text duplicate matching, five-visible configuration, visible/pending queues, cancel-and-recycle duplicate, immediate duration start, PlayOut callback before pending admission.
- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Widgets/Toast.lua`: reusable system/HUD timer, optional refresh on new show, hold-ready flag when HUD unavailable, lifecycle cancellation.
- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonHudToast/CommonHudToastCtrl.lua`: distinct mail, special, and battle-warning channels, mail action.
- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonNewToast/CommonNewToastCtrl.lua`: queued rich first-acquisition/PRTS/domain/music announcements; not the generic invalid-field route.
- `analysis_part1/lua/decoded/Data/LuaScripts/UI/Panels/CommonItemToast/CommonItemToastCtrl.lua`: independent acquisition feed, priority heap, real-time spacing, conditional item merging, separate cache mode.
- `analysis_part1/lua/decoded/Data/LuaScripts/Common/Core/BackgroundMessage.lua`: `SHOW_TOAST` and `SHOW_SYSTEM_TOAST` routing.
- `analysis_part1/audit/TIMING_RECONCILIATION.md` plus its referenced exact PC prefab/AnimationClip objects:2.5s includes entry; max5; entry scale250ms; delayed text pulse216.667→233.333→250→266.667ms; exit scale166.667ms; exit text1→0→1→0 at0/16.667/33.333/50ms.

`dist/demo/signals.css` reproduces the ordinary toast root/label timeline. The complete toast root scales in X, including its label and four tiny registration dots, as the native prefab does. Label visibility uses the delayed source pulse; it is not held unscaled above a separately expanding backing. The weighted scale handles map to CSS cubic Bézier. Browser frame scheduling can differ from Unity. The native wrapper's exact removal-callback timestamp is not known; browser queue release occurs at the end of the 166.667ms visible collapse.

Incoming-work notices use the compact pale CommonHudToast mail family and its four-second lifetime, with the source 250ms backing expansion and 150/183.333/216.667/250ms content pulse. Indefinitely visible operational banners remain an ERP task policy; they are not a universal CommonNewToast lifetime. The acquisition feed uses the source 333.333ms row entry, separate 666.667ms heading-rule growth, and 500ms empty-list wait before its 216.667ms heading exit. Its rows show an unboxed item, vertical rarity strip, and inline name × quantity. Feed priority uses ERP item priority rather than game rarity. The system strip uses the distinct complete three-second systemtoast_in clip, including its sequential X/Y expansion and collapse. The core has no sound requirement; use the app's existing muted/default audio preference.

Results follow the full-width EquipEnhanceResult success ribbon and native white emblem, with the original yellow changed to the Sweet Times peach. The heading reanchors from center to top between 1.050 and 1.066667 seconds; the item/value pulse landmarks follow the linked animation. Native result BtnClose covers the main surface. Explicit ERP destinations are an adaptation and use the game's normal action capsules and original suffix alpha masks. See `docs/signals-fidelity-2026-12-10.md` for exact source objects and remaining browser adaptations.

## Notification test-section scenarios

| Test | Expected observation |
| --- | --- |
| Invalid quantity | Inline error plus short center toast; tray unchanged. |
| Save / Copy | Source-style acknowledgement; tray unchanged. |
| Duplicate warning | Existing visible row replays and moves newest; no duplicate visible text. |
| Eight distinct messages | Five visible; remaining messages admitted in FIFO order after exit. |
| Purchase approval | Compact pale four-second HUD notice and one unread actionable tray row. |
| Low stock repeated | One issue row updates; no duplicate issue; persistent banner. |
| Mark all read | Unread count clears; the badge continues to include unresolved tasks. |
| Dismiss banner | Work surface clears; unresolved tray issue remains. |
| Resolve issue | Banner disappears, tray marks resolved; recurrence creates a new task. |
| Receive eight items | Five-item feed cap,100ms arrivals; one receipt in tray. |
| Finish batch | Full-width peach success ribbon, native emblem, and staged result with two item cards; one retained result. The core also supports six-item paging, verified by its deterministic tests. |
| Open confirmation | Headerless confirmation ribbon; Cancel closes it, Confirm emits temporary feedback without changing ERP records. |
| Offline → restored | Same connection issue becomes resolved; no extra recovery clutter. |
| Hover / focus actionable notice | Countdown pauses until both conditions end. |
| Background tab / return | Remaining display time resumes; history stays intact. |
| Reload | Tray survives; expired transient feedback is not replayed. |
| Reduced motion | No source text pulses or transforms; all actions remain available. |

## Verification

Run `node --test tests/notifications.test.mjs` from the repository root. Twenty-one tests cover timed queue release, duplicate restart/race, transient-vs-retained policy, coalescing, independent read/resolved state, recurrence, local persistence, failure fallback, combined pause reasons, connection recovery, feed cadence, result batching, bounds, subscriber isolation, teardown, and clearing simulator scope without changing real work. They also verify that resolving an issue cannot promote queued copies of itself and that matching event numbers cannot merge test entities into real records.
