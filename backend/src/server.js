import http from 'node:http';
import app from './app.js';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';
import { initSocket } from './realtime/socket.js';
import { startServiceMonitor } from './jobs/serviceMonitor.js';

const startServer = async () => {
  try {
    await connectDatabase();

    // Express and Socket.IO share one HTTP server, so both run on the same port.
    const httpServer = http.createServer(app);
    initSocket(httpServer);

    httpServer.listen(env.port, () => {
      console.log(`OpsDesk API running on http://localhost:${env.port} [${env.nodeEnv}]`);
    });

    startServiceMonitor(env.healthCheckIntervalSeconds);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

await startServer();
