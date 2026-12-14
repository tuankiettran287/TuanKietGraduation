import './style.css';
import { invitation } from './config.js';
import {
  CEREMONY_TIME_ZONE_LABEL,
  buildShareSummary,
  getCountdownParts,
  resolveInvitationState,
} from './ui/format.js';
import { buildGoogleCalendarUrl, downloadCalendarFile } from './ui/calendar.js';
import { copyToClipboard, initReplyDialog } from './ui/reply.js';

const state = resolveInvitationState(invitation);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ==========================================================================
   Toast Notifications (aria-live="polite")
   ========================================================================== */

const toastEl = document.querySelector('#toast-message');
let toastTimer = null;

function notify(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 3600);
}

/* ==========================================================================
   DOM Hydration from src/config.js (strictly textContent, zero fabricated facts)
   ========================================================================== */

function setText(selector, text) {
  const el = document.querySelector(selector);
  if (el) el.textContent = text;
  return el;
}

function hydrateInvitationContent() {
  const pageTitle = state.name
    ? `${state.name} · Thiệp mời lễ tốt nghiệp ${state.year}`
    : `Một chương mới · Thiệp mời lễ tốt nghiệp ${state.year}`;
  document.title = pageTitle;

  setText('#brand-monogram', state.monogram);
  setText('#brand-edition', `Khóa ${state.year}`);
  setText('#hero-edition-tag', `Ấn phẩm kỷ niệm · Khóa ${state.year}`);
  setText('#vitrine-year', state.year);
  setText('#folio-tz-label', CEREMONY_TIME_ZONE_LABEL);
  setText('#seal-monogram', state.monogram);
  setText('#footer-title', `Một chương mới · Thiệp mời lễ tốt nghiệp ${state.year}`);

  // Academic tag (school / major)
  const academicParts = [state.major, state.school].filter(Boolean);
  setText(
    '#hero-academic-tag',
    academicParts.length ? academicParts.join(' · ') : 'Trường & chuyên ngành đang cập nhật'
  );

  // Portrait images (letter + WebGL fallback)
  const portraitEls = [
    document.querySelector('#letter-portrait-img'),
    document.querySelector('#fallback-portrait-img'),
  ];
  portraitEls.forEach((img) => {
    if (!img) return;
    img.src = state.portrait;
    if (state.name) {
      img.alt = `Chân dung tốt nghiệp của ${state.name}`;
    }
  });
  setText(
    '#portrait-caption-title',
    state.name ? `${state.name} · Khóa ${state.year}` : `Chân dung kỷ niệm · Khóa ${state.year}`
  );

  // Hero ledger & details: Name
  const heroNameEl = setText('#hero-name', state.name || 'Đang cập nhật');
  heroNameEl?.classList.toggle('is-pending', !state.name);

  const detailNameEl = setText('#detail-name', state.name || 'Đang cập nhật');
  detailNameEl?.classList.toggle('is-pending', !state.name);

  setText(
    '#detail-academic',
    academicParts.length
      ? `${academicParts.join(' · ')} · Khóa ${state.year}`
      : `Trường và chuyên ngành đang cập nhật · Khóa ${state.year}`
  );

  // Letter signature
  setText('#letter-signature-name', state.name || `Tân cử nhân Khóa ${state.year}`);
  setText(
    '#letter-signature-sub',
    academicParts.length ? academicParts.join(' · ') : `Khóa tốt nghiệp ${state.year}`
  );

  // Hero ledger & details: Venue & Address & Maps
  const heroVenueText = state.venue || state.address || 'Đang cập nhật';
  const heroVenueEl = setText('#hero-venue', heroVenueText);
  heroVenueEl?.classList.toggle('is-pending', !(state.venue || state.address));

  const detailVenueEl = setText('#detail-venue', state.venue || 'Đang cập nhật');
  detailVenueEl?.classList.toggle('is-pending', !state.venue);

  setText(
    '#detail-address',
    state.address || 'Địa chỉ chi tiết sẽ được thông báo ngay khi có lịch chính thức.'
  );

  const mapLink = document.querySelector('#detail-map-link');
  const mapPending = document.querySelector('#detail-map-pending');
  if (mapLink && mapPending) {
    if (state.mapsUrl) {
      mapLink.href = state.mapsUrl;
      mapLink.hidden = false;
      mapPending.hidden = true;
    } else {
      mapLink.hidden = true;
      mapPending.hidden = false;
    }
  }

  // Hero ledger & Details: Date & Calendar controls
  const heroDateEl = document.querySelector('#hero-date');
  const heroCalendarBtn = document.querySelector('#hero-calendar-btn');
  const heroCalendarHint = document.querySelector('#hero-calendar-hint');
  const dateStatusPill = document.querySelector('#date-status-pill');
  const dateDisplay = document.querySelector('#date-folio-heading');
  const dateSub = document.querySelector('#date-folio-sub');
  const detailsIcsBtn = document.querySelector('#details-ics-btn');
  const detailsGcalLink = document.querySelector('#details-gcal-link');

  if (state.hasDate && state.dateParts) {
    if (heroDateEl) {
      heroDateEl.textContent = `${state.dateParts.fullDate} · ${state.dateParts.startTime}`;
      heroDateEl.classList.remove('is-pending');
    }
    if (dateStatusPill) {
      dateStatusPill.textContent = 'Đã xác nhận lịch lễ';
      dateStatusPill.classList.add('is-confirmed');
    }
    if (dateDisplay) {
      dateDisplay.textContent = state.dateParts.compactDate;
    }
    if (dateSub) {
      dateSub.textContent = `${state.dateParts.weekday} · ${state.dateParts.timeRange}`;
    }
    if (heroCalendarBtn) {
      heroCalendarBtn.disabled = false;
      heroCalendarBtn.hidden = false;
      heroCalendarBtn.removeAttribute('aria-describedby');
    }
    if (heroCalendarHint) {
      heroCalendarHint.hidden = true;
    }
    if (detailsIcsBtn) {
      detailsIcsBtn.disabled = false;
    }
    if (detailsGcalLink) {
      const gcalUrl = buildGoogleCalendarUrl(state, window.location.href);
      detailsGcalLink.href = gcalUrl;
      detailsGcalLink.target = '_blank';
      detailsGcalLink.rel = 'noopener noreferrer';
      detailsGcalLink.classList.remove('is-disabled');
      detailsGcalLink.removeAttribute('aria-disabled');
      detailsGcalLink.removeAttribute('tabindex');
    }
  } else {
    if (heroDateEl) {
      heroDateEl.textContent = 'Đang cập nhật';
      heroDateEl.classList.add('is-pending');
    }
    if (heroCalendarBtn) {
      heroCalendarBtn.disabled = true;
      heroCalendarBtn.hidden = true;
      heroCalendarBtn.setAttribute('aria-describedby', 'hero-calendar-hint');
    }
    if (heroCalendarHint) {
      heroCalendarHint.hidden = false;
    }
    if (detailsIcsBtn) {
      detailsIcsBtn.disabled = true;
    }
    if (detailsGcalLink) {
      detailsGcalLink.href = '#details';
      detailsGcalLink.classList.add('is-disabled');
      detailsGcalLink.setAttribute('aria-disabled', 'true');
      detailsGcalLink.setAttribute('tabindex', '-1');
    }
  }

  // Response channel copy
  const detailContactTitle = document.querySelector('#detail-contact-title');
  const detailContactMeta = document.querySelector('#detail-contact-meta');
  const rsvpChannelPill = document.querySelector('#rsvp-channel-pill');
  const rsvpOpenBtn = document.querySelector('#rsvp-open-btn');

  if (state.responseMode === 'rsvpUrl') {
    if (detailContactTitle) detailContactTitle.textContent = 'Xác nhận tham dự trực tuyến';
    if (detailContactMeta) {
      detailContactMeta.textContent =
        'Bạn có thể mở biểu mẫu xác nhận chính thức hoặc soạn lời chúc kỷ niệm trong hộp thoại phản hồi.';
    }
    if (rsvpChannelPill) rsvpChannelPill.textContent = 'Sẵn sàng xác nhận tham dự qua cổng trực tuyến';
    if (rsvpOpenBtn) rsvpOpenBtn.textContent = 'Xác nhận tham dự & Gửi lời chúc';
  } else if (state.responseMode === 'email') {
    if (detailContactTitle) detailContactTitle.textContent = state.email;
    if (detailContactMeta) {
      detailContactMeta.textContent =
        'Phản hồi của bạn sẽ được soạn sẵn để mở qua ứng dụng email hoặc tải lưu dưới dạng tệp lời chúc.';
    }
    if (rsvpChannelPill) rsvpChannelPill.textContent = `Gửi lời nhắn qua email: ${state.email}`;
  } else {
    if (detailContactTitle) detailContactTitle.textContent = 'Thiệp hồi âm cá nhân';
    if (detailContactMeta) {
      detailContactMeta.textContent =
        'Soạn lời chúc, sao chép để gửi trực tiếp qua tin nhắn hoặc tải xuống tệp thiệp hồi âm (.txt).';
    }
    if (rsvpChannelPill) {
      rsvpChannelPill.textContent = 'Soạn & tải thiệp hồi âm trực tiếp trên thiết bị của bạn';
    }
  }
}

/* ==========================================================================
   Countdown Timer (active only when ceremony date is valid)
   ========================================================================== */

let countdownTimerId = null;

function renderCountdown() {
  const daysEl = document.querySelector('#cd-days');
  const hoursEl = document.querySelector('#cd-hours');
  const minutesEl = document.querySelector('#cd-minutes');
  const noteEl = document.querySelector('#countdown-note');

  if (!state.hasDate || !state.startDate) {
    if (daysEl) daysEl.textContent = '--';
    if (hoursEl) hoursEl.textContent = '--';
    if (minutesEl) minutesEl.textContent = '--';
    return;
  }

  const parts = getCountdownParts(state.startDate);
  if (parts.isPast) {
    if (daysEl) daysEl.textContent = '00';
    if (hoursEl) hoursEl.textContent = '00';
    if (minutesEl) minutesEl.textContent = '00';
    if (noteEl) noteEl.textContent = 'Ngày lễ tốt nghiệp đã đến — chúc mừng cột mốc đáng nhớ!';
    return;
  }

  if (daysEl) daysEl.textContent = String(parts.days).padStart(2, '0');
  if (hoursEl) hoursEl.textContent = String(parts.hours).padStart(2, '0');
  if (minutesEl) minutesEl.textContent = String(parts.minutes).padStart(2, '0');
  if (noteEl) noteEl.textContent = 'Đếm ngược tới giờ khai mạc buổi lễ.';
}

function startCountdown() {
  window.clearInterval(countdownTimerId);
  renderCountdown();
  if (!state.hasDate) return;

  const intervalMs = reducedMotionQuery.matches ? 60000 : 15000;
  countdownTimerId = window.setInterval(renderCountdown, intervalMs);
}

/* ==========================================================================
   Share & Copy Link Actions
   ========================================================================== */

async function shareInvitation({ preferNativeShare = false } = {}) {
  const pageUrl = window.location.href;
  const summary = buildShareSummary(state, pageUrl);

  if (preferNativeShare && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: summary.title,
        text: summary.text,
        url: pageUrl,
      });
      notify('Đã mở bảng chia sẻ thiệp mời.');
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') {
        return;
      }
      // Fall through to clipboard copy if Web Share is unavailable or rejected.
    }
  }

  try {
    const copied = await copyToClipboard(pageUrl);
    if (copied) {
      notify('Đã sao chép liên kết thiệp mời vào bộ nhớ tạm.');
    } else {
      notify('Không thể tự động sao chép liên kết. Bạn có thể sao chép trực tiếp từ thanh địa chỉ.');
    }
  } catch {
    notify('Không thể tự động sao chép liên kết trên trình duyệt này.');
  }
}

/* ==========================================================================
   Calendar Export Actions
   ========================================================================== */

function handleIcsDownload() {
  if (!state.hasDate) {
    notify('Ngày giờ buổi lễ đang được cập nhật.');
    return;
  }
  const ok = downloadCalendarFile(state, window.location.href);
  if (ok) {
    notify('Đã tải tệp lịch (.ics) để thêm vào ứng dụng lịch của bạn.');
  }
}

/* ==========================================================================
   3D Graduate Figure Scene Integration (src/figure.js)
   ========================================================================== */

let sceneApi = null;
let sceneMountToken = 0;

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function setStageControlsEnabled(enabled) {
  const ids = ['#btn-figure-reset', '#btn-figure-celebrate', '#btn-figure-download'];
  ids.forEach((id) => {
    const btn = document.querySelector(id);
    if (btn) btn.disabled = !enabled;
  });
}

function showFigureFallback(reasonText) {
  const host = document.querySelector('#graduate-canvas-host');
  const fallback = document.querySelector('#figure-fallback');
  const dragHint = document.querySelector('#figure-drag-hint');
  const statusEl = document.querySelector('#figure-status');
  const noteEl = document.querySelector('#figure-fallback-note');

  if (fallback) fallback.hidden = false;
  if (dragHint) dragHint.hidden = true;
  if (statusEl) statusEl.textContent = 'Hiển thị ảnh kỷ niệm';
  if (noteEl && reasonText) noteEl.textContent = reasonText;
  if (host) host.dataset.state = 'fallback';
  setStageControlsEnabled(false);
  const downloadBtn = document.querySelector('#btn-figure-download');
  if (downloadBtn) downloadBtn.disabled = false;
}

async function initGraduateFigure() {
  const host = document.querySelector('#graduate-canvas-host');
  const statusEl = document.querySelector('#figure-status');
  const fallback = document.querySelector('#figure-fallback');
  const dragHint = document.querySelector('#figure-drag-hint');

  if (!host) return;

  const currentToken = ++sceneMountToken;

  if (sceneApi && typeof sceneApi.dispose === 'function') {
    try {
      sceneApi.dispose();
    } catch {
      // Ignore cleanup errors on remount.
    }
    sceneApi = null;
  }
  host.innerHTML = '';

  if (!supportsWebGL()) {
    showFigureFallback(
      'Trình duyệt hiện chưa bật WebGL 3D. Bạn vẫn có thể xem ảnh chân dung và toàn bộ thông tin thiệp mời.'
    );
    return;
  }

  if (fallback) fallback.hidden = true;
  if (dragHint) dragHint.hidden = false;
  if (statusEl) statusEl.textContent = 'Đang dựng mô hình 3D…';
  setStageControlsEnabled(false);

  try {
    const { mountGraduateScene } = await import('./figure.js');
    const handle = await Promise.resolve(
      mountGraduateScene(host, { reducedMotion: reducedMotionQuery.matches })
    );

    if (currentToken !== sceneMountToken) {
      handle?.dispose?.();
      return;
    }

    if (!handle || typeof handle.reset !== 'function') {
      throw new Error('Invalid graduate scene handle');
    }

    if (host.dataset.state === 'fallback') {
      sceneApi = handle;
      showFigureFallback('Khung hình 3D chưa khả dụng. Mời bạn xem ảnh kỷ niệm của mình.');
      return;
    }

    sceneApi = handle;
    if (statusEl) {
      statusEl.textContent = reducedMotionQuery.matches
        ? 'Sẵn sàng · Giảm chuyển động'
        : 'Sẵn sàng · Kéo để xoay';
    }
    setStageControlsEnabled(true);
  } catch {
    if (currentToken !== sceneMountToken) return;
    showFigureFallback(
      'Không thể khởi tạo khung hình 3D trên thiết bị này. Chuyển sang hiển thị ảnh chân dung kỷ niệm.'
    );
  }
}

function wireFigureControls() {
  const host = document.querySelector('#graduate-canvas-host');
  const dragHint = document.querySelector('#figure-drag-hint');
  const resetBtn = document.querySelector('#btn-figure-reset');
  const celebrateBtn = document.querySelector('#btn-figure-celebrate');
  const downloadBtn = document.querySelector('#btn-figure-download');

  if (host && dragHint) {
    host.addEventListener('graduate-status', (event) => {
      if (event.detail?.state === 'fallback') {
        showFigureFallback('Khung hình 3D tạm thời không khả dụng. Mời bạn xem ảnh kỷ niệm của mình.');
      }
    });
    host.addEventListener(
      'pointerdown',
      () => {
        dragHint.classList.add('is-interacted');
      },
      { passive: true }
    );
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!sceneApi || typeof sceneApi.reset !== 'function') return;
      sceneApi.reset();
      notify('Đã đưa mô hình 3D về góc nhìn chính diện.');
    });
  }

  if (celebrateBtn) {
    celebrateBtn.addEventListener('click', () => {
      if (!sceneApi || typeof sceneApi.celebrate !== 'function') return;
      sceneApi.celebrate();
      notify('Chúc mừng lễ tốt nghiệp!');
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener('click', async () => {
      if (!sceneApi || host?.dataset.state === 'fallback') {
        const link = document.createElement('a');
        link.href = '/models/graduate-figure.glb';
        link.download = 'graduate-figure.glb';
        document.body.append(link);
        link.click();
        link.remove();
        notify('Đang tải tệp mô hình 3D (.glb).');
        return;
      }
      if (typeof sceneApi.downloadModel !== 'function') return;
      const labelSpan = downloadBtn.querySelector('span');
      const originalLabel = labelSpan ? labelSpan.textContent : 'Tải mẫu 3D';
      downloadBtn.disabled = true;
      if (labelSpan) labelSpan.textContent = 'Đang xuất…';

      try {
        await Promise.resolve(sceneApi.downloadModel());
        notify('Đã xuất tệp mô hình 3D (.glb).');
      } catch {
        notify('Không thể xuất tệp mô hình 3D lúc này. Vui lòng thử lại.');
      } finally {
        downloadBtn.disabled = !sceneApi;
        if (labelSpan) labelSpan.textContent = originalLabel;
      }
    });
  }
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */

function bootstrap() {
  hydrateInvitationContent();
  startCountdown();
  wireFigureControls();
  initGraduateFigure();

  const replyDialog = initReplyDialog({
    dialog: document.querySelector('#reply-dialog'),
    state,
    notify,
  });

  document.querySelectorAll('[data-open-reply]').forEach((btn) => {
    btn.addEventListener('click', () => replyDialog.open(btn));
  });

  document
    .querySelector('#nav-share-btn')
    ?.addEventListener('click', () => shareInvitation({ preferNativeShare: false }));

  document
    .querySelector('#rsvp-copy-link-btn')
    ?.addEventListener('click', () => shareInvitation({ preferNativeShare: false }));

  document
    .querySelector('#hero-share-btn')
    ?.addEventListener('click', () => shareInvitation({ preferNativeShare: true }));

  document.querySelector('#hero-calendar-btn')?.addEventListener('click', handleIcsDownload);
  document.querySelector('#details-ics-btn')?.addEventListener('click', handleIcsDownload);

  reducedMotionQuery.addEventListener('change', () => {
    startCountdown();
    initGraduateFigure();
  });

  window.addEventListener('beforeunload', () => {
    window.clearInterval(countdownTimerId);
    sceneApi?.dispose?.();
  });
}

bootstrap();
