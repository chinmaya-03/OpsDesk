import env from '../config/env.js';

// Express identifies error middleware by its 4 parameters, so `next` must stay even though it is unused.
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;
  const isProduction = env.nodeEnv === 'production';

  if (isServerError) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message: isServerError && isProduction ? 'Internal server error' : err.message,
    ...(!isProduction && { stack: err.stack }),
  });
};