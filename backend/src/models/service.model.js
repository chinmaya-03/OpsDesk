import mongoose from 'mongoose';

// 'unknown' means the service has not been checked yet.
export const SERVICE_STATUSES = ['unknown', 'up', 'down'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      match: [/^https?:\/\/\S+$/, 'URL must start with http:// or https://'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    // When false, the service stays in the list but is skipped by health checks.
    isMonitored: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: {
        values: SERVICE_STATUSES,
        message: 'Status must be one of: unknown, up, down',
      },
      default: 'unknown',
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    lastResponseTimeMs: {
      type: Number,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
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

const Service = mongoose.model('Service', serviceSchema);

export default Service;
