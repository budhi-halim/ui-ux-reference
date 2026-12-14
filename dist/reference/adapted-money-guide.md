# Exact number entry for the ERP adaptation

`adapted-money.js` implements ordinary business number entry. This behavior is an
explicit ERP/browser adaptation: Endfield's bounded item quantity widgets are
not a price entry specification. The game-owned controls remain in
`precision-controls.js`, and the Rp/$ selection uses the recovered CommonToggle
geometry through `source-toggle.js`.

## Storage and calculations

Store the returned `value` as a canonical decimal string, for example
`"12345678901234567890.123456"`. It is not a JavaScript floating-point number.
The module calculates with a BigInt coefficient and an integer scale. Entered
fractional digits, including trailing zeros, are retained. There is no default
whole-digit cap, no whole-rupiah restriction, and no two-decimal restriction on
USD entry.

`parseDecimal`, `addDecimal`, `subtractDecimal`, `multiplyDecimal`,
`compareDecimal`, `shiftDecimal`, and `divideDecimal` operate on those exact
values. Do not serialize a complete parsed result directly because its
coefficient is a BigInt; serialize its canonical `value`.

Division requires an explicit output `scale`. If a result would be inexact at
that scale, the default policy throws instead of selecting an accounting policy
silently. The caller can explicitly select `half-up`, `half-even`, `down`, `up`,
`floor`, or `ceil`. The reverse exchange example exposes this choice alongside
its output precision.

```js
import {
  attachMoneyInput, formatDecimal, multiplyDecimal, divideDecimal,
} from './adapted-money.js';

const entry = attachMoneyInput(priceInput, {
  value: '1234.5600',
  currency: 'IDR',
  locale: 'id-ID',
  onChange(result) {
    // A rejected paste remains invalid until corrected, even though the last
    // accepted amount stays visible. Do not save a stale earlier value.
    saveButton.disabled = !result.ok;
  },
  onInvalid(message) {
    showFieldMessage(message);
  },
});

const result = entry.validate();
if (result.ok) {
  const lineTotal = multiplyDecimal('12.5', result.value);
  // Save the strings to the application's decimal-capable data model.
  saveLine({ quantity: '12.5', unitPrice: result.value, total: lineTotal });
}

const usd = divideDecimal('1600000.125', '16000', { scale: 10 });
// '100.0000078125'; exact, no rounding policy needed for this particular result.

entry.setLocale('en-US');
entry.setCurrency('USD'); // Changes metadata; it never converts a monetary value.
entry.dispose();
```

Use a text input with `inputmode="decimal"`. A `type="number"` input cannot
represent the grouped visible text, and converting through its numeric value
would lose arbitrary precision.

## Editing behavior

- Grouping is applied during input, not only on blur. `1234` is shown as
  `1.234` in Indonesian formatting and `1,234` in English formatting.
- Typing either `.` or `,` inserts the decimal separator. For example, typing
  `1234.5600` or `1234,5600` produces the same canonical `1234.5600`.
- Selection, insertion in the middle, backward/forward deletion across grouping
  boundaries, undo/redo, copy/cut, and composition input operate on the underlying
  digits. Generated grouping characters are not stored in the canonical value.
- Locale changes preserve the amount and the semantic selection without moving
  focus away from the preferences control.
- `getDraft()` and `restoreDraft()` preserve unfinished decimal text, selection,
  a rejected-edit message, and whether required-value validation has been shown.
  A rejected paste into a blank field remains visibly and programmatically
  invalid across locale/currency changes. Clear returns it to an empty, pristine
  draft; validation still requires an amount before saving.
  Currency examples keep a separate draft and a
  separate committed amount for Rp and $; changing currency is not conversion.
- Empty input remains empty and invalid for a required amount; it is not
  silently changed into zero.
- `min`, `max`, and `maxFractionDigits` are optional application constraints.
  They report errors rather than truncate or round. They are not enabled merely
  because the currency is IDR or USD.

### Pasted external text

Clearly formatted text such as `Rp 1.234,56`, `$ 1,234.56`, and `1.234.567` is
accepted. A lone separator followed by three digits, such as `1,234`, is
ambiguous when imported from an unknown locale. Paste mode rejects that case
with an explanatory field message and retains the preceding entry. An ungrouped
integer or an amount with both separator types makes the intended value clear.

This ambiguity rule does not apply to typed keys: both punctuation keys always
mean a decimal. It also does not apply to parsing a known local display with
`parseMoneyText(text, {locale, mode: 'display'})`. Copying between these controls
includes a canonical clipboard representation to preserve exact intent.

## Adapted specimens

`adapted-numeric-specimens.js` owns the numeric families and returns `true` when it handles
the requested family. Its mounting context supplies the existing shared card,
form, action, temporary feedback, and source-control factories.

| Family | Behavior |
| --- | --- |
| Price & currency entry | Immediate grouping; visible local Rp/$ pair; separate unfinished and saved amounts; arbitrary precision |
| Decimal quantity & unit | Exact kg/g conversion; positive decimal measurement; separate unbounded positive whole-pack source stepper |
| Discount & percentage | Exact typed decimal entry from 0 to 100, with no slider; exact payable amount |
| Stock allocation slider | Recovered ShopDetail geometry for bounded whole-pack allocation against actual available stock |
| Currency conversion | Entered exchange rate; both directions; exact multiplication; explicit precision and rounding for division |
| Editable purchase lines | Fractional quantities; exact price, line and document totals; incomplete/invalid feedback; separate prices per currency |
| Bill of materials | Exact multiplier, requirements, and stock comparison |

Discount is a direct-entry task. The earlier percentage-slider example was removed
at the user's request. The recovered slider is demonstrated separately for bounded
whole-pack stock allocation, where the available quantity gives it a meaningful
range. Monetary values and financial totals remain exact decimal strings.

The shared `formatMoney` helper in the older ERP fixture represents predefined
integer minor-unit records. It is a legacy formatting boundary, not the input
or arithmetic model for these new specimens. `parseMoneyText` exposes a legacy
`minor` property only when that conversion is exact; fractional rupiah and USD
fractions beyond cents intentionally do not acquire a rounded `minor` value.

## Verification and limits

`node --test tests/adapted-money.test.mjs` passes fifteen behavioral tests. These
cover exact arithmetic and division policies, live typed formatting, large
amounts, caret/selection operations, undo/redo, clipboard behavior, locale and
currency draft preservation, composition/native-input fallback, one input event
per edit, explicit constraints, and cleanup. The numeric specimen module passes
Node syntax and import checks.

These are controller and arithmetic tests, not a claim of rendered pixel
equality or a substitute for a real browser/phone check. Current integrated browser checks are recorded in
`evidence/revision-verification.json`. The integration retains the existing business fixture and source component
owners; it does not migrate the older full ERP store to decimal-string storage.

The layout CSS is explicitly a browser adaptation for business fields and a
line-item table. Its spacing uses the existing adapted form tokens. Source
CommonToggle, NumberSelector, and ShopDetail geometry is owned by their shared
source renderers and is not replaced by this module.
