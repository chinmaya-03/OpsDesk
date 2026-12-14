import mongoose from 'mongoose';
import { getNextSequence } from './counter.model.js';

export const INCIDENT_PRIORITIES = ['P1', 'P2', 'P3', 'P4'];
export const INCIDENT_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
export const INCIDENT_CATEGORIES = ['network', 'hardware', 'software', 'access', 'other'];
// 'user' = reported by a person, 'monitoring' = opened automatically by a failed health check.
export const INCIDENT_SOURCES = ['user', 'monitoring'];

const commentSchema = new mongoose.Schema(
  {
    // null means an automatic message from OpsDesk monitoring.
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    message: {
      type: String,
      required: [true, 'Comment message is required'],
      trim: true,
      maxlength: [2000, 'Comment cannot exceed 2000 characters'],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentNumber: {
      type: String,
      unique: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: INCIDENT_PRIORITIES,
        message: 'Priority must be one of: P1, P2, P3, P4',
      },
      default: 'P3',
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be one of: open, in_progress, resolved, closed',
      },
      default: 'open',
    },
    category: {
      type: String,
      enum: {
        values: INCIDENT_CATEGORIES,
        message: 'Category must be one of: network, hardware, software, access, other',
      },
      default: 'other',
    },
    source: {
      type: String,
      enum: {
        values: INCIDENT_SOURCES,
        message: 'Source must be one of: user, monitoring',
      },
      default: 'user',
    },
    // Monitoring incidents have no human reporter, so a reporter is only required for user reports.
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      required: [
        function () {
          return this.source === 'user';
        },
        'Reporter is required',
      ],
    },
    // The service whose health check failed (monitoring incidents only).
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    comments: [commentSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

incidentSchema.index({ status: 1, priority: 1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ reportedBy: 1, createdAt: -1 });
incidentSchema.index({ service: 1, status: 1 });

// Runs after validation, so invalid incidents never consume a number.
incidentSchema.pre('save', async function () {
  const needsIncidentNumber = this.isNew && !this.incidentNumber;
  if (!needsIncidentNumber) {
    return;
  }

  const sequence = await getNextSequence('incident');
  this.incidentNumber = `INC-${String(sequence).padStart(4, '0')}`;
});

const Incident = mongoose.model('Incident', incidentSchema);

export default Incident;
