import { handleHealthRequest } from '../server/http.js';

export default async function handler(req, res) {
  await handleHealthRequest(req, res, {
    runtime: 'vercel',
    trustVercelProxy: true,
  });
}
