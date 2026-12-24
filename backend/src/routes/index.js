import { Router } from 'express';
import { getDatabaseStatus, requireDatabase } from '../config/db.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import masterRoutes from './masterRoutes.js';
import customerRoutes from './customerRoutes.js';
import complaintRoutes from './complaintRoutes.js';
import statusLogRoutes from './statusLogRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const database = getDatabaseStatus();
  res.json({
    success: true,
    service: 'Ujala Care CRM API',
    status: database === 'connected' ? 'ok' : 'degraded',
    database,
    timestamp: new Date().toISOString(),
  });
});

router.use(verifyCsrf);
router.use('/auth', authRoutes);
router.use('/users', requireDatabase, userRoutes);
router.use('/masters', requireDatabase, masterRoutes);
router.use('/customers', requireDatabase, customerRoutes);
router.use('/complaints', requireDatabase, complaintRoutes);
router.use('/status-logs', requireDatabase, statusLogRoutes);
router.use('/dashboard', requireDatabase, dashboardRoutes);

export default router;
