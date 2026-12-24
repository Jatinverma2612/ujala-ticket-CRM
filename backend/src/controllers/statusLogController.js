import { StatusLog } from '../models/index.js';
import {
  escapeRegex,
  parsePagination,
  sanitizeString,
} from '../utils/validation.js';

export async function listStatusLogs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, {
      defaultLimit: 100,
      maxLimit: 1000,
    });

    const filter = {};
    const ticketNumber = sanitizeString(req.query.ticketNumber, 40);
    if (ticketNumber) {
      filter.ticketNumber = ticketNumber;
    }

    const search = sanitizeString(req.query.search, 80);
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ serialNumber: pattern }, { ticketNumber: pattern }];
    }

    const sortDir = req.query.sort === 'asc' ? 1 : -1;

    const [logs, total] = await Promise.all([
      StatusLog.find(filter)
        .sort({ date: sortDir, _id: sortDir })
        .skip(skip)
        .limit(limit),
      StatusLog.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: logs.map((l) => l.toJSON()),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return next(error);
  }
}
