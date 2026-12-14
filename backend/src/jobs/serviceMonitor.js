import Service from '../models/service.model.js';
import { monitorService } from '../services/monitoring.service.js';

// Stops a new round from starting while the previous one is still running.
let isRoundRunning = false;

const runMonitoringRound = async () => {
  if (isRoundRunning) {
    return;
  }
  isRoundRunning = true;

  try {
    const services = await Service.find({ isMonitored: true });

    for (const service of services) {
      // One broken service must not stop the others from being checked.
      try {
        await monitorService(service);
      } catch (error) {
        console.error(`[monitor] Failed to check ${service.name}:`, error.message);
      }
    }
  } catch (error) {
    console.error('[monitor] Monitoring round failed:', error.message);
  } finally {
    isRoundRunning = false;
  }
};

export const startServiceMonitor = (intervalSeconds) => {
  console.log(`[monitor] Checking services every ${intervalSeconds} seconds`);
  setInterval(runMonitoringRound, intervalSeconds * 1000);
};
