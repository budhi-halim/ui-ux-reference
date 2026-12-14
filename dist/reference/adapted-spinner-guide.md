# General ERP loading indicator

`adapted-spinner.js` supplies a small general spinner for ERP busy states. It intentionally contains no originium or other Arknights-specific symbol. The native Endfield loading reference remains unchanged.

Load `adapted-spinner.css` and use:

```js
import {mountAdaptedSpinner} from './adapted-spinner.js';
const spinner = mountAdaptedSpinner(host, {
  preferences: () => preview.snapshot(),
});
spinner.setPaused(true);
spinner.setVisible(false);
spinner.dispose();
```

The owner is 54 × 54 native units, matching the source loading widget. It uses the reference's existing half-scale convention, with its established compact/touch scale overrides. The open circular arc is a new ERP design: smooth SVG, a flat-ended quarter-circle gap, and the current theme ink. It is not described as a traced or identical game icon.

The one-second linear rotation reuses the recovered older `Loadingicon` loop. That source owner is **inactive** in the supplied LoadingPanel; it is a timing reference for this explicitly new general indicator. The active native `LoadingWidget/LoadingiconV2` is instead the recovered 90-frame sequence at 24 fps (3.75 seconds), which stays in the native reference. This distinction prevents the older timing from being misreported as the active game's loading animation.

Reduced motion shows the static SVG at rotation zero. Pausing, hiding the host, scrolling it offscreen or hiding the document stops animation without inventing completion percentages. Ordinary HTML busy/status copy belongs beside the spinner; the graphic itself is decorative. A browser without WAAPI still displays the static icon. `dispose()` cancels animation, removes listeners and disconnects observers.

`adaptedSpinnerMarkup()` is also available for composition inside another controlled loading example. `ADAPTED_SPINNER` exports the explicit owner size and duration. The dedicated loading studio can reuse this indicator as one general option while keeping other creative designs separately named.

The lifecycle is verified by `tests/adapted-spinner.test.mjs`. Original loading proof, native sprite timing and owner identifiers remain in `source-loading-evidence.json` and `source-loading-guide.md`.
