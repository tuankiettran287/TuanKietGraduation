import fs from 'node:fs/promises';
import path from 'node:path';
import { createProductionServer, DEFAULT_DIST_DIR } from './app.js';

function parsePort(rawValue, fallback = 3000) {
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new Error(`Invalid PORT environment variable: ${rawValue}`);
  }
  return parsed;
}

async function main() {
  const port = parsePort(process.env.PORT, 3000);
  const host = (process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';
  const distDir = process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : DEFAULT_DIST_DIR;

  const indexPath = path.join(distDir, 'index.html');
  try {
    await fs.access(indexPath);
  } catch {
    console.error(
      `[server] Built frontend not found at ${indexPath}. Run "npm run build" before "npm start".`
    );
    process.exit(1);
  }

  const { server, store } = createProductionServer({ distDir });

  server.listen(port, host, () => {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    const displayHost = host === '0.0.0.0' ? 'localhost' : host;
    console.log(`[server] Graduation invitation server listening on http://${displayHost}:${actualPort}`);
    console.log(`[server] Serving static bundle from: ${distDir}`);
    console.log(`[server] Persisting RSVPs to: ${store.filePath}`);
  });

  const shutdown = (signal) => {
    console.log(`[server] Received ${signal}, shutting down...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] Fatal startup error:', err?.message || err);
  process.exit(1);
});
