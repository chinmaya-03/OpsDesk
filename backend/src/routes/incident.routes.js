import { Router } from 'express';
import {
  reportIncident,
  getIncidents,
  getIncident,
  editIncident,
  assignEngineer,
  updateStatus,
  postComment,
} from '../controllers/incident.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

router.use(authenticate);

router.post('/', reportIncident);
router.get('/', getIncidents);
router.get('/:id', getIncident);
router.patch('/:id', editIncident);

router.patch('/:id/assign', authorize('admin'), assignEngineer);
router.patch('/:id/status', updateStatus);
router.post('/:id/comments', postComment);

export default router;
