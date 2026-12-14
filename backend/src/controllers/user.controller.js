import {
  listUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
} from '../services/user.service.js';

export const getUsers = async (req, res) => {
  const users = await listUsers({ role: req.query.role });

  res.status(200).json({
    success: true,
    data: { users },
  });
};

export const getUser = async (req, res) => {
  const user = await getUserById(req.params.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
};

export const changeUserRole = async (req, res) => {
  const { role } = req.body ?? {};

  const user = await updateUserRole(req.params.id, role, req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
};

export const changeUserStatus = async (req, res) => {
  const { isActive } = req.body ?? {};

  const user = await updateUserStatus(req.params.id, isActive, req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
};
