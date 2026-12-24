import mongoose from 'mongoose';
import { User, USER_ROLES } from '../models/index.js';
import { hashPassword, validatePasswordStrength } from '../utils/password.js';

const USERNAME_PATTERN = /^[a-z0-9_.-]{3,50}$/;

function validateUsername(raw) {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  return USERNAME_PATTERN.test(normalized) ? normalized : null;
}

export async function listUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.json({
      success: true,
      data: users.map((u) => u.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, username, password, role, stationCode, active } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required.',
      });
    }

    const normalizedUsername = validateUsername(username);
    if (!normalizedUsername) {
      return res.status(400).json({
        success: false,
        message:
          'Username must be 3-50 characters (letters, numbers, _, ., -).',
      });
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const existing = await User.findOne({ username: normalizedUsername });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Username already exists.',
      });
    }

    const resolvedRole = USER_ROLES.includes(role) ? role : 'telecaller';
    const passwordHash = await hashPassword(password);

    const created = await User.create({
      name: name.trim().slice(0, 100),
      username: normalizedUsername,
      passwordHash,
      role: resolvedRole,
      stationCode:
        typeof stationCode === 'string' ? stationCode.trim().slice(0, 20) : '',
      active: typeof active === 'boolean' ? active : true,
    });

    return res.status(201).json({
      success: true,
      data: created.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const { name, username, password, role, stationCode, active } = req.body || {};

    if (typeof name === 'string') {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Name cannot be empty.',
        });
      }
      target.name = name.trim().slice(0, 100);
    }

    if (typeof username === 'string') {
      const normalizedUsername = validateUsername(username);
      if (!normalizedUsername) {
        return res.status(400).json({
          success: false,
          message:
            'Username must be 3-50 characters (letters, numbers, _, ., -).',
        });
      }
      if (normalizedUsername !== target.username) {
        const duplicate = await User.findOne({ username: normalizedUsername });
        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: 'Username already exists.',
          });
        }
        target.username = normalizedUsername;
      }
    }

    if (typeof active === 'boolean') {
      if (String(target._id) === req.user.id && !active) {
        return res.status(400).json({
          success: false,
          message: 'You cannot deactivate your own active session.',
        });
      }
      if (!active && target.active) {
        target.tokenVersion += 1;
      }
      target.active = active;
    }

    if (typeof role === 'string' && USER_ROLES.includes(role)) {
      if (String(target._id) === req.user.id && role !== target.role) {
        return res.status(400).json({
          success: false,
          message: 'You cannot change your own role.',
        });
      }
      target.role = role;
    }

    if (typeof stationCode === 'string') {
      target.stationCode = stationCode.trim().slice(0, 20);
    }

    if (typeof password === 'string' && password.length > 0) {
      const strengthError = validatePasswordStrength(password);
      if (strengthError) {
        return res.status(400).json({
          success: false,
          message: strengthError,
        });
      }
      target.passwordHash = await hashPassword(password);
      target.tokenVersion += 1;
    }

    await target.save();
    return res.json({
      success: true,
      data: target.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetUserPassword(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    const newPassword = req.body?.newPassword ?? req.body?.password;
    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    target.passwordHash = await hashPassword(newPassword);
    target.tokenVersion += 1;
    await target.save();

    return res.json({
      success: true,
      message: `Password reset for ${target.username}.`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own logged-in account.',
      });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return res.json({
      success: true,
      message: `Removed user ${deleted.username}.`,
    });
  } catch (error) {
    return next(error);
  }
}
