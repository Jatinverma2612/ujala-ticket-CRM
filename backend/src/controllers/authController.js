import { User } from '../models/index.js';
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from '../utils/password.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
  verifyJwtFromRequest,
} from '../middleware/authMiddleware.js';
import { clearCsrfCookie, issueCsrfToken } from '../middleware/csrfMiddleware.js';

const ROLE_DISPLAY_ORDER = [
  'super_admin',
  'station_lead',
  'telecaller',
  'technician',
];

export function getCsrfToken(_req, res) {
  const csrfToken = issueCsrfToken(res);
  res.json({ success: true, csrfToken });
}

export async function getAvailableRoles(_req, res, next) {
  try {
    const activeRoles = await User.distinct('role', { active: true });
    const roleSet = new Set(activeRoles);
    roleSet.add('super_admin');
    const roles = ROLE_DISPLAY_ORDER.filter((role) => roleSet.has(role));
    return res.json({ success: true, roles });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { username, password, role } = req.body || {};

    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.',
      });
    }

    const normalizedUsername = username.trim().toLowerCase();
    const user = await User.findOne({ username: normalizedUsername }).select(
      '+passwordHash'
    );

    if (!user || !user.active) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    if (role && typeof role === 'string' && user.role !== role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    // TODO(security): Add optional OAuth2/OIDC and MFA challenge support for admin logins.
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    const csrfToken = issueCsrfToken(res);

    return res.json({
      success: true,
      user: user.toJSON(),
      csrfToken,
    });
  } catch (error) {
    return next(error);
  }
}

export function getCurrentUser(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}

export async function logout(req, res) {
  try {
    const payload = verifyJwtFromRequest(req);
    if (payload?.sub) {
      await User.findByIdAndUpdate(payload.sub, { $inc: { tokenVersion: 1 } });
    }
  } catch {
    // Proceed with clearing cookies even if token already expired
  }

  clearAuthCookie(res);
  clearCsrfCookie(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function changePassword(req, res, next) {
  try {
    const { oldPassword, newPassword } = req.body || {};

    if (typeof oldPassword !== 'string' || !oldPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password is required.',
      });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user || !user.active) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const valid = await verifyPassword(oldPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.passwordHash = await hashPassword(newPassword);
    user.tokenVersion += 1;
    await user.save();

    const freshToken = signAuthToken(user);
    setAuthCookie(res, freshToken);
    const csrfToken = issueCsrfToken(res);

    return res.json({
      success: true,
      message: 'Password updated successfully.',
      csrfToken,
    });
  } catch (error) {
    return next(error);
  }
}
