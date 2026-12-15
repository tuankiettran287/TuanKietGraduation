/**
 * Incoming URL personalization (?to=, ?template=, ?message=) for the graduation invitation.
 * Strictly sanitizes inputs via whitelist + length caps; never injects raw HTML.
 */

export const DEFAULT_RECIPIENT_LABEL = 'Bạn thân mến';
export const DEFAULT_TEMPLATE_ID = 'friends';
export const MAX_RECIPIENT_LENGTH = 120;
export const MAX_CUSTOM_MESSAGE_LENGTH = 500;

export const INVITATION_TEMPLATES = {
  formal: {
    id: 'formal',
    label: 'Trang trọng',
    shortDesc: 'Dành cho thầy cô, quý vị và khách mời trang trọng',
    salutation: 'Kính gửi',
    kicker: 'Trân trọng kính mời',
    defaultMessage:
      'Sự hiện diện của Quý vị trong buổi lễ tốt nghiệp là niềm vinh dự và nguồn động viên to lớn trên chặng đường mới của em.',
    closing: 'Trân trọng kính mời,',
  },
  friends: {
    id: 'friends',
    label: 'Bạn bè',
    shortDesc: 'Ấm áp, gần gũi cho bạn học và đồng nghiệp',
    salutation: 'Thân gửi',
    kicker: 'Thiệp mời lễ tốt nghiệp',
    defaultMessage:
      'Mình trân trọng mời bạn đến chung vui trong ngày lễ tốt nghiệp — cùng gặp gỡ, chụp vài tấm hình kỷ niệm và khép lại chặng đường đại học thật trọn vẹn.',
    closing: 'Hẹn gặp bạn trong ngày vui,',
  },
  family: {
    id: 'family',
    label: 'Gia đình',
    shortDesc: 'Gần gũi, trân quý dành cho người thân và họ hàng',
    salutation: 'Kính mời',
    kicker: 'Lời mời từ gia đình',
    defaultMessage:
      'Cảm ơn cả nhà đã luôn yêu thương và nâng đỡ suốt những năm đại học. Con rất mong có gia đình bên cạnh để cùng lưu lại khoảnh khắc đáng nhớ này.',
    closing: 'Thương mến và hẹn gặp cả nhà,',
  },
};

export const TEMPLATE_IDS = Object.freeze(Object.keys(INVITATION_TEMPLATES));

export function normalizeTemplateId(value) {
  const cleaned = String(value || '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(INVITATION_TEMPLATES, cleaned)
    ? cleaned
    : DEFAULT_TEMPLATE_ID;
}

export function sanitizeInvitationText(value, maxLength, { singleLine = false } = {}) {
  const base = String(value || '').replace(/\r\n?/g, '\n');
  const cleaned = singleLine
    ? base.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ')
    : base.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return cleaned.trim().slice(0, maxLength);
}

export function parseInvitationPersonalization(search = '') {
  const params = new URLSearchParams(search);
  const rawTo = sanitizeInvitationText(params.get('to'), MAX_RECIPIENT_LENGTH, { singleLine: true });
  const rawTemplate = params.get('template');
  const templateId = normalizeTemplateId(rawTemplate);
  const customMessage = sanitizeInvitationText(params.get('message'), MAX_CUSTOM_MESSAGE_LENGTH);
  const template = INVITATION_TEMPLATES[templateId];
  const hasExplicitRecipient = rawTo.length > 0;

  return {
    recipient: hasExplicitRecipient ? rawTo : DEFAULT_RECIPIENT_LABEL,
    invitationTo: rawTo,
    hasExplicitRecipient,
    templateId,
    template,
    customMessage,
    bodyText: customMessage || template.defaultMessage,
  };
}

export function isLocalhostUrl(urlString) {
  try {
    const parsed = new URL(String(urlString || '').trim());
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local')
    );
  } catch {
    return false;
  }
}

export function getCardModel(state, personalization) {
  const template = INVITATION_TEMPLATES[normalizeTemplateId(personalization?.templateId)];
  const recipient =
    sanitizeInvitationText(personalization?.recipient, MAX_RECIPIENT_LENGTH) ||
    DEFAULT_RECIPIENT_LABEL;
  const bodyText =
    sanitizeInvitationText(personalization?.customMessage, MAX_CUSTOM_MESSAGE_LENGTH) ||
    template.defaultMessage;
  const hostName = state?.name || 'Trần Tuấn Kiệt';
  const academic = [state?.major, state?.school].filter(Boolean).join(' — ');
  const dateLine = state?.dateParts
    ? `${state.dateParts.startTime} · ${state.dateParts.fullDate}`
    : 'Ngày & giờ đang cập nhật';
  const timeZoneNote = state?.dateParts
    ? `${state.dateParts.timeRange} · ${state.dateParts.timeZoneLabel}`
    : '';
  const venue = state?.venue || 'Địa điểm đang cập nhật';
  const address = state?.address || '';
  const year = state?.year || '2026';

  return {
    template,
    recipient,
    salutation: template.salutation,
    kicker: `${template.kicker} · Khóa ${year}`,
    bodyText,
    closing: template.closing,
    hostName,
    roleLine: academic ? `Tân cử nhân · ${academic}` : `Tân cử nhân · Khóa ${year}`,
    dateLine,
    timeZoneNote,
    venue,
    address,
    year,
  };
}
