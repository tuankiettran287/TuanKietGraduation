import { handleRsvpRequest } from '../server/http.js';

export default async function handler(req, res) {
  await handleRsvpRequest(req, res, {
    runtime: 'vercel',
    trustVercelProxy: true,
  });
}
