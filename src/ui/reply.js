/**
 * Native <dialog> response & keepsake wish composer.
 * Honest behavior:
 * - If rsvpUrl is configured: offers direct link to official RSVP form + compose/copy/download note.
 * - If email is configured: opens pre-filled mailto: draft + compose/copy/download note.
 * - If neither is configured: explicitly states no automatic server submission occurs,
 *   allowing the guest to compose, copy, or download a personal reply card (.txt).
 */

const ATTENDANCE_LABELS = {
  attending: 'Mình sẽ đến chung vui cùng bạn',
  wishes: 'Mình xin gửi lời chúc từ xa',
  tentative: 'Mình sẽ xác nhận lại lịch sớm',
};

function sanitizeFilenameSegment(value) {
  const normalized = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return normalized || 'khach-moi';
}

export function composeReplyDocument(formValues, state) {
  const guestName = formValues.guestName.trim() || 'Một người bạn thân mến';
  const attendanceText = ATTENDANCE_LABELS[formValues.attendance] || ATTENDANCE_LABELS.attending;
  const guestsCount = formValues.guestsCount || '1';
  const message = formValues.message.trim();
  const recipient = state.name
    ? `${state.name} (Tân cử nhân Khóa ${state.year})`
    : `Tân cử nhân Khóa ${state.year}`;

  const timestamp = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  const lines = [
    '========================================',
    'THIỆP HỒI ÂM & LỜI CHÚC TỐT NGHIỆP',
    '========================================',
    `Gửi: ${recipient}`,
    `Từ: ${guestName}`,
    `Phản hồi: ${attendanceText}`,
  ];

  if (formValues.attendance === 'attending') {
    lines.push(`Số lượng dự kiến: ${guestsCount} người`);
  }

  lines.push(`Soạn lúc: ${timestamp}`, '');

  if (message) {
    lines.push('Lời nhắn gửi:', message, '');
  } else {
    lines.push('Lời nhắn gửi:', 'Chúc bạn một lễ tốt nghiệp thật trọn vẹn và một chương mới rực rỡ!', '');
  }

  lines.push('— Một chương mới. Có bạn, trọn vẹn hơn. —');

  return {
    subject: `Phản hồi thiệp mời lễ tốt nghiệp ${state.year} — ${guestName}`,
    text: lines.join('\n'),
    filename: `hoi-am-tot-nghiep-${sanitizeFilenameSegment(guestName)}.txt`,
  };
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } finally {
    textarea.remove();
  }
  return copied;
}

export function initReplyDialog({ dialog, state, notify }) {
  if (!dialog) return { open: () => {} };

  const form = dialog.querySelector('#reply-form');
  const nameInput = dialog.querySelector('#guest-name');
  const attendanceInputs = dialog.querySelectorAll('input[name="attendance"]');
  const guestsWrap = dialog.querySelector('#guests-count-wrap');
  const guestsSelect = dialog.querySelector('#guests-count');
  const messageInput = dialog.querySelector('#guest-message');
  const modeNotice = dialog.querySelector('#reply-mode-notice');
  const modeBadge = dialog.querySelector('#reply-mode-badge');
  const previewText = dialog.querySelector('#reply-preview-text');
  const primarySubmitBtn = dialog.querySelector('#reply-primary-action');
  const copyBtn = dialog.querySelector('#reply-copy-btn');
  const downloadBtn = dialog.querySelector('#reply-download-btn');
  const closeBtns = dialog.querySelectorAll('[data-close-dialog]');
  const statusInline = dialog.querySelector('#reply-inline-status');

  let lastTrigger = null;

  function setInlineStatus(text, isError = false) {
    if (!statusInline) return;
    statusInline.textContent = text;
    statusInline.dataset.tone = isError ? 'error' : 'ok';
  }

  function getSelectedAttendance() {
    const checked = Array.from(attendanceInputs).find((input) => input.checked);
    return checked ? checked.value : 'attending';
  }

  function getFormValues() {
    return {
      guestName: nameInput ? nameInput.value : '',
      attendance: getSelectedAttendance(),
      guestsCount: guestsSelect ? guestsSelect.value : '1',
      message: messageInput ? messageInput.value : '',
    };
  }

  function syncGuestsVisibility() {
    if (!guestsWrap) return;
    const attending = getSelectedAttendance() === 'attending';
    guestsWrap.hidden = !attending;
  }

  function updatePreview() {
    const doc = composeReplyDocument(getFormValues(), state);
    if (previewText) {
      previewText.textContent = doc.text;
    }
    return doc;
  }

  function configureChannelMode() {
    if (!modeNotice || !primarySubmitBtn || !modeBadge) return;

    if (state.responseMode === 'rsvpUrl') {
      modeBadge.textContent = 'Cổng xác nhận trực tuyến';
      modeNotice.textContent =
        'Thiệp đã kết nối biểu mẫu xác nhận tham dự. Bạn có thể mở liên kết chính thức ngay bên dưới, đồng thời sao chép hoặc tải lời chúc để lưu kỷ niệm.';
      primarySubmitBtn.hidden = false;
      primarySubmitBtn.textContent = 'Mở trang xác nhận tham dự';
      primarySubmitBtn.dataset.mode = 'rsvpUrl';
      if (downloadBtn) {
        downloadBtn.classList.remove('btn-primary');
        downloadBtn.classList.add('btn-secondary');
      }
    } else if (state.responseMode === 'email') {
      modeBadge.textContent = 'Gửi qua Email';
      modeNotice.textContent = `Nhấn gửi sẽ mở ứng dụng email của bạn với nội dung đã soạn sẵn gửi tới ${state.email}. Không có dữ liệu nào bị gửi ngầm trên trang web này.`;
      primarySubmitBtn.hidden = false;
      primarySubmitBtn.textContent = 'Mở ứng dụng Email để gửi';
      primarySubmitBtn.dataset.mode = 'email';
      if (downloadBtn) {
        downloadBtn.classList.remove('btn-primary');
        downloadBtn.classList.add('btn-secondary');
      }
    } else {
      modeBadge.textContent = 'Soạn & lưu cục bộ · Không gửi tự động';
      modeNotice.textContent =
        'Chưa có địa chỉ email hoặc cổng RSVP nào được cấu hình, nên trang này không gửi phản hồi lên máy chủ. Hãy soạn lời nhắn rồi sao chép để gửi trực tiếp cho tân cử nhân, hoặc tải xuống tệp thiệp hồi âm (.txt).';
      primarySubmitBtn.hidden = true;
      primarySubmitBtn.dataset.mode = 'compose';
      if (downloadBtn) {
        downloadBtn.classList.remove('btn-secondary');
        downloadBtn.classList.add('btn-primary');
      }
    }
  }

  function validateGuestName() {
    if (!nameInput) return true;
    const hasName = nameInput.value.trim().length > 0;
    if (!hasName) {
      setInlineStatus('Vui lòng nhập tên của bạn để lời hồi âm được rõ ràng hơn.', true);
      nameInput.focus();
      return false;
    }
    return true;
  }

  function open(triggerEl = null) {
    lastTrigger = triggerEl || document.activeElement;
    configureChannelMode();
    syncGuestsVisibility();
    updatePreview();
    setInlineStatus('');

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    window.requestAnimationFrame(() => {
      if (nameInput) {
        nameInput.focus();
      }
    });
  }

  function close() {
    if (dialog.open) {
      dialog.close();
    }
  }

  dialog.addEventListener('close', () => {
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

  closeBtns.forEach((btn) => {
    btn.addEventListener('click', () => close());
  });

  attendanceInputs.forEach((input) => {
    input.addEventListener('change', () => {
      syncGuestsVisibility();
      updatePreview();
    });
  });

  [nameInput, guestsSelect, messageInput].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => {
      setInlineStatus('');
      updatePreview();
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      if (!validateGuestName()) return;
      const doc = updatePreview();
      try {
        const ok = await copyToClipboard(doc.text);
        if (ok) {
          setInlineStatus('Đã sao chép lời hồi âm. Bạn có thể dán gửi trực tiếp qua tin nhắn.');
          notify('Đã sao chép lời hồi âm vào bộ nhớ tạm.');
        } else {
          setInlineStatus('Trình duyệt chặn sao chép tự động. Bạn hãy tải tệp .txt bên cạnh nhé.', true);
        }
      } catch {
        setInlineStatus('Không thể sao chép tự động. Bạn có thể chọn tải tệp .txt.', true);
      }
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      if (!validateGuestName()) return;
      const doc = updatePreview();
      downloadTextFile(doc.filename, doc.text);
      setInlineStatus(`Đã tải tệp ${doc.filename} về máy (không có dữ liệu nào được gửi lên mạng).`);
      notify('Đã tải xuống tệp thiệp hồi âm (.txt).');
    });
  }

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.responseMode === 'rsvpUrl' && state.rsvpUrl) {
        window.open(state.rsvpUrl, '_blank', 'noopener,noreferrer');
        setInlineStatus('Đã mở trang xác nhận tham dự trong thẻ mới.');
        notify('Đã mở liên kết xác nhận tham dự.');
        return;
      }

      if (state.responseMode === 'email' && state.email) {
        if (!validateGuestName()) return;
        const doc = updatePreview();
        const mailto = `mailto:${encodeURIComponent(state.email)}?subject=${encodeURIComponent(
          doc.subject
        )}&body=${encodeURIComponent(doc.text)}`;
        window.location.href = mailto;
        setInlineStatus(`Đang mở ứng dụng email để gửi tới ${state.email}.`);
        notify('Đang mở ứng dụng email với nội dung đã soạn.');
        return;
      }

      // Fallback if submitted via Enter key in local-only mode: download or remind honestly.
      if (!validateGuestName()) return;
      const doc = updatePreview();
      downloadTextFile(doc.filename, doc.text);
      setInlineStatus(
        'Chưa cấu hình kênh gửi tự động — lời nhắn của bạn vừa được tải xuống dạng tệp .txt.'
      );
      notify('Đã tải tệp thiệp hồi âm (.txt).');
    });
  }

  return { open, close };
}
