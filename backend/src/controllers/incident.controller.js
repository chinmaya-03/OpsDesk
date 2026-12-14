import {
  createIncident,
  findIncidents,
  findIncidentById,
  updateIncidentDetails,
} from '../services/incident.service.js';

export const reportIncident = async (req, res) => {
  const { title, description, priority, category } = req.body ?? {};

  const incident = await createIncident(req.user, { title, description, priority, category });

  res.status(201).json({
    success: true,
    data: { incident },
  });
};

export const getIncidents = async (req, res) => {
  const { incidents, pagination } = await findIncidents(req.user, req.query);

  res.status(200).json({
    success: true,
    data: { incidents, pagination },
  });
};

export const getIncident = async (req, res) => {
  const incident = await findIncidentById(req.params.id, req.user);

  res.status(200).json({
    success: true,
    data: { incident },
  });
};

export const editIncident = async (req, res) => {
  const { title, description, priority, category } = req.body ?? {};

  const incident = await updateIncidentDetails(req.params.id, req.user, {
    title,
    description,
    priority,
    category,
  });

  res.status(200).json({
    success: true,
    data: { incident },
  });
};
