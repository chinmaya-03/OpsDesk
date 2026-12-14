import { Router } from 'express';
import {
  reportIncident,
  getIncidents,
  getIncident,
  editIncident,
} from '../controllers/incident.controller.js';
import { authenticate } from '../middlewares/authenticate.js';

const router = Router();

router.use(authenticate);

router.post('/', reportIncident);
router.get('/', getIncidents);
router.get('/:id', getIncident);
router.patch('/:id', editIncident);

export default router;
