import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const CSRF_COOKIE_NAME =
  env.nodeEnv === 'production' ? '__Host-ujala_csrf' : 'ujala_csrf';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function issueCsrfToken(res) {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  });
  return token;
}

export function clearCsrfCookie(res) {
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
  });
}

/**
 * Enforces Double-Submit Cookie CSRF validation on all state-changing routes.
 */
export function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    cookieToken.length === 0 ||
    cookieToken.length !== headerToken.length
  ) {
    return res.status(403).json({
      success: false,
      message: 'CSRF token missing or invalid.',
    });
  }

  const cookieBuf = Buffer.from(cookieToken, 'utf-8');
  const headerBuf = Buffer.from(headerToken, 'utf-8');
  if (!crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    return res.status(403).json({
      success: false,
      message: 'CSRF token mismatch.',
    });
  }

  return next();
}
