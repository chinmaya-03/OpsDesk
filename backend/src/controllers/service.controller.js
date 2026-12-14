import {
  createService,
  listServices,
  getServiceById,
  updateService,
  deleteService,
  runHealthCheck,
} from '../services/service.service.js';

export const addService = async (req, res) => {
  const { name, url, description, isMonitored } = req.body ?? {};

  const service = await createService(req.user, { name, url, description, isMonitored });

  res.status(201).json({
    success: true,
    data: { service },
  });
};

export const getServices = async (req, res) => {
  const services = await listServices({ status: req.query.status });

  res.status(200).json({
    success: true,
    data: { services },
  });
};

export const getService = async (req, res) => {
  const service = await getServiceById(req.params.id);

  res.status(200).json({
    success: true,
    data: { service },
  });
};

export const editService = async (req, res) => {
  const { name, url, description, isMonitored } = req.body ?? {};

  const service = await updateService(req.params.id, { name, url, description, isMonitored });

  res.status(200).json({
    success: true,
    data: { service },
  });
};

export const removeService = async (req, res) => {
  await deleteService(req.params.id);

  // 204 No Content: the delete worked and there is nothing to send back.
  res.status(204).end();
};

export const checkService = async (req, res) => {
  const service = await runHealthCheck(req.params.id);

  res.status(200).json({
    success: true,
    data: { service },
  });
};
