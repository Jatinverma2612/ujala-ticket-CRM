import mongoose from 'mongoose';
import { baseSchemaOptions } from './schemaOptions.js';

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\d{10}$/, 'Phone must be a 10-digit mobile number.'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      maxlength: 150,
    },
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
  },
  baseSchemaOptions
);

customerSchema.index({ name: 1 });

export const Customer = mongoose.model('Customer', customerSchema);
