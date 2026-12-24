import { Router } from 'express';
import {
  createMasterRecord,
  deleteMasterRecord,
  listMasterRecords,
  updateMasterRecord,
} from '../controllers/masterController.js';
import {
  requireAnyPermission,
  requireAuth,
  requirePermission,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/:resource',
  requireAnyPermission(['management:view', 'complaints:view', 'complaints:create']),
  listMasterRecords
);
router.post(
  '/:resource',
  requirePermission('management:edit'),
  createMasterRecord
);
router.patch(
  '/:resource/:id',
  requirePermission('management:edit'),
  updateMasterRecord
);
router.delete(
  '/:resource/:id',
  requirePermission('management:edit'),
  deleteMasterRecord
);

export default router;
