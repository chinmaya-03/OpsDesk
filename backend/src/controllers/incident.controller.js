import {
  createIncident,
  findIncidents,
  findIncidentById,
  updateIncidentDetails,
  assignIncident,
  changeIncidentStatus,
  addComment,
} from '../services/incident.service.js';
import { getIncidentStats } from '../services/incidentStats.service.js';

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

export const assignEngineer = async (req, res) => {
  const { engineerId } = req.body ?? {};

  const incident = await assignIncident(req.params.id, engineerId, req.user);

  res.status(200).json({
    success: true,
    data: { incident },
  });
};

export const updateStatus = async (req, res) => {
  const { status } = req.body ?? {};

  const incident = await changeIncidentStatus(req.params.id, status, req.user);

  res.status(200).json({
    success: true,
    data: { incident },
  });
};

export const postComment = async (req, res) => {
  const { message } = req.body ?? {};

  const incident = await addComment(req.params.id, message, req.user);

  res.status(201).json({
    success: true,
    data: { incident },
  });
};

export const getIncidentStatistics = async (req, res) => {
  const stats = await getIncidentStats(req.user, req.query.timezone);

  res.status(200).json({
    success: true,
    data: { stats },
  });
};
