import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireDatabase } from '../config/db.js';
import {
  changePassword,
  getAvailableRoles,
  getCsrfToken,
  getCurrentUser,
  login,
  logout,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait and try again.',
  },
});

router.get('/csrf-token', getCsrfToken);
router.get('/roles', requireDatabase, getAvailableRoles);
router.post('/login', requireDatabase, authAttemptLimiter, login);
router.post('/logout', logout);
router.get('/me', requireDatabase, requireAuth, getCurrentUser);
router.post(
  '/change-password',
  requireDatabase,
  requireAuth,
  authAttemptLimiter,
  changePassword
);

export default router;
