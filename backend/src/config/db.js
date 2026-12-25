import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;

function registerConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  // Guard against Node crashing on unhandled EventEmitter 'error' during Wi-Fi/sleep drops
  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err?.message || err);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected; waiting for automatic reconnect...');
  });
  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected successfully.');
  });
}

/**
 * Connects to MongoDB when MONGO_URI is configured.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not configured in environment.');
  }

  registerConnectionListeners();
  mongoose.set('strictQuery', true);
  // Strip $-prefixed operators inside query filters to guard against NoSQL injection
  mongoose.set('sanitizeFilter', true);

  // TODO(security): Configure TLS/mTLS (tls: true) and a dedicated least-privilege DB user before production deployment.
  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log('MongoDB connected successfully.');
}

export function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'disconnected';
}

/**
 * Fails fast with 503 when MongoDB is not connected instead of waiting on buffering.
 */
export function requireDatabase(_req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please try again later.',
    });
  }
  return next();
}
