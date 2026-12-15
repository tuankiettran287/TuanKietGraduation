import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';

export const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
});

export function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function sendPlainError(res, statusCode, text, extraHeaders = {}) {
  const body = `${text}\n`;
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  if (res.req?.method === 'HEAD') {
    res.end();
  } else {
    res.end(body);
  }
}

function isWithinRoot(rootDir, targetPath) {
  const normalizedRoot = path.resolve(rootDir);
  const normalizedTarget = path.resolve(targetPath);
  if (process.platform === 'win32') {
    const r = normalizedRoot.toLowerCase();
    const t = normalizedTarget.toLowerCase();
    return t === r || t.startsWith(r + path.sep);
  }
  return normalizedTarget === normalizedRoot || normalizedTarget.startsWith(normalizedRoot + path.sep);
}

/**
 * Resolve a raw HTTP request URL into a safe relative path inside distDir.
 * Returns { ok: true, relativePath } or { ok: false, status }.
 */
export function resolveSafeStaticRelativePath(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.startsWith('/')) {
    return { ok: false, status: 400 };
  }

  const rawPath = rawUrl.split('?', 1)[0];
  const lowerRaw = rawPath.toLowerCase();

  // Reject null bytes, backslashes, or raw/encoded traversal markers before decoding.
  if (
    lowerRaw.includes('\0') ||
    lowerRaw.includes('%00') ||
    lowerRaw.includes('\\') ||
    lowerRaw.includes('%5c') ||
    lowerRaw.includes('..') ||
    lowerRaw.includes('%2e')
  ) {
    return { ok: false, status: 403 };
  }

  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return { ok: false, status: 400 };
  }

  if (decoded.includes('\0') || decoded.includes('\\')) {
    return { ok: false, status: 403 };
  }

  const segments = decoded.split('/').filter((seg) => seg.length > 0);
  if (segments.length === 0) {
    return { ok: true, relativePath: 'index.html' };
  }

  for (const seg of segments) {
    // Disallow relative navigation and hidden dotfiles/dotdirs (.data, .env, .git, etc.)
    if (seg === '.' || seg === '..' || seg.startsWith('.')) {
      return { ok: false, status: 403 };
    }
  }

  const relativePath = path.join(...segments);
  return { ok: true, relativePath };
}

function getCacheControl(relativePath) {
  const normalized = relativePath.replace(/\\/g, '/');
  if (normalized === 'index.html' || normalized.endsWith('/index.html')) {
    return 'no-cache';
  }
  if (normalized.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

/**
 * Create a hardened static file middleware strictly scoped to distDir.
 * @param {{ distDir: string }} options
 */
export function createStaticMiddleware({ distDir }) {
  const resolvedRoot = path.resolve(distDir);
  let cachedRealRoot = null;

  async function getRealRoot() {
    if (!cachedRealRoot) {
      cachedRealRoot = await fs.realpath(resolvedRoot);
    }
    return cachedRealRoot;
  }

  return async function staticMiddleware(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      sendPlainError(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
      return;
    }

    const parsed = resolveSafeStaticRelativePath(req.url || '/');
    if (!parsed.ok) {
      sendPlainError(res, parsed.status, parsed.status === 400 ? 'Bad Request' : 'Forbidden');
      return;
    }

    let realRoot;
    try {
      realRoot = await getRealRoot();
    } catch {
      sendPlainError(res, 503, 'Static bundle unavailable. Run "npm run build" first.');
      return;
    }

    const candidate = path.resolve(realRoot, parsed.relativePath);
    if (!isWithinRoot(realRoot, candidate)) {
      sendPlainError(res, 403, 'Forbidden');
      return;
    }

    let targetPath = candidate;
    let stat;
    try {
      stat = await fs.stat(targetPath);
      if (stat.isDirectory()) {
        targetPath = path.join(targetPath, 'index.html');
        stat = await fs.stat(targetPath);
      }
    } catch {
      sendPlainError(res, 404, 'Not Found');
      return;
    }

    if (!stat.isFile()) {
      sendPlainError(res, 404, 'Not Found');
      return;
    }

    // Resolve symlinks and re-verify containment inside realRoot.
    let realTarget;
    try {
      realTarget = await fs.realpath(targetPath);
    } catch {
      sendPlainError(res, 404, 'Not Found');
      return;
    }

    if (!isWithinRoot(realRoot, realTarget)) {
      sendPlainError(res, 403, 'Forbidden');
      return;
    }

    const relativeServed = path.relative(realRoot, realTarget);
    res.statusCode = 200;
    res.setHeader('Content-Type', getMimeType(realTarget));
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Cache-Control', getCacheControl(relativeServed));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');

    if (method === 'HEAD') {
      res.end();
      return;
    }

    const stream = createReadStream(realTarget);
    stream.on('error', () => {
      if (!res.headersSent) {
        sendPlainError(res, 500, 'Internal Server Error');
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  };
}
