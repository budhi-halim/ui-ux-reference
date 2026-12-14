(function () {
  'use strict';
  const root = document.documentElement;
  const themeButton = document.getElementById('theme-button');
  const motionButton = document.getElementById('motion-button');
  const soundButton = document.getElementById('sound-button');
  const settings = document.getElementById('interface-settings');
  let paletteTimer;
  let soundEnabled = false;
  let audio;
  try { soundEnabled = localStorage.getItem('sweet-times-sound') === 'on'; } catch (_) {}
  function persist(name, value) { try { localStorage.setItem(name, value); } catch (_) {} }
  function applyTheme(animate) {
    const dark = root.dataset.theme === 'dark';
    themeButton.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode';
    themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeButton.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--page').trim();
    if (animate) { root.classList.add('palette-changing'); clearTimeout(paletteTimer); paletteTimer = setTimeout(() => root.classList.remove('palette-changing'), 320); }
    const url = new URL(location.href); url.searchParams.delete('skin'); url.searchParams.set('mode', root.dataset.theme);
    history.replaceState(history.state, '', url);
    persist('sweet-times-theme', root.dataset.theme);
  }
  themeButton.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(true); });
  motionButton.textContent = 'Motion: ' + root.dataset.motion;
  motionButton.setAttribute('aria-pressed', String(root.dataset.motion === 'reduced'));
  motionButton.addEventListener('click', () => persist('sweet-times-motion', root.dataset.motion));
  function play(kind) {
    if (!soundEnabled) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audio) audio = new Audio();
      if (audio.state === 'suspended') audio.resume();
      const now = audio.currentTime;
      const notes = kind === 'complete' ? [523.25, 659.25, 783.99] : kind === 'save' ? [659.25, 880] : [880];
      notes.forEach((frequency, i) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const start = now + i * .065;
        oscillator.type = 'sine'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(kind === 'click' ? .018 : .035, start + .006);
        gain.gain.exponentialRampToValueAtTime(.0001, start + (kind === 'click' ? .055 : .18));
        oscillator.connect(gain); gain.connect(audio.destination);
        oscillator.start(start); oscillator.stop(start + .2);
      });
    } catch (_) { /* The interface remains usable if audio is unavailable. */ }
  }
  function renderSound() { soundButton.textContent = 'Sound: ' + (soundEnabled ? 'on' : 'off'); soundButton.setAttribute('aria-pressed', String(soundEnabled)); }
  soundButton.addEventListener('click', () => { soundEnabled = !soundEnabled; persist('sweet-times-sound', soundEnabled ? 'on' : 'off'); renderSound(); if (soundEnabled) play('save'); });
  document.addEventListener('click', event => {
    if (!settings.contains(event.target)) settings.open = false;
    const control = event.target.closest('button,a[data-route],input[type="checkbox"]');
    if (control && !control.disabled && control !== soundButton) play('click');
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && settings.open && !document.querySelector('dialog[open]')) { settings.open = false; settings.querySelector('summary').focus(); event.preventDefault(); } });
  window.TerminalSound = Object.freeze({ play });
  renderSound(); applyTheme(false);
})();
