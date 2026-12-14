import { listUsers } from '../services/user.service.js';

export const getUsers = async (req, res) => {
  const users = await listUsers();

  res.status(200).json({
    success: true,
    data: { users },
  });
};
