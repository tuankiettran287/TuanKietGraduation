/**
 * Safe formatting and validation utilities for invitation configuration.
 * Never fabricates missing personal details; empty fields resolve to explicit pending states.
 */

export function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isSafeHttpUrl(value) {
  const raw = cleanText(value);
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidEmail(value) {
  const raw = cleanText(value);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
}

export function parseValidDate(value) {
  const raw = cleanText(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const CEREMONY_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const CEREMONY_TIME_ZONE_LABEL = 'Giờ Việt Nam (GMT+7)';

const WEEKDAY_EN_TO_VI = {
  Sun: 'Chủ Nhật',
  Mon: 'Thứ Hai',
  Tue: 'Thứ Ba',
  Wed: 'Thứ Tư',
  Thu: 'Thứ Năm',
  Fri: 'Thứ Sáu',
  Sat: 'Thứ Bảy',
};

const ceremonyPartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: CEREMONY_TIME_ZONE,
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function getCeremonyDatePartsMap(date) {
  const map = {};
  for (const part of ceremonyPartsFormatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  return map;
}

export function formatTimeVi(date) {
  const parts = getCeremonyDatePartsMap(date);
  return `${parts.hour}:${parts.minute}`;
}

export function formatDatePartsVi(startDate, endDate = null) {
  const startParts = getCeremonyDatePartsMap(startDate);
  const weekday = WEEKDAY_EN_TO_VI[startParts.weekday] || '';
  const day = startParts.day;
  const month = startParts.month;
  const year = startParts.year;
  const startTime = `${startParts.hour}:${startParts.minute}`;
  const endTime = endDate && endDate.getTime() > startDate.getTime() ? formatTimeVi(endDate) : '';

  const timeRange = endTime ? `${startTime} – ${endTime}` : `Từ ${startTime}`;
  const fullDate = weekday ? `${weekday}, ${day}/${month}/${year}` : `${day}/${month}/${year}`;
  const compactDate = `${day} · Tháng ${Number(month)} · ${year}`;

  return {
    weekday,
    day,
    month,
    year,
    startTime,
    endTime,
    timeRange,
    fullDate,
    compactDate,
    timeZoneLabel: CEREMONY_TIME_ZONE_LABEL,
  };
}

export function formatTimestampVi(value) {
  const parsed = value instanceof Date ? value : parseValidDate(value);
  if (!parsed) return '';
  const parts = getCeremonyDatePartsMap(parsed);
  return `${parts.hour}:${parts.minute}, ${parts.day}/${parts.month}/${parts.year} (GMT+7)`;
}

export function getCountdownParts(targetDate, now = new Date()) {
  const targetMs = targetDate instanceof Date ? targetDate.getTime() : Number(targetDate);
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const diffMs = targetMs - nowMs;

  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.ceil(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isPast: false,
    days,
    hours,
    minutes,
    seconds,
  };
}

export function getNextCountdownDelayMs(targetDate, now = new Date()) {
  const targetMs = targetDate instanceof Date ? targetDate.getTime() : Number(targetDate);
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const diffMs = targetMs - nowMs;

  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return null;
  }

  const remainderMs = diffMs % 1000;
  return (remainderMs === 0 ? 1000 : remainderMs) + 20;
}

export function getMonogram(name, year) {
  const cleaned = cleanText(name);
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  const cleanYear = cleanText(year);
  return cleanYear ? cleanYear.slice(-2) : 'TN';
}

export function buildMapsEmbedUrl(venue, address) {
  const query = [cleanText(venue), cleanText(address)].filter(Boolean).join(', ');
  if (!query) return '';
  const params = new URLSearchParams({
    q: query,
    hl: 'vi',
    z: '16',
    output: 'embed',
  });
  return `https://maps.google.com/maps?${params.toString()}`;
}

export function resolveInvitationState(rawConfig = {}) {
  const name = cleanText(rawConfig.name);
  const school = cleanText(rawConfig.school);
  const major = cleanText(rawConfig.major);
  const year = cleanText(rawConfig.year) || '2026';
  const venue = cleanText(rawConfig.venue);
  const address = cleanText(rawConfig.address);
  const portrait = cleanText(rawConfig.portrait) || '/images/graduate-hero-v5-sash-layout.jpg';

  const startDate = parseValidDate(rawConfig.date);
  const parsedEnd = parseValidDate(rawConfig.endDate);
  const endDate =
    startDate && parsedEnd && parsedEnd.getTime() > startDate.getTime() ? parsedEnd : null;

  const officialCeremonyStart = parseValidDate(rawConfig.officialCeremonyStart);
  const parsedOfficialEnd = parseValidDate(rawConfig.officialCeremonyEnd);
  const officialCeremonyEnd =
    officialCeremonyStart &&
    parsedOfficialEnd &&
    parsedOfficialEnd.getTime() > officialCeremonyStart.getTime()
      ? parsedOfficialEnd
      : null;
  const officialCheckInRange = cleanText(rawConfig.officialCheckInRange);
  const officialTimeRange =
    officialCeremonyStart && officialCeremonyEnd
      ? `${formatTimeVi(officialCeremonyStart)} – ${formatTimeVi(officialCeremonyEnd)}`
      : '';

  const mapsUrl = isSafeHttpUrl(rawConfig.mapsUrl) ? cleanText(rawConfig.mapsUrl) : '';
  const configuredEmbed = isSafeHttpUrl(rawConfig.mapsEmbedUrl)
    ? cleanText(rawConfig.mapsEmbedUrl)
    : '';
  const mapsEmbedUrl = configuredEmbed || buildMapsEmbedUrl(venue, address);
  const rsvpUrl = isSafeHttpUrl(rawConfig.rsvpUrl) ? cleanText(rawConfig.rsvpUrl) : '';
  const email = isValidEmail(rawConfig.email) ? cleanText(rawConfig.email) : '';

  const dateParts = startDate ? formatDatePartsVi(startDate, endDate) : null;

  let responseMode = 'compose';
  if (rsvpUrl) {
    responseMode = 'rsvpUrl';
  } else if (email) {
    responseMode = 'email';
  }

  return {
    name,
    school,
    major,
    year,
    venue,
    address,
    portrait,
    startDate,
    endDate,
    officialCeremonyStart,
    officialCeremonyEnd,
    officialCheckInRange,
    officialTimeRange,
    dateParts,
    mapsUrl,
    mapsEmbedUrl,
    rsvpUrl,
    email,
    responseMode,
    hasDate: Boolean(startDate),
    monogram: getMonogram(name, year),
  };
}

export function buildShareSummary(state, pageUrl) {
  const title = state.name
    ? `Thiệp mời lễ tốt nghiệp của ${state.name} (${state.year})`
    : `Thiệp mời lễ tốt nghiệp · Khóa ${state.year}`;

  const lines = [title];
  const academic = [state.major, state.school].filter(Boolean).join(' — ');
  if (academic) {
    lines.push(`Tân cử nhân · ${academic}`);
  }
  lines.push('');

  if (state.dateParts) {
    lines.push(
      `Giờ hẹn khách: ${state.dateParts.fullDate} (${state.dateParts.timeRange} · ${state.dateParts.timeZoneLabel})`
    );
    if (state.officialTimeRange) {
      const checkInPart = state.officialCheckInRange
        ? ` · Check-in ${state.officialCheckInRange}`
        : '';
      lines.push(`Chương trình lễ chính thức: ${state.officialTimeRange}${checkInPart}`);
    }
  } else {
    lines.push('Thời gian: Đang cập nhật');
  }

  if (state.venue || state.address) {
    const location = [state.venue, state.address].filter(Boolean).join(' — ');
    lines.push(`Địa điểm: ${location}`);
  } else {
    lines.push('Địa điểm: Đang cập nhật');
  }

  if (pageUrl) {
    lines.push('', `Xem thiệp mời: ${pageUrl}`);
  }

  return {
    title,
    text: lines.join('\n'),
  };
}
