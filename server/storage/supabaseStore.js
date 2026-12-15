export const DEFAULT_SUPABASE_RPC = 'upsert_rsvp_submission';
export const DEFAULT_SUPABASE_TABLE = 'rsvp_submissions';
export const DEFAULT_SUPABASE_TIMEOUT_MS = 8000;

const JWT_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const IDENTIFIER_PATTERN = /^[a-z_][a-z0-9_]*$/i;
const PLACEHOLDER_VALUE_PATTERN =
  /^(?:your[-_]|replace[-_]|<[^>]+>|changeme|placeholder|example[-_])/i;

export class StorageUnavailableError extends Error {
  constructor(
    message = 'RSVP storage is not configured on this deployment',
    { code = 'STORAGE_NOT_CONFIGURED', publicMessage } = {}
  ) {
    super(message);
    this.name = 'StorageUnavailableError';
    this.status = 503;
    this.code = code;
    this.publicMessage = publicMessage || message;
  }
}

export function sanitizeSecretText(message, secrets = []) {
  let text = typeof message === 'string' ? message : String(message ?? '');
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length > 0) {
      text = text.split(secret).join('[REDACTED]');
    }
  }
  return text;
}

function isPlaceholderUrl(parsedUrl) {
  const host = parsedUrl.hostname.toLowerCase();
  return (
    host === 'your-project-ref.supabase.co' ||
    host === 'example.supabase.co' ||
    host.includes('your-project') ||
    host.includes('placeholder')
  );
}

function isPlaceholderKey(value) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (PLACEHOLDER_VALUE_PATTERN.test(trimmed)) return true;
  if (/your[-_]service[-_]role[-_]key|your[-_]supabase/i.test(trimmed)) return true;
  return false;
}

export function normalizeSupabaseConfig(raw = {}) {
  const rawUrl = typeof raw.supabaseUrl === 'string' ? raw.supabaseUrl.trim() : '';
  const serviceRoleKey = typeof raw.serviceRoleKey === 'string' ? raw.serviceRoleKey.trim() : '';
  const rpcName =
    typeof raw.rpcName === 'string' && raw.rpcName.trim()
      ? raw.rpcName.trim()
      : DEFAULT_SUPABASE_RPC;
  const tableName =
    typeof raw.tableName === 'string' && raw.tableName.trim()
      ? raw.tableName.trim()
      : DEFAULT_SUPABASE_TABLE;

  if (!rawUrl || !serviceRoleKey) {
    return { ok: false, reason: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'SUPABASE_URL must be a valid URL' };
  }

  if (parsedUrl.protocol !== 'https:') {
    return { ok: false, reason: 'SUPABASE_URL must use https://' };
  }

  if (!parsedUrl.hostname || isPlaceholderUrl(parsedUrl)) {
    return { ok: false, reason: 'SUPABASE_URL is still using a placeholder value' };
  }

  if (isPlaceholderKey(serviceRoleKey)) {
    return { ok: false, reason: 'SUPABASE_SERVICE_ROLE_KEY is still using a placeholder value' };
  }

  if (!IDENTIFIER_PATTERN.test(rpcName) || !IDENTIFIER_PATTERN.test(tableName)) {
    return { ok: false, reason: 'Invalid Supabase RPC or table identifier' };
  }

  const baseUrl = `${parsedUrl.origin}${parsedUrl.pathname.replace(/\/+$/, '')}`;
  return {
    ok: true,
    value: {
      baseUrl,
      serviceRoleKey,
      rpcName,
      tableName,
    },
  };
}

/**
 * Build Supabase PostgREST headers for server-only keys.
 * - Legacy JWT service_role keys use both `apikey` and `Authorization: Bearer <jwt>`.
 * - Modern `sb_secret_...` secret keys use `apikey` only (non-JWT secret keys must not be sent as Bearer JWT).
 */
export function buildSupabaseHeaders(serviceRoleKey, extraHeaders = {}) {
  const headers = {
    apikey: serviceRoleKey,
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...extraHeaders,
  };

  if (JWT_PATTERN.test(serviceRoleKey)) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }

  return headers;
}

function normalizeRowToRecord(row, fallbackPayload = null) {
  if (!row || typeof row !== 'object') {
    return null;
  }

  const id = String(row.id || fallbackPayload?.submissionId || '').trim().toLowerCase();
  const updatedAt = typeof row.updated_at === 'string'
    ? row.updated_at
    : typeof row.updatedAt === 'string'
      ? row.updatedAt
      : '';
  const createdAt = typeof row.created_at === 'string'
    ? row.created_at
    : typeof row.createdAt === 'string'
      ? row.createdAt
      : updatedAt;

  if (!id || !updatedAt) {
    return null;
  }

  const guestName =
    typeof row.guest_name === 'string'
      ? row.guest_name
      : typeof row.guestName === 'string'
        ? row.guestName
        : fallbackPayload?.guestName || '';
  const attendance =
    typeof row.attendance === 'string'
      ? row.attendance
      : fallbackPayload?.attendance || '';
  const guestsCount =
    typeof row.guests_count === 'number'
      ? row.guests_count
      : typeof row.guestsCount === 'number'
        ? row.guestsCount
        : fallbackPayload?.guestsCount ?? 0;
  const message =
    typeof row.message === 'string'
      ? row.message
      : fallbackPayload?.message || '';
  const invitationTo =
    typeof row.invitation_to === 'string'
      ? row.invitation_to
      : typeof row.invitationTo === 'string'
        ? row.invitationTo
        : fallbackPayload?.invitationTo || '';
  const templateId =
    typeof row.template_id === 'string'
      ? row.template_id
      : typeof row.templateId === 'string'
        ? row.templateId
        : fallbackPayload?.templateId || '';

  return {
    id,
    submissionId: id,
    guestName,
    attendance,
    guestsCount,
    message,
    ...(invitationTo ? { invitationTo } : {}),
    ...(templateId ? { templateId } : {}),
    createdAt,
    updatedAt,
  };
}

/**
 * Create a persistent Supabase Postgres RSVP store using built-in fetch against PostgREST RPC/REST.
 * Server-only: requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 *
 * @param {{
 *   supabaseUrl: string,
 *   serviceRoleKey: string,
 *   rpcName?: string,
 *   tableName?: string,
 *   fetchImpl?: typeof fetch,
 *   timeoutMs?: number,
 * }} options
 */
export function createSupabaseRsvpStore(options = {}) {
  const configResult = normalizeSupabaseConfig(options);
  if (!configResult.ok) {
    throw new StorageUnavailableError(
      'RSVP storage is not configured on this deployment',
      { code: 'STORAGE_NOT_CONFIGURED' }
    );
  }

  const { baseUrl, serviceRoleKey, rpcName, tableName } = configResult.value;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs =
    Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_SUPABASE_TIMEOUT_MS;

  if (typeof fetchImpl !== 'function') {
    throw new StorageUnavailableError('Server runtime does not provide fetch()', {
      code: 'STORAGE_RUNTIME_UNSUPPORTED',
    });
  }

  async function requestSupabase(endpointPath, init = {}) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const url = `${baseUrl}${endpointPath}`;

    try {
      const response = await fetchImpl(url, {
        ...init,
        headers: buildSupabaseHeaders(serviceRoleKey, init.headers),
        signal: controller?.signal,
      });

      const rawText = await response.text();
      let parsed = null;
      if (rawText.trim()) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = null;
        }
      }

      if (!response.ok) {
        const providerDetail =
          (parsed && (parsed.message || parsed.error || parsed.hint)) ||
          `HTTP ${response.status}`;
        const safeDetail = sanitizeSecretText(providerDetail, [serviceRoleKey]);
        const err = new Error(`Supabase request failed (${response.status}): ${safeDetail}`);
        err.upstreamStatus = response.status;
        throw err;
      }

      return parsed;
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error(`Supabase request timed out after ${timeoutMs}ms`);
      }
      const safeMessage = sanitizeSecretText(err?.message || String(err), [serviceRoleKey]);
      const wrapped = new Error(safeMessage);
      if (err?.upstreamStatus) {
        wrapped.upstreamStatus = err.upstreamStatus;
      }
      throw wrapped;
    } finally {
      if (timer !== null) {
        clearTimeout(timer);
      }
    }
  }

  return {
    kind: 'supabase',

    async list() {
      const query = new URLSearchParams({
        select:
          'id,guest_name,attendance,guests_count,message,invitation_to,template_id,created_at,updated_at',
        order: 'updated_at.desc',
      });
      const data = await requestSupabase(`/rest/v1/${encodeURIComponent(tableName)}?${query}`, {
        method: 'GET',
      });

      if (!Array.isArray(data)) {
        throw new Error('Supabase list response was not an array');
      }

      return data.map((row) => normalizeRowToRecord(row)).filter(Boolean);
    },

    async upsert(validated) {
      const payload = {
        p_id: validated.submissionId,
        p_guest_name: validated.guestName,
        p_attendance: validated.attendance,
        p_guests_count: validated.guestsCount,
        p_message: validated.message,
        p_invitation_to: validated.invitationTo || '',
        p_template_id: validated.templateId || '',
      };

      const data = await requestSupabase(`/rest/v1/rpc/${encodeURIComponent(rpcName)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const row = Array.isArray(data) ? data[0] : data;
      if (!row || typeof row !== 'object' || typeof row.created !== 'boolean') {
        throw new Error('Supabase upsert RPC returned an unexpected response shape');
      }

      const record = normalizeRowToRecord(row, validated);
      if (!record) {
        throw new Error('Supabase upsert RPC response is missing required id or updated_at');
      }

      return {
        created: row.created,
        id: record.id,
        updatedAt: record.updatedAt,
        record,
      };
    },
  };
}
