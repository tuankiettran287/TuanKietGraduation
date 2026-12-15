import { createRsvpStore } from './store.js';
import {
  handleHealthRequest,
  handleRsvpRequest,
  isSameOriginRequest,
  sendJson,
} from './http.js';

export { isSameOriginRequest };

function isApiPath(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const rawPath = rawUrl.split('?', 1)[0];
  if (rawPath === '/api' || rawPath.startsWith('/api/')) {
    return true;
  }
  try {
    const pathname = new URL(rawUrl, 'http://localhost').pathname;
    return pathname === '/api' || pathname.startsWith('/api/');
  } catch {
    return false;
  }
}

function hasSuspiciousPathChars(rawPath) {
  const lower = rawPath.toLowerCase();
  return (
    lower.includes('..') ||
    lower.includes('%2e') ||
    lower.includes('\\') ||
    lower.includes('%5c') ||
    lower.includes('\0') ||
    lower.includes('%00')
  );
}

/**
 * Create a Connect / http middleware handling /api/* endpoints.
 * Used identically by Vite dev middleware and the local production Node server.
 *
 * @param {{ store?: ReturnType<typeof createRsvpStore>, dataDir?: string, dataFile?: string }} [options]
 */
export function createRsvpApiMiddleware(options = {}) {
  const store = options.store || createRsvpStore(options);

  return async function rsvpApiMiddleware(req, res, next) {
    const rawUrl = req.url || '/';
    if (!isApiPath(rawUrl)) {
      if (typeof next === 'function') {
        next();
      }
      return;
    }

    const rawPath = rawUrl.split('?', 1)[0];
    if (hasSuspiciousPathChars(rawPath)) {
      sendJson(res, 404, { ok: false, error: 'API endpoint not found' });
      return;
    }

    let pathname;
    try {
      pathname = new URL(rawUrl, 'http://localhost').pathname;
    } catch {
      sendJson(res, 400, { ok: false, error: 'Invalid request URL' });
      return;
    }

    if (!isSameOriginRequest(req, { trustVercelProxy: false })) {
      sendJson(res, 403, { ok: false, error: 'Cross-origin request not allowed' });
      return;
    }

    if (pathname === '/api/health') {
      await handleHealthRequest(req, res, {
        store,
        runtime: 'local',
        trustVercelProxy: false,
      });
      return;
    }

    if (pathname === '/api/rsvp') {
      await handleRsvpRequest(req, res, {
        store,
        runtime: 'local',
        trustVercelProxy: false,
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'API endpoint not found' });
  };
}
