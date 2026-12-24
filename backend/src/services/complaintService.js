import {
  CHARGE_TYPES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  Counter,
  Customer,
  ServiceStation,
  StatusLog,
  WARRANTY_STATUSES,
} from '../models/index.js';
import {
  createHttpError,
  normalizePhone,
  parseIsoDateString,
  sanitizeString,
  sanitizeStringArray,
} from '../utils/validation.js';

const TICKET_SEQUENCE_NAME = 'complaint_ticket_seq';

export function formatTicketPrefix(dateStr, stationCode) {
  const dt = dateStr ? new Date(dateStr) : new Date();
  const validDate = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const yy = String(validDate.getFullYear()).slice(-2);
  const mm = String(validDate.getMonth() + 1).padStart(2, '0');
  const dd = String(validDate.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}/${stationCode || '001'}`;
}

export function buildStreetAddress({ flatNo, galiNo, place, address }) {
  const structured = [flatNo, galiNo, place]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(', ');
  if (structured) return structured;
  return typeof address === 'string' ? address.trim() : '';
}

export function resolveWarrantyAndCharges({
  purchaseDate,
  warrantyMonths = 12,
  warrantyStatus = 'AUTO',
  warrantyExpiryDate = '',
  chargeType = 'FOC',
  chargeAmount = 0,
}) {
  const months = Number.isFinite(Number(warrantyMonths))
    ? Math.max(0, Math.min(120, Math.round(Number(warrantyMonths))))
    : 12;

  let resolvedStatus = WARRANTY_STATUSES.includes(warrantyStatus)
    ? warrantyStatus
    : 'AUTO';
  let computedExpiry = warrantyExpiryDate;

  if (purchaseDate) {
    const parsedPurchase = new Date(purchaseDate);
    if (!Number.isNaN(parsedPurchase.getTime())) {
      const expiry = new Date(parsedPurchase);
      expiry.setMonth(expiry.getMonth() + months);
      if (!computedExpiry) {
        computedExpiry = expiry.toISOString().slice(0, 10);
      }
      if (resolvedStatus === 'AUTO') {
        resolvedStatus =
          new Date() <= expiry ? 'IN_WARRANTY' : 'OUT_OF_WARRANTY';
      }
    }
  }

  if (resolvedStatus === 'AUTO') {
    resolvedStatus = 'UNKNOWN';
  }

  let resolvedChargeType = CHARGE_TYPES.includes(chargeType) ? chargeType : 'FOC';
  if (
    (resolvedStatus === 'OUT_OF_WARRANTY' || resolvedStatus === 'NO_PROOF') &&
    resolvedChargeType === 'FOC'
  ) {
    resolvedChargeType = 'ON_CHARGE';
  }

  const numericAmount = Number(chargeAmount || 0);
  const resolvedAmount =
    resolvedChargeType === 'ON_CHARGE' && Number.isFinite(numericAmount) && numericAmount >= 0
      ? numericAmount
      : 0;

  return {
    warrantyMonths: months,
    warrantyStatus: resolvedStatus,
    warrantyExpiryDate: computedExpiry || '',
    chargeType: resolvedChargeType,
    chargeAmount: resolvedAmount,
  };
}

export async function previewNextTicketNumber(dateStr, stationCode) {
  const counter = await Counter.findById(TICKET_SEQUENCE_NAME).lean();
  const nextSeq = (counter?.seq ?? 25431) + 1;
  return `${formatTicketPrefix(dateStr, stationCode)}/${nextSeq}`;
}

export async function allocateNextTicketNumber(dateStr, stationCode) {
  const seq = await Counter.getNextSequence(TICKET_SEQUENCE_NAME, 25431);
  return `${formatTicketPrefix(dateStr, stationCode)}/${seq}`;
}

export async function upsertCustomerFromPayload(payload) {
  const cleanPhone = normalizePhone(payload.phone);
  if (cleanPhone.length !== 10) {
    throw createHttpError(400, 'Phone must be a valid 10-digit mobile number.');
  }

  const customerName = sanitizeString(payload.customerName || payload.name, 150);
  if (!customerName) {
    throw createHttpError(400, 'Customer name is required.');
  }

  const flatNo = sanitizeString(payload.flatNo, 100) || '';
  const galiNo = sanitizeString(payload.galiNo, 100) || '';
  const place = sanitizeString(payload.place, 200) || '';
  const area = sanitizeString(payload.area, 150) || '';
  const landmark = sanitizeString(payload.landmark, 150) || '';
  const streetAddress = buildStreetAddress({
    flatNo,
    galiNo,
    place,
    address: payload.address,
  });

  const updateFields = {
    name: customerName,
    phone: cleanPhone,
    email: (sanitizeString(payload.email, 150) || '').toLowerCase(),
    flatNo,
    galiNo,
    place,
    area,
    landmark,
    address: streetAddress || area,
    district: sanitizeString(payload.district, 100) || '',
    state: sanitizeString(payload.state, 80) || '',
    country: sanitizeString(payload.country, 80) || 'India',
    pincode: sanitizeString(payload.pincode, 12) || '',
  };

  return Customer.findOneAndUpdate(
    { phone: cleanPhone },
    { $set: updateFields },
    { upsert: true, new: true, runValidators: true }
  );
}

export async function recordStatusLog({
  ticketNumber,
  serialNumber,
  status,
  changedBy,
  ipAddress,
  remarks,
}) {
  return StatusLog.create({
    ticketNumber,
    serialNumber: sanitizeString(serialNumber, 80) || 'N/A',
    status,
    changedBy: sanitizeString(changedBy, 100) || 'Admin',
    date: new Date(),
    ipAddress: sanitizeString(ipAddress, 64) || '127.0.0.1',
    remarks: sanitizeString(remarks, 1000) || '',
  });
}

export async function buildCreateComplaintDocument(body, actorName) {
  const cleanPhone = normalizePhone(body.phone);
  if (cleanPhone.length !== 10) {
    throw createHttpError(400, 'Please enter a valid 10-digit Phone Number.');
  }

  const customerName = sanitizeString(body.customerName, 150);
  if (!customerName) {
    throw createHttpError(400, 'Customer Name is required.');
  }

  const itemName = sanitizeString(body.itemName, 150);
  if (!itemName) {
    throw createHttpError(400, 'Category / Model Name is required.');
  }

  const serviceStationCode = sanitizeString(body.serviceStationCode, 20);
  if (!serviceStationCode) {
    throw createHttpError(400, 'Service Station is required.');
  }

  const flatNo = sanitizeString(body.flatNo, 100) || '';
  const galiNo = sanitizeString(body.galiNo, 100) || '';
  const place = sanitizeString(body.place, 200) || '';
  const area = sanitizeString(body.area, 150) || '';
  const landmark = sanitizeString(body.landmark, 150) || '';
  const streetAddress = buildStreetAddress({
    flatNo,
    galiNo,
    place,
    address: body.address,
  });

  if (!streetAddress && !area) {
    throw createHttpError(
      400,
      'Please enter Address details (Flat/House No, Place, or Area).'
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const parsedComplaintDate =
    body.complaintDate !== undefined
      ? parseIsoDateString(body.complaintDate)
      : todayStr;
  if (parsedComplaintDate === null) {
    throw createHttpError(400, 'Complaint Date must be in YYYY-MM-DD format.');
  }
  const complaintDate = parsedComplaintDate || todayStr;

  const parsedPurchaseDate =
    body.purchaseDate !== undefined ? parseIsoDateString(body.purchaseDate) : '';
  if (parsedPurchaseDate === null) {
    throw createHttpError(400, 'Purchase Date must be in YYYY-MM-DD format.');
  }

  const parsedWarrantyExpiry =
    body.warrantyExpiryDate !== undefined
      ? parseIsoDateString(body.warrantyExpiryDate)
      : '';
  if (parsedWarrantyExpiry === null) {
    throw createHttpError(
      400,
      'Warranty Expiry Date must be in YYYY-MM-DD format.'
    );
  }

  const stationDoc = await ServiceStation.findOne({
    code: serviceStationCode,
  }).lean();
  const serviceStationName =
    stationDoc?.name ||
    sanitizeString(body.serviceStationName, 120) ||
    serviceStationCode;

  let ticketNumber = sanitizeString(body.ticketNumber, 40) || '';
  if (!ticketNumber) {
    ticketNumber = await allocateNextTicketNumber(
      complaintDate,
      serviceStationCode
    );
  }

  const warrantyAndCharge = resolveWarrantyAndCharges({
    purchaseDate: parsedPurchaseDate || '',
    warrantyMonths: body.warrantyMonths,
    warrantyStatus: body.warrantyStatus,
    warrantyExpiryDate: parsedWarrantyExpiry || '',
    chargeType: body.chargeType,
    chargeAmount: body.chargeAmount,
  });

  const status = COMPLAINT_STATUSES.includes(body.status) ? body.status : 'OPEN';
  const priority = COMPLAINT_PRIORITIES.includes(body.priority)
    ? body.priority
    : 'MEDIUM';

  const customerDoc = await upsertCustomerFromPayload({
    ...body,
    phone: cleanPhone,
    customerName,
    flatNo,
    galiNo,
    place,
    area,
    landmark,
    address: streetAddress || area,
  });

  return {
    ticketNumber,
    complaintDate,
    purchaseDate: parsedPurchaseDate || '',
    purchaseFrom: sanitizeString(body.purchaseFrom, 150) || '',
    purchaseProof: sanitizeString(body.purchaseProof, 100) || '',
    itemName,
    itemCode: sanitizeString(body.itemCode, 40) || '',
    serialNumber: sanitizeString(body.serialNumber, 80) || '',
    customerId: customerDoc._id,
    customerName,
    phone: cleanPhone,
    email: (sanitizeString(body.email, 150) || '').toLowerCase(),
    flatNo,
    galiNo,
    place,
    area,
    landmark,
    address: streetAddress || area,
    district: sanitizeString(body.district, 100) || '',
    state: sanitizeString(body.state, 80) || '',
    country: sanitizeString(body.country, 80) || 'India',
    pincode: sanitizeString(body.pincode, 12) || '',
    serviceStationCode,
    serviceStationName,
    ...warrantyAndCharge,
    warrantyNotes: sanitizeString(body.warrantyNotes, 300) || '',
    reasons: sanitizeStringArray(body.reasons) || [],
    solutions: sanitizeStringArray(body.solutions) || [],
    assignedTechnician: sanitizeString(body.assignedTechnician, 120) || '',
    priority,
    status,
    solutionDate:
      typeof body.solutionDate === 'string'
        ? parseIsoDateString(body.solutionDate) || ''
        : '',
    description: sanitizeString(body.description, 2000) || '',
    remarks: sanitizeString(body.remarks, 1000) || '',
    createdBy: sanitizeString(actorName, 100) || 'Admin',
    resolvedAt: status === 'CLOSED' ? new Date() : null,
  };
}
