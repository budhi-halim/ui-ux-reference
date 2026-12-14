# Dropdowns by surrounding controls

The project uses both approved dropdown families. Their placement decides the default; they are not interchangeable decorations.

| Surroundings | Default |
| --- | --- |
| Text, monetary, date, quantity or notes fields with sharp corners | Approved rectangular ERP selector and divider menu |
| A standalone selector | Endfield capsule and connected menu |
| A group of capsule controls or sliders | Endfield capsule and connected menu |

`dropdown-context.js` owns this decision. Mark the owning group or original select when its context is known:

```html
<div data-dropdown-context="form">
  <label>Amount <input name="amount" inputmode="decimal"></label>
  <label>Unit <select name="unit"><option>kg</option><option>g</option></select></label>
</div>

<label data-dropdown-context="standalone">
  Rows per page
  <select name="pageSize"><option>10</option><option>25</option></select>
</label>
```

`form` resolves to `approved`; `standalone` and `capsule` resolve to `native`. Without a marker, the resolver inspects the stable owning group for adjacent sharp fields. Enhancement wrappers and top-layer trigger placement do not change the decision: the original select remains the form, value and context owner.

The reference installs `installAdaptedSelects()` once for its document. It scans existing and subsequently added controls and returns refresh/close/dispose methods. Call `dispose()` when replacing the owning document. Load its existing styles, popup-boundary and reserved-scrollbar dependencies rather than copying a detached menu fragment.

## Preview comparison and persistence

`dropdown: "context"` is the default. The nearby **Dropdown style** control exposes **By context**, **Endfield**, and **ERP** for comparisons in applicable adapted specimens. A comparison override changes the appearance without replacing the original select, changing its selected value, or changing form submission. Native reference specimens keep their source family.

The version4 preference loader migrates previous preferences to the contextual default while preserving unrelated settings. Malformed newer storage falls back to a valid older entry. Explicit settings in a shared comparison URL are applied after that migration.

## Shared geometry and containment

Native capsules and their popup use [sort-menu-geometry.js](sort-menu-geometry.js). The source Up and Down layouts are different owners, not detached boxes with a guessed gap. Read [sort-attachment-guide.md](sort-attachment-guide.md) before changing their connection. The active padded background reaches behind the live capsule; the disabled source List Image is not painted.

The rectangular ERP menu keeps its previously approved divider, inset arrow, search and scrollbar behavior. Both styles retain keyboard selection, Escape/outside dismissal, focus return, dynamic viewport containment and the reserved rail. A forced direction remains a preview request; a very short owner may require a contained sheet so all options stay reachable.

Tests in `tests/dropdown-context.test.mjs` cover contextual decisions, explicit overrides, enhancement/portal stability and preference migration. Placement tests cover the geometry separately. Rendered checks remain necessary for typography, edge attachment and responsive containment.


## Searchable and non-searchable variants

Search policy is independent of the rectangular/capsule appearance. Both business dropdown styles support:

| Mode | Search field |
| --- | --- |
| `always` | Present regardless of option count |
| `never` | Omitted; keyboard and pointer list selection remain available |
| `auto` | Present when the total selectable option count is greater than or equal to the configured threshold |

The default threshold is **8**, an explicit configurable ERP choice, not an Endfield source value. Configure mode and threshold in code or markup, per component or at installation. They are not end-user preview controls. Legacy search-mode and threshold values in saved appearance settings or share URLs are ignored; new appearance links and exports omit them.

Automatic counts the original select's complete selectable set before applying a search query. Hidden or disabled options, options in hidden/disabled groups, and the multi-select empty/`all` sentinel rows do not contribute. An enabled single-select empty option can still be chosen and therefore counts. Filtering a 100-option list down to one matching row does not remove its search field.

### Reuse

Install the shared owner once. The returned controller accepts per-control options, while HTML attributes provide declarative configuration:

```js
import {installAdaptedSelects} from './adapted-selects.js';

const dropdowns=installAdaptedSelects({
  searchMode:'auto',
  searchThreshold:8
});

const supplier=document.querySelector('[name="supplier"]');
dropdowns.configure(supplier,{searchMode:'auto',searchThreshold:12});
dropdowns.configure(document.querySelector('[name="unit"]'),{searchMode:'never'});

// Read the effective mode, threshold, full count and searchable result.
console.log(dropdowns.searchPolicy(supplier));

// Clear an API override to inherit the HTML/installation policy again.
dropdowns.configure(supplier,{searchMode:null,searchThreshold:null});

// Release popups, observers, listeners, frames and enhanced wrappers.
dropdowns.dispose();
```

```html
<select name="unit" data-search-mode="never">
  <option>kg</option><option>g</option><option>packs</option>
</select>

<select name="supplier" data-search-mode="auto" data-search-threshold="12">
  <!-- Business options -->
</select>

<select name="catalog" data-search-mode="always">
  <!-- Business options -->
</select>
```

Precedence is per-control `configure()` options, then the select's data attributes, then installation defaults. Changing data attributes or the option collection refreshes the policy. Do not use the older `data-searchable="false"` enhancement opt-out to request a styled non-searchable dropdown; use `data-search-mode="never"`.

### Interaction and lifecycle

Opening normally focuses the list, so a phone does not summon its keyboard merely to choose an option. Typing when search is available focuses and filters the search field. Without search, typed initial letters cycle matching enabled options; arrows, Home/End, Enter/Space, Escape and Tab remain available.

Changing search policy does not change selected values or form ownership. If a newly hidden search field held focus, focus moves to the option list and its query clears so hidden filtering cannot persist. Enabling search does not steal focus. Programmatic changes use the same behavior. Clearing a query preserves selection; clearing selections and resetting the form preserve the configured policy. A form reset clears an open query and reflects the restored select value.

Native game SortNode specimens remain their separate non-searchable owner. Business menus use the code-owned search policy above. A single-section fitting menu hides the scrollbar and reserves no gutter; its rows and highlights use the full content width within the authored insets. The outer popup width remains based on the full option set, so filtering does not resize it. A menu with separate selected/options sections shows flush idle lines in each visible fitting section and keeps its reserved rails. Moving thumbs retain the approved vertical padding in both layouts. See `scrollbar-ends-guide.md`.

`dropdown-search-policy.js` owns total-count, threshold, override and keyboard-initial logic. `tests/dropdown-search-policy.test.mjs` covers threshold boundaries, filtered-result stability, disabled/hidden groups, fixed/local overrides, focus recovery, first-letter navigation and isolation from legacy appearance settings. Browser verification remains necessary for actual focus, popup attachment and visual behavior.

On the established mobile shell breakpoint, the comparison toolbar scrolls with the document instead of remaining over the specimen. The compact container layout gives its selectors a full readable row, using the same approved ERP field styling before and after enhancement.
