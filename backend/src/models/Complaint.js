import mongoose from 'mongoose';
import { baseSchemaOptions } from './schemaOptions.js';

export const COMPLAINT_STATUSES = [
  'OPEN',
  'PENDING',
  'IN_PROGRESS',
  'CLOSED',
  'RE_OPEN',
];

export const COMPLAINT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const WARRANTY_STATUSES = [
  'AUTO',
  'IN_WARRANTY',
  'OUT_OF_WARRANTY',
  'EXTENDED_WARRANTY',
  'NO_PROOF',
  'UNKNOWN',
];

export const CHARGE_TYPES = ['FOC', 'ON_CHARGE'];

const complaintSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 40,
    },
    complaintDate: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    purchaseDate: { type: String, trim: true, default: '' },
    purchaseFrom: { type: String, trim: true, default: '', maxlength: 150 },
    purchaseProof: { type: String, trim: true, default: '', maxlength: 100 },
    itemName: { type: String, trim: true, default: '', maxlength: 150 },
    itemCode: { type: String, trim: true, default: '', maxlength: 40 },
    serialNumber: { type: String, trim: true, default: '', index: true, maxlength: 80 },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
      index: true,
    },
    customerName: { type: String, required: true, trim: true, maxlength: 150 },
    phone: { type: String, required: true, trim: true, index: true, maxlength: 15 },
    email: { type: String, trim: true, lowercase: true, default: '', maxlength: 150 },
    flatNo: { type: String, trim: true, default: '', maxlength: 100 },
    galiNo: { type: String, trim: true, default: '', maxlength: 100 },
    place: { type: String, trim: true, default: '', maxlength: 200 },
    area: { type: String, trim: true, default: '', maxlength: 150 },
    landmark: { type: String, trim: true, default: '', maxlength: 150 },
    address: { type: String, trim: true, default: '', maxlength: 400 },
    district: { type: String, trim: true, default: '', maxlength: 100 },
    state: { type: String, trim: true, default: '', maxlength: 80 },
    country: { type: String, trim: true, default: 'India', maxlength: 80 },
    pincode: { type: String, trim: true, default: '', maxlength: 12 },
    serviceStationCode: {
      type: String,
      trim: true,
      default: '',
      index: true,
      maxlength: 20,
    },
    serviceStationName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    warrantyStatus: {
      type: String,
      enum: WARRANTY_STATUSES,
      default: 'AUTO',
    },
    warrantyMonths: { type: Number, min: 0, max: 120, default: 12 },
    warrantyExpiryDate: { type: String, trim: true, default: '' },
    warrantyNotes: { type: String, trim: true, default: '', maxlength: 300 },
    reasons: { type: [String], default: [] },
    solutions: { type: [String], default: [] },
    assignedTechnician: {
      type: String,
      trim: true,
      default: '',
      index: true,
      maxlength: 120,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'OPEN',
      index: true,
    },
    chargeType: {
      type: String,
      enum: CHARGE_TYPES,
      default: 'FOC',
    },
    chargeAmount: { type: Number, min: 0, default: 0 },
    solutionDate: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    remarks: { type: String, trim: true, default: '', maxlength: 1000 },
    createdBy: { type: String, trim: true, default: 'Admin', maxlength: 100 },
    resolvedAt: { type: Date, default: null },
  },
  baseSchemaOptions
);

complaintSchema.index({ status: 1, complaintDate: -1 });
complaintSchema.index({ serviceStationCode: 1, complaintDate: -1 });
complaintSchema.index({ phone: 1, createdAt: -1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
