/* Optional vanilla renderer for Checkbox Atlas #206.
   Load center-bloom.css once. Call this once per native checkbox.
   All labels and attribute values are escaped. IDs must be unique per page.
   The resulting component does not need this function after rendering. */
(function () {
  'use strict';

  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  function centerBloomMarkup(options = {}) {
    const {
      id,
      label,
      name,
      value = 'on',
      checked = false,
      disabled = false,
      required = false,
      describedBy,
      invalid = false
    } = options;

    if (typeof id !== 'string' || !id || /\s/.test(id)) {
      throw new TypeError('Center bloom requires a unique, non-empty id without whitespace.');
    }
    if (typeof label !== 'string' || !label.trim()) {
      throw new TypeError('Center bloom requires a meaningful visible text label.');
    }

    const attributes =
      (name == null || name === '' ? '' : ' name="' + escapeHTML(name) + '"') +
      ' value="' + escapeHTML(value) + '"' +
      (checked ? ' checked' : '') +
      (disabled ? ' disabled' : '') +
      (required ? ' required' : '') +
      (describedBy ? ' aria-describedby="' + escapeHTML(describedBy) + '"' : '') +
      (invalid ? ' aria-invalid="true"' : '');

    return `<label class="cb206" for="${escapeHTML(id)}">
  <input class="cb206__input" type="checkbox" id="${escapeHTML(id)}"${attributes}>
  <span class="cb206__focus" data-focus-target aria-hidden="true">
  <span class="cb206__visual">
    <svg class="cb206__svg cb206__animated" viewBox="0 0 24 24" focusable="false">
      <rect class="cb206__fill" x="7" y="7" width="10" height="10"/>
      <path class="cb206__border" d="M9 4H4V20H9"/>
      <path class="cb206__border" d="M15 4H20V20H15"/>
    </svg>
    <svg class="cb206__svg cb206__endpoint cb206__endpoint--off" viewBox="0 0 24 24" focusable="false">
      <path class="cb206__static-border" d="M9 4H4V20H9"/>
      <path class="cb206__static-border" d="M15 4H20V20H15"/>
    </svg>
    <svg class="cb206__svg cb206__endpoint cb206__endpoint--on" viewBox="0 0 24 24" focusable="false">
      <rect class="cb206__static-fill" x="7" y="7" width="10" height="10"/>
      <g transform="rotate(90 12 12)">
        <path class="cb206__static-border" d="M9 4H4V20H9"/>
        <path class="cb206__static-border" d="M15 4H20V20H15"/>
      </g>
    </svg>
  </span>
  </span>
  <span class="cb206__label">${escapeHTML(label)}</span>
</label>`;
  }

  window.centerBloomMarkup = centerBloomMarkup;
})();
