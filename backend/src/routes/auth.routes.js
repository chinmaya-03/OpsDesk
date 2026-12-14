import { Router } from 'express';
import { register, login, getCurrentUser } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { loginLimiter, registerLimiter } from '../middlewares/rateLimiters.js';

const router = Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.get('/me', authenticate, getCurrentUser);

export default router;
