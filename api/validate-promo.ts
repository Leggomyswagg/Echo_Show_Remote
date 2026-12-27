import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Promotion } from './admin/promotions';
import { applyCors, isAllowedBrowserOrigin } from './lib/cors';
import { redis } from './lib/redis';

const PROMOTIONS_KEY = 'echo_remote:promotions';
const RATE_LIMIT = 8;
const RATE_WINDOW_SECONDS = 60;
const memoryHits = new Map<string, number[]>();

function headerValue(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

function clientIp(req: VercelRequest): string {
  const forwarded = headerValue(req.headers['x-forwarded-for']);
  if (forwarded) return forwarded.split(',')[0].trim();
  return headerValue(req.headers['x-real-ip']) || 'unknown';
}

function clientId(req: VercelRequest): string {
  const value = headerValue(req.headers['x-echo-client']).trim();
  return /^[A-Za-z0-9_-]{12,80}$/.test(value) ? value : '';
}

function memoryRateLimit(key: string): boolean {
  const now = Date.now();
  const recent = (memoryHits.get(key) ?? []).filter(ts => now - ts < RATE_WINDOW_SECONDS * 1000);
  recent.push(now);
  memoryHits.set(key, recent);
  return recent.length <= RATE_LIMIT;
}

async function allowAttempt(key: string): Promise<boolean> {
  if (!memoryRateLimit(key)) return false;
  if (!redis) return true;
  const store = redis;
  const redisKey = `echo_remote:promo_rl:${key}`;
  const count = await store.incr(redisKey);
  if (count === 1) await store.expire(redisKey, RATE_WINDOW_SECONDS);
  return count <= RATE_LIMIT;
}

function invalid(res: VercelResponse) {
  return res.status(200).json({ valid: false, error: 'Invalid code' });
}

function successMessage(promo: Promotion): string {
  if (promo.type === 'free_premium') return 'Premium unlocked!';
  if (promo.type === 'trial_days') return `${promo.value}-day free trial activated!`;
  return `${promo.value}% discount applied!`;
}

async function withPromoLock<T>(work: () => Promise<T>): Promise<T> {
  if (!redis) throw new Error('Promotion storage is not configured');
  const store = redis;
  const lockKey = 'echo_remote:promo_lock';
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const locked = await store.set(lockKey, '1', { nx: true, ex: 5 });
    if (locked) {
      try {
        return await work();
      } finally {
        await store.del(lockKey);
      }
    }
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  throw new Error('Promotion lock unavailable');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res, 'POST, OPTIONS', 'Content-Type, X-Echo-Client');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isAllowedBrowserOrigin(req)) return res.status(403).json({ valid: false, error: 'Invalid code' });
  if (!redis) return res.status(503).json({ valid: false, error: 'Promotion service is not configured' });
  const store = redis;

  const id = clientId(req);
  if (!id) return res.status(400).json({ valid: false, error: 'Invalid code' });

  const code = String(req.body?.code ?? '').toUpperCase().replace(/\s/g, '');
  if (!code || code.length > 64 || !/^[A-Z0-9_-]+$/.test(code)) {
    return res.status(400).json({ valid: false, error: 'Invalid code' });
  }

  try {
    const allowed = await allowAttempt(`${clientIp(req)}:${id}`);
    if (!allowed) return res.status(429).json({ valid: false, error: 'Too many attempts. Try again later.' });
  } catch {
    return res.status(503).json({ valid: false, error: 'Service unavailable' });
  }

  try {
    const result = await withPromoLock(async () => {
      const promos = (await store.get<Promotion[]>(PROMOTIONS_KEY)) ?? [];
      const promo = promos.find(p => p.code === code);
      if (!promo || !promo.active) return { ok: false as const };
      if (promo.expiresAt && new Date(promo.expiresAt) < new Date()) return { ok: false as const };

      const redeemedKey = `echo_remote:promo_redeemed:${promo.id}:${id}`;
      const already = await store.get(redeemedKey);
      if (already) return { ok: true as const, promo };
      if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return { ok: false as const };

      const idx = promos.findIndex(p => p.id === promo.id);
      promos[idx] = { ...promos[idx], usedCount: promos[idx].usedCount + 1 };
      await store.set(PROMOTIONS_KEY, promos);
      await store.set(redeemedKey, '1');
      return { ok: true as const, promo };
    });

    if (!result.ok) return invalid(res);
    return res.status(200).json({
      valid: true,
      message: successMessage(result.promo),
    });
  } catch {
    return res.status(503).json({ valid: false, error: 'Service unavailable' });
  }
}
