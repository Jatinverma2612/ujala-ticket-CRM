import mongoose from 'mongoose';
import {
  Category,
  Counter,
  PurchasePlace,
  Reason,
  ServiceStation,
  Solution,
  Technician,
} from '../models/index.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeOptionalString(value, maxLen = 150) {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : undefined;
}

function createBadRequestError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

async function generateNextTechnicianCode() {
  const existing = await Technician.find({}, { techCode: 1 }).lean();
  let maxNumeric = 0;
  for (const row of existing) {
    const match = /^TECH-(\d+)$/i.exec(row.techCode || '');
    if (match) {
      maxNumeric = Math.max(maxNumeric, Number(match[1]));
    }
  }

  let seq = await Counter.getNextSequence('technician_code_seq', maxNumeric);
  while (seq <= maxNumeric) {
    seq = await Counter.getNextSequence('technician_code_seq', maxNumeric);
  }
  return `TECH-${String(seq).padStart(3, '0')}`;
}

const MASTER_REGISTRY = new Map([
  [
    'categories',
    {
      label: 'Category',
      model: Category,
      codeField: 'code',
      requiredCode: true,
      uniqueCode: false,
      searchFields: [],
      extractExtras(body) {
        const extras = {};
        if (body.warrantyMonths !== undefined && body.warrantyMonths !== '') {
          const months = Number(body.warrantyMonths);
          if (!Number.isFinite(months) || months < 0 || months > 120) {
            throw createBadRequestError(
              'Warranty months must be a number between 0 and 120.'
            );
          }
          extras.warrantyMonths = Math.round(months);
        }
        return extras;
      },
    },
  ],
  [
    'reasons',
    {
      label: 'Reason',
      model: Reason,
      codeField: 'code',
      requiredCode: true,
      uniqueCode: false,
      searchFields: ['category'],
      extractExtras(body) {
        const extras = {};
        const category = sanitizeOptionalString(body.category, 80);
        if (category !== undefined) extras.category = category || 'General';
        return extras;
      },
    },
  ],
  [
    'solutions',
    {
      label: 'Solution',
      model: Solution,
      codeField: 'code',
      requiredCode: true,
      uniqueCode: false,
      searchFields: [],
      extractExtras(body) {
        const extras = {};
        if (Array.isArray(body.linkedReasonIds)) {
          extras.linkedReasonIds = body.linkedReasonIds
            .filter((v) => typeof v === 'string' && v.trim())
            .map((v) => v.trim().slice(0, 50));
        }
        return extras;
      },
    },
  ],
  [
    'technicians',
    {
      label: 'Technician',
      model: Technician,
      codeField: 'techCode',
      requiredCode: false,
      uniqueCode: true,
      searchFields: ['designation', 'stationCode', 'area'],
      extractExtras(body) {
        const extras = {};
        const designation = sanitizeOptionalString(body.designation, 100);
        const phone = sanitizeOptionalString(body.phone, 20);
        const stationCode = sanitizeOptionalString(body.stationCode, 20);
        const area = sanitizeOptionalString(body.area, 150);
        if (designation !== undefined) {
          extras.designation = designation || 'Field Technician';
        }
        if (phone !== undefined) extras.phone = phone;
        if (stationCode !== undefined) {
          extras.stationCode = stationCode || '001';
        }
        if (area !== undefined) extras.area = area;
        return extras;
      },
    },
  ],
  [
    'purchase-places',
    {
      label: 'Purchase Place',
      model: PurchasePlace,
      codeField: 'code',
      requiredCode: true,
      uniqueCode: false,
      searchFields: [],
      extractExtras: () => ({}),
    },
  ],
  [
    'service-stations',
    {
      label: 'Service Station',
      model: ServiceStation,
      codeField: 'code',
      requiredCode: true,
      uniqueCode: true,
      searchFields: ['address'],
      extractExtras(body) {
        const extras = {};
        const address = sanitizeOptionalString(body.address, 250);
        if (address !== undefined) extras.address = address;
        return extras;
      },
    },
  ],
]);

function resolveConfig(resource) {
  return typeof resource === 'string'
    ? MASTER_REGISTRY.get(resource) || null
    : null;
}

export async function listMasterRecords(req, res, next) {
  try {
    const config = resolveConfig(req.params.resource);
    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'Requested master resource not found.',
      });
    }

    const filter = {};
    if (req.query.active === 'true') filter.active = true;
    if (req.query.active === 'false') filter.active = false;

    const rawSearch =
      typeof req.query.search === 'string'
        ? req.query.search.trim().slice(0, 80)
        : '';
    if (rawSearch) {
      const pattern = new RegExp(escapeRegex(rawSearch), 'i');
      const fields = ['name', config.codeField, ...config.searchFields];
      filter.$or = fields.map((field) => ({ [field]: pattern }));
    }

    const docs = await config.model.find(filter).sort({ createdAt: -1 });
    return res.json({
      success: true,
      data: docs.map((doc) => doc.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createMasterRecord(req, res, next) {
  try {
    const config = resolveConfig(req.params.resource);
    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'Requested master resource not found.',
      });
    }

    const body = req.body || {};
    const name = sanitizeOptionalString(body.name, 150);
    if (!name) {
      return res.status(400).json({
        success: false,
        message: `${config.label} name is required.`,
      });
    }

    let codeValue = sanitizeOptionalString(body[config.codeField], 40);
    if (config.requiredCode && !codeValue) {
      return res.status(400).json({
        success: false,
        message: `${config.label} code is required.`,
      });
    }

    if (!codeValue && req.params.resource === 'technicians') {
      codeValue = await generateNextTechnicianCode();
    }

    if (codeValue && config.uniqueCode) {
      const duplicate = await config.model.findOne({
        [config.codeField]: codeValue,
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `${config.label} code "${codeValue}" already exists.`,
        });
      }
    }

    const payload = {
      name,
      [config.codeField]: codeValue,
      active: typeof body.active === 'boolean' ? body.active : true,
      ...config.extractExtras(body),
    };

    const created = await config.model.create(payload);
    return res.status(201).json({
      success: true,
      data: created.toJSON(),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A master record with that code already exists.',
      });
    }
    return next(error);
  }
}

export async function updateMasterRecord(req, res, next) {
  try {
    const config = resolveConfig(req.params.resource);
    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'Requested master resource not found.',
      });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid record ID.',
      });
    }

    const target = await config.model.findById(id);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: `${config.label} record not found.`,
      });
    }

    const body = req.body || {};

    if (body.name !== undefined) {
      const name = sanitizeOptionalString(body.name, 150);
      if (!name) {
        return res.status(400).json({
          success: false,
          message: `${config.label} name cannot be empty.`,
        });
      }
      target.name = name;
    }

    if (body[config.codeField] !== undefined) {
      const nextCode = sanitizeOptionalString(body[config.codeField], 40);
      if (config.requiredCode && !nextCode) {
        return res.status(400).json({
          success: false,
          message: `${config.label} code cannot be empty.`,
        });
      }
      if (nextCode && nextCode !== target[config.codeField]) {
        if (config.uniqueCode) {
          const duplicate = await config.model.findOne({
            [config.codeField]: nextCode,
            _id: { $ne: target._id },
          });
          if (duplicate) {
            return res.status(409).json({
              success: false,
              message: `${config.label} code "${nextCode}" already exists.`,
            });
          }
        }
        target[config.codeField] = nextCode;
      }
    }

    if (typeof body.active === 'boolean') {
      target.active = body.active;
    }

    const extras = config.extractExtras(body);
    Object.assign(target, extras);

    await target.save();
    return res.json({
      success: true,
      data: target.toJSON(),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A master record with that code already exists.',
      });
    }
    return next(error);
  }
}

export async function deleteMasterRecord(req, res, next) {
  try {
    const config = resolveConfig(req.params.resource);
    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'Requested master resource not found.',
      });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid record ID.',
      });
    }

    const deleted = await config.model.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: `${config.label} record not found.`,
      });
    }

    return res.json({
      success: true,
      message: `${config.label} record removed.`,
    });
  } catch (error) {
    return next(error);
  }
}
