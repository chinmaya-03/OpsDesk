import { Router } from 'express';
import {
  addService,
  getServices,
  getService,
  editService,
  removeService,
  checkService,
} from '../controllers/service.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

router.use(authenticate);

// Everyone signed in can see service health.
router.get('/', getServices);
router.get('/:id', getService);

// Only admins manage the list of services.
router.post('/', authorize('admin'), addService);
router.patch('/:id', authorize('admin'), editService);
router.delete('/:id', authorize('admin'), removeService);
router.post('/:id/check', authorize('admin'), checkService);

export default router;
