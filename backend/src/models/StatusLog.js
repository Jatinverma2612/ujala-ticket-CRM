import mongoose from 'mongoose';
import { baseSchemaOptions } from './schemaOptions.js';
import { COMPLAINT_STATUSES } from './Complaint.js';

export const STATUS_LOG_VALUES = [...COMPLAINT_STATUSES, 'UPDATED'];

const statusLogSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
      maxlength: 40,
    },
    serialNumber: {
      type: String,
      trim: true,
      default: 'N/A',
      index: true,
      maxlength: 80,
    },
    status: {
      type: String,
      enum: STATUS_LOG_VALUES,
      required: true,
    },
    changedBy: {
      type: String,
      required: true,
      trim: true,
      default: 'Admin',
      maxlength: 100,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    ipAddress: {
      type: String,
      trim: true,
      default: '127.0.0.1',
      maxlength: 64,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
  },
  baseSchemaOptions
);

statusLogSchema.index({ ticketNumber: 1, date: 1 });

export const StatusLog = mongoose.model('StatusLog', statusLogSchema);
