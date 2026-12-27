import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from '../lib/cors';
import { isRelayAuthorized } from '../lib/relayAuth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res, 'GET, OPTIONS', 'Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const relayUrl = process.env.RELAY_URL?.trim().replace(/\/$/, '');
  if (!relayUrl) return res.status(503).json({ ok: false, error: 'Relay service is not configured' });
  if (!process.env.RELAY_TOKEN) return res.status(503).json({ ok: false, error: 'Relay authentication is not configured' });
  if (!isRelayAuthorized(req.headers.authorization, process.env.RELAY_TOKEN)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  try {
    const response = await fetch(`${relayUrl}/health`, {
      headers: { Authorization: `Bearer ${process.env.RELAY_TOKEN}` },
      signal: AbortSignal.timeout(5000),
    });
    const text = await response.text();
    let data: unknown = {};
    try { data = JSON.parse(text); } catch { return res.status(502).json({ ok: false, error: 'Relay returned invalid JSON' }); }
    return res.status(response.status).json(data);
  } catch {
    return res.status(502).json({ ok: false, error: 'Relay unreachable' });
  }
}
