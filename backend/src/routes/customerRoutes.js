import { Router } from 'express';
import {
  createCustomer,
  getCustomerHistory,
  listCustomers,
  lookupCustomerByPhone,
  updateCustomer,
} from '../controllers/customerController.js';
import {
  requireAnyPermission,
  requireAuth,
  requirePermission,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', requirePermission('customers:view'), listCustomers);
router.get(
  '/lookup/:phone',
  requireAnyPermission(['complaints:create', 'customers:view']),
  lookupCustomerByPhone
);
router.get(
  '/:id/history',
  requirePermission('customers:view'),
  getCustomerHistory
);
router.post('/', requirePermission('customers:edit'), createCustomer);
router.patch('/:id', requirePermission('customers:edit'), updateCustomer);

export default router;
