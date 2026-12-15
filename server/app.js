import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRsvpApiMiddleware } from './api.js';
import { createStaticMiddleware } from './static.js';
import { createRsvpStore } from './store.js';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const DEFAULT_DIST_DIR = path.join(PROJECT_ROOT, 'dist');

/**
 * Create the local production HTTP server that routes /api/* before serving dist/.
 * @param {{ distDir?: string, dataDir?: string, dataFile?: string, store?: ReturnType<typeof createRsvpStore> }} [options]
 */
export function createProductionServer(options = {}) {
  const distDir = path.resolve(options.distDir || DEFAULT_DIST_DIR);
  const store = options.store || createRsvpStore(options);
  const apiMiddleware = createRsvpApiMiddleware({ store });
  const staticMiddleware = createStaticMiddleware({ distDir });

  const server = http.createServer((req, res) => {
    Promise.resolve(
      apiMiddleware(req, res, () => {
        Promise.resolve(staticMiddleware(req, res)).catch((err) => {
          console.error('[server] Unexpected static handler error:', err?.message || err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('Internal Server Error\n');
          } else {
            res.destroy();
          }
        });
      })
    ).catch((err) => {
      console.error('[server] Unexpected API handler error:', err?.message || err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: 'Internal server error' }));
      } else {
        res.destroy();
      }
    });
  });

  return { server, store, distDir };
}
