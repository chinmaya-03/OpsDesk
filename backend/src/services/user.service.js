import User, { USER_ROLES } from '../models/user.model.js';
import AppError from '../utils/AppError.js';
import { disconnectUser } from '../realtime/socket.js';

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
  await user.save();

  // Their live connection still sits in the old role's room, so make them reconnect.
  disconnectUser(userId);
  return user;
};

export const updateUserStatus = async (userId, isActive, currentUserId) => {
  if (typeof isActive !== 'boolean') {
    throw new AppError('isActive must be true or false', 400);
  }
  assertNotSelf(userId, currentUserId, 'You cannot change your own account status');

  const user = await getUserById(userId);
  user.isActive = isActive;
  await user.save();

  // A deactivated user must stop receiving live updates immediately.
  if (!isActive) {
    disconnectUser(userId);
  }
  return user;
};
