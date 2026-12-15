import { MAX_BODY_BYTES, validateRsvpPayload } from './validation.js';
import {
  StorageUnavailableError,
  getStorageHealth,
  isVercelRuntime,
  resolveRsvpStore,
} from './storage/index.js';
import { sanitizeSecretText } from './storage/supabaseStore.js';

const HARD_ABORT_BYTES = MAX_BODY_BYTES * 64; // 1 MB hard ceiling on draining oversized bodies

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.end(body);
}

export function sendHeadJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.end();
}

function getHeaderValue(headers, name) {
  if (!headers || typeof headers !== 'object') return undefined;
  const raw = headers[name];
  if (Array.isArray(raw)) {
    return raw[0];
  }
  return raw;
}

function parseFirstForwardedValue(rawValue) {
  if (typeof rawValue !== 'string') return '';
  const first = rawValue.split(',', 1)[0].trim();
  return first;
}

function isValidHostHeader(host) {
  if (typeof host !== 'string') return false;
  const trimmed = host.trim();
  if (!trimmed || /[\s/\\@]/.test(trimmed)) return false;
  return true;
}

function normalizeHostForProtocol(host, protocol) {
  const lower = host.trim().toLowerCase();
  if (protocol === 'http:' && lower.endsWith(':80')) {
    return lower.slice(0, -3);
  }
  if (protocol === 'https:' && lower.endsWith(':443')) {
    return lower.slice(0, -4);
  }
  return lower;
}

/**
 * Enforce same-origin Origin validation when an Origin header is present.
 * Allows requests without an Origin header so headless tests and local tools continue to work.
 *
 * When `trustVercelProxy` is false (default for local Node / Vite dev servers),
 * forwarded proxy headers are NEVER trusted.
 * When `trustVercelProxy` is true (Vercel Serverless Functions behind Vercel's TLS edge),
 * `x-forwarded-proto` and `x-forwarded-host` are honored strictly.
 */
export function isSameOriginRequest(req, options = {}) {
  const { trustVercelProxy = false, env = process.env } = options;
  const originHeader = getHeaderValue(req.headers, 'origin');
  if (originHeader === undefined) {
    return true;
  }

  if (typeof originHeader !== 'string' || originHeader.trim() === '' || originHeader === 'null') {
    return false;
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    return false;
  }

  let expectedProtocol;
  let requestHost;

  if (trustVercelProxy) {
    const rawProto = getHeaderValue(req.headers, 'x-forwarded-proto');
    if (rawProto !== undefined) {
      const forwardedProto = parseFirstForwardedValue(rawProto).toLowerCase();
      if (forwardedProto !== 'https' && forwardedProto !== 'http') {
        return false;
      }
      expectedProtocol = `${forwardedProto}:`;
    } else if (req.socket?.encrypted || isVercelRuntime(env)) {
      expectedProtocol = 'https:';
    } else {
      expectedProtocol = 'http:';
    }

    const rawForwardedHost = getHeaderValue(req.headers, 'x-forwarded-host');
    const rawHost = getHeaderValue(req.headers, 'host');
    requestHost =
      rawForwardedHost !== undefined
        ? parseFirstForwardedValue(rawForwardedHost)
        : typeof rawHost === 'string'
          ? rawHost.trim()
          : '';
  } else {
    expectedProtocol = req.socket?.encrypted ? 'https:' : 'http:';
    const rawHost = getHeaderValue(req.headers, 'host');
    requestHost = typeof rawHost === 'string' ? rawHost.trim() : '';
  }

  if (!isValidHostHeader(requestHost)) {
    return false;
  }

  if (parsedOrigin.protocol !== expectedProtocol) {
    return false;
  }

  const originHost = normalizeHostForProtocol(parsedOrigin.host, parsedOrigin.protocol);
  const normalizedRequestHost = normalizeHostForProtocol(requestHost, expectedProtocol);
  return originHost === normalizedRequestHost;
}

export function hasJsonContentType(req) {
  const contentType = getHeaderValue(req.headers, 'content-type');
  if (typeof contentType !== 'string') {
    return false;
  }
  const mime = contentType.split(';', 1)[0].trim().toLowerCase();
  return mime === 'application/json';
}

function readJsonStream(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const rawLength = getHeaderValue(req.headers, 'content-length');
    let tooLarge = false;
    if (rawLength !== undefined) {
      const declared = Number(rawLength);
      if (Number.isFinite(declared) && declared > maxBytes) {
        tooLarge = true;
        if (declared > HARD_ABORT_BYTES) {
          if (typeof req.pause === 'function') req.pause();
          reject({
            status: 413,
            error: 'Request body exceeds 16KB limit',
            closeConnection: true,
          });
          return;
        }
      }
    }

    if (typeof req.on !== 'function') {
      reject({ status: 400, error: 'Request body must be valid JSON' });
      return;
    }

    if (req.readableEnded || req.destroyed) {
      if (tooLarge) {
        reject({ status: 413, error: 'Request body exceeds 16KB limit' });
      } else {
        reject({ status: 400, error: 'Request body must be valid JSON' });
      }
      return;
    }

    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    const fail = (errObj) => {
      if (settled) return;
      settled = true;
      reject(errObj);
    };

    const succeed = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (tooLarge || totalBytes > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
        if (totalBytes > HARD_ABORT_BYTES) {
          if (typeof req.pause === 'function') req.pause();
          fail({ status: 413, error: 'Request body exceeds 16KB limit', closeConnection: true });
        }
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (tooLarge) {
        fail({ status: 413, error: 'Request body exceeds 16KB limit' });
        return;
      }

      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) {
        fail({ status: 400, error: 'Request body must be valid JSON' });
        return;
      }

      try {
        succeed(JSON.parse(text));
      } catch {
        fail({ status: 400, error: 'Invalid JSON payload' });
      }
    });

    req.on('error', () => {
      fail({ status: 400, error: 'Failed to read request body' });
    });

    req.on('aborted', () => {
      fail({ status: 400, error: 'Request aborted' });
    });
  });
}

/**
 * Parse a JSON request body from either a pre-parsed Vercel `req.body`
 * (object, string, Buffer, or lazy getter) or a raw Node.js readable stream,
 * strictly enforcing the 16KB byte ceiling.
 */
export async function parseJsonRequestBody(req, maxBytes = MAX_BODY_BYTES) {
  const rawLength = getHeaderValue(req.headers, 'content-length');
  const declaredLength = rawLength !== undefined ? Number(rawLength) : NaN;
  const hasPreparsedProp = req !== null && typeof req === 'object' && 'body' in req;

  if (hasPreparsedProp) {
    let rawBody;
    try {
      rawBody = req.body;
    } catch {
      if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
        throw { status: 413, error: 'Request body exceeds 16KB limit' };
      }
      throw { status: 400, error: 'Invalid JSON payload' };
    }

    if (rawBody !== undefined) {
      if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
        throw { status: 413, error: 'Request body exceeds 16KB limit' };
      }

      if (Buffer.isBuffer(rawBody)) {
        if (rawBody.length > maxBytes) {
          throw { status: 413, error: 'Request body exceeds 16KB limit' };
        }
        const text = rawBody.toString('utf8');
        if (!text.trim()) {
          throw { status: 400, error: 'Request body must be valid JSON' };
        }
        try {
          return JSON.parse(text);
        } catch {
          throw { status: 400, error: 'Invalid JSON payload' };
        }
      }

      if (typeof rawBody === 'string') {
        if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) {
          throw { status: 413, error: 'Request body exceeds 16KB limit' };
        }
        if (!rawBody.trim()) {
          throw { status: 400, error: 'Request body must be valid JSON' };
        }
        try {
          return JSON.parse(rawBody);
        } catch {
          throw { status: 400, error: 'Invalid JSON payload' };
        }
      }

      if (rawBody !== null && typeof rawBody === 'object') {
        let serialized;
        try {
          serialized = JSON.stringify(rawBody);
        } catch {
          throw { status: 400, error: 'Invalid JSON payload' };
        }
        if (Buffer.byteLength(serialized, 'utf8') > maxBytes) {
          throw { status: 413, error: 'Request body exceeds 16KB limit' };
        }
        return rawBody;
      }

      return rawBody;
    }
  }

  return readJsonStream(req, maxBytes);
}

export async function handleHealthRequest(req, res, options = {}) {
  const {
    store,
    runtime = 'auto',
    trustVercelProxy = false,
    env = process.env,
  } = options;

  if (!isSameOriginRequest(req, { trustVercelProxy, env })) {
    sendJson(res, 403, { ok: false, error: 'Cross-origin request not allowed' });
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { Allow: 'GET, HEAD' });
    return;
  }

  const health = getStorageHealth({ store, runtime, env });
  if (!health.ok) {
    const payload = {
      ok: false,
      error: health.error,
      ...(health.code ? { code: health.code } : {}),
    };
    if (method === 'HEAD') {
      sendHeadJson(res, health.status || 503, payload);
    } else {
      sendJson(res, health.status || 503, payload);
    }
    return;
  }

  if (method === 'HEAD') {
    sendHeadJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 200, { ok: true });
}

export async function handleRsvpRequest(req, res, options = {}) {
  const {
    store,
    runtime = 'auto',
    trustVercelProxy = false,
    env = process.env,
    dataDir,
    dataFile,
    fetchImpl,
    timeoutMs,
  } = options;

  if (!isSameOriginRequest(req, { trustVercelProxy, env })) {
    sendJson(res, 403, { ok: false, error: 'Cross-origin request not allowed' });
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { Allow: 'POST' });
    return;
  }

  if (!hasJsonContentType(req)) {
    if (typeof req.resume === 'function') {
      req.resume();
    }
    sendJson(res, 415, { ok: false, error: 'Content-Type must be application/json' });
    return;
  }

  let body;
  try {
    body = await parseJsonRequestBody(req, MAX_BODY_BYTES);
  } catch (err) {
    const status = err?.status || 400;
    const message = err?.error || 'Invalid request body';
    const headers = err?.closeConnection ? { Connection: 'close' } : {};
    sendJson(res, status, { ok: false, error: message }, headers);
    return;
  }

  const validation = validateRsvpPayload(body);
  if (!validation.ok) {
    const payload = {
      ok: false,
      error: validation.error,
      ...(validation.fields ? { fields: validation.fields } : {}),
    };
    sendJson(res, 400, payload);
    return;
  }

  try {
    const resolvedStore = resolveRsvpStore({
      store,
      runtime,
      env,
      dataDir,
      dataFile,
      fetchImpl,
      timeoutMs,
    });
    const saved = await resolvedStore.upsert(validation.value);
    sendJson(res, saved.created ? 201 : 200, {
      ok: true,
      id: saved.id,
      updatedAt: saved.updatedAt,
    });
  } catch (err) {
    const secrets = [env?.SUPABASE_SERVICE_ROLE_KEY].filter(Boolean);
    const safeErrorMessage = sanitizeSecretText(err?.message || String(err), secrets);
    console.error('[rsvp-api] Failed to persist submission:', safeErrorMessage);

    if (err instanceof StorageUnavailableError || err?.status === 503) {
      sendJson(res, 503, {
        ok: false,
        error: err?.publicMessage || 'RSVP storage is not configured on this deployment',
        ...(err?.code ? { code: err.code } : {}),
      });
      return;
    }

    sendJson(res, 500, { ok: false, error: 'Failed to save RSVP response' });
  }
}
