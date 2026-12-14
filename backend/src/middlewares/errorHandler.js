import env from '../config/env.js';

const normalizeError = (err) => {
  if (err.name === 'ValidationError') {
    return {
      statusCode: 400,
      message: 'Validation failed',
      details: Object.values(err.errors).map((error) => error.message),
    };
  }

  if (err.name === 'CastError') {
    return { statusCode: 400, message: `Invalid value for ${err.path}` };
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return { statusCode: 409, message: `This ${field} is already in use` };
  }

  return {
    statusCode: err.statusCode || err.status || 500,
    message: err.message,
  };
};

// Express identifies error middleware by its 4 parameters, so `next` must stay even though it is unused.
export const errorHandler = (err, req, res, next) => {
  const { statusCode, message, details } = normalizeError(err);
  const isServerError = statusCode >= 500;
  const isProduction = env.nodeEnv === 'production';

  if (isServerError) {
    console.error(err);
  }

  const responseBody = {
    success: false,
    message: isServerError && isProduction ? 'Internal server error' : message,
  };

  if (details) {
    responseBody.details = details;
  }

  if (!isProduction) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
};