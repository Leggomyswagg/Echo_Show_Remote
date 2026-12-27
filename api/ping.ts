import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from './lib/cors';

export default function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res, 'GET, OPTIONS', 'Content-Type');
  res.status(200).json({ ok: true, ts: Date.now() });
}
