import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { connectDatabase } from '../config/db.js';
import { Complaint, Counter } from '../models/index.js';

const DEFAULT_CSV_PATH = 'D:\\download\\Complaint_Report_Sheet.csv';
const ALLOWED_EXTENSIONS = new Set(['.csv', '.xlsx', '.xls']);
const BATCH_SIZE = 1000;

const STATION_NAME_TO_CODE = new Map([
  ['DELHI - NCR', '001'],
  ['DELHI-NCR', '001'],
  ['RAJASTHAN', '002'],
  ['HARAYANA', '003'],
  ['HARYANA', '003'],
]);

const STATION_CODE_TO_NAME = new Map([
  ['001', 'DELHI - NCR'],
  ['002', 'RAJASTHAN'],
  ['003', 'HARAYANA'],
]);

const STATUS_MAP = new Map([
  ['OPEN', 'OPEN'],
  ['PENDING', 'PENDING'],
  ['IN PROGRESS', 'IN_PROGRESS'],
  ['IN_PROGRESS', 'IN_PROGRESS'],
  ['CLOSED', 'CLOSED'],
  ['RE-OPEN', 'RE_OPEN'],
  ['RE_OPEN', 'RE_OPEN'],
  ['REOPEN', 'RE_OPEN'],
]);

function cleanText(value, maxLen = 400) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/\r/g, '')
    .replace(/\t+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeDate(value) {
  const raw = cleanText(value, 30);
  if (!raw) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(raw);
  if (dmyMatch) {
    const dd = dmyMatch[1].padStart(2, '0');
    const mm = dmyMatch[2].padStart(2, '0');
    const yyyy = dmyMatch[3];
    return `${yyyy}-${mm}-${dd}`;
  }

  return raw;
}

function splitListField(value) {
  const raw = cleanText(value, 1000);
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseTimestampFromIso(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolveStation(rawStation, ticketNumber) {
  const name = cleanText(rawStation, 120);
  const ticketMatch = /^\d{6}\/(\d{3})\/\d+/.exec(ticketNumber);
  const ticketCode = ticketMatch ? ticketMatch[1] : '';

  if (name) {
    const code =
      STATION_NAME_TO_CODE.get(name.toUpperCase()) || ticketCode || '';
    return { serviceStationCode: code, serviceStationName: name };
  }

  if (ticketCode) {
    return {
      serviceStationCode: ticketCode,
      serviceStationName: STATION_CODE_TO_NAME.get(ticketCode) || '',
    };
  }

  return { serviceStationCode: '', serviceStationName: '' };
}

function parseCliArgs(argv) {
  const args = argv.slice(2);
  let dryRun = false;
  let filePath = DEFAULT_CSV_PATH;

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--dry-run') {
      dryRun = true;
    } else if (args[i] === '--file' && args[i + 1]) {
      filePath = args[i + 1];
      i += 1;
    }
  }

  const resolvedPath = path.resolve(filePath);
  const ext = path.extname(resolvedPath).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported file extension "${ext}". Use .csv or .xlsx.`);
  }
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Source file not found: ${resolvedPath}`);
  }

  return { dryRun, resolvedPath };
}

function parseComplaintSheet(filePath) {
  const workbook = XLSX.readFile(filePath, { raw: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const headerIdx = aoa.findIndex(
    (row) => String(row[0] || '').trim() === 'TicketNumber'
  );
  if (headerIdx === -1) {
    throw new Error('Could not find "TicketNumber" header row in sheet.');
  }

  const headers = aoa[headerIdx].map((h) => String(h || '').trim());
  const colIndex = Object.fromEntries(headers.map((h, i) => [h, i]));

  const dataRows = aoa
    .slice(headerIdx + 1)
    .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''));

  const docs = [];
  const statusSummary = {};
  const stationSummary = {};
  let maxSequence = 25431;
  let skippedEmptyTicket = 0;

  for (const row of dataRows) {
    const get = (key) => row[colIndex[key]];
    const ticketNumber = cleanText(get('TicketNumber'), 40);
    if (!ticketNumber) {
      skippedEmptyTicket += 1;
      continue;
    }

    const seqMatch = /\/(\d{4,7})$/.exec(ticketNumber);
    if (seqMatch) {
      maxSequence = Math.max(maxSequence, Number(seqMatch[1]));
    }

    const rawStatus = cleanText(get('Status'), 30).toUpperCase();
    const status = STATUS_MAP.get(rawStatus) || 'OPEN';
    statusSummary[status] = (statusSummary[status] || 0) + 1;

    const { serviceStationCode, serviceStationName } = resolveStation(
      get('ServiceStation'),
      ticketNumber
    );
    const stationKey = serviceStationName || '(Blank)';
    stationSummary[stationKey] = (stationSummary[stationKey] || 0) + 1;

    const complaintDate =
      normalizeDate(get('ComplaintDate')) ||
      new Date().toISOString().slice(0, 10);
    const purchaseDate = normalizeDate(get('PurchaseDate'));
    const solutionDate = normalizeDate(get('SolutionDate'));

    const rawCharge = cleanText(get('ChargeType'), 30).toUpperCase();
    const chargeType =
      rawCharge === 'ON CHARGE' || rawCharge === 'ON_CHARGE'
        ? 'ON_CHARGE'
        : 'FOC';
    const rawAmount = Number(cleanText(get('ChargeAmount'), 20) || 0);
    const chargeAmount =
      Number.isFinite(rawAmount) && rawAmount >= 0 ? rawAmount : 0;

    const phoneDigits = cleanText(get('PhoneNumber'), 30).replace(/\D/g, '');
    const phone = (phoneDigits || cleanText(get('PhoneNumber'), 15)).slice(
      0,
      15
    );

    const createdAt = parseTimestampFromIso(complaintDate) || new Date();
    const resolvedAt =
      status === 'CLOSED'
        ? parseTimestampFromIso(solutionDate || complaintDate) || createdAt
        : null;

    docs.push({
      ticketNumber,
      complaintDate,
      purchaseDate,
      purchaseFrom: cleanText(get('PurchaseFrom'), 150),
      purchaseProof: cleanText(get('PurchaseProof'), 100),
      itemName: cleanText(get('ItemName'), 150),
      itemCode: '',
      serialNumber: cleanText(get('SerialNumber'), 80),
      customerId: null,
      customerName: cleanText(get('CustomerName'), 150) || 'Unknown Customer',
      phone: phone || '0000000000',
      email: cleanText(get('Email'), 150).toLowerCase(),
      flatNo: '',
      galiNo: '',
      place: '',
      area: cleanText(get('Area'), 150),
      landmark: '',
      address: cleanText(get('Address'), 400),
      district: cleanText(get('District'), 100),
      state: cleanText(get('State'), 80),
      country: cleanText(get('Country'), 80) || 'India',
      pincode: cleanText(get('Pincode'), 12),
      serviceStationCode,
      serviceStationName,
      warrantyStatus: purchaseDate ? 'AUTO' : 'UNKNOWN',
      warrantyMonths: 12,
      warrantyExpiryDate: '',
      warrantyNotes: '',
      reasons: splitListField(get('ReasonNames')),
      solutions: splitListField(get('SolutionNames')),
      assignedTechnician: cleanText(get('AssignedTo'), 120),
      priority: 'MEDIUM',
      status,
      chargeType,
      chargeAmount,
      solutionDate,
      description: cleanText(get('Description'), 2000),
      remarks: cleanText(get('Remark'), 1000),
      createdBy: 'Legacy Import',
      resolvedAt,
      createdAt,
      updatedAt: resolvedAt || createdAt,
    });
  }

  return {
    docs,
    skippedEmptyTicket,
    maxSequence,
    statusSummary,
    stationSummary,
  };
}

async function runMigration() {
  const { dryRun, resolvedPath } = parseCliArgs(process.argv);
  console.log(`Reading complaints file: ${resolvedPath}`);

  const {
    docs,
    skippedEmptyTicket,
    maxSequence,
    statusSummary,
    stationSummary,
  } = parseComplaintSheet(resolvedPath);

  console.log('Parsed Summary:', {
    totalPrepared: docs.length,
    skippedEmptyTicket,
    maxSequence,
    statusSummary,
    stationSummary,
  });

  if (dryRun) {
    console.log('Dry-run complete. No database changes were made.');
    return;
  }

  await connectDatabase();

  let totalInserted = 0;
  let totalExisting = 0;

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    const ops = batch.map((doc) => ({
      updateOne: {
        filter: { ticketNumber: doc.ticketNumber },
        update: { $setOnInsert: doc },
        upsert: true,
      },
    }));

    const result = await Complaint.collection.bulkWrite(ops, { ordered: false });
    const inserted = result.upsertedCount || 0;
    totalInserted += inserted;
    totalExisting += batch.length - inserted;
    console.log(
      `Batch ${Math.floor(i / BATCH_SIZE) + 1}: inserted ${inserted}, already existed ${batch.length - inserted}`
    );
  }

  await Counter.updateOne(
    { _id: 'complaint_ticket_seq' },
    { $max: { seq: maxSequence } },
    { upsert: true }
  );

  const totalInDb = await Complaint.countDocuments();
  console.log('Migration finished:', {
    totalInserted,
    totalExisting,
    totalComplaintsInDb: totalInDb,
    ticketCounterSeededAt: maxSequence,
  });

  await mongoose.disconnect();
}

runMigration().catch(async (error) => {
  console.error('Migration failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
