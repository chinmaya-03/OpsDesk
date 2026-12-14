import User from '../../../src/models/user.model.js';
import { generateAccessToken } from '../../../src/utils/token.js';

export const TEST_PASSWORD = 'password123';

// Creates a user straight in the database (faster than calling /register for every test).
export const createUser = async (role, name) => {
  const userName = name ?? `Test ${role}`;
  const email = `${userName.toLowerCase().replaceAll(' ', '.')}@opsdesk.test`;

  return User.create({ name: userName, email, password: TEST_PASSWORD, role });
};

// The header a signed-in browser would send. Usage: request(app).get(url).set(authHeader(user))
export const authHeader = (user) => {
  const token = generateAccessToken(user);
  return { Authorization: `Bearer ${token}` };
};
