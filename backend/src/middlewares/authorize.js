import AppError from '../utils/AppError.js';

// Must run after `authenticate`, which sets req.user.
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user?.role)) {
      throw new AppError('You do not have permission to perform this action', 403);
    }

    next();
  };
};
