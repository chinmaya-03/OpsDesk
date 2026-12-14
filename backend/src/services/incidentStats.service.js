import Incident, { INCIDENT_PRIORITIES, INCIDENT_STATUSES } from '../models/incident.model.js';
import AppError from '../utils/AppError.js';
import { buildVisibilityFilter } from './incident.service.js';

const DAYS_TO_SHOW = 14;
const ACTIVE_STATUSES = ['open', 'in_progress'];

// Throws 400 for a time zone name the system doesn't know (e.g. "Mars/Base").
const assertValidTimeZone = (timeZone) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    throw new AppError('timezone must be a valid IANA time zone, e.g. Asia/Kolkata', 400);
  }
};

// Turns [{ _id: 'open', count: 3 }] into { open: 3, in_progress: 0, ... } so every key is present.
const toCountsObject = (groups, allKeys) => {
  const counts = {};
  for (const key of allKeys) {
    counts[key] = 0;
  }
  for (const group of groups) {
    counts[group._id] = group.count;
  }
  return counts;
};

// The last N calendar days as 'YYYY-MM-DD' strings in the given time zone, oldest first.
const getLastDays = (timeZone, numberOfDays) => {
  // The 'en-CA' locale happens to format dates as YYYY-MM-DD.
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  const days = [];
  for (let daysAgo = numberOfDays - 1; daysAgo >= 0; daysAgo--) {
    days.push(formatter.format(new Date(Date.now() - daysAgo * ONE_DAY_MS)));
  }
  return days;
};

// Numbers for the dashboard. Only incidents the current user is allowed to see are counted.
// timeZone decides where "a day" starts, so the chart matches the user's own calendar.
export const getIncidentStats = async (currentUser, timeZone = 'UTC') => {
  assertValidTimeZone(timeZone);

  const visibleFilter = buildVisibilityFilter(currentUser);

  // 1. How many incidents are in each status.
  const statusGroups = await Incident.aggregate([
    { $match: visibleFilter },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // 2. How many unfinished (open or in progress) incidents have each priority.
  const priorityGroups = await Incident.aggregate([
    { $match: { ...visibleFilter, status: { $in: ACTIVE_STATUSES } } },
    { $group: { _id: '$priority', count: { $sum: 1 } } },
  ]);

  // 3. How many incidents were created on each of the last 14 days.
  const days = getLastDays(timeZone, DAYS_TO_SHOW);
  // One extra day of margin; the grouping below keeps only the days we show.
  const since = new Date(Date.now() - (DAYS_TO_SHOW + 1) * 24 * 60 * 60 * 1000);
  const dayGroups = await Incident.aggregate([
    { $match: { ...visibleFilter, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: timeZone } },
        count: { $sum: 1 },
      },
    },
  ]);
  const countsByDay = toCountsObject(dayGroups, days);

  return {
    byStatus: toCountsObject(statusGroups, INCIDENT_STATUSES),
    activeByPriority: toCountsObject(priorityGroups, INCIDENT_PRIORITIES),
    createdPerDay: days.map((date) => ({ date, count: countsByDay[date] })),
  };
};
