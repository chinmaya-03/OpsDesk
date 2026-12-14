import User from '../models/user.model.js';

export const registerUser = async ({ name, email, password }) => {
  const user = await User.create({ name, email, password });
  return user;
};