import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB when MONGO_URI is configured.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not configured in environment.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  console.log('MongoDB connected successfully.');
}
