(() => {
  'use strict';
  const root = document.documentElement;
  const frames = [...document.querySelectorAll('.preview-window iframe')];
  const windows = [...document.querySelectorAll('.preview-window')];
  const buttons = [...document.querySelectorAll('[data-preview-mode]')];
  const FIT_WIDTH = 1440;
  function fitPreview(holder) {
    holder.querySelector('iframe').style.transform = `scale(${holder.clientWidth / FIT_WIDTH})`;
  }
  windows.forEach(fitPreview);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(entries => entries.forEach(entry => fitPreview(entry.target)));
    windows.forEach(holder => observer.observe(holder));
  } else {
    window.addEventListener('resize', () => windows.forEach(fitPreview));
  }
  frames.forEach(frame => {
    frame.addEventListener('load', () => {
      const holder = frame.closest('.preview-window');
      holder.classList.add('is-ready');
      fitPreview(holder);
    });
    try {
      if (frame.contentDocument && frame.contentDocument.readyState === 'complete' && frame.contentDocument.URL !== 'about:blank') frame.closest('.preview-window').classList.add('is-ready');
    } catch (_) { /* The preview remains a normal static frame if the browser isolates it. */ }
  });
  function setMode(mode) {
    if (!['light', 'dark'].includes(mode) || root.dataset.theme === mode) return;
    root.dataset.theme = mode;
    document.querySelector('meta[name="theme-color"]').content = mode === 'dark' ? '#1c1e20' : '#e7e7e5';
    buttons.forEach(button => {
      const active = button.dataset.previewMode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    frames.forEach(frame => {
      frame.closest('.preview-window').classList.remove('is-ready');
      frame.src = `demo/?skin=${encodeURIComponent(frame.dataset.skin)}&mode=${mode}&preview=1#production`;
    });
  }
  buttons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.previewMode)));
  const example = document.getElementById('component-example');
  if (example && typeof window.centerBloomMarkup === 'function') {
    example.innerHTML = window.centerBloomMarkup({ id: 'picker-packing-slip', name: 'picker-packing-slip', label: 'Include packing slip', checked: true });
  }
})();
