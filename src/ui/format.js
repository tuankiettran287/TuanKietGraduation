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

export function getCountdownParts(targetDate, now = new Date()) {
  const diffMs = targetDate.getTime() - now.getTime();
  if (diffMs <= 0) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
    };
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return {
    isPast: false,
    days,
    hours,
    minutes,
  };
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

export function resolveInvitationState(rawConfig = {}) {
  const name = cleanText(rawConfig.name);
  const school = cleanText(rawConfig.school);
  const major = cleanText(rawConfig.major);
  const year = cleanText(rawConfig.year) || '2026';
  const venue = cleanText(rawConfig.venue);
  const address = cleanText(rawConfig.address);
  const portrait = cleanText(rawConfig.portrait) || '/images/graduate.jpg';

  const startDate = parseValidDate(rawConfig.date);
  const parsedEnd = parseValidDate(rawConfig.endDate);
  const endDate =
    startDate && parsedEnd && parsedEnd.getTime() > startDate.getTime() ? parsedEnd : null;

  const mapsUrl = isSafeHttpUrl(rawConfig.mapsUrl) ? cleanText(rawConfig.mapsUrl) : '';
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
    dateParts,
    mapsUrl,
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

  const lines = [
    title,
    'Một chương mới. Có bạn, trọn vẹn hơn.',
    '',
  ];

  if (state.dateParts) {
    lines.push(`Thời gian: ${state.dateParts.fullDate} (${state.dateParts.timeRange})`);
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
