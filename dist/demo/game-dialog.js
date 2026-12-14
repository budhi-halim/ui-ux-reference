/* Revised utility-dialog composition.
 * The supplied in-game purchase-detail capture and independent item/pass
 * captures share a compact icon // title rail, a separated-arm close glyph,
 * a reading plane and a dark hatched action rail. This is an original DOM/CSS
 * implementation of that hierarchy, with the ERP's existing labels and forms.
 * Completion ceremonies and the full-screen mobile menu are different
 * archetypes and are deliberately outside this utility-dialog decorator.
 * Existing nodes are moved, never cloned: values, labels, form ownership and
 * listeners remain intact. Dismissal and motion remain with their owners.
 */
(function () {
  'use strict';
  const root = document.documentElement;
  if (root.dataset.stVersion !== 'revised') return;
  const ns = 'http://www.w3.org/2000/svg';
  const surfaceWatches = new WeakMap();
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => root.dataset.motion === 'reduced' || motionPreference.matches;

  function measureSurface(dialog) {
    if (!dialog?.open) return;
    const header = dialog.querySelector('.game-dialog-head');
    const footer = dialog.querySelector('.game-dialog-actions');
    const footerHeight = footer?.getBoundingClientRect().height || 0;
    dialog.style.setProperty('--gd-header-height', (header?.getBoundingClientRect().height || 0) + 'px');
    dialog.style.setProperty('--gd-footer-height', footerHeight + 'px');
    dialog.style.setProperty('--gd-footer-rule', footerHeight ? '1px' : '0px');
    if (dialog.dataset.gameDialog !== 'confirmation') {
      dialog.style.setProperty('--gd-content-offset', dialog.clientWidth * 10 / 1754 + 'px');
    }
  }

  function prepareSurface(dialog) {
    let surface = dialog.querySelector(':scope > .game-dialog-surface');
    if (!surface) {
      surface = document.createElement('div');
      surface.className = 'game-dialog-surface';
      surface.setAttribute('aria-hidden', 'true');
      surface.inert = true;
      dialog.prepend(surface);
    }
    if (!surface.querySelector('.game-dialog-native-footer')) {
      const footerMaterial = document.createElement('i');
      footerMaterial.className = 'game-dialog-native-footer';
      surface.append(footerMaterial);
    }
    let watch = surfaceWatches.get(dialog);
    if (!watch) {
      const observer = 'ResizeObserver' in window ? new ResizeObserver(() => measureSurface(dialog)) : null;
      const openObserver = new MutationObserver(() => {
        if (dialog.open) {
          measureSurface(dialog);
          if (dialog.classList.contains('dialog') && reducedMotion()) dialog.dataset.gameMotionSettled = 'true';
        }
        else delete dialog.dataset.gameMotionSettled;
      });
      openObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] });
      watch = { observer, openObserver };
      surfaceWatches.set(dialog, watch);
      // Legacy dialogs retain their native open/close owners. Settle their
      // visual tracks before keyboard input or pointer editing, like SuiteUI.
      const settleLegacy = () => {
        if (dialog.open && dialog.classList.contains('dialog')) {
          dialog.dataset.gameMotionSettled = 'true';
          window.ControlFocus?.schedule();
        }
      };
      dialog.addEventListener('keydown', event => { if (event.key !== 'Escape') settleLegacy(); }, true);
      dialog.addEventListener('pointerdown', event => {
        if (event.target.closest('button,input,select,textarea,[contenteditable="true"]')) settleLegacy();
      }, true);
      dialog.addEventListener('animationend', event => {
        if (event.animationName === 'gd-content-alpha' && event.target !== dialog &&
            event.target.matches('.game-dialog-head,.game-dialog-body,.game-dialog-actions')) settleLegacy();
      });
      dialog.addEventListener('close', () => { delete dialog.dataset.gameMotionSettled; });
      if (!observer) window.addEventListener('resize', () => measureSurface(dialog));
    }
    // The shared SuiteUI dialog replaces its contents on every open. Retain
    // one watcher, but release old header/footer nodes before observing new.
    watch.observer?.disconnect();
    [dialog, dialog.querySelector('.game-dialog-head'), dialog.querySelector('.game-dialog-actions')]
      .filter(Boolean).forEach(node => watch.observer?.observe(node));
    measureSurface(dialog);
  }

  function symbol(name) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + name);
    svg.append(use);
    return svg;
  }

  function closeGlyph() {
    // ShopDetailPanel/TopNode/CloseButton: preserve the four authored
    // 20×6 rectangles, their pivots and local transforms. The ERP hit area
    // stays44px; the visible79-unit source scene is uniformly scaled .5.
    const mark = document.createElement('i');
    mark.className = 'game-native-close';
    mark.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i++) mark.append(document.createElement('i'));
    return mark;
  }

  function actionGlyph(button, kind) {
    if (!button) return;
    const old = button.querySelector(':scope > svg, :scope > span[aria-hidden="true"]');
    const glyph = document.createElement('span');
    glyph.className = 'game-action-glyph';
    glyph.dataset.nativeGlyph = kind;
    glyph.setAttribute('aria-hidden', 'true');
    if (old) old.replaceWith(glyph); else button.append(glyph);
  }

  function actionMaterial(button, family) {
    if (!button) return;
    button.dataset.nativeAction = family;
    if (button.dataset.nativeCapsule !== undefined) return;
    button.dataset.nativeCapsule = '';
    if (!button.querySelector(':scope > .game-action-glyph')) {
      actionGlyph(button, family === 'gray' ? 'cancel' : 'interactive');
    }
    const glyph = button.querySelector(':scope > .game-action-glyph');
    const content = document.createElement('i');
    content.className = 'ef-action-content';
    const line = document.createElement('i');
    line.className = 'ef-action-line ef-sprite-deco-btnline';
    line.setAttribute('aria-hidden', 'true');
    content.append(line);
    // Keep the original label node and its listeners. Existing ERP handlers
    // update the first span; decorative layers deliberately use i elements.
    Array.from(button.childNodes).forEach(node => {
      if (node === glyph) return;
      if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
      if (node.nodeType === Node.ELEMENT_NODE && node.matches('svg,[aria-hidden="true"]')) return;
      if (node.nodeType === Node.ELEMENT_NODE) node.classList.add('ef-action-label');
      content.append(node);
    });
    const artwork = document.createElement('template');
    artwork.innerHTML = '<i class="ef-action-bg ef-sprite-btn-common-normal-bg" aria-hidden="true"></i><i class="ef-action-shadow ef-sprite-btn-common-bg-shadow" aria-hidden="true"></i><i class="ef-action-deco-clip ef-sprite-btn-common-mask" aria-hidden="true"><i class="ef-action-contour"></i></i><i class="ef-action-outline ef-sprite-line-common-btn-bg-outline" aria-hidden="true"></i>';
    button.prepend(artwork.content);
    button.append(content);
    if (glyph) button.append(glyph);
  }

  function moduleIcon(dialog, options) {
    if (options.dialogIcon && /^icon-[a-z-]+$/.test(options.dialogIcon)) return options.dialogIcon;
    const words = [options.eyebrow, options.title, dialog.id,
      dialog.querySelector('.micro')?.textContent,
      dialog.querySelector('h2')?.textContent].join(' ').toUpperCase();
    if (/SEARCH|FIND A RECORD/.test(words)) return 'icon-search';
    if (/ATTENTION|NEXT ACTION/.test(words)) return 'icon-bell';
    if (/PEOPLE|TEAM|SHIFT REQUEST/.test(words)) return 'icon-team';
    if (/RELATIONSHIP|CONTACT|CUSTOMER DETAIL|SUPPLIER DETAIL/.test(words)) return 'icon-users';
    if (/PROCUREMENT|PURCHAS|\bPO-/.test(words)) return 'icon-purchase';
    if (/FINANCE|INVOICE|COLLECTION|PAYMENT|\bINV-/.test(words)) return 'icon-wallet';
    if (/PRODUCTION|PACKING|OUTPUT|RECIPE|\bPB-/.test(words)) return 'icon-production';
    if (/INVENTORY|MATERIAL|STOCK|BALANCE/.test(words)) return 'icon-box';
    if (/REPORT|ANALYTIC|INSIGHT/.test(words)) return 'icon-chart';
    return 'icon-order';
  }

  function prepareLegacy(dialog) {
    if (!dialog.classList.contains('dialog') || dialog.querySelector('.game-dialog-body')) return;
    const form = dialog.querySelector(':scope > form');
    const container = form || dialog;
    const header = container.querySelector(':scope > .dialog-header');
    if (!header) return;
    const body = document.createElement('div');
    body.className = 'game-dialog-body';
    const actions = document.createElement('footer');
    actions.className = 'game-dialog-actions';
    // Move only top-level actions. Stock quick actions and controls inside
    // preview content remain in the scrollable reading area.
    Array.from(container.children).forEach(node => {
      if (node === header) return;
      if (node.matches('button.primary-button,button.secondary-button,.preview-disclaimer')) actions.append(node);
      else body.append(node);
    });
    // Give the label its own intrinsic-size flex item. Anonymous text items
    // otherwise wrap before the decorative connector yields its space.
    actions.querySelectorAll('button.primary-button,button.secondary-button').forEach(button => {
      const text = Array.from(button.childNodes).filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (!text.length) return;
      const label = document.createElement('span');
      label.className = 'game-action-label';
      text.forEach(node => label.append(node));
      button.prepend(label);
    });
    container.append(body);
    if (actions.childElementCount) container.append(actions);
    if (form) dialog.classList.add('has-dialog-form');
  }

  function decorate(dialog, options = {}) {
    if (!dialog || dialog.matches('.tm-result,.terminal-mobile-menu')) return;
    prepareLegacy(dialog);
    const header = dialog.querySelector('.suite-modal-head,.dialog-header');
    const body = dialog.querySelector('.suite-modal-body,.game-dialog-body');
    const title = header?.querySelector('h2');
    const close = header?.querySelector('.suite-close,.close-button');
    if (!header || !body || !title || !close) return;
    dialog.classList.add('game-dialog');
    // A ten-unit source content offset is scaled with the native 1754-unit
    // purchase plane. Width changes remain on BG's reveal track.
    dialog.style.setProperty('--gd-content-offset', (dialog.clientWidth || Math.min(innerWidth - 28, 620)) * 10 / 1754 + 'px');
    header.classList.add('game-dialog-head');
    const iconName = moduleIcon(dialog, options);
    const eyebrow = header.querySelector('.micro');
    if (!header.querySelector('.game-dialog-heading')) {
      const heading = document.createElement('div');
      heading.className = 'game-dialog-heading';
      const mark = symbol(iconName);
      mark.classList.add('game-dialog-mark');
      const slash = document.createElement('span');
      slash.className = 'game-dialog-slash';
      slash.setAttribute('aria-hidden', 'true');
      slash.textContent = '//';
      heading.append(mark, slash, title);
      // Retain useful record context below the title rail. Some legacy code
      // changes this node by ID when inspecting another record.
      if (eyebrow) {
        eyebrow.classList.add('game-dialog-context');
        body.prepend(eyebrow);
      }
      header.replaceChildren(heading, close);
    }
    close.classList.add('game-dialog-close');
    close.replaceChildren(closeGlyph());
    dialog.querySelector('.suite-modal-actions')?.classList.add('game-dialog-actions');
    dialog.dataset.gameDialog = options.drawer ? 'inspector'
      : dialog.querySelector('form') ? 'form'
      : /\?\s*$/.test(title.textContent) ? 'confirmation'
      : /SEARCH|FIND A RECORD/i.test([options.eyebrow, options.title].join(' ')) ? 'search'
      : 'information';
    // The retry/decision family is a shallow, edge-to-edge reading ribbon.
    // It does not inherit Purchase's icon // title rail. Keep the same heading
    // node and close control so dialog labeling and dismissal still work.
    if (dialog.dataset.gameDialog === 'confirmation') {
      header.hidden = true;
      title.classList.add('game-confirmation-title');
      body.prepend(title);
      const cancel = dialog.querySelector('.game-dialog-actions .suite-button:not(.is-primary)');
      actionGlyph(cancel, 'cancel');
      actionGlyph(dialog.querySelector('.game-dialog-actions .suite-button.is-primary'), 'interactive');
    }
    // Commit controls use the native filled check disk. Navigation retains
    // its directional arrow; quantity/addition controls retain their + mark.
    if (dialog.id === 'output-dialog' || dialog.id === 'stock-dialog') {
      actionGlyph(dialog.querySelector('.game-dialog-actions .primary-button'), 'confirm');
    } else if (dialog.dataset.gameDialog !== 'confirmation') {
      dialog.querySelectorAll('.game-dialog-actions .suite-button.is-primary').forEach(button => {
        const sourceIcon = options.actions?.[Number(button.dataset.dialogAction)]?.icon;
        if (!sourceIcon || sourceIcon === 'icon-check') actionGlyph(button, dialog.querySelector('form') ? 'confirm' : 'interactive');
      });
    }
    // Source popup buttons bind yellow_btn / gray_btn_01, independently of
    // their suffix icon. A checkmark does not imply the white Craft material.
    dialog.querySelectorAll('.game-dialog-actions .primary-button,.game-dialog-actions .suite-button.is-primary')
      .forEach(button => actionMaterial(button, 'accent'));
    dialog.querySelectorAll('.game-dialog-actions .secondary-button,.game-dialog-actions .suite-button:not(.is-primary)')
      .forEach(button => actionMaterial(button, 'gray'));
    prepareSurface(dialog);
  }

  // Called by SuiteUI after every replacement, before bindings/showModal.
  window.GameDialog = Object.freeze({ decorate, measure: measureSurface });
  document.querySelectorAll('dialog.dialog').forEach(dialog => decorate(dialog));
  ['confirm-order', 'complete-batch', 'save-draft'].forEach(id => {
    const button = document.getElementById(id);
    actionGlyph(button, 'confirm');
    actionMaterial(button, 'white');
  });
  function settleReducedLegacy() {
    if (!reducedMotion()) return;
    document.querySelectorAll('dialog.game-dialog.dialog[open]').forEach(dialog => {
      dialog.dataset.gameMotionSettled = 'true';
    });
    window.ControlFocus?.schedule();
  }
  motionPreference.addEventListener('change', settleReducedLegacy);
  new MutationObserver(settleReducedLegacy).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
})();
