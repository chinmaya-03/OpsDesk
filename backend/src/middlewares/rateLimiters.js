import { rateLimit } from 'express-rate-limit';
import AppError from '../utils/AppError.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

// Counts only failed logins (status 400+), so a user who types the right password is never slowed down.
export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new AppError('Too many failed login attempts. Try again in 15 minutes.', 429));
  },
});

export const registerLimiter = rateLimit({
  windowMs: ONE_HOUR,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new AppError('Too many accounts created from this network. Try again later.', 429));
  },
});
