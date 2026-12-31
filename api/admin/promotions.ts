import type { VercelRequest, VercelResponse } from '@vercel/node';
import { timingSafeEqual } from 'crypto';
import { applyCors } from '../lib/cors';
import { redis } from '../lib/redis';

export interface Promotion {
  id: string;
  code: string;
  type: 'free_premium' | 'trial_days' | 'percent_off';
  value: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
  note: string;
  createdAt: string;
}

const PROMOTIONS_KEY = 'echo_remote:promotions';
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_FAILURES = 8;
const authFailures = new Map<string, { count: number; resetAt: number }>();

function clientKey(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function tooManyAuthFailures(req: VercelRequest): boolean {
  const current = authFailures.get(clientKey(req));
  return Boolean(current && Date.now() < current.resetAt && current.count >= AUTH_MAX_FAILURES);
}

function recordAuthFailure(req: VercelRequest): void {
  const key = clientKey(req);
  const now = Date.now();
  const current = authFailures.get(key);
  if (!current || now >= current.resetAt) {
    authFailures.set(key, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return;
  }
  current.count += 1;
}

function safeEqual(left: string, right: string): boolean {
  const a = Uint8Array.from(Buffer.from(left));
  const b = Uint8Array.from(Buffer.from(right));
  return a.length === b.length && timingSafeEqual(a, b);
}

function cors(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res, 'GET, POST, PUT, DELETE, OPTIONS', 'Content-Type, Authorization');
}

function checkAuth(req: VercelRequest): boolean {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return false;
  const header = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  return safeEqual(header, `Bearer ${pass}`);
}

async function getAll(): Promise<Promotion[]> {
  if (!redis) return [];
  return (await redis.get<Promotion[]>(PROMOTIONS_KEY)) ?? [];
}

async function saveAll(promos: Promotion[]): Promise<void> {
  if (!redis) throw new Error('Promotion storage is not configured');
  await redis.set(PROMOTIONS_KEY, promos);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (tooManyAuthFailures(req)) return res.status(429).json({ error: 'Too many login attempts' });
  if (!checkAuth(req)) {
    recordAuthFailure(req);
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!redis) return res.status(503).json({ error: 'Promotion storage is not configured' });

  if (req.method === 'GET') {
    try {
      return res.json(await getAll());
    } catch {
      return res.status(503).json({ error: 'Storage unavailable' });
    }
  }

  if (req.method === 'POST') {
    const body = req.body ?? {};
    const code = String(body.code ?? '').toUpperCase().replace(/\s/g, '');
    if (!code || code.length > 64) return res.status(400).json({ error: 'Code is required' });

    const promos = await getAll();
    if (promos.some(p => p.code === code)) return res.status(409).json({ error: 'Code already exists' });

    const promo: Promotion = {
      id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      code,
      type: body.type ?? 'free_premium',
      value: Number(body.value ?? 0),
      maxUses: body.maxUses ? Number(body.maxUses) : null,
      usedCount: 0,
      expiresAt: body.expiresAt ?? null,
      active: true,
      note: String(body.note ?? ''),
      createdAt: new Date().toISOString(),
    };
    promos.push(promo);
    await saveAll(promos);
    return res.status(201).json(promo);
  }

  if (req.method === 'PUT') {
    const { id, ...updates } = req.body ?? {};
    if (!id) return res.status(400).json({ error: 'id required' });

    const promos = await getAll();
    const idx = promos.findIndex(p => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });

    if (updates.code) updates.code = String(updates.code).toUpperCase().replace(/\s/g, '');
    promos[idx] = { ...promos[idx], ...updates };
    await saveAll(promos);
    return res.json(promos[idx]);
  }

  if (req.method === 'DELETE') {
    const { id } = req.body ?? {};
    if (!id) return res.status(400).json({ error: 'id required' });

    const promos = await getAll();
    await saveAll(promos.filter(p => p.id !== id));
    return res.json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
