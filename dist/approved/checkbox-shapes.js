(function () {
  'use strict';
  const root = document.documentElement;
  const gallery = document.getElementById('shape-gallery');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const definitions = [
    { id: 207, shape: 'rounded', name: 'Rounded box', description: 'A familiar square with generous curved corners.', detail: 'Rounded corners' },
    { id: 208, shape: 'squircle', name: 'Squircle', description: 'Continuous curves with a broad, square-like profile.', detail: 'CSS corner-shape' },
    { id: 209, shape: 'circle', name: 'Circle', description: 'A split ring and circular center. Still a checkbox.', detail: 'Circular outline' },
    { id: 210, shape: 'soft-square', name: 'Soft square', description: 'Small corner rounding for a quieter change in shape.', detail: 'Lightly rounded' },
    { id: 211, shape: 'cushion', name: 'Cushion', description: 'A softer curve between the squircle and circle.', detail: 'CSS superellipse' },
    { id: 206, shape: 'original', name: 'Original', description: 'The selected sharp-cornered Center Bloom reference.', detail: 'Original component' }
  ];
  const original = options => window.centerBloomMarkup(options);
  const variation = options => window.centerBloomShapeMarkup(options);
  gallery.innerHTML = definitions.map(item => {
    const render = item.shape === 'original' ? original : variation;
    const heroID = 'sample-' + item.id + '-large';
    return '<article class="shape-card' + (item.shape === 'original' ? ' is-reference' : '') + '" aria-labelledby="shape-title-' + item.id + '">' +
      '<header class="card-heading"><span class="shape-number">#' + item.id + '</span><div><h2 id="shape-title-' + item.id + '">' + item.name + '</h2><p class="card-description">' + item.description + '</p></div></header>' +
      '<div class="card-preview"><span class="preview-size">Enlarged · 72 px</span><span class="state-chip" data-state-for="' + heroID + '" aria-hidden="true">Unselected</span>' + render({id:heroID,label:'Toggle ' + item.name.toLowerCase(),shape:item.shape}) + '</div>' +
      '<p class="sample-caption"><span>In a form</span><span class="form-size-label">24 px</span></p><div class="card-options">' +
      render({id:'sample-' + item.id + '-tax',label:'Prices include tax',shape:item.shape,checked:true}) +
      render({id:'sample-' + item.id + '-stock',label:'Reserve stock',shape:item.shape}) + '</div>' +
      '<footer class="card-footer"><span>' + item.detail + '</span>' +
      (item.shape === 'original' ? '<a href="checkbox.html">Original example ↗</a>' : '<button type="button" data-preview-shape="' + item.shape + '" aria-pressed="false">Preview in form ↘</button>') + '</footer></article>';
  }).join('');

  const formOptions = [
    {id:'preview-tax',name:'prices_include_tax',label:'Prices include tax',checked:true},
    {id:'preview-stock',name:'reserve_stock',label:'Reserve available stock',checked:true},
    {id:'preview-email',name:'email_invoice',label:'Send invoice by email',checked:false},
    {id:'preview-approval',name:'finance_approval',label:'Require finance approval',checked:true,disabled:true}
  ];
  const contextOptions = document.getElementById('context-options');
  contextOptions.innerHTML = formOptions.map(option => variation(Object.assign({shape:'rounded'},option))).join('');
  const form = document.getElementById('context-form');
  const formShape = document.getElementById('form-shape');
  const theme = document.getElementById('lab-theme');
  theme.value = root.dataset.theme === 'dark' ? 'dark' : 'light';
  root.dataset.theme = theme.value;

  function updateSampleState(input) {
    const chip = gallery.querySelector('[data-state-for="' + input.id + '"]');
    if (chip) { chip.textContent = input.checked ? 'Selected' : 'Unselected'; chip.classList.toggle('is-selected',input.checked); }
  }
  gallery.addEventListener('change',event => { if (event.target.matches('input[type="checkbox"]')) updateSampleState(event.target); });
  function setSamples(checked) {
    gallery.querySelectorAll('input[type="checkbox"]').forEach(input => { if (!input.disabled) { input.checked = checked; updateSampleState(input); } });
  }
  document.getElementById('samples-select').addEventListener('click',() => setSamples(true));
  document.getElementById('samples-clear').addEventListener('click',() => setSamples(false));
  theme.addEventListener('change',() => {
    root.dataset.theme = theme.value;
    try { localStorage.setItem('sweet-times-checkbox-lab-theme',theme.value); } catch (_) {}
  });

  function updateMotionNote() {
    const choice = document.getElementById('lab-motion').value;
    const reduced = choice === 'reduced' || (choice === 'system' && motionPreference.matches);
    document.getElementById('motion-note').textContent = reduced ? 'Reduced motion · complete states crossfade in 150 ms.' : choice === 'full' ? 'Full motion · explicit preview override.' : 'Following device · quarter-turn and center bloom.';
  }
  document.getElementById('lab-motion').addEventListener('change',event => {
    root.dataset.cb206Motion = event.target.value;
    updateMotionNote();
  });
  motionPreference.addEventListener('change',updateMotionNote);
  updateMotionNote();
  document.getElementById('lab-size').addEventListener('change',event => {
    const size = Number(event.target.value);
    if (![20,24,28].includes(size)) return;
    root.style.setProperty('--cbshape-scale',String(size / 120));
    root.style.setProperty('--cb206-size',size + 'px');
    document.querySelectorAll('.form-size-label').forEach(el => { el.textContent = size + ' px'; });
  });
  const hasSquircle = CSS.supports('corner-shape','squircle');
  const hasCushion = CSS.supports('corner-shape','superellipse(1.5)');
  root.dataset.cornerSupport = hasSquircle && hasCushion ? 'native' : 'fallback';
  document.getElementById('corner-note').textContent = hasSquircle && hasCushion ? 'Squircle & cushion: native CSS corner shaping.' : !hasSquircle && !hasCushion ? 'Squircle & cushion: rounded fallbacks in this browser.' : hasSquircle ? 'Squircle: native CSS. Cushion: rounded fallback.' : 'Cushion: native CSS. Squircle: rounded fallback.';

  function setFormShape(shape) {
    if (!definitions.some(item => item.shape === shape && item.shape !== 'original')) return;
    formShape.value = shape;
    contextOptions.querySelectorAll('.cbshape').forEach(label => { label.dataset.shape = shape; });
    document.querySelectorAll('[data-preview-shape]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.previewShape === shape)));
  }
  formShape.addEventListener('change',() => setFormShape(formShape.value));
  gallery.addEventListener('click',event => {
    const button = event.target.closest('[data-preview-shape]');
    if (!button) return;
    setFormShape(button.dataset.previewShape);
    document.getElementById('form-preview').scrollIntoView({block:'start',behavior:'instant'});
    document.getElementById('form-preview-title').focus({preventScroll:true});
  });
  function updateSelection(announce) {
    const selected = formOptions.filter(option => !option.disabled && document.getElementById(option.id).checked);
    document.getElementById('selection-count').textContent = String(selected.length);
    const list = document.getElementById('selection-list');
    list.replaceChildren();
    selected.forEach(option => { const li = document.createElement('li'); li.textContent = option.label; list.append(li); });
    if (!selected.length) { const li = document.createElement('li'); li.textContent = 'No optional settings selected'; list.append(li); }
    if (announce) document.getElementById('selection-status').textContent = selected.length + ' options selected. ' + selected.map(option => option.label).join(', ');
  }
  form.addEventListener('change',() => updateSelection(true));
  form.addEventListener('submit',event => event.preventDefault());
  form.addEventListener('reset',() => queueMicrotask(() => updateSelection(true)));
  setFormShape('rounded');
  updateSelection(false);
})();
