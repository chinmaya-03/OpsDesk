import User, { USER_ROLES } from '../models/user.model.js';
import AppError from '../utils/AppError.js';

const assertValidRole = (role) => {
  if (!USER_ROLES.includes(role)) {
    throw new AppError(`Role must be one of: ${USER_ROLES.join(', ')}`, 400);
  }
};

// Prevents an admin from locking themselves out by demoting or deactivating their own account.
const assertNotSelf = (userId, currentUserId, message) => {
  if (userId === currentUserId) {
    throw new AppError(message, 400);
  }
};

export const listUsers = async ({ role } = {}) => {
  const filter = {};

  if (role !== undefined) {
    assertValidRole(role);
    filter.role = role;
  }

  return User.find(filter).sort({ createdAt: -1 });
};

export const getUserById = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return user;
};

export const updateUserRole = async (userId, role, currentUserId) => {
  assertValidRole(role);
  assertNotSelf(userId, currentUserId, 'You cannot change your own role');

  const user = await getUserById(userId);
  user.role = role;
  return user.save();
};

export const updateUserStatus = async (userId, isActive, currentUserId) => {
  if (typeof isActive !== 'boolean') {
    throw new AppError('isActive must be true or false', 400);
  }
  assertNotSelf(userId, currentUserId, 'You cannot change your own account status');

  const user = await getUserById(userId);
  user.isActive = isActive;
  return user.save();
};
