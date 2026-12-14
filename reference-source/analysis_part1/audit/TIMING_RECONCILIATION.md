# Runtime and authored timing reconciliation

10 December 2026 — Asia/Jakarta

This bounded cross-check joins the decoded Part 1 Lua to the actual Part 2 prefab references and animation curves. It covers the ordinary CommonToast cell and the shared NumberSelector. It does not claim a new live capture or execution of the native UI components.

## 1. Ordinary CommonToast: the 2.5-second timer includes its entrance

`UI/Panels/CommonToast/CommonToastCtrl.lua` establishes the sequence directly:

- Lines 92–100 obtain a cell, make it the last sibling, activate it, bind the resolved text, and put it in the showing queue.
- Lines 101–108 immediately start either the prefab's `SHOW_DURATION` timer or the explicit caller duration. A nil or zero duration selects the default. There is no entrance-completion callback or preceding animation wait.
- Lines 115–123 call `toast.animation:PlayOutAnimation(...)` when the timer expires. Only that callback deactivates/caches the cell, removes it from the showing queue, and admits pending messages.
- Lines 80–86 remove a matching showing message, cancel its old timer, clear its tween, and cache it before obtaining and activating a cell again. A duplicate therefore restarts the presentation/lifetime; it does not simply append another identical showing cell.

The PC prefab's configuration object `901468742418417467` sets `SHOW_DURATION = 2.5` and `MAX_TOAST_COUNT = 5`. The code's fallback maximum of 10 is not the active maximum for this prefab.

`UICtrl.lua` lines 303–310 forwards the timer directly to `TimerManager:StartTimer`. `Common/Core/TimerManager.lua` lines 103–107 computes the trigger as the current time plus the requested duration. Since CommonToast does not pass the `unscaled` flag, this is the manager's normal `Time.time` clock, not an independently established wall-clock guarantee during game-time scaling. The numerical chronology below assumes normal playback/time scale and ordinary frame scheduling.

**Consequence:** the correct default sequence is entrance and timer starting together, exit beginning approximately 2.5 seconds after activation. Adding 2.5 seconds after the entrance would lengthen the source behavior.

## 2. The actual animation binding and autoplay settings

Source: `checkpoint/lua_analysis/prefabs/commontoastpanel_pc.json`, serialized file `CAB-7e61556d398279e81926335dde559248`.

| Object | ID | Relevant evidence |
|---|---:|---|
| ToastCell GameObject | `-8123783307595626693` | Activated/deactivated by the Lua controller |
| ToastCell LuaReference | `6182885315184084795` | Binds `label` to `3754213155719399227` and `animation` to `834095102166288187` |
| ToastCell animation wrapper | `834095102166288187` | `autoPlay = 1`, `_onlyOnce = 0`; actual in/out references below |
| ToastCell built-in Animation | `3761892344812259131` | `m_PlayAutomatically = false`; contains both clips |
| ToastCell RectTransform | `7223140337983670075` | Center pivot `(0.5, 0.5)`; root scale is animated |
| Label text component | `3754213155719399227` | Actual target of the clip's `Label/m_fontColor.a` curve |
| Label RectTransform | `-565814208790411461` | Direct child of the animated cell; serialized local scale `(1, 1, 1)` |

The wrapper's entrance is path ID `1833277935045673820`, external file 4, `CAB-023030d4881aef40d014e511f28f2a86`. Its exit is path ID `-950950281433222969`, external file 5, `CAB-054a573469f9022d3892b32c40a0bc35`.

These are `commontoastnew_in.anim` and `commontoastnew_out.anim`. They are not the similarly named `common_toast_in.anim` and `common_toast_out.anim`. The clip names also do not establish the panel route: CommonToast uses the clips named “new.”

The intended activation/autoplay arrangement is supported by `SetActive(true)` in Lua and the enabled wrapper's `autoPlay = 1`; Lua does not call an explicit PlayIn method here. The built-in Animation component's false autoplay flag is not evidence that this entrance is disabled, because `toast.animation` resolves to the custom wrapper. The wrapper has no entrance-easing clip, no loop clip, and no persistent entrance-easing-finished callbacks. Both authored clips have no animation events. The native wrapper implementation was not included as readable source, so this evidence does not expose its exact internal OnEnable code or playback-speed handling.

## 3. Authored visual chronology

Sources: `checkpoint/unity_decode/animations/focus_curves.json`, records with object IDs above, and full dumps `13639_1833277935045673820.json` / `13324_-950950281433222969.json`.

### Entrance

The root scale-X curve goes from 0 to 1 over **250 ms**, with Y and Z remaining 1. The X curve uses weighted tangents: its first outgoing weight is approximately `0.530972`, its final incoming weight is `1.0`, and both endpoint slopes are zero. It is an authored nonlinear expansion, not a constant-speed scale.

The `Label` alpha keys are:

| Time after entrance start | Alpha |
|---:|---:|
| 216.667 ms | 0 |
| 233.333 ms | 1 |
| 250.000 ms | 0 |
| 266.667 ms | 1 |

This is a very brief on/off/on reveal after most of the expansion, rather than a single long opacity fade. The final key at 266.667 ms is the point after which the ordinary label stays fully visible.

The shared clip also has curves for `SpecialToastImage/SpecialToastText` and `Text`. The latter's last key is 283.333 ms; neither target exists under this ordinary ToastCell, which contains `Bg` and `Label`. Therefore **283.333 ms is the clip's latest authored key, not the ordinary label's final-reveal time**.

The scale curve is attached to the cell root, and the label is its direct child. Consequently the serialized setup does not prove a completely unscaled text layer throughout the whole entrance. Its delayed reveal hides most of the period of strong horizontal compression. The recording's lack of obvious stretched text is compatible with this staging; it should not be rewritten as a claim that the game animates only the backing's transform.

### Exit

The root scale-X goes from 1 to 0 over **166.667 ms**. Its first outgoing X weight is `1.0`, final incoming X weight approximately `0.333333`, and endpoint slopes are zero. The duration and weights differ from the entrance; reversing the entrance clip is not equivalent.

The `Label` alpha keys relative to exit start are:

| Time after exit start | Alpha |
|---:|---:|
| 0.000 ms | 1 |
| 16.667 ms | 0 |
| 33.333 ms | 1 |
| 50.000 ms | 0 |

Text finishes disappearing well before the root/backing finishes collapsing. Again, the source contains an authored short pulse, not merely one generic fade.

### Combined default timeline, at normal playback speed

| Time from activation | Event |
|---:|---|
| 0 | Cell activated; default expiry timer starts alongside entrance |
| 0–0.250 s | Root expands horizontally around its center pivot |
| 0.216667–0.266667 s | Label's brief reveal pulse |
| 0.266667–2.500 s | Label remains fully visible before exit begins |
| 2.500 s | Default timer requests PlayOutAnimation |
| 2.500–2.550 s | Label's brief exit pulse |
| 2.666667 s | Authored root-collapse curve reaches scale-X 0 |
| Out-animation callback | Cell is cached, removed from showing queue, and pending entries are admitted |

The final callback row deliberately has no exact timestamp. It is a proved control-flow dependency, but native wrapper behavior is unavailable. Both legacy clips also contain a generic `m_MuscleClip.m_StopTime = 1.0`; this should not be substituted for the explicit visible-curve timing, nor used alone to prove queue-release time.

### Relation to the recording's roughly 2.3-second readable duration

The uninterrupted fully visible interval before exit is approximately **2.233 s** (`2.5 − 0.266667`). Counting from the first full alpha key at 0.233333 s to final text disappearance at 2.550 s gives a **2.317 s visible envelope**, containing the very short entrance/exit pulses. From the settled label at 0.266667 s to final disappearance is **2.283 s**, also including the exit pulse. These are compatible with the recording's approximately **2.3 s readable interval**. They do not warrant describing a separate 2.3-second configuration value or adding 2.5 seconds after the entrance.

The approximate total to visual collapse is **2.667 s**, not a verified exact time to pooling or a claim of millisecond-precise frame delivery.

## 4. NumberSelector: 0.3-second long press and 0.5-second repeat are different settings

Source: `checkpoint/lua_analysis/prefabs/numberselector.json`.

- AddButton component `-7913142880411937076` and ReduceButton component `-4636166705725466932` serialize `_longPressTime ≈ 0.3` and `_ignoreClickOnLongPress = 1`.
- Their `onPressStart` and `onPressEnd` actions bind to `common_num_add_start/end` and `common_num_reduce_start/end`.
- The separate `onLongPress` events have no persistent callbacks or bound player action in this template.
- `longPressImg` is null, despite a serialized `_longPressImgShowDelay ≈ 0.15`; the latter does not prove a visible hold-progress indicator.

`UI/Widgets/NumberSelector.lua` adds its repeating behavior to **onPressStart**, not onLongPress:

- Lines 33–48 immediately apply `+1`, then start the coroutine and wait for the first selected refresh interval.
- Lines 66–81 do the same for `−1`.
- Lines 62–64 and 96–98 cancel the relevant coroutine on press end.
- Lines 49–56 and 82–90 check group enablement, calculate the next step, clamp to bounds and refresh.
- Lines 166–170 cancel the coroutine when the corresponding button becomes non-interactable at a bound.

`NumberSelector.lua` lines 111–115 selects `ceil(refreshCount / 3) + 1`, capped to the last gear. The count begins at 1, so the repeated portion starts at **gear 2**, not gear 1.

`Const/UIConst.lua` lines 536–565 provides the active gear table:

| Repeat count | Nominal time after press, if uninterrupted | Amount rule | Wait before each repeat |
|---:|---|---|---:|
| Initial press | 0 | Immediate `+1` / `−1` | None |
| 1–3 | 0.5, 1.0, 1.5 s | Next/previous multiple of 10 | 0.5 s |
| 4–6 | 2.0, 2.5, 3.0 s | Add/subtract 100, preserving current remainder | 0.5 s |
| 7–9 | 3.5, 4.0, 4.5 s | Add/subtract 500 | 0.5 s |
| 10–12 | 5.0, 5.5, 6.0 s | Add/subtract 1,000 | 0.5 s |
| 13 onward | 6.25, 6.50 s, and onward | Add/subtract 1,000 | 0.25 s |

This timing is derived from the coroutine's requested waits and is subject to scheduling and cancellation. The first gear-table row (`0.5 s`, amount 1) is not selected by this coroutine's starting index. The older standalone constants at UIConst lines 533–534 are also not the values read by `_GetPressBtnRefreshParam`; the method reads the gear table.

For the recording's bounded examples, this yields **1 → 2 immediately → 10 at about 0.5 s → 20 at about 1.0 s**, and **20 → 19 immediately → 10 at about 0.5 s → 1 at about 1.0 s** when the minimum is 1. Hitting the bound cancels further repeats.

**Consequence:** do not implement the repeated update every 0.3 seconds, and do not automatically add the serialized 0.3 seconds to the coroutine's first 0.5-second wait. They belong to different mechanisms. The runtime script supplies the repeated stepping cadence.

## Limits retained

The readable Lua establishes ordering, timer requests, repeat calculations and callback responsibilities. Prefabs establish reference identity and configured fields. Clips establish authored curve keys and weights. Native AnimationWrapper internals and a new live timing capture are outside this cross-check. Those limits do not prevent resolving the earlier ambiguity between a 0.3-second button long-press setting and the actual 0.5-second repeated stepping, or between the toast's lifetime timer and entrance duration.
