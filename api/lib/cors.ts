import type { VercelRequest, VercelResponse } from '@vercel/node';

function requestHost(req: VercelRequest): string {
  const host = req.headers.host;
  return typeof host === 'string' ? host : '';
}

export function applyCors(req: VercelRequest, res: VercelResponse, methods: string, headers: string): void {
  const configured = process.env.APP_ORIGIN?.trim();
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  let allowOrigin = '';

  if (configured) {
    allowOrigin = configured;
  } else if (origin) {
    try {
      if (new URL(origin).host === requestHost(req)) allowOrigin = origin;
    } catch {
      allowOrigin = '';
    }
  }

  if (allowOrigin) res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', headers);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
}

export function isAllowedBrowserOrigin(req: VercelRequest): boolean {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (!origin) return true;
  const configured = process.env.APP_ORIGIN?.trim();
  if (configured) return origin === configured;
  try {
    return new URL(origin).host === requestHost(req);
  } catch {
    return false;
  }
}
