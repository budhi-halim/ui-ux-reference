/*
 * Small, one-shot motion hooks for the existing ERP demo.
 * No app state, focus, values, checkbox markup, or interaction semantics change.
 * 280ms accents / 220ms heading settle are our proposed ERP choreography,
 * not claimed measurements of Arknights: Endfield. CSS supplies the 110ms
 * reduced-motion endpoint fades for both OS and in-app preferences.
 */
(function () {
  'use strict';

  const root = document.documentElement;
  if (root.dataset.preview === 'true') return;

  const timers = new Map();

  function cue(element, className) {
    if (!element) return;
    clearTimeout(timers.get(element));
    element.classList.remove(className);
    // Flush only the tiny affected control so repeated valid saves can replay.
    void element.offsetWidth;
    element.classList.add(className);
    timers.set(element, setTimeout(function () {
      element.classList.remove(className);
      timers.delete(element);
    }, 360));
  }

  const activeView = document.querySelector('.view:not([hidden])');
  if (activeView) {
    activeView.classList.add('erp-initial-entry');
    setTimeout(function () { activeView.classList.remove('erp-initial-entry'); }, 360);
  }

  const output = document.getElementById('output-value');
  if (output) {
    let previousOutput = output.textContent;
    // Text mutations only: our temporary CSS class cannot retrigger this observer.
    new MutationObserver(function () {
      const currentOutput = output.textContent;
      if (currentOutput === previousOutput) return;
      previousOutput = currentOutput;
      cue(output, 'erp-output-updated');
    }).observe(output, { childList: true, characterData: true, subtree: true });
  }

  const toast = document.getElementById('toast');
  if (toast) {
    // Watch this single live-region's message, never the form or document tree.
    // Packing updates already receive their local cue, so only draft saves get
    // this second type of feedback. Errors and preference notices stay quiet.
    new MutationObserver(function () {
      if (toast.classList.contains('is-visible') &&
          /^Draft saved in this browser\./.test(toast.textContent.trim())) {
        cue(toast, 'erp-saved-feedback');
      } else {
        clearTimeout(timers.get(toast));
        timers.delete(toast);
        toast.classList.remove('erp-saved-feedback');
      }
    }).observe(toast, { childList: true, characterData: true, subtree: true });
  }
})();
