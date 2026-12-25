import {
  CHARGE_TYPES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  Complaint,
  ServiceStation,
  StatusLog,
} from '../models/index.js';
import {
  assertValidObjectId,
  createHttpError,
  normalizePhone,
  parseIsoDateString,
  parsePagination,
  sanitizeString,
  sanitizeStringArray,
} from '../utils/validation.js';
import {
  buildCreateComplaintDocument,
  buildStreetAddress,
  previewNextTicketNumber,
  recordStatusLog,
  resolveWarrantyAndCharges,
  upsertCustomerFromPayload,
} from '../services/complaintService.js';
import {
  assertRoleCanAccessComplaint,
  buildComplaintFilter,
  generateComplaintsWorkbookBuffer,
  generateJobSlipPdfBuffer,
} from '../services/exportService.js';

const SORT_FIELD_ALLOWLIST = new Map([
  ['complaintDate', 'complaintDate'],
  ['ticketNumber', 'ticketNumber'],
  ['customerName', 'customerName'],
  ['itemName', 'itemName'],
  ['purchaseFrom', 'purchaseFrom'],
  ['address', 'address'],
  ['status', 'status'],
  ['priority', 'priority'],
  ['serviceStationName', 'serviceStationName'],
  ['assignedTechnician', 'assignedTechnician'],
  ['solutionDate', 'solutionDate'],
  ['chargeType', 'chargeType'],
  ['createdAt', 'createdAt'],
]);

export async function getNextTicketPreview(req, res, next) {
  try {
    const dateStr = sanitizeString(req.query.date, 20) || '';
    const stationCode = sanitizeString(req.query.stationCode, 20) || '001';
    const ticketNumber = await previewNextTicketNumber(dateStr, stationCode);
    return res.json({ success: true, ticketNumber });
  } catch (error) {
    return next(error);
  }
}

export async function listComplaints(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, {
      defaultLimit: 10,
      maxLimit: 500,
    });

    const filter = buildComplaintFilter(req.query, req.user);
    const sortBy = SORT_FIELD_ALLOWLIST.get(req.query.sortBy) || 'createdAt';
    const sortDir = req.query.sortDir === 'asc' ? 1 : -1;

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort({ [sortBy]: sortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: complaints.map((c) => c.toJSON()),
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

export async function downloadComplaintJobSlipPdf(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'complaint');

    const complaint = await Complaint.findById(id).lean();
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    if (!assertRoleCanAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to export this complaint.',
      });
    }

    const pdfBuffer = await generateJobSlipPdfBuffer(complaint);
    const safeTicket = String(complaint.ticketNumber || 'Ticket').replace(
      /[^\w-]/g,
      '_'
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Ujala_JobSlip_${safeTicket}.pdf"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
}

export async function exportComplaintsExcel(req, res, next) {
  try {
    const filter = buildComplaintFilter(req.query, req.user);
    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(20000)
      .lean();

    const buffer = await generateComplaintsWorkbookBuffer(complaints);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Ujala_Complaints_Export.xlsx"'
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(Buffer.from(buffer));
  } catch (error) {
    return next(error);
  }
}

export async function getComplaintById(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'complaint');

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    if (!assertRoleCanAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this complaint.',
      });
    }

    const logs = await StatusLog.find({
      ticketNumber: complaint.ticketNumber,
    }).sort({ date: 1 });

    return res.json({
      success: true,
      data: complaint.toJSON(),
      timeline: logs.map((l) => l.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createComplaint(req, res, next) {
  try {
    const actorName = req.user?.name || 'Admin';
    const docPayload = await buildCreateComplaintDocument(
      req.body || {},
      actorName
    );

    const existing = await Complaint.findOne({
      ticketNumber: docPayload.ticketNumber,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Ticket Number "${docPayload.ticketNumber}" already exists.`,
      });
    }

    const created = await Complaint.create(docPayload);
    await recordStatusLog({
      ticketNumber: created.ticketNumber,
      serialNumber: created.serialNumber,
      status: created.status,
      changedBy: actorName,
      ipAddress: req.clientIp,
      remarks: 'Complaint registered.',
    });

    return res.status(201).json({
      success: true,
      data: created.toJSON(),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Ticket Number already exists.',
      });
    }
    return next(error);
  }
}

export async function updateComplaint(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'complaint');

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    if (!assertRoleCanAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this complaint.',
      });
    }

    const body = req.body || {};
    const canEditFull = req.userPermissions?.includes('complaints:edit');
    const canClose = req.userPermissions?.includes('complaints:close');

    if (body.status !== undefined) {
      if (!COMPLAINT_STATUSES.includes(body.status)) {
        throw createHttpError(400, 'Invalid complaint status.');
      }
      if (
        (body.status === 'CLOSED' || body.status === 'RE_OPEN') &&
        !canClose
      ) {
        return res.status(403).json({
          success: false,
          message: 'Your role is not authorized to Close or Re-Open tickets.',
        });
      }
      complaint.status = body.status;
      if (body.status === 'CLOSED') {
        complaint.resolvedAt = complaint.resolvedAt || new Date();
      } else if (body.status === 'RE_OPEN') {
        complaint.resolvedAt = null;
      }
    }

    // Technicians without complaints:edit can only resolve tickets (status/solutions/charges/remarks)
    if (!canEditFull && canClose) {
      if (body.solutions !== undefined) {
        complaint.solutions = sanitizeStringArray(body.solutions) || [];
      }
      if (body.solutionDate !== undefined) {
        const parsed = parseIsoDateString(body.solutionDate);
        if (parsed === null) {
          throw createHttpError(400, 'Solution Date must be YYYY-MM-DD.');
        }
        complaint.solutionDate = parsed || '';
      }
      if (body.chargeType !== undefined && CHARGE_TYPES.includes(body.chargeType)) {
        complaint.chargeType = body.chargeType;
      }
      if (body.chargeAmount !== undefined) {
        const amount = Number(body.chargeAmount);
        if (!Number.isFinite(amount) || amount < 0) {
          throw createHttpError(400, 'Charge amount must be non-negative.');
        }
        complaint.chargeAmount = complaint.chargeType === 'FOC' ? 0 : amount;
      }
      if (body.remarks !== undefined) {
        complaint.remarks = sanitizeString(body.remarks, 1000) || '';
      }
    } else if (canEditFull) {
      const stringFields = [
        ['serialNumber', 80],
        ['customerName', 150],
        ['purchaseFrom', 150],
        ['purchaseProof', 100],
        ['itemName', 150],
        ['itemCode', 40],
        ['flatNo', 100],
        ['galiNo', 100],
        ['place', 200],
        ['area', 150],
        ['landmark', 150],
        ['district', 100],
        ['state', 80],
        ['country', 80],
        ['pincode', 12],
        ['warrantyNotes', 300],
        ['assignedTechnician', 120],
        ['description', 2000],
        ['remarks', 1000],
      ];

      for (const [field, maxLen] of stringFields) {
        if (body[field] !== undefined) {
          const val = sanitizeString(body[field], maxLen) ?? '';
          if ((field === 'customerName' || field === 'itemName') && !val) {
            throw createHttpError(400, `${field} cannot be empty.`);
          }
          complaint[field] = val;
        }
      }

      if (body.email !== undefined) {
        complaint.email = (sanitizeString(body.email, 150) || '').toLowerCase();
      }

      if (body.phone !== undefined) {
        const phone = normalizePhone(body.phone);
        if (phone.length !== 10) {
          throw createHttpError(400, 'Phone must be a 10-digit mobile number.');
        }
        complaint.phone = phone;
      }

      const dateFields = ['complaintDate', 'purchaseDate', 'warrantyExpiryDate', 'solutionDate'];
      for (const df of dateFields) {
        if (body[df] !== undefined) {
          const parsed = parseIsoDateString(body[df]);
          if (parsed === null) {
            throw createHttpError(400, `${df} must be in YYYY-MM-DD format.`);
          }
          if (df === 'complaintDate' && !parsed) {
            throw createHttpError(400, 'Complaint Date cannot be empty.');
          }
          complaint[df] = parsed || '';
        }
      }

      if (body.serviceStationCode !== undefined) {
        const code = sanitizeString(body.serviceStationCode, 20);
        if (!code) {
          throw createHttpError(400, 'Service Station cannot be empty.');
        }
        complaint.serviceStationCode = code;
        const stationDoc = await ServiceStation.findOne({ code }).lean();
        complaint.serviceStationName =
          stationDoc?.name ||
          sanitizeString(body.serviceStationName, 120) ||
          code;
      }

      if (body.priority !== undefined && COMPLAINT_PRIORITIES.includes(body.priority)) {
        complaint.priority = body.priority;
      }
      if (body.reasons !== undefined) {
        complaint.reasons = sanitizeStringArray(body.reasons) || [];
      }
      if (body.solutions !== undefined) {
        complaint.solutions = sanitizeStringArray(body.solutions) || [];
      }

      if (
        body.flatNo !== undefined ||
        body.galiNo !== undefined ||
        body.place !== undefined ||
        body.address !== undefined
      ) {
        complaint.address =
          buildStreetAddress({
            flatNo: complaint.flatNo,
            galiNo: complaint.galiNo,
            place: complaint.place,
            address: body.address ?? complaint.address,
          }) || complaint.area;
      }

      const warrantyUpdates = resolveWarrantyAndCharges({
        purchaseDate: complaint.purchaseDate,
        warrantyMonths:
          body.warrantyMonths !== undefined
            ? body.warrantyMonths
            : complaint.warrantyMonths,
        warrantyStatus:
          body.warrantyStatus !== undefined
            ? body.warrantyStatus
            : complaint.warrantyStatus,
        warrantyExpiryDate: complaint.warrantyExpiryDate,
        chargeType:
          body.chargeType !== undefined ? body.chargeType : complaint.chargeType,
        chargeAmount:
          body.chargeAmount !== undefined
            ? body.chargeAmount
            : complaint.chargeAmount,
      });
      Object.assign(complaint, warrantyUpdates);
    }

    await complaint.save();
    // Skip customer directory sync for legacy migrated tickets lacking a 10-digit mobile number.
    if (normalizePhone(complaint.phone).length === 10) {
      await upsertCustomerFromPayload(complaint);
    }

    const summaryParts = [];
    if (body.status) summaryParts.push(`Status: ${complaint.status}`);
    if (body.assignedTechnician) {
      summaryParts.push(`Technician: ${complaint.assignedTechnician}`);
    }
    if (Array.isArray(body.solutions) && body.solutions.length > 0) {
      summaryParts.push(`Solution: ${complaint.solutions.join(', ')}`);
    }

    await recordStatusLog({
      ticketNumber: complaint.ticketNumber,
      serialNumber: complaint.serialNumber,
      status: complaint.status,
      changedBy: req.user?.name || 'Admin',
      ipAddress: req.clientIp,
      remarks:
        sanitizeString(body.remarks, 1000) ||
        (summaryParts.length > 0
          ? summaryParts.join(' • ')
          : 'Complaint details updated.'),
    });

    return res.json({
      success: true,
      data: complaint.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}
