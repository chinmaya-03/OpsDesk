import User from '../models/user.model.js';
import AppError from '../utils/AppError.js';
import { generateAccessToken } from '../utils/token.js';

// The same message for "unknown email" and "wrong password", so attackers cannot discover which emails exist.
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export const registerUser = async ({ name, email, password }) => {
  const user = await User.create({ name, email, password });
  return user;
};

export const loginUser = async ({ email, password }) => {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  const isPasswordCorrect = await user.comparePassword(password);
  if (!isPasswordCorrect) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const token = generateAccessToken(user);
  return { user, token };
};
