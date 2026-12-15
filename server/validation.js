export const MAX_BODY_BYTES = 16 * 1024; // 16 KB

export const ATTENDANCE_VALUES = Object.freeze(['attending', 'wishes', 'tentative']);
export const TEMPLATE_IDS = Object.freeze(['formal', 'friends', 'family']);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SINGLE_LINE_CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const MESSAGE_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

/**
 * Validate and normalize a POST /api/rsvp JSON payload.
 * @param {unknown} raw
 * @returns {{ ok: true, value: object } | { ok: false, error: string, fields?: Record<string, string> }}
 */
export function validateRsvpPayload(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: 'Request body must be a JSON object',
    };
  }

  const fields = {};

  // submissionId: required UUID string
  let submissionId = '';
  if (typeof raw.submissionId !== 'string') {
    fields.submissionId = 'submissionId must be a valid UUID string';
  } else {
    const trimmed = raw.submissionId.trim();
    if (!UUID_PATTERN.test(trimmed)) {
      fields.submissionId = 'submissionId must be a valid UUID';
    } else {
      submissionId = trimmed.toLowerCase();
    }
  }

  // guestName: required trimmed string, 1..100 chars
  let guestName = '';
  if (typeof raw.guestName !== 'string') {
    fields.guestName = 'guestName must be a string';
  } else if (SINGLE_LINE_CONTROL_CHARS.test(raw.guestName)) {
    fields.guestName = 'guestName contains unsupported control characters';
  } else {
    const trimmed = raw.guestName.trim();
    if (trimmed.length < 1 || trimmed.length > 100) {
      fields.guestName = 'guestName must be between 1 and 100 characters';
    } else {
      guestName = trimmed;
    }
  }

  // attendance: required enum
  let attendance = '';
  if (typeof raw.attendance !== 'string') {
    fields.attendance = 'attendance must be attending, wishes, or tentative';
  } else {
    const trimmed = raw.attendance.trim();
    if (!ATTENDANCE_VALUES.includes(trimmed)) {
      fields.attendance = 'attendance must be attending, wishes, or tentative';
    } else {
      attendance = trimmed;
    }
  }

  // guestsCount: required integer; 1..10 for attending, 0 for non-attending
  let guestsCount = 0;
  if (typeof raw.guestsCount !== 'number' || !Number.isInteger(raw.guestsCount)) {
    fields.guestsCount = 'guestsCount must be an integer number';
  } else if (attendance === 'attending') {
    if (raw.guestsCount < 1 || raw.guestsCount > 10) {
      fields.guestsCount = 'guestsCount must be an integer between 1 and 10 when attending';
    } else {
      guestsCount = raw.guestsCount;
    }
  } else if (attendance === 'wishes' || attendance === 'tentative') {
    if (raw.guestsCount !== 0) {
      fields.guestsCount = 'guestsCount must be 0 when not attending';
    } else {
      guestsCount = 0;
    }
  } else if (raw.guestsCount < 0 || raw.guestsCount > 10) {
    fields.guestsCount = 'guestsCount must be an integer between 0 and 10';
  } else {
    guestsCount = raw.guestsCount;
  }

  // message: string, max 2000 chars (allow empty string or omitted)
  let message = '';
  if (raw.message !== undefined) {
    if (typeof raw.message !== 'string') {
      fields.message = 'message must be a string';
    } else if (MESSAGE_CONTROL_CHARS.test(raw.message)) {
      fields.message = 'message contains unsupported control characters';
    } else {
      const normalized = raw.message.replace(/\r\n?/g, '\n').trim();
      if (normalized.length > 2000) {
        fields.message = 'message must be at most 2000 characters';
      } else {
        message = normalized;
      }
    }
  }

  // invitationTo?: optional string, max 120 chars
  let invitationTo = '';
  if (raw.invitationTo !== undefined && raw.invitationTo !== null && raw.invitationTo !== '') {
    if (typeof raw.invitationTo !== 'string') {
      fields.invitationTo = 'invitationTo must be a string';
    } else if (SINGLE_LINE_CONTROL_CHARS.test(raw.invitationTo)) {
      fields.invitationTo = 'invitationTo contains unsupported control characters';
    } else {
      const trimmed = raw.invitationTo.trim();
      if (trimmed.length > 120) {
        fields.invitationTo = 'invitationTo must be at most 120 characters';
      } else {
        invitationTo = trimmed;
      }
    }
  }

  // templateId?: optional whitelist (formal | friends | family)
  let templateId = '';
  if (raw.templateId !== undefined && raw.templateId !== null && raw.templateId !== '') {
    if (typeof raw.templateId !== 'string') {
      fields.templateId = 'templateId must be formal, friends, or family';
    } else {
      const trimmed = raw.templateId.trim();
      if (trimmed !== '' && !TEMPLATE_IDS.includes(trimmed)) {
        fields.templateId = 'templateId must be formal, friends, or family';
      } else {
        templateId = trimmed;
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      error: 'Validation failed',
      fields,
    };
  }

  return {
    ok: true,
    value: {
      submissionId,
      guestName,
      attendance,
      guestsCount,
      message,
      invitationTo,
      templateId,
    },
  };
}
