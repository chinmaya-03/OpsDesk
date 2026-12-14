import Incident, {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  INCIDENT_CATEGORIES,
  INCIDENT_SOURCES,
} from '../models/incident.model.js';
import User from '../models/user.model.js';
import AppError from '../utils/AppError.js';
import { notifyIncidentCreated, notifyIncidentUpdated } from '../realtime/notifications.js';
import {
  buildVisibilityFilter,
  canChangeStatus,
  canEditIncident,
  isTransitionAllowed,
} from './incidentRules.js';

const USER_SUMMARY_FIELDS = 'name email role';
const SERVICE_SUMMARY_FIELDS = 'name url status';
const EDITABLE_FIELDS = ['title', 'description', 'priority', 'category'];
const FILTERABLE_FIELDS = {
  status: INCIDENT_STATUSES,
  priority: INCIDENT_PRIORITIES,
  category: INCIDENT_CATEGORIES,
  source: INCIDENT_SOURCES,
};
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

// ---------- Helpers ----------
// (The permission and lifecycle rules live in incidentRules.js.)

const applyQueryFilters = (filter, query) => {
  for (const [field, allowedValues] of Object.entries(FILTERABLE_FIELDS)) {
    const value = query[field];

    if (value === undefined) {
      continue;
    }

    if (!allowedValues.includes(value)) {
      throw new AppError(`${field} must be one of: ${allowedValues.join(', ')}`, 400);
    }

    filter[field] = value;
  }
};

const parsePositiveInteger = (value, defaultValue, fieldName) => {
  if (value === undefined) {
    return defaultValue;
  }

  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new AppError(`${fieldName} must be a positive whole number`, 400);
  }

  return number;
};

// Returns 404 (not 403) for incidents the user cannot see, so their existence is not revealed.
const findVisibleIncident = async (incidentId, currentUser) => {
  const filter = buildVisibilityFilter(currentUser);
  filter._id = incidentId;

  const incident = await Incident.findOne(filter);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  return incident;
};

const populateIncident = (incident) => {
  return incident.populate([
    { path: 'reportedBy assignedTo comments.author', select: USER_SUMMARY_FIELDS },
    { path: 'service', select: SERVICE_SUMMARY_FIELDS },
  ]);
};

// ---------- Incident details (Task 9) ----------

export const createIncident = async (currentUser, { title, description, priority, category }) => {
  const incident = await Incident.create({
    title,
    description,
    priority,
    category,
    reportedBy: currentUser._id,
  });

  notifyIncidentCreated(incident, currentUser);
  return populateIncident(incident);
};

export const findIncidents = async (currentUser, query) => {
  const filter = buildVisibilityFilter(currentUser);
  applyQueryFilters(filter, query);

  const page = parsePositiveInteger(query.page, 1, 'page');
  const requestedLimit = parsePositiveInteger(query.limit, DEFAULT_PAGE_SIZE, 'limit');
  const limit = Math.min(requestedLimit, MAX_PAGE_SIZE);

  // Comments are left out of the list to keep it small; they are shown on the detail endpoint.
  const incidents = await Incident.find(filter)
    .select('-comments')
    .populate('reportedBy assignedTo', USER_SUMMARY_FIELDS)
    .populate('service', SERVICE_SUMMARY_FIELDS)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const total = await Incident.countDocuments(filter);

  return {
    incidents,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const findIncidentById = async (incidentId, currentUser) => {
  const incident = await findVisibleIncident(incidentId, currentUser);
  return populateIncident(incident);
};

export const updateIncidentDetails = async (incidentId, currentUser, updates) => {
  const incident = await findVisibleIncident(incidentId, currentUser);

  if (!canEditIncident(incident, currentUser)) {
    throw new AppError('Only admins, or the reporter while the incident is open, can edit it', 403);
  }

  const fieldsToUpdate = EDITABLE_FIELDS.filter((field) => updates[field] !== undefined);
  if (fieldsToUpdate.length === 0) {
    throw new AppError(`Provide at least one of: ${EDITABLE_FIELDS.join(', ')}`, 400);
  }

  for (const field of fieldsToUpdate) {
    incident[field] = updates[field];
  }

  await incident.save();
  notifyIncidentUpdated(incident, 'edited', currentUser);
  return populateIncident(incident);
};

// ---------- Workflow (Task 10) ----------

export const assignIncident = async (incidentId, engineerId, currentUser) => {
  if (!engineerId) {
    throw new AppError('engineerId is required', 400);
  }

  const incident = await findVisibleIncident(incidentId, currentUser);
  if (incident.status === 'closed') {
    throw new AppError('Closed incidents cannot be reassigned', 409);
  }

  const engineer = await User.findById(engineerId);
  if (!engineer) {
    throw new AppError('Engineer not found', 404);
  }

  const isActiveEngineer = engineer.role === 'engineer' && engineer.isActive;
  if (!isActiveEngineer) {
    throw new AppError('Incidents can only be assigned to active engineers', 400);
  }

  incident.assignedTo = engineer._id;
  await incident.save();
  notifyIncidentUpdated(incident, 'assigned', currentUser);
  return populateIncident(incident);
};

export const changeIncidentStatus = async (incidentId, newStatus, currentUser) => {
  if (!INCIDENT_STATUSES.includes(newStatus)) {
    throw new AppError(`status must be one of: ${INCIDENT_STATUSES.join(', ')}`, 400);
  }

  const incident = await findVisibleIncident(incidentId, currentUser);

  if (!isTransitionAllowed(incident.status, newStatus)) {
    throw new AppError(`Cannot change status from ${incident.status} to ${newStatus}`, 409);
  }

  if (!canChangeStatus(incident, currentUser, newStatus)) {
    throw new AppError('You are not allowed to make this status change', 403);
  }

  if (newStatus === 'in_progress' && incident.assignedTo === null) {
    throw new AppError('Assign an engineer before starting work', 409);
  }

  const now = new Date();

  if (newStatus === 'resolved') {
    incident.resolvedAt = now;
  }

  if (newStatus === 'closed') {
    incident.closedAt = now;
  }

  // Reopened: the previous resolution no longer counts.
  if (newStatus === 'in_progress') {
    incident.resolvedAt = null;
  }

  incident.status = newStatus;
  await incident.save();
  notifyIncidentUpdated(incident, 'status_changed', currentUser);
  return populateIncident(incident);
};

export const addComment = async (incidentId, message, currentUser) => {
  const incident = await findVisibleIncident(incidentId, currentUser);

  if (incident.status === 'closed') {
    throw new AppError('Closed incidents cannot receive comments', 409);
  }

  incident.comments.push({ author: currentUser._id, message });
  await incident.save();
  notifyIncidentUpdated(incident, 'commented', currentUser);
  return populateIncident(incident);
};
