import { NextFunction, Request, Response } from 'express';

const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * Lightweight security headers middleware aligned with OWASP & LeaveFlow security requirements.
 */
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  next();
}

/**
 * Sliding-window per-IP API rate limiter (defaults to 240 requests / 60s).
 */
export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const maxRequests = Number(process.env.RATE_LIMIT_MAX || 240);
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = buckets.get(ip);

  if (!entry || now > entry.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }

  entry.count += 1;
  res.setHeader('X-RateLimit-Limit', String(maxRequests));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - entry.count)));

  if (entry.count > maxRequests) {
    return res.status(429).json({
      statusCode: 429,
      message: 'Too many requests. Please slow down and try again shortly.',
    });
  }
  return next();
}

/**
 * Optional Supabase JWT claim decoder stub for production Bearer tokens.
 * Note: In production, verify the JWT signature against Supabase JWKS or SUPABASE_JWT_SECRET.
 */
export function extractBearerClaims(authHeader?: string): { organization_id?: string; employee_id?: string; user_role?: string } | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const json = Buffer.from(parts[1], 'base64url').toString('utf8');
    return JSON.parse(json) as { organization_id?: string; employee_id?: string; user_role?: string };
  } catch {
    return null;
  }
}
