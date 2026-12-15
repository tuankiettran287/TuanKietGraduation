/**
 * Calendar export helpers (.ics download & Google Calendar link).
 * Only active when a valid invitation start date is configured.
 */

function toUtcIcsStamp(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    'T',
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
    'Z',
  ].join('');
}

function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function getEffectiveEndDate(state) {
  if (state.endDate) return state.endDate;
  // Default duration of 2.5 hours when only ceremony start time is set.
  return new Date(state.startDate.getTime() + 150 * 60 * 1000);
}

function buildEventSummary(state) {
  return state.name
    ? `Lễ tốt nghiệp của ${state.name} (${state.year})`
    : `Lễ tốt nghiệp · Khóa ${state.year}`;
}

function buildEventLocation(state) {
  return [state.venue, state.address].filter(Boolean).join(', ');
}

function buildEventDescription(state, pageUrl) {
  const parts = [
    state.name
      ? `Thiệp mời lễ tốt nghiệp của ${state.name}.`
      : `Thiệp mời lễ tốt nghiệp · Khóa ${state.year}.`,
  ];
  if (state.school || state.major) {
    parts.push(`Tân cử nhân — ${[state.major, state.school].filter(Boolean).join(', ')}`);
  }
  if (state.officialTimeRange && state.dateParts) {
    const hostLabel = state.name ? ` của ${state.name}` : '';
    const checkInPart = state.officialCheckInRange
      ? ` (Check-in: ${state.officialCheckInRange})`
      : '';
    parts.push(
      `Giờ hẹn khách${hostLabel}: ${state.dateParts.timeRange} (${state.dateParts.timeZoneLabel}).`
    );
    parts.push(
      `Chương trình lễ chính thức của trường: ${state.officialTimeRange}${checkInPart}.`
    );
  }
  if (!state.endDate) {
    parts.push(
      'Lưu ý: Giờ kết thúc buổi lễ chưa xác định. Thời lượng 2h30 trên lịch chỉ là khung giữ lịch tạm thời, không phải giờ kết thúc chính thức.'
    );
  }
  if (state.mapsUrl) {
    parts.push(`Bản đồ chỉ đường: ${state.mapsUrl}`);
  }
  if (pageUrl) {
    parts.push(`Thiệp mời: ${pageUrl}`);
  }
  return parts.join('\n');
}

export function buildIcsContent(state, pageUrl = '') {
  if (!state.hasDate || !state.startDate) {
    return null;
  }

  const start = state.startDate;
  const end = getEffectiveEndDate(state);
  const summary = buildEventSummary(state);
  const location = buildEventLocation(state);
  const description = buildEventDescription(state, pageUrl);
  const uid = `graduation-${state.year}-${start.getTime()}@tran-tuan-kiet`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tran Tuan Kiet//Graduation Invitation//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toUtcIcsStamp(new Date())}`,
    `DTSTART:${toUtcIcsStamp(start)}`,
    `DTEND:${toUtcIcsStamp(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
  ];

  if (location) {
    lines.push(`LOCATION:${escapeIcsText(location)}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadCalendarFile(state, pageUrl = '') {
  const ics = buildIcsContent(state, pageUrl);
  if (!ics) return false;

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `le-tot-nghiep-${state.year}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);

  return true;
}

export function buildGoogleCalendarUrl(state, pageUrl = '') {
  if (!state.hasDate || !state.startDate) {
    return '';
  }

  const start = state.startDate;
  const end = getEffectiveEndDate(state);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: buildEventSummary(state),
    dates: `${toUtcIcsStamp(start)}/${toUtcIcsStamp(end)}`,
    details: buildEventDescription(state, pageUrl),
  });

  const location = buildEventLocation(state);
  if (location) {
    params.set('location', location);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
