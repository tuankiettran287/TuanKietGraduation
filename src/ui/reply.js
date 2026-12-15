/**
 * Robust clipboard copy and accessible native <dialog> helpers.
 */

export async function copyToClipboard(text) {
  const value = String(text ?? '');
  if (!value) return false;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to legacy selection copy fallback.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);

  const active = document.activeElement;
  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, value.length);

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    textarea.remove();
    if (active && typeof active.focus === 'function') {
      active.focus({ preventScroll: true });
    }
  }
  return copied;
}

/**
 * Accessible controller for a native <dialog> element:
 * - Restores focus to the triggering element on close (including Escape or backdrop click).
 * - Focuses the requested initial focus selector (or first focusable element) on open.
 */
export function createDialogController(
  dialog,
  { initialFocusSelector = '', onOpen = null, onClose = null } = {}
) {
  if (!dialog) {
    return { open: () => {}, close: () => {}, isOpen: () => false };
  }

  let lastTrigger = null;

  function focusInitialTarget() {
    const target =
      (initialFocusSelector && dialog.querySelector(initialFocusSelector)) ||
      dialog.querySelector(
        'button:not([disabled]):not([hidden]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
    if (target && typeof target.focus === 'function') {
      target.focus();
    }
  }

  function open(triggerEl = null) {
    lastTrigger = triggerEl || globalThis.document?.activeElement || null;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    if (typeof onOpen === 'function') {
      onOpen();
    }
    if (typeof globalThis.requestAnimationFrame === 'function') {
      globalThis.requestAnimationFrame(focusInitialTarget);
    } else {
      focusInitialTarget();
    }
  }

  function close() {
    if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
        dialog.dispatchEvent(new Event('close'));
      }
    }
  }

  dialog.addEventListener('close', () => {
    if (typeof onClose === 'function') {
      onClose();
    }
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      close();
    }
  });

  dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => close());
  });

  return {
    open,
    close,
    isOpen: () => Boolean(dialog.open),
  };
}
