import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Integration tests need a real MongoDB, but NEVER the real (Atlas) one. Two options:
//
// 1. TEST_MONGO_URI is set (for example a local Docker container):
//      docker run -d --name opsdesk-test-mongo -p 127.0.0.1:27018:27017 mongo:8
//      $env:TEST_MONGO_URI = 'mongodb://127.0.0.1:27018'
//    Use this when your computer blocks the downloaded MongoDB program (Windows Smart App Control).
//
// 2. Otherwise mongodb-memory-server downloads MongoDB and runs it in memory, only during the tests.
//
// Either way, each test file gets its own new database, so files can run at the same time.
let mongoServer = null;

const getServerUri = async () => {
  if (process.env.TEST_MONGO_URI) {
    return process.env.TEST_MONGO_URI;
  }

  mongoServer = await MongoMemoryServer.create();
  return mongoServer.getUri();
};

export const startTestDatabase = async () => {
  const serverUri = await getServerUri();
  const databaseName = `opsdesk-test-${randomUUID()}`;

  await mongoose.connect(serverUri, { dbName: databaseName });
};

// Empties every collection, so each test starts from a clean database.
export const clearTestDatabase = async () => {
  const collections = Object.values(mongoose.connection.collections);

  for (const collection of collections) {
    await collection.deleteMany({});
  }
};

export const stopTestDatabase = async () => {
  // Delete this file's database so nothing is left behind on a shared server.
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }
};
