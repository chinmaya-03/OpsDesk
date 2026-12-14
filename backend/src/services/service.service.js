import Service, { SERVICE_STATUSES } from '../models/service.model.js';
import AppError from '../utils/AppError.js';
import { monitorService } from './monitoring.service.js';

const EDITABLE_FIELDS = ['name', 'url', 'description', 'isMonitored'];

export const createService = async (currentUser, { name, url, description, isMonitored }) => {
  return Service.create({
    name,
    url,
    description,
    isMonitored,
    createdBy: currentUser._id,
  });
};

export const listServices = async ({ status } = {}) => {
  const filter = {};

  if (status !== undefined) {
    if (!SERVICE_STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${SERVICE_STATUSES.join(', ')}`, 400);
    }
    filter.status = status;
  }

  return Service.find(filter).sort({ name: 1 });
};

export const getServiceById = async (serviceId) => {
  const service = await Service.findById(serviceId);

  if (!service) {
    throw new AppError('Service not found', 404);
  }

  return service;
};

export const updateService = async (serviceId, updates) => {
  const fieldsToUpdate = EDITABLE_FIELDS.filter((field) => updates[field] !== undefined);
  if (fieldsToUpdate.length === 0) {
    throw new AppError(`Provide at least one of: ${EDITABLE_FIELDS.join(', ')}`, 400);
  }

  const service = await getServiceById(serviceId);
  const isUrlChanging = updates.url !== undefined && updates.url !== service.url;

  for (const field of fieldsToUpdate) {
    service[field] = updates[field];
  }

  // The old health result belonged to the old URL, so it no longer tells us anything.
  if (isUrlChanging) {
    service.status = 'unknown';
    service.lastCheckedAt = null;
    service.lastResponseTimeMs = null;
    service.lastError = null;
  }

  return service.save();
};

export const deleteService = async (serviceId) => {
  const service = await getServiceById(serviceId);
  await service.deleteOne();
};

// A manual check follows the same rules as the automatic one, so it can also open incidents.
export const runHealthCheck = async (serviceId) => {
  const service = await getServiceById(serviceId);
  return monitorService(service);
};
