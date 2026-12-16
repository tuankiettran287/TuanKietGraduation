/**
 * Animated graduation invitation envelope controller.
 *
 * Progressive enhancement: if required DOM nodes are absent, setupEnvelope()
 * is a safe no-op and the underlying invitation remains fully usable.
 * Visual presentation and fold/card animations are owned by CSS via
 * body.envelope-active, body.envelope-opening, body.invitation-open, and
 * #envelope-cover.is-opening / [data-envelope-phase].
 */

export const ENVELOPE_OPEN_DURATION_MS = 1000;
export const INVITATION_OPENED_EVENT = 'invitation:opened';

const SELECTORS = Object.freeze({
  cover: '#envelope-cover',
  openButton: '#envelope-open-btn',
  closeButton: '#envelope-close-btn',
  recipient: '#envelope-recipient',
  salutation: '#envelope-salutation',
  shell: '#invitation-shell',
  heroHeading: '#hero-heading',
});

const activeControllers = new WeakMap();

function cleanSlotText(value) {
  if (value === undefined || value === null) return null;
  return String(value)
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getReducedMotionQuery() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch {
    return null;
  }
}

function focusSafely(element) {
  if (!element || typeof element.focus !== 'function') return false;
  try {
    element.focus({ preventScroll: true });
  } catch {
    try {
      element.focus();
    } catch {
      // Ignore focus errors in restricted environments.
      return false;
    }
  }
  return typeof document !== 'undefined' && document.activeElement === element;
}

function flushElementLayout(element) {
  if (!element) return;
  try {
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      void window.getComputedStyle(element).visibility;
    }
    void element.offsetHeight;
  } catch {
    // Ignore layout flush errors in non-DOM environments.
  }
}

function scrollToTopSafely() {
  if (typeof window === 'undefined') return;
  const docEl = typeof document !== 'undefined' ? document.documentElement : null;
  const bodyEl = typeof document !== 'undefined' ? document.body : null;
  const prevScrollBehavior = docEl?.style ? docEl.style.scrollBehavior : '';
  try {
    if (docEl?.style) {
      docEl.style.scrollBehavior = 'auto';
    }
    if (typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        try {
          window.scrollTo(0, 0);
        } catch {
          // Ignore scroll errors in environments without layout scrolling.
        }
      }
    }
    if (docEl && docEl.scrollTop !== 0) {
      docEl.scrollTop = 0;
    }
    if (bodyEl && bodyEl.scrollTop !== 0) {
      bodyEl.scrollTop = 0;
    }
  } catch {
    // Ignore scroll errors in environments without layout scrolling.
  } finally {
    if (docEl?.style) {
      if (prevScrollBehavior) {
        docEl.style.scrollBehavior = prevScrollBehavior;
      } else {
        docEl.style.removeProperty('scroll-behavior');
      }
    }
  }
}

function createOpenedEvent(detail) {
  if (typeof CustomEvent === 'function') {
    return new CustomEvent(INVITATION_OPENED_EVENT, {
      bubbles: true,
      detail,
    });
  }
  if (typeof Event === 'function') {
    return new Event(INVITATION_OPENED_EVENT, { bubbles: true });
  }
  return null;
}

function createNoopController() {
  return {
    active: false,
    open: () => false,
    reopen: () => false,
    isOpen: () => true,
    isOpening: () => false,
    getState: () => 'open',
    updatePersonalization: () => {},
    destroy: () => {},
  };
}

/**
 * Initializes the envelope cover lifecycle, focus management, and accessibility state.
 *
 * @param {{ recipient?: string, salutation?: string, durationMs?: number }} [options]
 */
export function setupEnvelope(options = {}) {
  const {
    recipient,
    salutation,
    durationMs = ENVELOPE_OPEN_DURATION_MS,
  } = options || {};
  if (typeof document === 'undefined' || !document.body) {
    return createNoopController();
  }

  const cover = document.querySelector(SELECTORS.cover);
  const openBtn = document.querySelector(SELECTORS.openButton);
  const shell = document.querySelector(SELECTORS.shell);

  if (!cover || !openBtn || !shell) {
    return createNoopController();
  }

  // Clean up any previous controller mounted on the same cover element.
  const existing = activeControllers.get(cover);
  if (existing) {
    existing.destroy();
  }

  const closeBtn = document.querySelector(SELECTORS.closeButton);
  const recipientEl = document.querySelector(SELECTORS.recipient);
  const salutationEl = document.querySelector(SELECTORS.salutation);
  const addressingEl =
    recipientEl?.closest?.('.envelope-addressing') ||
    cover.querySelector('.envelope-addressing');
  const heroHeading = document.querySelector(SELECTORS.heroHeading);
  const body = document.body;

  const openDurationMs =
    Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : ENVELOPE_OPEN_DURATION_MS;

  // Snapshot non-owned DOM/ARIA state so restoration never clobbers prior state.
  const priorState = {
    coverHidden: Boolean(cover.hidden),
    coverHadPhaseAttr: cover.hasAttribute('data-envelope-phase'),
    coverPhaseAttr: cover.getAttribute('data-envelope-phase'),
    coverDurationVar: cover.style?.getPropertyValue('--env-open-duration') || '',
    bodyDurationVar: body.style?.getPropertyValue('--env-open-duration') || '',
    openBtnDisabled: Boolean(openBtn.disabled),
    shellHadAriaHidden: shell.hasAttribute('aria-hidden'),
    shellAriaHidden: shell.getAttribute('aria-hidden'),
    shellHadInertAttr: shell.hasAttribute('inert'),
    shellInertProp: 'inert' in shell ? Boolean(shell.inert) : false,
    headingHadTabindex: heroHeading ? heroHeading.hasAttribute('tabindex') : false,
    headingTabindex: heroHeading ? heroHeading.getAttribute('tabindex') : null,
    addressingHadLengthAttr: addressingEl ? addressingEl.hasAttribute('data-recipient-length') : false,
    addressingLengthAttr: addressingEl ? addressingEl.getAttribute('data-recipient-length') : null,
    bodyHadEnvelopeActive: body.classList.contains('envelope-active'),
    bodyHadEnvelopeOpening: body.classList.contains('envelope-opening'),
    bodyHadInvitationOpen: body.classList.contains('invitation-open'),
  };

  if (cover.style) {
    cover.style.setProperty('--env-open-duration', `${openDurationMs}ms`);
  }
  if (body.style) {
    body.style.setProperty('--env-open-duration', `${openDurationMs}ms`);
  }

  let state = 'closed';
  let openTimerId = null;
  let focusFrameId = null;
  let focusTimerId = null;
  let transitionToken = 0;
  let headingTabindexApplied = false;
  let destroyed = false;
  let currentRecipient = '';
  let currentSalutation = '';

  const reducedMotionQuery = getReducedMotionQuery();

  function prefersReducedMotion() {
    if (reducedMotionQuery) {
      return Boolean(reducedMotionQuery.matches);
    }
    const freshQuery = getReducedMotionQuery();
    return Boolean(freshQuery && freshQuery.matches);
  }

  function clearOpenTimer() {
    if (openTimerId !== null) {
      clearTimeout(openTimerId);
      openTimerId = null;
    }
  }

  function clearFocusSync() {
    if (focusFrameId !== null) {
      if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(focusFrameId);
      }
      focusFrameId = null;
    }
    if (focusTimerId !== null) {
      clearTimeout(focusTimerId);
      focusTimerId = null;
    }
  }

  function shouldRepairFocus(target, expectedState) {
    if (destroyed || state !== expectedState || !target || !target.isConnected) return false;
    const active = document.activeElement;
    if (active === target) return false;
    // Only repair focus if it was dropped to the document/body or stuck on the hidden button.
    return (
      !active ||
      active === document.body ||
      active === document.documentElement ||
      (expectedState === 'open' && active === openBtn) ||
      (expectedState === 'closed' && active === heroHeading)
    );
  }

  function scheduleFocusVerification(target, expectedState, token, attempt = 0) {
    if (!target || destroyed || state !== expectedState || token !== transitionToken) return;
    if (document.activeElement === target) return;

    const run = () => {
      focusFrameId = null;
      focusTimerId = null;
      if (destroyed || state !== expectedState || token !== transitionToken) return;
      if (!shouldRepairFocus(target, expectedState)) return;

      flushElementLayout(expectedState === 'open' ? shell : cover);
      flushElementLayout(target);
      if (expectedState === 'open') {
        focusHeroHeading();
      } else {
        focusSafely(target);
      }

      if (document.activeElement !== target && attempt < 10) {
        scheduleFocusVerification(target, expectedState, token, attempt + 1);
      }
    };

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      focusFrameId = window.requestAnimationFrame(run);
    } else {
      focusTimerId = setTimeout(run, 0);
    }
  }

  function lockShell() {
    if ('inert' in shell) {
      shell.inert = true;
    }
    shell.setAttribute('inert', '');
    shell.setAttribute('aria-hidden', 'true');
  }

  function restoreShell() {
    if (priorState.shellHadInertAttr || priorState.shellInertProp) {
      if ('inert' in shell) {
        shell.inert = true;
      }
      shell.setAttribute('inert', '');
    } else {
      if ('inert' in shell) {
        shell.inert = false;
      }
      shell.removeAttribute('inert');
    }

    if (priorState.shellHadAriaHidden && priorState.shellAriaHidden !== null) {
      shell.setAttribute('aria-hidden', priorState.shellAriaHidden);
    } else {
      shell.removeAttribute('aria-hidden');
    }
  }

  function restoreHeadingTabindex() {
    if (!heroHeading || !headingTabindexApplied) return;
    if (priorState.headingHadTabindex && priorState.headingTabindex !== null) {
      heroHeading.setAttribute('tabindex', priorState.headingTabindex);
    } else {
      heroHeading.removeAttribute('tabindex');
    }
    headingTabindexApplied = false;
  }

  function focusHeroHeading() {
    if (!heroHeading) return false;
    const existingTabindex = heroHeading.getAttribute('tabindex');
    if (existingTabindex === null || existingTabindex.trim() === '') {
      heroHeading.setAttribute('tabindex', '-1');
      headingTabindexApplied = true;
    }
    return focusSafely(heroHeading);
  }

  function syncAddressingLengthState() {
    if (!addressingEl) return;
    const len = currentRecipient.length;
    if (len > 72) {
      addressingEl.setAttribute('data-recipient-length', 'xlong');
    } else if (len > 36) {
      addressingEl.setAttribute('data-recipient-length', 'long');
    } else {
      addressingEl.removeAttribute('data-recipient-length');
    }
  }

  function updatePersonalization(next = {}) {
    const { recipient: nextRecipient, salutation: nextSalutation } = next || {};
    const cleanRecipient = cleanSlotText(nextRecipient);
    const cleanSalutation = cleanSlotText(nextSalutation);

    if (cleanRecipient !== null && cleanRecipient !== '') {
      currentRecipient = cleanRecipient;
      if (recipientEl) {
        recipientEl.textContent = cleanRecipient;
      }
    } else if (recipientEl) {
      currentRecipient = cleanSlotText(recipientEl.textContent) || '';
    }

    if (cleanSalutation !== null && cleanSalutation !== '') {
      currentSalutation = cleanSalutation;
      if (salutationEl) {
        salutationEl.textContent = cleanSalutation;
      }
    } else if (salutationEl) {
      currentSalutation = cleanSlotText(salutationEl.textContent) || '';
    }

    syncAddressingLengthState();
  }

  function emitOpened(reducedMotion) {
    const event = createOpenedEvent({
      reducedMotion,
      recipient: currentRecipient,
      salutation: currentSalutation,
    });
    if (!event) return;

    const target = cover.isConnected ? cover : document;
    if (target && typeof target.dispatchEvent === 'function') {
      target.dispatchEvent(event);
    }
  }

  function finishOpen(reducedMotion) {
    if (destroyed || state !== 'opening') return;
    transitionToken += 1;
    const token = transitionToken;
    clearOpenTimer();
    clearFocusSync();
    state = 'open';

    cover.classList.remove('is-opening');
    cover.setAttribute('data-envelope-phase', 'open');
    cover.hidden = true;
    openBtn.disabled = priorState.openBtnDisabled;

    body.classList.remove('envelope-active', 'envelope-opening');
    body.classList.add('invitation-open');
    restoreShell();

    scrollToTopSafely();
    flushElementLayout(shell);
    const focused = focusHeroHeading();
    if (!focused) {
      scheduleFocusVerification(heroHeading, 'open', token);
    }
    emitOpened(reducedMotion);
  }

  function showCover({ scroll = false } = {}) {
    if (destroyed) return false;
    transitionToken += 1;
    const token = transitionToken;
    clearOpenTimer();
    clearFocusSync();
    state = 'closed';

    cover.classList.remove('is-opening');
    cover.setAttribute('data-envelope-phase', 'closed');
    cover.hidden = false;
    openBtn.disabled = priorState.openBtnDisabled;

    restoreHeadingTabindex();

    body.classList.remove('invitation-open', 'envelope-opening');
    if (scroll) {
      body.classList.remove('envelope-active');
      scrollToTopSafely();
    }
    body.classList.add('envelope-active');
    lockShell();

    flushElementLayout(cover);
    const focused = focusSafely(openBtn);
    if (!focused) {
      scheduleFocusVerification(openBtn, 'closed', token);
    }
    return true;
  }

  function open() {
    if (destroyed || state !== 'closed') return false;

    transitionToken += 1;
    state = 'opening';
    clearOpenTimer();
    clearFocusSync();

    const reducedMotion = prefersReducedMotion();
    if (reducedMotion || openDurationMs === 0) {
      finishOpen(reducedMotion);
      return true;
    }

    openBtn.disabled = true;
    // Keep #invitation-shell inert & aria-hidden while CSS coordinates the
    // underlay reveal with the envelope cover crossfade.
    cover.setAttribute('data-envelope-phase', 'opening');
    cover.classList.add('is-opening');
    body.classList.add('envelope-opening');
    openTimerId = setTimeout(() => {
      finishOpen(false);
    }, openDurationMs);

    return true;
  }

  function reopen() {
    return showCover({ scroll: true });
  }

  function handleOpenClick() {
    open();
  }

  function handleCloseClick() {
    reopen();
  }

  function handleReducedMotionChange(event) {
    if (destroyed || state !== 'opening') return;
    const isReduced = Boolean(event?.matches ?? prefersReducedMotion());
    if (isReduced) {
      finishOpen(true);
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    transitionToken += 1;
    clearOpenTimer();
    clearFocusSync();

    openBtn.removeEventListener('click', handleOpenClick);
    closeBtn?.removeEventListener('click', handleCloseClick);

    if (reducedMotionQuery) {
      if (typeof reducedMotionQuery.removeEventListener === 'function') {
        reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      } else if (typeof reducedMotionQuery.removeListener === 'function') {
        reducedMotionQuery.removeListener(handleReducedMotionChange);
      }
    }

    cover.classList.remove('is-opening');
    if (priorState.coverHadPhaseAttr && priorState.coverPhaseAttr !== null) {
      cover.setAttribute('data-envelope-phase', priorState.coverPhaseAttr);
    } else {
      cover.removeAttribute('data-envelope-phase');
    }
    if (cover.style) {
      if (priorState.coverDurationVar) {
        cover.style.setProperty('--env-open-duration', priorState.coverDurationVar);
      } else {
        cover.style.removeProperty('--env-open-duration');
      }
    }
    if (body.style) {
      if (priorState.bodyDurationVar) {
        body.style.setProperty('--env-open-duration', priorState.bodyDurationVar);
      } else {
        body.style.removeProperty('--env-open-duration');
      }
    }
    cover.hidden = priorState.coverHidden;
    openBtn.disabled = priorState.openBtnDisabled;
    if (addressingEl) {
      if (priorState.addressingHadLengthAttr && priorState.addressingLengthAttr !== null) {
        addressingEl.setAttribute('data-recipient-length', priorState.addressingLengthAttr);
      } else {
        addressingEl.removeAttribute('data-recipient-length');
      }
    }
    restoreHeadingTabindex();
    restoreShell();

    body.classList.toggle('envelope-active', priorState.bodyHadEnvelopeActive);
    body.classList.toggle('envelope-opening', priorState.bodyHadEnvelopeOpening);
    body.classList.toggle('invitation-open', priorState.bodyHadInvitationOpen);

    if (activeControllers.get(cover) === controller) {
      activeControllers.delete(cover);
    }
  }

  openBtn.addEventListener('click', handleOpenClick);
  closeBtn?.addEventListener('click', handleCloseClick);

  if (reducedMotionQuery) {
    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    } else if (typeof reducedMotionQuery.addListener === 'function') {
      reducedMotionQuery.addListener(handleReducedMotionChange);
    }
  }

  updatePersonalization({ recipient, salutation });
  showCover({ scroll: false });

  const controller = {
    active: true,
    open,
    reopen,
    isOpen: () => state === 'open',
    isOpening: () => state === 'opening',
    getState: () => state,
    updatePersonalization,
    destroy,
  };

  activeControllers.set(cover, controller);
  return controller;
}
