import { registerUser, loginUser } from '../services/auth.service.js';

export const register = async (req, res) => {
  const { name, email, password } = req.body ?? {};

  const user = await registerUser({ name, email, password });

  res.status(201).json({
    success: true,
    data: { user },
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  const { user, token } = await loginUser({ email, password });

  res.status(200).json({
    success: true,
    data: { user, token },
  });
};

export const getCurrentUser = (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};
