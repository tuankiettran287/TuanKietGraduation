import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer as createViteServer } from 'vite';
import { createProductionServer } from '../server/app.js';
import { createRsvpStore } from '../server/store.js';

const execFileAsync = promisify(execFile);

async function makeTempDir(prefix = 'rsvp-backend-test-') {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

async function startTestServer({ distDir, dataDir }) {
  const { server, store } = createProductionServer({ distDir, dataDir });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    server,
    store,
    port,
    baseUrl,
    async close() {
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

function rawHttpRequest(port, method, rawPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path: rawPath,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function createSampleDist(rootDir) {
  const distDir = path.join(rootDir, 'dist');
  await fs.mkdir(path.join(distDir, 'assets'), { recursive: true });
  await fs.mkdir(path.join(distDir, 'images'), { recursive: true });
  await fs.mkdir(path.join(distDir, 'models'), { recursive: true });

  await fs.writeFile(path.join(distDir, 'index.html'), '<!doctype html><html><body>OK</body></html>', 'utf8');
  await fs.writeFile(path.join(distDir, 'assets', 'app.js'), 'console.log("ok");\n', 'utf8');
  await fs.writeFile(path.join(distDir, 'assets', 'style.css'), 'body { color: #000; }\n', 'utf8');
  await fs.writeFile(path.join(distDir, 'images', 'graduate.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  await fs.writeFile(path.join(distDir, 'models', 'graduate-figure.glb'), Buffer.from('glTF\x02\x00\x00\x00'));
  return distDir;
}

test('health endpoint, honest 404 JSON on unknown /api/*, and no public read on /api/rsvp', async () => {
  const tmpDir = await makeTempDir();
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');
  const app = await startTestServer({ distDir, dataDir });

  try {
    const healthRes = await fetch(`${app.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.match(healthRes.headers.get('content-type') || '', /^application\/json/i);
    assert.deepEqual(await healthRes.json(), { ok: true });

    const headHealth = await fetch(`${app.baseUrl}/api/health`, { method: 'HEAD' });
    assert.equal(headHealth.status, 200);

    const getRsvp = await fetch(`${app.baseUrl}/api/rsvp`);
    assert.equal(getRsvp.status, 405);
    assert.equal(getRsvp.headers.get('allow'), 'POST');
    const getRsvpBody = await getRsvp.json();
    assert.equal(getRsvpBody.ok, false);

    const unknownApi = await fetch(`${app.baseUrl}/api/does-not-exist`);
    assert.equal(unknownApi.status, 404);
    assert.match(unknownApi.headers.get('content-type') || '', /^application\/json/i);
    const unknownBody = await unknownApi.json();
    assert.equal(unknownBody.ok, false);
  } finally {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('valid submit (201), idempotent update with same submissionId (200), and persistence across restart', async () => {
  const tmpDir = await makeTempDir();
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');
  const submissionId = crypto.randomUUID();

  let app = await startTestServer({ distDir, dataDir });
  let firstUpdatedAt;

  try {
    const createRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId,
        guestName: '  Nguyễn Minh Anh  ',
        attendance: 'attending',
        guestsCount: 2,
        message: 'Chúc mừng tốt nghiệp!\r\nHẹn gặp lại bạn ở buổi lễ.',
        invitationTo: '  Anh Minh  ',
        templateId: 'friends',
      }),
    });

    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.ok, true);
    assert.equal(created.id, submissionId);
    assert.ok(Date.parse(created.updatedAt) > 0);
    firstUpdatedAt = created.updatedAt;

    // Retry / update using uppercase UUID of same submissionId
    const updateRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: submissionId.toUpperCase(),
        guestName: 'Nguyễn Minh Anh',
        attendance: 'wishes',
        guestsCount: 0,
        message: 'Mình bận đột xuất, gửi lời chúc từ xa nhé!',
        invitationTo: 'Anh Minh',
        templateId: 'formal',
      }),
    });

    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.ok, true);
    assert.equal(updated.id, submissionId);
    assert.ok(Date.parse(updated.updatedAt) >= Date.parse(firstUpdatedAt));

    const storedAfterUpdate = await app.store.list();
    assert.equal(storedAfterUpdate.length, 1);
    assert.equal(storedAfterUpdate[0].guestName, 'Nguyễn Minh Anh');
    assert.equal(storedAfterUpdate[0].attendance, 'wishes');
    assert.equal(storedAfterUpdate[0].guestsCount, 0);
    assert.equal(storedAfterUpdate[0].invitationTo, 'Anh Minh');
    assert.equal(storedAfterUpdate[0].templateId, 'formal');
    assert.equal(storedAfterUpdate[0].createdAt, firstUpdatedAt);
  } finally {
    await app.close();
  }

  // Restart a brand new server instance pointing at the same dataDir
  app = await startTestServer({ distDir, dataDir });
  try {
    const persisted = await app.store.list();
    assert.equal(persisted.length, 1);
    assert.equal(persisted[0].id, submissionId);

    const secondUpdate = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId,
        guestName: 'Nguyễn Minh Anh',
        attendance: 'tentative',
        guestsCount: 0,
        message: 'Sẽ báo lại lịch sớm.',
        templateId: 'family',
      }),
    });
    assert.equal(secondUpdate.status, 200);

    const afterRestartUpdate = await app.store.list();
    assert.equal(afterRestartUpdate.length, 1);
    assert.equal(afterRestartUpdate[0].attendance, 'tentative');
    assert.equal(afterRestartUpdate[0].templateId, 'family');
    assert.equal(afterRestartUpdate[0].createdAt, firstUpdatedAt);
  } finally {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('validation rejects invalid names, counts, optional fields, malformed JSON, wrong media type, and oversized body', async () => {
  const tmpDir = await makeTempDir();
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');
  const app = await startTestServer({ distDir, dataDir });

  try {
    // 1. Blank guestName & invalid UUID & invalid templateId
    const badFieldsRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: 'not-a-uuid',
        guestName: '   ',
        attendance: 'attending',
        guestsCount: 0,
        message: 'x'.repeat(2001),
        invitationTo: 'y'.repeat(121),
        templateId: 'unknown-template',
      }),
    });
    assert.equal(badFieldsRes.status, 400);
    const badFieldsBody = await badFieldsRes.json();
    assert.equal(badFieldsBody.ok, false);
    assert.ok(badFieldsBody.fields.submissionId);
    assert.ok(badFieldsBody.fields.guestName);
    assert.ok(badFieldsBody.fields.guestsCount);
    assert.ok(badFieldsBody.fields.message);
    assert.ok(badFieldsBody.fields.invitationTo);
    assert.ok(badFieldsBody.fields.templateId);

    // 2. Non-attending with non-zero guestsCount
    const badNonAttending = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: crypto.randomUUID(),
        guestName: 'Trần Lan',
        attendance: 'wishes',
        guestsCount: 1,
        message: 'Chúc mừng!',
      }),
    });
    assert.equal(badNonAttending.status, 400);
    const badNonAttendingBody = await badNonAttending.json();
    assert.equal(badNonAttendingBody.ok, false);
    assert.ok(badNonAttendingBody.fields.guestsCount);

    // 3. Attending with > 10 or fractional guestsCount
    const badCountHigh = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: crypto.randomUUID(),
        guestName: 'Trần Lan',
        attendance: 'attending',
        guestsCount: 11,
        message: '',
      }),
    });
    assert.equal(badCountHigh.status, 400);

    const badCountFloat = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: crypto.randomUUID(),
        guestName: 'Trần Lan',
        attendance: 'attending',
        guestsCount: 1.5,
        message: '',
      }),
    });
    assert.equal(badCountFloat.status, 400);

    // 4. guestName > 100 chars
    const longNameRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: crypto.randomUUID(),
        guestName: 'A'.repeat(101),
        attendance: 'attending',
        guestsCount: 1,
        message: '',
      }),
    });
    assert.equal(longNameRes.status, 400);
    const longNameBody = await longNameRes.json();
    assert.ok(longNameBody.fields.guestName);

    // 5. Malformed JSON
    const malformedRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"guestName": "oops"',
    });
    assert.equal(malformedRes.status, 400);
    const malformedBody = await malformedRes.json();
    assert.equal(malformedBody.ok, false);

    // 6. Wrong Content-Type
    const wrongTypeRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{}',
    });
    assert.equal(wrongTypeRes.status, 415);

    // 7. Oversized body (> 16KB)
    const oversizedPayload = JSON.stringify({
      submissionId: crypto.randomUUID(),
      guestName: 'Guest',
      attendance: 'attending',
      guestsCount: 1,
      message: 'x'.repeat(20 * 1024),
    });
    const oversizedRes = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversizedPayload,
    });
    assert.equal(oversizedRes.status, 413);
    const oversizedBody = await oversizedRes.json();
    assert.equal(oversizedBody.ok, false);

    // Confirm nothing invalid was stored
    assert.equal((await app.store.list()).length, 0);
  } finally {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Origin validation enforces same-origin when present while allowing headless requests without Origin', async () => {
  const tmpDir = await makeTempDir();
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');
  const app = await startTestServer({ distDir, dataDir });

  try {
    const id = crypto.randomUUID();

    // Cross-origin rejected
    const crossOrigin = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({
        submissionId: id,
        guestName: 'Evil Origin',
        attendance: 'attending',
        guestsCount: 1,
        message: '',
      }),
    });
    assert.equal(crossOrigin.status, 403);
    assert.equal((await crossOrigin.json()).ok, false);

    // Null origin rejected
    const nullOrigin = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'null',
      },
      body: JSON.stringify({
        submissionId: id,
        guestName: 'Null Origin',
        attendance: 'attending',
        guestsCount: 1,
        message: '',
      }),
    });
    assert.equal(nullOrigin.status, 403);

    // Same-origin accepted
    const sameOrigin = await fetch(`${app.baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: app.baseUrl,
      },
      body: JSON.stringify({
        submissionId: id,
        guestName: 'Same Origin Guest',
        attendance: 'attending',
        guestsCount: 1,
        message: 'Chúc mừng!',
      }),
    });
    assert.equal(sameOrigin.status, 201);
  } finally {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('concurrent writes are serialized with zero lost submissions and no duplicate IDs', async () => {
  const tmpDir = await makeTempDir();
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');
  const app = await startTestServer({ distDir, dataDir });

  try {
    const uniqueIds = Array.from({ length: 20 }, () => crypto.randomUUID());

    // Fire 20 unique creates + 10 concurrent retries/updates of the first 10 IDs
    const requests = [
      ...uniqueIds.map((id, i) =>
        fetch(`${app.baseUrl}/api/rsvp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submissionId: id,
            guestName: `Khách mời ${i + 1}`,
            attendance: i % 3 === 0 ? 'wishes' : 'attending',
            guestsCount: i % 3 === 0 ? 0 : (i % 4) + 1,
            message: `Lời chúc số ${i + 1}`,
          }),
        })
      ),
      ...uniqueIds.slice(0, 10).map((id, i) =>
        fetch(`${app.baseUrl}/api/rsvp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submissionId: id,
            guestName: `Khách mời ${i + 1} (cập nhật)`,
            attendance: 'tentative',
            guestsCount: 0,
            message: `Cập nhật ${i + 1}`,
          }),
        })
      ),
    ];

    const responses = await Promise.all(requests);
    for (const res of responses) {
      assert.ok(res.status === 200 || res.status === 201, `Unexpected status ${res.status}`);
      const json = await res.json();
      assert.equal(json.ok, true);
    }

    const stored = await app.store.list();
    assert.equal(stored.length, 20);
    const storedIds = new Set(stored.map((item) => item.id));
    for (const id of uniqueIds) {
      assert.ok(storedIds.has(id), `Missing submission ${id}`);
    }

    // Ensure no temp files left behind after atomic writes
    const dirEntries = await fs.readdir(dataDir);
    assert.deepEqual(dirEntries, ['rsvps.json']);
  } finally {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('production static server serves proper MIME types and blocks path traversal and .data/source exposure', async () => {
  const tmpDir = await makeTempDir();
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, 'rsvps.json'), '{"secret":"do-not-expose"}\n', 'utf8');
  await fs.mkdir(path.join(tmpDir, 'src'), { recursive: true });
  await fs.writeFile(path.join(tmpDir, 'src', 'config.js'), 'export const secret = 1;\n', 'utf8');

  const app = await startTestServer({ distDir, dataDir });

  try {
    const indexRes = await fetch(`${app.baseUrl}/`);
    assert.equal(indexRes.status, 200);
    assert.equal(indexRes.headers.get('content-type'), 'text/html; charset=utf-8');

    const glbRes = await fetch(`${app.baseUrl}/models/graduate-figure.glb`);
    assert.equal(glbRes.status, 200);
    assert.equal(glbRes.headers.get('content-type'), 'model/gltf-binary');

    const imgRes = await fetch(`${app.baseUrl}/images/graduate.jpg`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get('content-type'), 'image/jpeg');

    const jsRes = await fetch(`${app.baseUrl}/assets/app.js`);
    assert.equal(jsRes.status, 200);
    assert.equal(jsRes.headers.get('content-type'), 'text/javascript; charset=utf-8');
    assert.match(jsRes.headers.get('cache-control') || '', /immutable/);

    // Raw traversal & hidden-file probes
    const forbiddenPaths = [
      '/../.data/rsvps.json',
      '/%2e%2e/.data/rsvps.json',
      '/..%5c.data%5crsvps.json',
      '/../src/config.js',
      '/.data/rsvps.json',
      '/assets/../../.data/rsvps.json',
    ];

    for (const probe of forbiddenPaths) {
      const res = await rawHttpRequest(app.port, 'GET', probe);
      assert.ok(
        res.status === 403 || res.status === 404,
        `Expected 403/404 for ${probe}, got ${res.status}`
      );
      assert.ok(!res.body.includes('do-not-expose'), `Leaked secret on ${probe}`);
      assert.ok(!res.body.includes('export const secret'), `Leaked source on ${probe}`);
    }

    const missing = await fetch(`${app.baseUrl}/does-not-exist.png`);
    assert.equal(missing.status, 404);
  } finally {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Vite dev server plugin routes /api/* before frontend and returns honest 404 JSON', async () => {
  const tmpDir = await makeTempDir('rsvp-vite-test-');
  const prevDataDir = process.env.RSVP_DATA_DIR;
  process.env.RSVP_DATA_DIR = tmpDir;

  const viteServer = await createViteServer({
    configFile: path.resolve('vite.config.js'),
    server: {
      port: 0,
      host: '127.0.0.1',
      strictPort: false,
      hmr: false,
    },
    logLevel: 'silent',
  });

  try {
    await viteServer.listen();
    const address = viteServer.httpServer.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });

    const missingApi = await fetch(`${baseUrl}/api/not-found`);
    assert.equal(missingApi.status, 404);
    assert.match(missingApi.headers.get('content-type') || '', /^application\/json/i);
    assert.equal((await missingApi.json()).ok, false);

    const id = crypto.randomUUID();
    const postRes = await fetch(`${baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: id,
        guestName: 'Vite Dev Guest',
        attendance: 'attending',
        guestsCount: 2,
        message: 'Hẹn gặp ở buổi lễ!',
        invitationTo: 'Bạn thân',
        templateId: 'friends',
      }),
    });
    assert.equal(postRes.status, 201);
    const postJson = await postRes.json();
    assert.equal(postJson.ok, true);
    assert.equal(postJson.id, id);

    // Frontend still served on /
    const pageRes = await fetch(`${baseUrl}/`);
    assert.equal(pageRes.status, 200);
    assert.match(pageRes.headers.get('content-type') || '', /^text\/html/i);
  } finally {
    await viteServer.close();
    if (prevDataDir === undefined) delete process.env.RSVP_DATA_DIR;
    else process.env.RSVP_DATA_DIR = prevDataDir;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('local responses CLI prints summary/JSON/CSV and exports to local file', async () => {
  const tmpDir = await makeTempDir('rsvp-cli-test-');
  const dataDir = path.join(tmpDir, '.data');
  const exportCsvPath = path.join(tmpDir, 'exports', 'responses.csv');
  const store = createRsvpStore({ dataDir });

  try {
    await store.upsert({
      submissionId: crypto.randomUUID(),
      guestName: 'Lê Hoàng, Nam',
      attendance: 'attending',
      guestsCount: 3,
      message: 'Chúc mừng "tân cử nhân"!\nRất vui được tham dự.',
      invitationTo: 'Anh Nam',
      templateId: 'family',
    });

    const summaryOut = await execFileAsync(process.execPath, [
      path.resolve('server/cli-responses.js'),
      '--data-dir',
      dataDir,
    ]);
    assert.match(summaryOut.stdout, /Total responses: 1/);
    assert.match(summaryOut.stdout, /Attending: 1 \(3 guests\)/);
    assert.match(summaryOut.stdout, /Lê Hoàng, Nam/);
    assert.match(summaryOut.stdout, /Invitation To: Anh Nam/);
    assert.match(summaryOut.stdout, /Template: family/);

    const jsonOut = await execFileAsync(process.execPath, [
      path.resolve('server/cli-responses.js'),
      '--data-dir',
      dataDir,
      '--json',
    ]);
    const parsed = JSON.parse(jsonOut.stdout);
    assert.equal(parsed.count, 1);
    assert.equal(parsed.submissions[0].guestName, 'Lê Hoàng, Nam');

    const exportOut = await execFileAsync(process.execPath, [
      path.resolve('server/cli-responses.js'),
      '--data-dir',
      dataDir,
      '--csv',
      '--out',
      exportCsvPath,
    ]);
    assert.match(exportOut.stdout, /Exported 1 response\(s\)/);
    const csvContent = await fs.readFile(exportCsvPath, 'utf8');
    assert.match(csvContent, /^id,guestName,attendance,guestsCount,message,invitationTo,templateId,createdAt,updatedAt/);
    assert.ok(csvContent.includes('"Lê Hoàng, Nam"'));
    assert.ok(csvContent.includes('"Chúc mừng ""tân cử nhân""!\nRất vui được tham dự."'));
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('server/index.js respects PORT and RSVP_DATA_DIR env vars and serves static dist + API', async () => {
  const tmpDir = await makeTempDir('rsvp-entrypoint-test-');
  const distDir = await createSampleDist(tmpDir);
  const dataDir = path.join(tmpDir, '.data');

  const child = spawn(process.execPath, [path.resolve('server/index.js')], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      DIST_DIR: distDir,
      RSVP_DATA_DIR: dataDir,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const baseUrl = await new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => {
        reject(new Error(`Server startup timed out. stdout=${stdout} stderr=${stderr}`));
      }, 5000);

      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString('utf8');
        const match = stdout.match(/listening on (http:\/\/[^\s]+)/i);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });

      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString('utf8');
      });

      child.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Server exited early with code ${code}. stderr=${stderr}`));
      });
    });

    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });

    const glb = await fetch(`${baseUrl}/models/graduate-figure.glb`);
    assert.equal(glb.status, 200);
    assert.equal(glb.headers.get('content-type'), 'model/gltf-binary');

    const id = crypto.randomUUID();
    const submit = await fetch(`${baseUrl}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: id,
        guestName: 'Entrypoint Test',
        attendance: 'attending',
        guestsCount: 1,
        message: 'Xin chúc mừng!',
      }),
    });
    assert.equal(submit.status, 201);

    const persisted = JSON.parse(await fs.readFile(path.join(dataDir, 'rsvps.json'), 'utf8'));
    assert.equal(persisted.submissions.length, 1);
    assert.equal(persisted.submissions[0].id, id);
  } finally {
    child.kill('SIGTERM');
    await new Promise((resolve) => {
      child.once('exit', resolve);
      setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 2000).unref();
    });
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
