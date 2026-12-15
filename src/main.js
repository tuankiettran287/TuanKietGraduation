import './style.css';
import { invitation } from './config.js';
import {
  CEREMONY_TIME_ZONE_LABEL,
  buildShareSummary,
  getCountdownParts,
  getNextCountdownDelayMs,
  resolveInvitationState,
} from './ui/format.js';
import { buildGoogleCalendarUrl, downloadCalendarFile } from './ui/calendar.js';
import { copyToClipboard, createDialogController } from './ui/reply.js';
import {
  getCardModel,
  isLocalhostUrl,
  parseInvitationPersonalization,
} from './ui/templates.js';
import { setupEnvelope } from './ui/envelope.js';

const state = resolveInvitationState(invitation);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const personalization = parseInvitationPersonalization(window.location.search);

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
  }, 3800);
}

function setText(selector, text) {
  const el = document.querySelector(selector);
  if (el) el.textContent = text;
  return el;
}

/* ==========================================================================
   DOM Hydration from src/config.js + Incoming URL Personalization
   (strictly textContent, zero raw HTML injection)
   ========================================================================== */

let envelopeController = null;

function applyPersonalizationToPage() {
  const card = getCardModel(state, personalization);
  document.body.dataset.template = personalization.templateId;

  const pageTitle = personalization.hasExplicitRecipient
    ? `${card.salutation} ${card.recipient} · Thiệp mời lễ tốt nghiệp của ${card.hostName}`
    : state.name
    ? `${state.name} · Thiệp mời lễ tốt nghiệp ${state.year}`
    : `Thiệp mời lễ tốt nghiệp · Khóa ${state.year}`;
  document.title = pageTitle;

  setText('#hero-kicker-text', card.kicker);
  setText('#invite-salutation-prefix', card.salutation);
  setText('#invite-recipient-name', card.recipient);
  setText('#hero-invitation', card.bodyText);
  setText('#note-signature-closing', card.closing);

  const heroCard = document.querySelector('#guest-invitation-card');
  if (heroCard) {
    heroCard.dataset.template = personalization.templateId;
  }

  envelopeController?.updatePersonalization({
    recipient: card.recipient,
    salutation: card.salutation,
  });

  return card;
}

function hydrateInvitationContent() {
  const displayName = state.name || `Tân cử nhân Khóa ${state.year}`;

  setText('#brand-name', state.name || 'Thiệp tốt nghiệp');
  setText('#brand-year', state.year);

  const headingEl = setText('#hero-heading', state.name || 'Đang cập nhật');
  headingEl?.classList.toggle('is-pending', !state.name);

  const academicParts = [state.major, state.school].filter(Boolean);
  setText(
    '#hero-academic',
    academicParts.length ? academicParts.join(' — ') : `Khóa tốt nghiệp ${state.year}`
  );

  const portraitImg = document.querySelector('#hero-portrait-img');
  if (portraitImg) {
    portraitImg.src = state.portrait;
    if (state.name) {
      portraitImg.alt = `Chân dung tốt nghiệp của ${state.name} trong lễ phục cử nhân ${state.school || ''}`.trim();
    }
  }
  setText('#hero-portrait-caption', `${displayName} · Khóa ${state.year}`);
  setText('#letter-signature-name', displayName);
  setText(
    '#letter-signature-sub',
    academicParts.length
      ? `Tân cử nhân · ${academicParts.join(' · ')}`
      : `Tân cử nhân · Khóa ${state.year}`
  );
  setText(
    '#footer-title',
    [displayName, `Lễ tốt nghiệp ${state.year}`, state.school].filter(Boolean).join(' · ')
  );

  // Date & Calendar
  const ceremonyHeading = document.querySelector('#ceremony-heading');
  const heroDateEl = document.querySelector('#hero-date');
  const heroDateTimeEl = document.querySelector('#hero-date-time');
  const heroDateSubEl = document.querySelector('#hero-date-sub');
  const heroQuickTimeEl = document.querySelector('#hero-quick-time');
  const heroCalendarBtn = document.querySelector('#hero-calendar-btn');
  const heroCalendarHint = document.querySelector('#hero-calendar-hint');
  const detailsIcsBtn = document.querySelector('#details-ics-btn');
  const detailsGcalLink = document.querySelector('#details-gcal-link');
  const calendarFootnote = document.querySelector('#calendar-footnote');

  if (state.hasDate && state.dateParts) {
    const dottedDate = `${state.dateParts.day}.${state.dateParts.month}.${state.dateParts.year}`;
    if (ceremonyHeading) {
      ceremonyHeading.textContent = dottedDate;
      ceremonyHeading.classList.remove('is-pending');
    }
    if (heroDateEl) {
      heroDateEl.textContent = state.dateParts.fullDate;
      heroDateEl.classList.remove('is-pending');
    }
    if (heroDateTimeEl) {
      heroDateTimeEl.textContent = state.dateParts.startTime;
      heroDateTimeEl.classList.remove('is-pending');
    }
    if (heroDateSubEl) {
      heroDateSubEl.textContent = CEREMONY_TIME_ZONE_LABEL;
    }
    if (heroQuickTimeEl) {
      heroQuickTimeEl.textContent = `${state.dateParts.startTime} · ${state.dateParts.fullDate}`;
    }
    if (heroCalendarBtn) {
      heroCalendarBtn.disabled = false;
      heroCalendarBtn.hidden = false;
    }
    if (heroCalendarHint) heroCalendarHint.hidden = true;
    if (detailsIcsBtn) detailsIcsBtn.disabled = false;
    if (detailsGcalLink) {
      detailsGcalLink.href = buildGoogleCalendarUrl(state, window.location.href);
      detailsGcalLink.target = '_blank';
      detailsGcalLink.rel = 'noopener noreferrer';
      detailsGcalLink.classList.remove('is-disabled');
      detailsGcalLink.removeAttribute('aria-disabled');
      detailsGcalLink.removeAttribute('tabindex');
    }
    if (calendarFootnote) {
      if (state.endDate) {
        calendarFootnote.hidden = true;
        calendarFootnote.textContent = '';
      } else {
        calendarFootnote.hidden = false;
        calendarFootnote.textContent = 'Khung tạm 2 giờ 30 phút (giờ kết thúc mở).';
      }
    }
  } else {
    if (ceremonyHeading) {
      ceremonyHeading.textContent = 'Đang cập nhật';
      ceremonyHeading.classList.add('is-pending');
    }
    if (heroDateEl) {
      heroDateEl.textContent = 'Ngày lễ đang cập nhật';
      heroDateEl.classList.add('is-pending');
    }
    if (heroDateTimeEl) {
      heroDateTimeEl.textContent = '--:--';
      heroDateTimeEl.classList.add('is-pending');
    }
    if (heroDateSubEl) heroDateSubEl.textContent = CEREMONY_TIME_ZONE_LABEL;
    if (heroQuickTimeEl) heroQuickTimeEl.textContent = 'Thời gian đang cập nhật';
    if (heroCalendarBtn) {
      heroCalendarBtn.disabled = true;
      heroCalendarBtn.hidden = true;
    }
    if (heroCalendarHint) heroCalendarHint.hidden = false;
    if (detailsIcsBtn) detailsIcsBtn.disabled = true;
    if (detailsGcalLink) {
      detailsGcalLink.href = '#ceremony';
      detailsGcalLink.classList.add('is-disabled');
      detailsGcalLink.setAttribute('aria-disabled', 'true');
      detailsGcalLink.setAttribute('tabindex', '-1');
    }
    if (calendarFootnote) {
      calendarFootnote.hidden = true;
      calendarFootnote.textContent = '';
    }
  }

  // Venue & Maps
  setText('#hero-quick-venue', state.venue || 'Địa điểm đang cập nhật');

  const detailVenueEl = setText('#detail-venue', state.venue || 'Đang cập nhật');
  detailVenueEl?.classList.toggle('is-pending', !state.venue);
  setText('#detail-address', state.address || 'Địa chỉ chi tiết sẽ được cập nhật sớm.');
  setText('#map-fallback-venue', state.venue || 'Địa điểm buổi lễ');
  setText('#map-fallback-address', state.address || 'Đang cập nhật');
  setText(
    '#map-footer-text',
    state.venue ? `Google Maps · ${state.venue}` : 'Bản đồ tương tác Google Maps'
  );

  const mapLinks = ['#detail-map-link', '#map-fallback-link', '#map-external-inline'];
  mapLinks.forEach((sel) => {
    const link = document.querySelector(sel);
    if (!link) return;
    if (state.mapsUrl) {
      link.href = state.mapsUrl;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  });

  const copyAddrBtn = document.querySelector('#btn-copy-address');
  if (copyAddrBtn) {
    copyAddrBtn.hidden = !(state.venue || state.address);
  }

  return applyPersonalizationToPage();
}

/* ==========================================================================
   Live Countdown Timer (Vietnam time, 1-second updates from Date.now())
   ========================================================================== */

let countdownTimerId = null;
let countdownListenersBound = false;

function clearCountdownTimer() {
  if (countdownTimerId !== null) {
    window.clearTimeout(countdownTimerId);
    countdownTimerId = null;
  }
}

function renderCountdown(nowMs = Date.now()) {
  const daysEl = document.querySelector('#cd-days');
  const hoursEl = document.querySelector('#cd-hours');
  const minutesEl = document.querySelector('#cd-minutes');
  const secondsEl = document.querySelector('#cd-seconds');
  const noteEl = document.querySelector('#countdown-note');

  if (!state.hasDate || !state.startDate) {
    if (daysEl) daysEl.textContent = '--';
    if (hoursEl) hoursEl.textContent = '--';
    if (minutesEl) minutesEl.textContent = '--';
    if (secondsEl) secondsEl.textContent = '--';
    if (noteEl) noteEl.textContent = 'Chờ cập nhật lịch lễ';
    return { isPast: true };
  }

  const parts = getCountdownParts(state.startDate, nowMs);
  if (parts.isPast) {
    if (daysEl) daysEl.textContent = '00';
    if (hoursEl) hoursEl.textContent = '00';
    if (minutesEl) minutesEl.textContent = '00';
    if (secondsEl) secondsEl.textContent = '00';
    if (noteEl) noteEl.textContent = 'Ngày lễ tốt nghiệp đã đến!';
    return parts;
  }

  if (daysEl) daysEl.textContent = String(parts.days).padStart(2, '0');
  if (hoursEl) hoursEl.textContent = String(parts.hours).padStart(2, '0');
  if (minutesEl) minutesEl.textContent = String(parts.minutes).padStart(2, '0');
  if (secondsEl) secondsEl.textContent = String(parts.seconds).padStart(2, '0');
  if (noteEl) {
    noteEl.textContent = state.dateParts?.startTime
      ? `Đếm ngược tới giờ hẹn ${state.dateParts.startTime}`
      : 'Đếm ngược tới buổi lễ';
  }
  return parts;
}

function syncCountdown() {
  clearCountdownTimer();
  const nowMs = Date.now();
  const parts = renderCountdown(nowMs);
  if (!state.hasDate || !state.startDate || parts.isPast) {
    return;
  }
  const delayMs = getNextCountdownDelayMs(state.startDate, nowMs);
  if (delayMs !== null) {
    countdownTimerId = window.setTimeout(syncCountdown, delayMs);
  }
}

function setupCountdown() {
  syncCountdown();
  if (countdownListenersBound) return;
  countdownListenersBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncCountdown();
    } else {
      clearCountdownTimer();
    }
  });

  window.addEventListener('pageshow', () => {
    syncCountdown();
  });
}

/* ==========================================================================
   Embedded Google Map with Load Handling & Honest Fallback
   ========================================================================== */

function setupVenueMap() {
  const shell = document.querySelector('#venue-map-shell');
  const frame = document.querySelector('#venue-map-frame');
  const loadingEl = document.querySelector('#venue-map-loading');
  const fallbackEl = document.querySelector('#venue-map-fallback');
  const fallbackNote = document.querySelector('#map-fallback-note');

  if (!shell || !frame || !loadingEl || !fallbackEl) return;

  let loadStarted = false;
  let settled = false;
  let loadTimeout = null;
  let mapObserver = null;
  let dimensionWaitFrame = null;

  function clearLoadTimeout() {
    if (loadTimeout !== null) {
      window.clearTimeout(loadTimeout);
      loadTimeout = null;
    }
  }

  function clearDimensionWait() {
    if (dimensionWaitFrame !== null) {
      window.cancelAnimationFrame(dimensionWaitFrame);
      dimensionWaitFrame = null;
    }
  }

  // Keep the iframe in layout (never display:none) so Google Maps never initializes
  // into a collapsed 0x0 viewport; visually mask via overlay + opacity when in fallback.
  function showMapFallback(reason) {
    clearLoadTimeout();
    loadingEl.hidden = true;
    fallbackEl.hidden = false;
    shell.classList.add('is-fallback');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    if (fallbackNote && reason) fallbackNote.textContent = reason;
  }

  function revealLoadedMap() {
    settled = true;
    clearLoadTimeout();
    loadingEl.hidden = true;
    fallbackEl.hidden = true;
    shell.classList.remove('is-fallback');
    frame.removeAttribute('aria-hidden');
    frame.removeAttribute('tabindex');
    frame.classList.add('is-loaded');
  }

  document.querySelector('#btn-copy-address')?.addEventListener('click', async () => {
    const fullAddress = [state.venue, state.address].filter(Boolean).join(', ');
    if (!fullAddress) return;
    const copied = await copyToClipboard(fullAddress);
    notify(
      copied
        ? 'Đã sao chép địa chỉ tổ chức lễ.'
        : 'Không thể tự động sao chép địa chỉ trên trình duyệt này.'
    );
  });

  if (!state.mapsEmbedUrl) {
    showMapFallback('Chưa có địa điểm để hiển thị bản đồ nhúng.');
    return;
  }

  frame.title = state.venue
    ? `Bản đồ vị trí ${state.venue}`
    : 'Bản đồ địa điểm tổ chức lễ tốt nghiệp';

  frame.addEventListener('load', () => {
    if (!loadStarted) return;
    revealLoadedMap();
  });

  frame.addEventListener('error', () => {
    if (!loadStarted) return;
    settled = true;
    frame.classList.remove('is-loaded');
    showMapFallback(
      'Không thể tải bản đồ nhúng Google Maps lúc này. Bạn có thể mở trực tiếp liên kết chỉ đường bên dưới.'
    );
  });

  function startMapLoadWithStableBox() {
    if (loadStarted) return;

    if (navigator.onLine === false) {
      showMapFallback(
        'Thiết bị đang ngoại tuyến nên không thể tải bản đồ Google Maps. Bạn vẫn có thể xem địa chỉ hoặc mở chỉ đường khi có mạng.'
      );
      return;
    }

    clearDimensionWait();
    let attempts = 0;

    const assignWhenReady = () => {
      dimensionWaitFrame = null;
      if (loadStarted) return;

      const rect = frame.getBoundingClientRect();
      if ((rect.width < 120 || rect.height < 120) && attempts < 20) {
        attempts += 1;
        dimensionWaitFrame = window.requestAnimationFrame(assignWhenReady);
        return;
      }

      loadStarted = true;
      settled = false;
      fallbackEl.hidden = true;
      loadingEl.hidden = false;
      shell.classList.remove('is-fallback');
      frame.removeAttribute('aria-hidden');
      frame.removeAttribute('tabindex');
      frame.loading = 'eager';

      clearLoadTimeout();
      loadTimeout = window.setTimeout(() => {
        if (!settled) {
          showMapFallback(
            'Bản đồ Google Maps phản hồi chậm hoặc bị chặn trên mạng hiện tại. Hãy mở trực tiếp bằng nút bên dưới để xem chỉ đường.'
          );
        }
      }, 9000);

      frame.src = state.mapsEmbedUrl;
    };

    dimensionWaitFrame = window.requestAnimationFrame(assignWhenReady);
  }

  function disconnectObserver() {
    if (mapObserver) {
      mapObserver.disconnect();
      mapObserver = null;
    }
  }

  if (navigator.onLine === false) {
    showMapFallback(
      'Thiết bị đang ngoại tuyến nên không thể tải bản đồ Google Maps. Bạn vẫn có thể xem địa chỉ hoặc mở chỉ đường khi có mạng.'
    );
  } else if (typeof IntersectionObserver === 'function') {
    mapObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          disconnectObserver();
          startMapLoadWithStableBox();
        }
      },
      { rootMargin: '480px 0px', threshold: 0 }
    );
    mapObserver.observe(shell);

    if (window.location.hash === '#venue') {
      disconnectObserver();
      startMapLoadWithStableBox();
    }
  } else {
    startMapLoadWithStableBox();
  }

  document.querySelectorAll('a[href="#venue"]').forEach((link) => {
    link.addEventListener('click', () => {
      disconnectObserver();
      startMapLoadWithStableBox();
    });
  });

  window.addEventListener('online', () => {
    if (!loadStarted && !settled) {
      disconnectObserver();
      startMapLoadWithStableBox();
    }
  });
}

/* ==========================================================================
   Ordinary Share, Copy Link & Native <dialog> Sheet
   ========================================================================== */

async function handleDirectCopyLink() {
  const url = window.location.href;
  const ok = await copyToClipboard(url);
  notify(
    ok
      ? 'Đã sao chép liên kết thiệp mời.'
      : 'Không thể tự động sao chép liên kết. Bạn có thể sao chép từ thanh địa chỉ.'
  );
}

function setupShareDialog() {
  const shareDialogEl = document.querySelector('#share-dialog');
  const shareUrlInput = document.querySelector('#share-url-input');
  const shareSummaryPre = document.querySelector('#share-summary-preview');
  const shareStatusEl = document.querySelector('#share-dialog-status');
  const shareLocalhostHint = document.querySelector('#share-localhost-hint');
  const shareCopyUrlBtn = document.querySelector('#share-dialog-copy-url');
  const shareCopySummaryBtn = document.querySelector('#share-dialog-copy-summary');

  function setShareStatus(text, isError = false) {
    if (!shareStatusEl) return;
    shareStatusEl.textContent = text;
    shareStatusEl.hidden = !text;
    shareStatusEl.dataset.tone = text ? (isError ? 'error' : 'ok') : '';
  }

  const shareDialog = createDialogController(shareDialogEl, {
    initialFocusSelector: '#share-dialog-copy-url',
    onOpen: () => {
      const url = window.location.href;
      const summary = buildShareSummary(state, url);
      if (shareUrlInput) {
        shareUrlInput.value = url;
        shareUrlInput.scrollLeft = 0;
      }
      if (shareSummaryPre) shareSummaryPre.textContent = summary.text;
      if (shareLocalhostHint) shareLocalhostHint.hidden = !isLocalhostUrl(url);
      setShareStatus('');
      const scrollBody = shareDialogEl?.querySelector('.dialog-scroll-body');
      if (scrollBody) scrollBody.scrollTop = 0;
    },
  });

  shareCopyUrlBtn?.addEventListener('click', async () => {
    const ok = await copyToClipboard(window.location.href);
    setShareStatus(
      ok
        ? 'Đã sao chép liên kết thiệp mời vào bộ nhớ tạm.'
        : 'Không thể tự động sao chép. Hãy chọn và sao chép liên kết phía trên.',
      !ok
    );
    if (ok) notify('Đã sao chép liên kết thiệp mời.');
  });

  shareCopySummaryBtn?.addEventListener('click', async () => {
    const summary = buildShareSummary(state, window.location.href);
    const ok = await copyToClipboard(summary.text);
    setShareStatus(
      ok
        ? 'Đã sao chép đầy đủ nội dung tóm tắt lời mời.'
        : 'Trình duyệt chặn sao chép tự động.',
      !ok
    );
    if (ok) notify('Đã sao chép nội dung lời mời.');
  });

  async function handleShareInvitation(triggerBtn) {
    const pageUrl = window.location.href;
    const summary = buildShareSummary(state, pageUrl);

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: summary.title,
          text: summary.text,
          url: pageUrl,
        });
        notify('Đã chia sẻ thiệp mời.');
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') {
          notify('Đã hủy chia sẻ thiệp.');
          return;
        }
      }
    }

    shareDialog.open(triggerBtn);
  }

  const heroShareBtn = document.querySelector('#hero-share-btn');
  heroShareBtn?.addEventListener('click', () => handleShareInvitation(heroShareBtn));
  document.querySelector('#footer-copy-link-btn')?.addEventListener('click', handleDirectCopyLink);

  return { shareDialog };
}

/* ==========================================================================
   Calendar Actions & Bootstrap
   ========================================================================== */

function handleIcsDownload() {
  if (!state.hasDate) {
    notify('Ngày giờ buổi lễ đang được cập nhật.');
    return;
  }
  const ok = downloadCalendarFile(state, window.location.href);
  if (ok) {
    notify('Đã tải tệp lịch (.ics).');
  }
}

function bootstrap() {
  const card = hydrateInvitationContent();
  envelopeController = setupEnvelope({
    recipient: card.recipient,
    salutation: card.salutation,
  });
  document.querySelector('#envelope-scene')?.addEventListener('click', () => {
    document.querySelector('#envelope-open-btn')?.click();
  });

  setupCountdown();
  setupVenueMap();
  setupShareDialog();

  document.querySelector('#hero-calendar-btn')?.addEventListener('click', handleIcsDownload);
  document.querySelector('#details-ics-btn')?.addEventListener('click', handleIcsDownload);

  reducedMotionQuery.addEventListener('change', () => {
    applyPersonalizationToPage();
  });

  window.addEventListener('beforeunload', () => {
    clearCountdownTimer();
  });
}

bootstrap();
