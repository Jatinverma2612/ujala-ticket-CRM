import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboardController.js';
import {
  requireAuth,
  requirePermission,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', requirePermission('dashboard:view'), getDashboardSummary);

export default router;
