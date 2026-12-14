import app from './app.js';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';
import { startServiceMonitor } from './jobs/serviceMonitor.js';

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(env.port, () => {
      console.log(`OpsDesk API running on http://localhost:${env.port} [${env.nodeEnv}]`);
    });

    startServiceMonitor(env.healthCheckIntervalSeconds);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();