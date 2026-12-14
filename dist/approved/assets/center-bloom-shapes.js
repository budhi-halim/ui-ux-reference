/* Shape-only Center Bloom studies. Each result has exactly one native
   checkbox; its decorative frame/fill and reduced-motion endpoints use CSS.
   These alternatives express subjective style choices, not usability ranks.
   Load center-bloom-shapes.css once. Call with a caller-managed unique id. */
(function () {
  'use strict';

  const shapes = new Set(['rounded', 'squircle', 'circle', 'soft-square', 'cushion']);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  function centerBloomShapeMarkup(options = {}) {
    const {
      id,
      label,
      name,
      value = 'on',
      checked = false,
      disabled = false,
      required = false,
      describedBy,
      invalid = false,
      shape = 'rounded'
    } = options;

    if (typeof id !== 'string' || !id || /\s/.test(id)) {
      throw new TypeError('Center Bloom requires a unique, non-empty id without whitespace.');
    }
    if (typeof label !== 'string' || !label.trim()) {
      throw new TypeError('Center Bloom requires a meaningful visible text label.');
    }
    if (!shapes.has(shape)) {
      throw new RangeError('Unknown Center Bloom shape: ' + String(shape));
    }

    const attributes =
      (name == null || name === '' ? '' : ' name="' + escapeHTML(name) + '"') +
      ' value="' + escapeHTML(value) + '"' +
      (checked ? ' checked' : '') +
      (disabled ? ' disabled' : '') +
      (required ? ' required' : '') +
      (describedBy ? ' aria-describedby="' + escapeHTML(describedBy) + '"' : '') +
      (invalid ? ' aria-invalid="true"' : '');

    return `<label class="cbshape" data-shape="${escapeHTML(shape)}" for="${escapeHTML(id)}">
  <input class="cbshape__input" type="checkbox" id="${escapeHTML(id)}"${attributes}>
  <span class="cbshape__focus" data-focus-target aria-hidden="true">
  <span class="cbshape__visual">
    <span class="cbshape__stage">
      <span class="cbshape__live">
        <span class="cbshape__fill"></span>
        <span class="cbshape__frame"></span>
      </span>
      <span class="cbshape__endpoint cbshape__endpoint--off">
        <span class="cbshape__frame"></span>
      </span>
      <span class="cbshape__endpoint cbshape__endpoint--on">
        <span class="cbshape__fill"></span>
        <span class="cbshape__frame"></span>
      </span>
    </span>
  </span>
  </span>
  <span class="cbshape__label">${escapeHTML(label)}</span>
</label>`;
  }

  window.centerBloomShapeMarkup = centerBloomShapeMarkup;
})();
