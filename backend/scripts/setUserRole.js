import { parseArgs } from 'node:util';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import User, { USER_ROLES } from '../src/models/user.model.js';

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    role: { type: 'string' },
  },
});

const setUserRole = async ({ email, role }) => {
  if (!email || !USER_ROLES.includes(role)) {
    throw new Error(`Usage: npm run set-role -- --email <email> --role <${USER_ROLES.join('|')}>`);
  }

  await connectDatabase();

  const user = await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { role },
    { returnDocument: 'after', runValidators: true }
  );

  if (!user) {
    throw new Error(`No user found with email ${email}`);
  }

  console.log(`${user.email} is now ${user.role}`);
};

setUserRole(values)
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
