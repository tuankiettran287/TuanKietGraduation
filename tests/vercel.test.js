import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import healthHandler from '../api/health.js';
import rsvpHandler from '../api/rsvp.js';
import { isSameOriginRequest } from '../server/http.js';
import {
  StorageUnavailableError,
  buildSupabaseHeaders,
  createSupabaseRsvpStore,
} from '../server/storage/supabaseStore.js';
import { resolveRsvpStore } from '../server/storage/index.js';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

function createMockResponse() {
  const headers = new Map();
  let ended = false;
  let bodyBuffer = Buffer.alloc(0);

  return {
    statusCode: 200,
    setHeader(name, value) {
      headers.set(String(name).toLowerCase(), value);
    },
    getHeader(name) {
      return headers.get(String(name).toLowerCase());
    },
    end(chunk = '') {
      if (ended) return;
      ended = true;
      if (chunk !== undefined && chunk !== null && chunk !== '') {
        bodyBuffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
      }
    },
    get headers() {
      return Object.fromEntries(headers.entries());
    },
    get text() {
      return bodyBuffer.toString('utf8');
    },
    json() {
      return JSON.parse(bodyBuffer.toString('utf8'));
    },
  };
}

function createStreamRequest({ method = 'POST', headers = {}, rawBody = '', encrypted = false } = {}) {
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    normalizedHeaders[k.toLowerCase()] = v;
  }
  const stream = Readable.from(rawBody ? [Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8')] : []);
  stream.method = method;
  stream.headers = normalizedHeaders;
  stream.socket = { encrypted };
  return stream;
}

function createParsedRequest({ method = 'POST', headers = {}, body, encrypted = false } = {}) {
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    normalizedHeaders[k.toLowerCase()] = v;
  }
  const req = {
    method,
    headers: normalizedHeaders,
    socket: { encrypted },
    resume() {},
    pause() {},
  };
  if (arguments[0] && Object.prototype.hasOwnProperty.call(arguments[0], 'body')) {
    req.body = body;
  }
  return req;
}

async function withMockEnvAndFetch(envPatch, fetchImpl, fn) {
  const savedEnv = {};
  for (const [key, value] of Object.entries(envPatch)) {
    savedEnv[key] = Object.prototype.hasOwnProperty.call(process.env, key)
      ? process.env[key]
      : undefined;
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  const prevFetch = globalThis.fetch;
  if (fetchImpl !== undefined) {
    globalThis.fetch = fetchImpl;
  }

  try {
    return await fn();
  } finally {
    globalThis.fetch = prevFetch;
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function createInMemorySupabaseFetch(expectedSecret) {
  const rows = new Map();
  const requests = [];

  const fetchImpl = async (url, init = {}) => {
    requests.push({ url, method: init.method, headers: init.headers, body: init.body });

    assert.equal(init.headers?.apikey, expectedSecret);

    if (String(url).includes('/rest/v1/rpc/upsert_rsvp_submission')) {
      const payload = JSON.parse(init.body);
      const id = String(payload.p_id).toLowerCase();
      const existing = rows.get(id);
      const now = new Date(Date.now() + rows.size * 1000).toISOString();
      const record = {
        id,
        guest_name: payload.p_guest_name,
        attendance: payload.p_attendance,
        guests_count: payload.p_guests_count,
        message: payload.p_message ?? '',
        invitation_to: payload.p_invitation_to ?? '',
        template_id: payload.p_template_id ?? '',
        created_at: existing ? existing.created_at : now,
        updated_at: now,
      };
      rows.set(id, record);
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify([{ ...record, created: !existing }]);
        },
      };
    }

    if (String(url).includes('/rest/v1/rsvp_submissions')) {
      const list = Array.from(rows.values()).sort((a, b) =>
        b.updated_at.localeCompare(a.updated_at)
      );
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify(list);
        },
      };
    }

    return {
      ok: false,
      status: 404,
      async text() {
        return JSON.stringify({ message: 'Not found' });
      },
    };
  };

  return { fetchImpl, rows, requests };
}

test('Vercel handlers return honest 503 when Supabase config is missing or placeholder, with zero ephemeral filesystem fallback', async () => {
  const tmpDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vercel-no-fallback-'));
  const targetDir = path.join(tmpDataDir, 'should-not-be-created');

  try {
    await withMockEnvAndFetch(
      {
        VERCEL: '1',
        SUPABASE_URL: undefined,
        SUPABASE_SERVICE_ROLE_KEY: undefined,
        RSVP_DATA_DIR: targetDir,
      },
      undefined,
      async () => {
        const healthRes = createMockResponse();
        await healthHandler(
          createParsedRequest({
            method: 'GET',
            headers: {
              host: 'kiet-grad.vercel.app',
              'x-forwarded-proto': 'https',
              origin: 'https://kiet-grad.vercel.app',
            },
          }),
          healthRes
        );
        assert.equal(healthRes.statusCode, 503);
        assert.equal(healthRes.json().ok, false);
        assert.equal(healthRes.json().code, 'STORAGE_NOT_CONFIGURED');

        const headRes = createMockResponse();
        await healthHandler(
          createParsedRequest({
            method: 'HEAD',
            headers: { host: 'kiet-grad.vercel.app', 'x-forwarded-proto': 'https' },
          }),
          headRes
        );
        assert.equal(headRes.statusCode, 503);
        assert.equal(headRes.text, '');

        const rsvpRes = createMockResponse();
        await rsvpHandler(
          createParsedRequest({
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              host: 'kiet-grad.vercel.app',
              'x-forwarded-proto': 'https',
              origin: 'https://kiet-grad.vercel.app',
            },
            body: {
              submissionId: crypto.randomUUID(),
              guestName: 'Nguyễn Minh Anh',
              attendance: 'attending',
              guestsCount: 1,
              message: 'Chúc mừng!',
            },
          }),
          rsvpRes
        );
        assert.equal(rsvpRes.statusCode, 503);
        assert.equal(rsvpRes.json().ok, false);
        assert.equal(rsvpRes.json().code, 'STORAGE_NOT_CONFIGURED');

        // Confirm zero ephemeral local JSON file was written
        await assert.rejects(() => fs.access(targetDir), { code: 'ENOENT' });
      }
    );

    // Placeholder values copied verbatim from .env.example must also fail honestly with 503
    await withMockEnvAndFetch(
      {
        VERCEL: '1',
        SUPABASE_URL: 'https://your-project-ref.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'your-service-role-key-here',
      },
      undefined,
      async () => {
        const healthRes = createMockResponse();
        await healthHandler(createParsedRequest({ method: 'GET' }), healthRes);
        assert.equal(healthRes.statusCode, 503);
        assert.equal(healthRes.json().code, 'STORAGE_NOT_CONFIGURED');
      }
    );
  } finally {
    await fs.rm(tmpDataDir, { recursive: true, force: true });
  }
});

test('Vercel handlers persist new (201) and updated (200) RSVPs via mocked Supabase RPC and support both JWT and sb_secret keys', async () => {
  const jwtSecret =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.mocksignature123';
  const sbSecret = 'sb_secret_mock_server_only_key_987654321';

  const jwtHeaders = buildSupabaseHeaders(jwtSecret);
  assert.equal(jwtHeaders.apikey, jwtSecret);
  assert.equal(jwtHeaders.Authorization, `Bearer ${jwtSecret}`);

  const modernHeaders = buildSupabaseHeaders(sbSecret);
  assert.equal(modernHeaders.apikey, sbSecret);
  assert.equal(modernHeaders.Authorization, undefined);

  const mock = createInMemorySupabaseFetch(sbSecret);
  const submissionId = crypto.randomUUID();

  await withMockEnvAndFetch(
    {
      VERCEL: '1',
      SUPABASE_URL: 'https://demo-project.supabase.co/',
      SUPABASE_SERVICE_ROLE_KEY: sbSecret,
    },
    mock.fetchImpl,
    async () => {
      // Health check passes with 200 { ok: true }
      const healthRes = createMockResponse();
      await healthHandler(
        createParsedRequest({
          method: 'GET',
          headers: {
            host: 'graduation-kiet.vercel.app',
            'x-forwarded-proto': 'https',
            origin: 'https://graduation-kiet.vercel.app',
          },
        }),
        healthRes
      );
      assert.equal(healthRes.statusCode, 200);
      assert.deepEqual(healthRes.json(), { ok: true });

      // 1. Create new submission via Vercel pre-parsed req.body -> 201
      const createRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: {
            'content-type': 'application/json; charset=utf-8',
            host: 'graduation-kiet.vercel.app',
            'x-forwarded-proto': 'https',
            origin: 'https://graduation-kiet.vercel.app',
          },
          body: {
            submissionId,
            guestName: '  Cô Nguyễn Thanh Hà  ',
            attendance: 'attending',
            guestsCount: 2,
            message: 'Chúc mừng Kiệt tốt nghiệp!\r\nHẹn gặp em.',
            invitationTo: 'Cô Nguyễn Thanh Hà',
            templateId: 'formal',
          },
        }),
        createRes
      );
      assert.equal(createRes.statusCode, 201);
      const createdJson = createRes.json();
      assert.equal(createdJson.ok, true);
      assert.equal(createdJson.id, submissionId);
      assert.ok(Date.parse(createdJson.updatedAt) > 0);
      assert.equal(mock.requests[0].headers.Authorization, undefined);

      // 2. Update same submissionId (uppercase UUID) via raw stream -> 200, preserving created_at
      const rawUpdatePayload = JSON.stringify({
        submissionId: submissionId.toUpperCase(),
        guestName: 'Cô Nguyễn Thanh Hà',
        attendance: 'wishes',
        guestsCount: 0,
        message: 'Cô gửi lời chúc mừng từ xa nhé!',
        invitationTo: 'Cô Nguyễn Thanh Hà',
        templateId: 'formal',
      });
      const updateRes = createMockResponse();
      await rsvpHandler(
        createStreamRequest({
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'content-length': String(Buffer.byteLength(rawUpdatePayload, 'utf8')),
            host: 'internal.vercel.app',
            'x-forwarded-host': 'thiepmoi.example.vn',
            'x-forwarded-proto': 'https',
            origin: 'https://thiepmoi.example.vn',
          },
          rawBody: rawUpdatePayload,
        }),
        updateRes
      );
      assert.equal(updateRes.statusCode, 200);
      const updatedJson = updateRes.json();
      assert.equal(updatedJson.ok, true);
      assert.equal(updatedJson.id, submissionId);
      assert.equal(mock.rows.size, 1);
      assert.equal(mock.rows.get(submissionId).attendance, 'wishes');
      assert.equal(mock.rows.get(submissionId).guests_count, 0);
      assert.equal(mock.rows.get(submissionId).created_at, createdJson.updatedAt);

      // 3. Store list() maps rows back cleanly
      const store = createSupabaseRsvpStore({
        supabaseUrl: 'https://demo-project.supabase.co',
        serviceRoleKey: sbSecret,
        fetchImpl: mock.fetchImpl,
      });
      const listed = await store.list();
      assert.equal(listed.length, 1);
      assert.equal(listed[0].guestName, 'Cô Nguyễn Thanh Hà');
      assert.equal(listed[0].invitationTo, 'Cô Nguyễn Thanh Hà');
      assert.equal(listed[0].templateId, 'formal');
    }
  );
});

test('Vercel handler handles string/Buffer/throwing-getter bodies, enforces 16KB limit, method/type/validation, and never leaks secrets on provider failure', async () => {
  const secret = 'sb_secret_super_sensitive_token_xyz';
  const mock = createInMemorySupabaseFetch(secret);

  await withMockEnvAndFetch(
    {
      VERCEL: '1',
      SUPABASE_URL: 'https://demo-project.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: secret,
    },
    mock.fetchImpl,
    async () => {
      // String req.body
      const strId = crypto.randomUUID();
      const strRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            submissionId: strId,
            guestName: 'String Body Guest',
            attendance: 'attending',
            guestsCount: 1,
            message: '',
          }),
        }),
        strRes
      );
      assert.equal(strRes.statusCode, 201);

      // Buffer req.body
      const bufId = crypto.randomUUID();
      const bufRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: Buffer.from(
            JSON.stringify({
              submissionId: bufId,
              guestName: 'Buffer Body Guest',
              attendance: 'tentative',
              guestsCount: 0,
              message: 'Sẽ báo sớm',
            }),
            'utf8'
          ),
        }),
        bufRes
      );
      assert.equal(bufRes.statusCode, 201);

      // Lazy getter throwing SyntaxError on malformed JSON (Vercel Node helper behavior)
      const getterReq = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        socket: { encrypted: false },
        get body() {
          throw new Error('Invalid JSON');
        },
      };
      const getterRes = createMockResponse();
      await rsvpHandler(getterReq, getterRes);
      assert.equal(getterRes.statusCode, 400);
      assert.equal(getterRes.json().ok, false);

      // Already-consumed or destroyed stream with undefined req.body must return 400 promptly (never hang)
      const consumedStream = createStreamRequest({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        rawBody: '',
      });
      for await (const _chunk of consumedStream) {
        // drain stream so readableEnded === true
      }
      assert.equal(consumedStream.readableEnded, true);
      const consumedRes = createMockResponse();
      await rsvpHandler(consumedStream, consumedRes);
      assert.equal(consumedRes.statusCode, 400);
      assert.equal(consumedRes.json().ok, false);

      const destroyedStream = createStreamRequest({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        rawBody: '{}',
      });
      destroyedStream.destroy();
      const destroyedRes = createMockResponse();
      await rsvpHandler(destroyedStream, destroyedRes);
      assert.equal(destroyedRes.statusCode, 400);
      assert.equal(destroyedRes.json().ok, false);

      // Oversized pre-parsed object req.body (> 16KB) -> 413
      const oversizedObjRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: {
            submissionId: crypto.randomUUID(),
            guestName: 'Oversized',
            attendance: 'attending',
            guestsCount: 1,
            message: 'a'.repeat(17 * 1024),
          },
        }),
        oversizedObjRes
      );
      assert.equal(oversizedObjRes.statusCode, 413);

      // Oversized raw stream (> 16KB) -> 413
      const oversizedStreamRes = createMockResponse();
      await rsvpHandler(
        createStreamRequest({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          rawBody: JSON.stringify({
            submissionId: crypto.randomUUID(),
            guestName: 'Oversized Stream',
            attendance: 'attending',
            guestsCount: 1,
            message: 'b'.repeat(18 * 1024),
          }),
        }),
        oversizedStreamRes
      );
      assert.equal(oversizedStreamRes.statusCode, 413);

      // Wrong HTTP method -> 405 + Allow
      const getRsvpRes = createMockResponse();
      await rsvpHandler(createParsedRequest({ method: 'GET' }), getRsvpRes);
      assert.equal(getRsvpRes.statusCode, 405);
      assert.equal(getRsvpRes.getHeader('allow'), 'POST');

      const postHealthRes = createMockResponse();
      await healthHandler(createParsedRequest({ method: 'POST' }), postHealthRes);
      assert.equal(postHealthRes.statusCode, 405);
      assert.equal(postHealthRes.getHeader('allow'), 'GET, HEAD');

      // Wrong Content-Type -> 415
      const wrongTypeRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: { 'content-type': 'text/plain' },
          body: '{}',
        }),
        wrongTypeRes
      );
      assert.equal(wrongTypeRes.statusCode, 415);

      // Invalid fields -> 400 with fields map
      const badFieldsRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: {
            submissionId: 'bad-id',
            guestName: '  ',
            attendance: 'attending',
            guestsCount: 0,
          },
        }),
        badFieldsRes
      );
      assert.equal(badFieldsRes.statusCode, 400);
      assert.ok(badFieldsRes.json().fields.submissionId);
      assert.ok(badFieldsRes.json().fields.guestName);
      assert.ok(badFieldsRes.json().fields.guestsCount);
    }
  );

  // Provider upstream failure must return 500 cleanly and redact secret from logs/errors/responses
  const failingFetch = async () => ({
    ok: false,
    status: 500,
    async text() {
      return JSON.stringify({ message: `Database error near key ${secret}` });
    },
  });

  await withMockEnvAndFetch(
    {
      VERCEL: '1',
      SUPABASE_URL: 'https://demo-project.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: secret,
    },
    failingFetch,
    async () => {
      const store = createSupabaseRsvpStore({
        supabaseUrl: 'https://demo-project.supabase.co',
        serviceRoleKey: secret,
        fetchImpl: failingFetch,
      });
      await assert.rejects(
        () =>
          store.upsert({
            submissionId: crypto.randomUUID(),
            guestName: 'Fail Case',
            attendance: 'attending',
            guestsCount: 1,
            message: '',
            invitationTo: '',
            templateId: '',
          }),
        (err) => {
          assert.ok(!err.message.includes(secret), 'Error message must never include secret');
          assert.ok(err.message.includes('[REDACTED]'));
          return true;
        }
      );

      const failRes = createMockResponse();
      await rsvpHandler(
        createParsedRequest({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: {
            submissionId: crypto.randomUUID(),
            guestName: 'Fail Handler Case',
            attendance: 'attending',
            guestsCount: 1,
            message: '',
          },
        }),
        failRes
      );
      assert.equal(failRes.statusCode, 500);
      assert.equal(failRes.json().ok, false);
      assert.ok(!failRes.text.includes(secret));
    }
  );
});

test('Origin validation supports trusted Vercel HTTPS proxy without weakening local server checks', async () => {
  // Local server (default trustVercelProxy: false) MUST ignore spoofed x-forwarded-* headers
  assert.equal(
    isSameOriginRequest({
      headers: {
        host: 'localhost:5173',
        origin: 'https://evil.example',
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'evil.example',
      },
      socket: { encrypted: false },
    }),
    false
  );
  assert.equal(
    isSameOriginRequest({
      headers: {
        host: 'localhost:5173',
        origin: 'https://localhost:5173',
        'x-forwarded-proto': 'https',
      },
      socket: { encrypted: false },
    }),
    false
  );
  assert.equal(
    isSameOriginRequest({
      headers: {
        host: 'localhost:5173',
        origin: 'http://localhost:5173',
      },
      socket: { encrypted: false },
    }),
    true
  );

  // Trusted Vercel proxy mode allows matching HTTPS origin + x-forwarded-* and rejects mismatches
  assert.equal(
    isSameOriginRequest(
      {
        headers: {
          host: 'internal-deploy.vercel.app',
          'x-forwarded-host': 'thiep-kiet.vercel.app, edge.vercel.internal',
          'x-forwarded-proto': 'https, http',
          origin: 'https://thiep-kiet.vercel.app',
        },
        socket: { encrypted: false },
      },
      { trustVercelProxy: true, env: { VERCEL: '1' } }
    ),
    true
  );
  assert.equal(
    isSameOriginRequest(
      {
        headers: {
          host: 'thiep-kiet.vercel.app',
          'x-forwarded-proto': 'https',
          origin: 'http://thiep-kiet.vercel.app',
        },
        socket: { encrypted: false },
      },
      { trustVercelProxy: true, env: { VERCEL: '1' } }
    ),
    false
  );
  assert.equal(
    isSameOriginRequest(
      {
        headers: {
          host: 'thiep-kiet.vercel.app',
          'x-forwarded-proto': 'https',
          origin: 'https://evil.example',
        },
        socket: { encrypted: false },
      },
      { trustVercelProxy: true, env: { VERCEL: '1' } }
    ),
    false
  );
  assert.equal(
    isSameOriginRequest(
      {
        headers: {
          host: 'thiep-kiet.vercel.app',
          'x-forwarded-proto': 'https',
          origin: 'null',
        },
        socket: { encrypted: false },
      },
      { trustVercelProxy: true, env: { VERCEL: '1' } }
    ),
    false
  );

  // Verify resolveRsvpStore throws StorageUnavailableError when VERCEL=1 without Supabase config
  assert.throws(
    () => resolveRsvpStore({ env: { VERCEL: '1' } }),
    (err) => err instanceof StorageUnavailableError && err.status === 503
  );
});

test('Vercel folder layout, config, .vercelignore, .env.example, SQL schema, original assets, and dist secret hygiene', async () => {
  // 1. Root api/ contains ONLY deployable function entrypoints (health.js, rsvp.js)
  const apiEntries = (await fs.readdir(path.join(PROJECT_ROOT, 'api'))).sort();
  assert.deepEqual(apiEntries, ['health.js', 'rsvp.js']);

  // 2. vercel.json is minimal, valid JSON targeting Vite + dist without breaking CSP
  const vercelJson = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'vercel.json'), 'utf8'));
  assert.equal(vercelJson.framework, 'vite');
  assert.equal(vercelJson.buildCommand, 'npm run build');
  assert.equal(vercelJson.outputDirectory, 'dist');
  const allHeaderNames = (vercelJson.headers || [])
    .flatMap((rule) => rule.headers || [])
    .map((h) => h.key.toLowerCase());
  assert.ok(!allHeaderNames.includes('content-security-policy'));

  // 3. package.json declares Node 22.x engine
  const pkg = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.engines?.node, '22.x');

  // 4. .vercelignore excludes QA, local data, exports, docs/tests, env files, and source archives
  const vercelIgnore = await fs.readFile(path.join(PROJECT_ROOT, '.vercelignore'), 'utf8');
  for (const requiredPattern of [
    '.qa/',
    '.data/',
    'exports/',
    'outputs/',
    '.env',
    '.env.*',
    '.openai/',
    '.qa-orca-schema.json',
    'tests/',
    'Thiep-Ngang-Tuan-Kiet-Mau-7.zip',
    'tot nghiep FPT9425.jpg',
    'reference-preview.jpg',
  ]) {
    assert.ok(
      vercelIgnore.includes(requiredPattern),
      `.vercelignore must exclude ${requiredPattern}`
    );
  }

  // 5. .env.example has server-only placeholders and ZERO VITE_ secret variables
  const envExample = await fs.readFile(path.join(PROJECT_ROOT, '.env.example'), 'utf8');
  assert.match(envExample, /^SUPABASE_URL=https:\/\/your-project-ref\.supabase\.co$/m);
  assert.match(envExample, /^SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here$/m);
  assert.ok(!/^\s*VITE_/m.test(envExample), '.env.example must not define VITE_ secret vars');

  // 6. supabase/schema.sql is idempotent and enforces RLS + revoked anon/authenticated + atomic upsert
  const schemaSql = await fs.readFile(path.join(PROJECT_ROOT, 'supabase', 'schema.sql'), 'utf8');
  assert.match(schemaSql, /create table if not exists public\.rsvp_submissions/i);
  assert.match(schemaSql, /enable row level security/i);
  assert.match(schemaSql, /revoke all on table public\.rsvp_submissions from public, anon, authenticated/i);
  assert.match(schemaSql, /create or replace function public\.upsert_rsvp_submission/i);
  assert.match(schemaSql, /on conflict on constraint rsvp_submissions_pkey do update/i);
  assert.match(schemaSql, /revoke all on function public\.upsert_rsvp_submission/i);
  assert.match(schemaSql, /grant execute on function public\.upsert_rsvp_submission[\s\S]*to service_role/i);
  assert.match(schemaSql, /created_at timestamptz not null default now\(\)/i);
  assert.match(schemaSql, /updated_at timestamptz not null default now\(\)/i);
  assert.match(schemaSql, /v_now timestamptz := now\(\);/i);
  assert.ok(!/timezone\s*\(/i.test(schemaSql), 'timestamptz columns should use now() directly, not timezone()');

  // 7. Original user files remain untouched on disk
  for (const originalFile of [
    'Thiep-Ngang-Tuan-Kiet-Mau-7.zip',
    'tot nghiep FPT9425.jpg',
    'reference-preview.jpg',
  ]) {
    const stat = await fs.stat(path.join(PROJECT_ROOT, originalFile));
    assert.ok(stat.isFile() && stat.size > 0, `Original file ${originalFile} must remain intact`);
  }

  // 8. Built dist/ contains zero backend secrets or service-role env names
  const distDir = path.join(PROJECT_ROOT, 'dist');
  let distFiles = [];
  async function walk(dir) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else distFiles.push(full);
    }
  }
  await walk(distDir);
  for (const file of distFiles.filter((f) => /\.(js|css|html)$/i.test(f))) {
    const content = await fs.readFile(file, 'utf8');
    assert.ok(
      !/SUPABASE_SERVICE_ROLE_KEY|sb_secret_|VITE_SUPABASE/i.test(content),
      `dist asset ${path.basename(file)} must not contain Supabase secret references`
    );
  }
});
