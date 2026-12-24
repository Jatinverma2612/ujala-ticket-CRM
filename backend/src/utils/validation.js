import mongoose from 'mongoose';

export function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sanitizeString(value, maxLen = 150) {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : undefined;
}

export function sanitizeStringArray(value, maxItems = 50, maxLen = 150) {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((item) => typeof item === 'string' && item.trim())
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLen));
}

export function normalizePhone(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return '';
  return String(raw).replace(/\D/g, '').trim();
}

export function parsePagination(query, { defaultLimit = 25, maxLimit = 500 } = {}) {
  const rawPage = Number.parseInt(query?.page, 10);
  const rawLimit = Number.parseInt(query?.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function assertValidObjectId(id, label = 'record') {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, `Invalid ${label} ID.`);
  }
}

export function parseIsoDateString(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}
