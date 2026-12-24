import jwt from 'jsonwebtoken';
import { env, getJwtSecret } from '../config/env.js';
import { User } from '../models/index.js';

export const AUTH_COOKIE_NAME =
  env.nodeEnv === 'production' ? '__Host-ujala_token' : 'ujala_token';

const COOKIE_SAME_SITE = env.nodeEnv === 'production' ? 'none' : 'lax';

const JWT_ALGORITHM = 'HS256';
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export const ROLE_PERMISSIONS = {
  super_admin: [
    'dashboard:view',
    'complaints:view',
    'complaints:create',
    'complaints:edit',
    'complaints:close',
    'assignments:manage',
    'customers:view',
    'customers:edit',
    'management:view',
    'management:edit',
    'users:manage',
    'status_logs:view',
  ],
  station_lead: [
    'dashboard:view',
    'complaints:view',
    'complaints:create',
    'complaints:edit',
    'complaints:close',
    'assignments:manage',
    'customers:view',
    'management:view',
    'status_logs:view',
  ],
  telecaller: [
    'dashboard:view',
    'complaints:view',
    'complaints:create',
    'complaints:edit',
    'customers:view',
    'customers:edit',
  ],
  technician: ['complaints:view', 'complaints:close'],
};

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    getJwtSecret(),
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: '8h',
    }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: COOKIE_SAME_SITE,
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: COOKIE_SAME_SITE,
    secure: env.nodeEnv === 'production',
    path: '/',
  });
}

export function verifyJwtFromRequest(req) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    return null;
  }
  return jwt.verify(token, getJwtSecret(), {
    algorithms: [JWT_ALGORITHM],
  });
}

/**
 * Verifies HttpOnly JWT cookie and confirms account is active and session unrevoked.
 */
export async function requireAuth(req, res, next) {
  try {
    const payload = verifyJwtFromRequest(req);
    if (!payload?.sub) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.active || user.tokenVersion !== payload.tv) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: 'Session expired or revoked. Please log in again.',
      });
    }

    req.user = user.toJSON();
    req.userPermissions = ROLE_PERMISSIONS[user.role] || [];
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }
}

export function requireAnyPermission(permissions) {
  const allowed = Array.isArray(permissions) ? permissions : [permissions];
  return (req, res, next) => {
    const hasMatch =
      req.user &&
      allowed.some((perm) => req.userPermissions?.includes(perm));
    if (!hasMatch) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    return next();
  };
}

export function requirePermission(permission) {
  return requireAnyPermission([permission]);
}
