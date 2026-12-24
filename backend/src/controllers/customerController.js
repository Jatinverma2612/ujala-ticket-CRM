import { Complaint, Customer } from '../models/index.js';
import {
  assertValidObjectId,
  createHttpError,
  escapeRegex,
  normalizePhone,
  parsePagination,
  sanitizeString,
} from '../utils/validation.js';
import { buildStreetAddress } from '../services/complaintService.js';

export async function listCustomers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, {
      defaultLimit: 25,
      maxLimit: 200,
    });

    const filter = {};
    const search = sanitizeString(req.query.search, 80);
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: pattern },
        { phone: pattern },
        { email: pattern },
        { address: pattern },
        { area: pattern },
        { district: pattern },
        { state: pattern },
        { pincode: pattern },
      ];
    }

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      Customer.countDocuments(filter),
    ]);

    const phones = customers.map((c) => c.phone);
    const counts = phones.length
      ? await Complaint.aggregate([
          { $match: { phone: { $in: phones } } },
          { $group: { _id: '$phone', count: { $sum: 1 } } },
        ])
      : [];
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    const data = customers.map((c) => {
      const json = c.toJSON();
      return {
        ...json,
        ticketCount: countMap.get(json.phone) || 0,
      };
    });

    return res.json({
      success: true,
      data,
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

export async function lookupCustomerByPhone(req, res, next) {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    if (cleanPhone.length < 10) {
      return res.json({
        success: true,
        customer: null,
        pastTickets: [],
      });
    }

    const customerDoc = await Customer.findOne({ phone: cleanPhone });
    const pastTickets = await Complaint.find({ phone: cleanPhone })
      .sort({ createdAt: -1 })
      .limit(20);

    return res.json({
      success: true,
      customer: customerDoc ? customerDoc.toJSON() : null,
      pastTickets: pastTickets.map((t) => t.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getCustomerHistory(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'customer');

    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    const complaints = await Complaint.find({ phone: customer.phone }).sort({
      createdAt: -1,
    });

    return res.json({
      success: true,
      customer: customer.toJSON(),
      complaints: complaints.map((c) => c.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
}

function extractCustomerBody(body, isCreate = false) {
  const result = {};

  if (isCreate || body.name !== undefined) {
    const name = sanitizeString(body.name, 150);
    if (!name) throw createHttpError(400, 'Customer name is required.');
    result.name = name;
  }

  if (isCreate || body.phone !== undefined) {
    const phone = normalizePhone(body.phone);
    if (phone.length !== 10) {
      throw createHttpError(400, 'Phone must be a 10-digit mobile number.');
    }
    result.phone = phone;
  }

  const optionalStrings = [
    ['email', 150],
    ['flatNo', 100],
    ['galiNo', 100],
    ['place', 200],
    ['area', 150],
    ['landmark', 150],
    ['district', 100],
    ['state', 80],
    ['country', 80],
    ['pincode', 12],
  ];

  for (const [field, maxLen] of optionalStrings) {
    if (body[field] !== undefined) {
      const val = sanitizeString(body[field], maxLen) ?? '';
      result[field] = field === 'email' ? val.toLowerCase() : val;
    }
  }

  if (
    body.flatNo !== undefined ||
    body.galiNo !== undefined ||
    body.place !== undefined ||
    body.address !== undefined
  ) {
    result.address = buildStreetAddress({
      flatNo: result.flatNo ?? body.flatNo,
      galiNo: result.galiNo ?? body.galiNo,
      place: result.place ?? body.place,
      address: body.address,
    });
  }

  return result;
}

export async function createCustomer(req, res, next) {
  try {
    const payload = extractCustomerBody(req.body || {}, true);
    const existing = await Customer.findOne({ phone: payload.phone });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A customer with this phone number already exists.',
      });
    }

    const created = await Customer.create(payload);
    return res.status(201).json({
      success: true,
      data: created.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateCustomer(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'customer');

    const target = await Customer.findById(id);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    const updates = extractCustomerBody(req.body || {}, false);
    if (updates.phone && updates.phone !== target.phone) {
      const duplicate = await Customer.findOne({
        phone: updates.phone,
        _id: { $ne: target._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Another customer already uses that phone number.',
        });
      }
    }

    Object.assign(target, updates);
    await target.save();

    return res.json({
      success: true,
      data: target.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}
