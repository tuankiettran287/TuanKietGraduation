import { createLocalJsonRsvpStore, resolveRsvpStorePath } from './localJsonStore.js';
import {
  DEFAULT_SUPABASE_RPC,
  DEFAULT_SUPABASE_TABLE,
  StorageUnavailableError,
  createSupabaseRsvpStore,
  normalizeSupabaseConfig,
} from './supabaseStore.js';

export {
  DEFAULT_SUPABASE_RPC,
  DEFAULT_SUPABASE_TABLE,
  StorageUnavailableError,
  createLocalJsonRsvpStore,
  createSupabaseRsvpStore,
  resolveRsvpStorePath,
};

export function isVercelRuntime(env = process.env) {
  if (!env || typeof env !== 'object') return false;
  const vercelFlag = String(env.VERCEL || '').trim().toLowerCase();
  const vercelEnv = String(env.VERCEL_ENV || '').trim();
  return vercelFlag === '1' || vercelFlag === 'true' || vercelEnv.length > 0;
}

/**
 * Read server-only Supabase environment variables.
 * Never reads client-exposed VITE_* variables.
 */
export function readSupabaseEnv(env = process.env) {
  return {
    supabaseUrl: typeof env?.SUPABASE_URL === 'string' ? env.SUPABASE_URL.trim() : '',
    serviceRoleKey:
      typeof env?.SUPABASE_SERVICE_ROLE_KEY === 'string'
        ? env.SUPABASE_SERVICE_ROLE_KEY.trim()
        : '',
    rpcName:
      typeof env?.SUPABASE_RSVP_RPC === 'string' && env.SUPABASE_RSVP_RPC.trim()
        ? env.SUPABASE_RSVP_RPC.trim()
        : DEFAULT_SUPABASE_RPC,
    tableName:
      typeof env?.SUPABASE_RSVP_TABLE === 'string' && env.SUPABASE_RSVP_TABLE.trim()
        ? env.SUPABASE_RSVP_TABLE.trim()
        : DEFAULT_SUPABASE_TABLE,
  };
}

export function shouldRequirePersistentStorage({ runtime = 'auto', env = process.env } = {}) {
  if (runtime === 'vercel') return true;
  if (runtime === 'local') {
    return String(env?.RSVP_STORAGE || '').trim().toLowerCase() === 'supabase';
  }
  const explicitMode = String(env?.RSVP_STORAGE || '').trim().toLowerCase();
  return isVercelRuntime(env) || explicitMode === 'supabase';
}

export function getStorageHealth(options = {}) {
  const { store, runtime = 'auto', env = process.env } = options;
  if (store) {
    return { ok: true, kind: store.kind || 'custom' };
  }

  if (shouldRequirePersistentStorage({ runtime, env })) {
    const config = normalizeSupabaseConfig(readSupabaseEnv(env));
    if (!config.ok) {
      return {
        ok: false,
        status: 503,
        code: 'STORAGE_NOT_CONFIGURED',
        error: 'RSVP storage is not configured on this deployment',
      };
    }
    return { ok: true, kind: 'supabase' };
  }

  return { ok: true, kind: 'local-json' };
}

/**
 * Resolve the RSVP store adapter for the current runtime.
 * - Local dev / local Node server defaults to atomic JSON (.data/rsvps.json).
 * - Deployed Vercel (or runtime='vercel' or RSVP_STORAGE=supabase) strictly requires Supabase
 *   and NEVER falls back to ephemeral local filesystem storage.
 */
export function resolveRsvpStore(options = {}) {
  const {
    store,
    runtime = 'auto',
    env = process.env,
    dataDir,
    dataFile,
    fetchImpl,
    timeoutMs,
  } = options;

  if (store) {
    return store;
  }

  if (shouldRequirePersistentStorage({ runtime, env })) {
    const supabaseEnv = readSupabaseEnv(env);
    return createSupabaseRsvpStore({
      ...supabaseEnv,
      fetchImpl,
      timeoutMs,
    });
  }

  return createLocalJsonRsvpStore({ dataDir, dataFile, env });
}
