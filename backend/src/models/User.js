import mongoose from 'mongoose';
import { baseSchemaOptions } from './schemaOptions.js';

export const USER_ROLES = [
  'super_admin',
  'station_lead',
  'telecaller',
  'technician',
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'telecaller',
    },
    stationCode: {
      type: String,
      trim: true,
      default: '',
      maxlength: 20,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    // Incremented on logout, password change, or deactivation to revoke active JWTs
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    ...baseSchemaOptions,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
