import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

let ephemeralSecret = null;

/**
 * Resolves JWT signing secret without hardcoded literal fallbacks.
 * Production requires JWT_SECRET via environment; development falls back
 * to a local file or an ephemeral CSPRNG secret with a warning.
 */
export function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }

  const secretFile = path.resolve(process.cwd(), '.jwt_secret');
  if (fs.existsSync(secretFile)) {
    return fs.readFileSync(secretFile, 'utf-8').trim();
  }

  if (!ephemeralSecret) {
    console.warn(
      'JWT_SECRET not set; generating ephemeral development secret (instance-isolated).'
    );
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralSecret;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || '',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173',
  defaultWarrantyMonths: Number(process.env.DEFAULT_WARRANTY_MONTHS || 12),
};
