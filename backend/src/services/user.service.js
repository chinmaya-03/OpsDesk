import User from '../models/user.model.js';

export const listUsers = () => {
  return User.find().sort({ createdAt: -1 });
};
