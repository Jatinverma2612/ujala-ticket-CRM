import { Router } from 'express';
import {
  createUser,
  deleteUser,
  listUsers,
  resetUserPassword,
  updateUser,
} from '../controllers/userController.js';
import {
  requireAuth,
  requirePermission,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requirePermission('users:manage'));

router.get('/', listUsers);
router.post('/', createUser);
router.patch('/:id', updateUser);
router.post('/:id/reset-password', resetUserPassword);
router.delete('/:id', deleteUser);

export default router;
