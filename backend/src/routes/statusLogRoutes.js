import { Router } from 'express';
import { listStatusLogs } from '../controllers/statusLogController.js';
import {
  requireAnyPermission,
  requireAuth,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requireAnyPermission(['status_logs:view', 'complaints:view']),
  listStatusLogs
);

export default router;
