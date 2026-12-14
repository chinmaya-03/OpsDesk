import Incident, {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  INCIDENT_CATEGORIES,
} from '../models/incident.model.js';
import AppError from '../utils/AppError.js';

const USER_SUMMARY_FIELDS = 'name email role';
const EDITABLE_FIELDS = ['title', 'description', 'priority', 'category'];
const FILTERABLE_FIELDS = {
  status: INCIDENT_STATUSES,
  priority: INCIDENT_PRIORITIES,
  category: INCIDENT_CATEGORIES,
};
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

// The single rule for "which incidents can this user see?", used by both the list and the detail endpoints.
const buildVisibilityFilter = (currentUser) => {
  if (currentUser.role === 'admin') {
    return {};
  }

  if (currentUser.role === 'engineer') {
    return {
      $or: [
        { assignedTo: currentUser._id },
        { assignedTo: null },
        { reportedBy: currentUser._id },
      ],
    };
  }

  return { reportedBy: currentUser._id };
};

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

export const createIncident = async (currentUser, { title, description, priority, category }) => {
  const incident = await Incident.create({
    title,
    description,
    priority,
    category,
    reportedBy: currentUser._id,
  });

  return incident.populate('reportedBy assignedTo', USER_SUMMARY_FIELDS);
};

export const findIncidents = async (currentUser, query) => {
  const filter = buildVisibilityFilter(currentUser);
  applyQueryFilters(filter, query);

  const page = parsePositiveInteger(query.page, 1, 'page');
  const requestedLimit = parsePositiveInteger(query.limit, DEFAULT_PAGE_SIZE, 'limit');
  const limit = Math.min(requestedLimit, MAX_PAGE_SIZE);

  const incidents = await Incident.find(filter)
    .populate('reportedBy assignedTo', USER_SUMMARY_FIELDS)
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
  return incident.populate('reportedBy assignedTo', USER_SUMMARY_FIELDS);
};

export const updateIncidentDetails = async (incidentId, currentUser, updates) => {
  const incident = await findVisibleIncident(incidentId, currentUser);

  const isAdmin = currentUser.role === 'admin';
  const isReporter = incident.reportedBy.equals(currentUser._id);
  const isOpen = incident.status === 'open';
  const canEdit = isAdmin || (isReporter && isOpen);

  if (!canEdit) {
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
  return incident.populate('reportedBy assignedTo', USER_SUMMARY_FIELDS);
};
