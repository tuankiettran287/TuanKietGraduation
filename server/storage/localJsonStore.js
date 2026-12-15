import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DEFAULT_DATA_DIR = path.join(PROJECT_ROOT, '.data');
const STORE_FILENAME = 'rsvps.json';

// Share serialization queues per resolved file path so concurrent writes never collide.
const fileQueues = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enqueueForFile(filePath, task) {
  const key = path.resolve(filePath);
  const previous = fileQueues.get(key) || Promise.resolve();
  const current = previous.then(task, task);
  const tail = current.then(
    () => undefined,
    () => undefined
  );
  fileQueues.set(key, tail);
  tail.finally(() => {
    if (fileQueues.get(key) === tail) {
      fileQueues.delete(key);
    }
  });
  return current;
}

async function renameWithRetry(src, dest) {
  const retryableCodes = new Set(['EPERM', 'EACCES', 'EBUSY']);
  let delayMs = 15;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      await fs.rename(src, dest);
      return;
    } catch (err) {
      if (!retryableCodes.has(err?.code) || attempt === 5) {
        throw err;
      }
      await sleep(delayMs);
      delayMs = Math.min(delayMs * 2, 200);
    }
  }
}

async function atomicWriteJson(filePath, data) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  const suffix = `${process.pid}.${Date.now()}.${crypto.randomBytes(6).toString('hex')}`;
  const tmpPath = path.join(dir, `.${path.basename(filePath)}.${suffix}.tmp`);
  const payload = `${JSON.stringify(data, null, 2)}\n`;

  let handle;
  try {
    handle = await fs.open(tmpPath, 'wx', 0o600);
    await handle.writeFile(payload, 'utf8');
    await handle.sync();
    await handle.close();
    handle = null;

    await renameWithRetry(tmpPath, filePath);
  } catch (err) {
    if (handle) {
      await handle.close().catch(() => {});
    }
    await fs.unlink(tmpPath).catch(() => {});
    throw err;
  }
}

async function readStoreDocument(filePath) {
  let raw;
  try {
    raw = await fs.readFile(filePath, 'utf8');
  } catch (err) {
    if (err?.code === 'ENOENT') {
      return {
        version: 1,
        updatedAt: null,
        submissions: [],
      };
    }
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const parseErr = new Error(`RSVP store file is corrupted JSON: ${filePath}`);
    parseErr.cause = err;
    throw parseErr;
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.submissions)) {
    throw new Error(`RSVP store file has invalid schema: ${filePath}`);
  }

  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    submissions: parsed.submissions,
  };
}

export function resolveRsvpStorePath({ dataDir, dataFile, env = process.env } = {}) {
  if (dataFile) {
    return path.resolve(dataFile);
  }
  if (dataDir) {
    return path.resolve(dataDir, STORE_FILENAME);
  }
  const envDir = typeof env?.RSVP_DATA_DIR === 'string' ? env.RSVP_DATA_DIR.trim() : '';
  if (envDir) {
    return path.resolve(envDir, STORE_FILENAME);
  }
  return path.join(DEFAULT_DATA_DIR, STORE_FILENAME);
}

/**
 * Create a durable, serialized, atomic local JSON RSVP store.
 * @param {{ dataDir?: string, dataFile?: string, env?: NodeJS.ProcessEnv }} [options]
 */
export function createLocalJsonRsvpStore(options = {}) {
  const filePath = resolveRsvpStorePath(options);

  return {
    kind: 'local-json',
    filePath,

    async list() {
      return enqueueForFile(filePath, async () => {
        const doc = await readStoreDocument(filePath);
        return doc.submissions.map((item) => ({ ...item }));
      });
    },

    async upsert(validated) {
      return enqueueForFile(filePath, async () => {
        const doc = await readStoreDocument(filePath);
        const now = new Date().toISOString();
        const existingIndex = doc.submissions.findIndex(
          (item) =>
            (typeof item?.id === 'string' && item.id.toLowerCase() === validated.submissionId) ||
            (typeof item?.submissionId === 'string' &&
              item.submissionId.toLowerCase() === validated.submissionId)
        );

        const existing = existingIndex >= 0 ? doc.submissions[existingIndex] : null;
        const record = {
          id: validated.submissionId,
          submissionId: validated.submissionId,
          guestName: validated.guestName,
          attendance: validated.attendance,
          guestsCount: validated.guestsCount,
          message: validated.message,
          ...(validated.invitationTo ? { invitationTo: validated.invitationTo } : {}),
          ...(validated.templateId ? { templateId: validated.templateId } : {}),
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        };

        if (existingIndex >= 0) {
          doc.submissions[existingIndex] = record;
        } else {
          doc.submissions.push(record);
        }

        const nextDoc = {
          version: 1,
          updatedAt: now,
          submissions: doc.submissions,
        };

        await atomicWriteJson(filePath, nextDoc);

        return {
          created: existingIndex === -1,
          id: record.id,
          updatedAt: record.updatedAt,
          record: { ...record },
        };
      });
    },
  };
}
