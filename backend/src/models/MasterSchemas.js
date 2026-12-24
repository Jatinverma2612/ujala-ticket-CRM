import mongoose from 'mongoose';
import { baseSchemaOptions } from './schemaOptions.js';

function createMasterSchema(extraFields = {}, options = {}) {
  const schema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150,
      },
      active: {
        type: Boolean,
        default: true,
        index: true,
      },
      ...extraFields,
    },
    baseSchemaOptions
  );

  schema.index({ name: 1 });
  if (options.codeField) {
    if (options.uniqueCode) {
      schema.index({ [options.codeField]: 1 }, { unique: true, sparse: true });
    } else {
      schema.index({ [options.codeField]: 1 });
    }
  }

  return schema;
}

const categorySchema = createMasterSchema(
  {
    code: { type: String, required: true, trim: true, maxlength: 40 },
    warrantyMonths: { type: Number, min: 0, max: 120, default: 12 },
  },
  { codeField: 'code', uniqueCode: false }
);

const reasonSchema = createMasterSchema(
  {
    code: { type: String, required: true, trim: true, maxlength: 40 },
    category: { type: String, trim: true, default: 'General', maxlength: 80 },
  },
  { codeField: 'code', uniqueCode: false }
);

const solutionSchema = createMasterSchema(
  {
    code: { type: String, required: true, trim: true, maxlength: 40 },
    linkedReasonIds: { type: [String], default: [] },
  },
  { codeField: 'code', uniqueCode: false }
);

const technicianSchema = createMasterSchema(
  {
    techCode: { type: String, required: true, trim: true, maxlength: 40 },
    designation: {
      type: String,
      trim: true,
      default: 'Field Technician',
      maxlength: 100,
    },
    phone: { type: String, trim: true, default: '', maxlength: 20 },
    stationCode: { type: String, trim: true, default: '001', maxlength: 20 },
    area: { type: String, trim: true, default: '', maxlength: 150 },
  },
  { codeField: 'techCode', uniqueCode: true }
);

const purchasePlaceSchema = createMasterSchema(
  {
    code: { type: String, required: true, trim: true, maxlength: 40 },
  },
  { codeField: 'code', uniqueCode: false }
);

const serviceStationSchema = createMasterSchema(
  {
    code: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, trim: true, default: '', maxlength: 250 },
  },
  { codeField: 'code', uniqueCode: true }
);

export const Category = mongoose.model('Category', categorySchema);
export const Reason = mongoose.model('Reason', reasonSchema);
export const Solution = mongoose.model('Solution', solutionSchema);
export const Technician = mongoose.model('Technician', technicianSchema);
export const PurchasePlace = mongoose.model('PurchasePlace', purchasePlaceSchema);
export const ServiceStation = mongoose.model(
  'ServiceStation',
  serviceStationSchema
);
