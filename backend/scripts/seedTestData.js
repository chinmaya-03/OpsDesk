// Resets a TEST database to a known starting point for the end-to-end (Playwright) tests.
// It DELETES everything in the database first, so it has two safety checks:
//   1. NODE_ENV must be "test".
//   2. MONGO_URI must point to this computer (localhost / 127.0.0.1), never to Atlas.
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import env from '../src/config/env.js';
import User from '../src/models/user.model.js';

const TEST_PASSWORD = 'password123';

const TEST_USERS = [
  { name: 'Olivia Admin', email: 'admin@opsdesk.test', role: 'admin' },
  { name: 'Asha Engineer', email: 'asha@opsdesk.test', role: 'engineer' },
  { name: 'Ravi User', email: 'ravi@opsdesk.test', role: 'user' },
];

const isLocalDatabase = (uri) => {
  const host = new URL(uri).hostname;
  return host === 'localhost' || host === '127.0.0.1';
};

const assertSafeToWipe = () => {
  if (env.nodeEnv !== 'test') {
    throw new Error('Refusing to seed: NODE_ENV must be "test".');
  }
  if (!isLocalDatabase(env.mongoUri)) {
    throw new Error('Refusing to seed: MONGO_URI must point to localhost, never to a shared database.');
  }
};

const seedTestData = async () => {
  assertSafeToWipe();
  await connectDatabase();

  await mongoose.connection.dropDatabase();

  for (const user of TEST_USERS) {
    await User.create({ ...user, password: TEST_PASSWORD });
  }

  console.log(`Seeded ${TEST_USERS.length} test users into ${mongoose.connection.name}`);
};

seedTestData()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
