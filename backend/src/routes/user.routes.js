import { Router } from 'express';
import {
  getUsers,
  getUser,
  changeUserRole,
  changeUserStatus,
} from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/', getUsers);
router.get('/:id', getUser);
router.patch('/:id/role', changeUserRole);
router.patch('/:id/status', changeUserStatus);

export default router;
