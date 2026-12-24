import { Router } from 'express';
import {
  createComplaint,
  downloadComplaintJobSlipPdf,
  exportComplaintsExcel,
  getComplaintById,
  getNextTicketPreview,
  listComplaints,
  updateComplaint,
} from '../controllers/complaintController.js';
import {
  requireAnyPermission,
  requireAuth,
  requirePermission,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/next-ticket',
  requirePermission('complaints:create'),
  getNextTicketPreview
);
router.get(
  '/export.xlsx',
  requirePermission('complaints:view'),
  exportComplaintsExcel
);
router.get('/', requirePermission('complaints:view'), listComplaints);
router.get(
  '/:id/job-slip.pdf',
  requirePermission('complaints:view'),
  downloadComplaintJobSlipPdf
);
router.get('/:id', requirePermission('complaints:view'), getComplaintById);
router.post('/', requirePermission('complaints:create'), createComplaint);
router.patch(
  '/:id',
  requireAnyPermission(['complaints:edit', 'complaints:close']),
  updateComplaint
);

export default router;
