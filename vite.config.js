import { defineConfig } from 'vite';
import { createRsvpApiMiddleware } from './server/api.js';

function rsvpApiPlugin() {
  const apiMiddleware = createRsvpApiMiddleware();
  return {
    name: 'rsvp-api-middleware',
    configureServer(server) {
      // Register before Vite's built-in middlewares so /api/* never hits SPA fallback.
      server.middlewares.use(apiMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(apiMiddleware);
    },
  };
}

export default defineConfig({
  plugins: [rsvpApiPlugin()],
  server: {
    port: 5173,
  },
});
