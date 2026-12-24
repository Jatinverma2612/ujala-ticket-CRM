import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import {
  Category,
  Counter,
  PurchasePlace,
  Reason,
  ServiceStation,
  Solution,
  Technician,
} from '../models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');

const IST_OFFSET_MINUTES = 330;

function parseSaniiroDate(raw) {
  const value = String(raw || '').trim();
  const match =
    /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})(?:\s+(AM|PM))?$/i.exec(
      value
    );
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  let hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const meridiem = (match[7] || '').toUpperCase();

  // Saniiro mixes 24-hour values like "17:34:38 PM" with standard 12-hour strings.
  if (meridiem === 'PM' && hour >= 1 && hour <= 11) {
    hour += 12;
  } else if (meridiem === 'AM' && hour === 12) {
    hour = 0;
  }

  const utcMs =
    Date.UTC(year, month - 1, day, hour, minute, second) -
    IST_OFFSET_MINUTES * 60 * 1000;
  const parsed = new Date(utcMs);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function cleanStr(value, maxLen) {
  return String(value ?? '')
    .trim()
    .slice(0, maxLen);
}

function readDataset(filename) {
  const fullPath = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function buildTimestampFields(rawDate) {
  const parsed = parseSaniiroDate(rawDate) || new Date();
  return { createdAt: parsed, updatedAt: parsed };
}

const MASTER_IMPORTS = [
  {
    label: 'Categories',
    file: 'categories.json',
    model: Category,
    dropUniqueCodeIndex: true,
    matchFilter: (doc) => ({ name: doc.name, code: doc.code }),
    mapRow: (row) => ({
      name: cleanStr(row.name, 150),
      code: cleanStr(row.code, 40),
      warrantyMonths: 12,
      active: true,
      ...buildTimestampFields(row.date),
    }),
  },
  {
    label: 'Reasons',
    file: 'reasons.json',
    model: Reason,
    dropUniqueCodeIndex: true,
    matchFilter: (doc) => ({ name: doc.name, code: doc.code }),
    mapRow: (row) => ({
      name: cleanStr(row.reason ?? row.name, 150),
      code: cleanStr(row.code, 40),
      category: 'General',
      active: true,
      ...buildTimestampFields(row.date),
    }),
  },
  {
    label: 'Solutions',
    file: 'solutions.json',
    model: Solution,
    dropUniqueCodeIndex: true,
    matchFilter: (doc) => ({ name: doc.name, code: doc.code }),
    mapRow: (row) => ({
      name: cleanStr(row.solution ?? row.name, 150),
      code: cleanStr(row.code, 40),
      linkedReasonIds: [],
      active: true,
      ...buildTimestampFields(row.date),
    }),
  },
  {
    label: 'Technicians',
    file: 'technicians.json',
    model: Technician,
    dropUniqueCodeIndex: false,
    matchFilter: (doc) => ({ techCode: doc.techCode }),
    mapRow: (row, index) => ({
      name: cleanStr(row.name, 150),
      techCode: `TECH-${String(index + 1).padStart(3, '0')}`,
      designation: cleanStr(row.designation, 100) || 'Field Technician',
      phone: '',
      stationCode: '001',
      area: '',
      active: true,
      ...buildTimestampFields(row.date),
    }),
  },
  {
    label: 'Purchase Places',
    file: 'purchasePlaces.json',
    model: PurchasePlace,
    dropUniqueCodeIndex: true,
    matchFilter: (doc) => ({ name: doc.name, code: doc.code }),
    mapRow: (row) => ({
      name: cleanStr(row.name, 150),
      code: cleanStr(row.code, 40),
      active: true,
      ...buildTimestampFields(row.date),
    }),
  },
  {
    label: 'Service Stations',
    file: 'serviceStations.json',
    model: ServiceStation,
    dropUniqueCodeIndex: false,
    matchFilter: (doc) => ({ code: doc.code }),
    mapRow: (row) => ({
      name: cleanStr(row.name, 150),
      code: cleanStr(row.code, 20),
      address: '',
      active: true,
      ...buildTimestampFields(row.date),
    }),
  },
];

async function ensureIndexes(spec) {
  if (spec.dropUniqueCodeIndex) {
    const indexes = await spec.model.collection.indexes().catch(() => []);
    const legacyUnique = indexes.find(
      (idx) => idx.name === 'code_1' && idx.unique
    );
    if (legacyUnique) {
      await spec.model.collection.dropIndex('code_1');
    }
  }
  await spec.model.syncIndexes();
}

function prepareAndValidate(spec) {
  const rawRows = readDataset(spec.file);
  const docs = [];
  let badDates = 0;

  rawRows.forEach((row, idx) => {
    if (!parseSaniiroDate(row.date)) {
      badDates += 1;
    }
    const doc = spec.mapRow(row, idx);
    const validationError = new spec.model(doc).validateSync();
    if (validationError) {
      throw new Error(
        `${spec.label} row ${idx + 1} invalid: ${validationError.message}`
      );
    }
    docs.push(doc);
  });

  return { docs, badDates };
}

async function runImport() {
  const dryRun = process.argv.includes('--dry-run');
  const replace = process.argv.includes('--replace');

  const prepared = MASTER_IMPORTS.map((spec) => {
    const { docs, badDates } = prepareAndValidate(spec);
    return { spec, docs, badDates };
  });

  console.log('Validated Saniiro Master Datasets:');
  for (const item of prepared) {
    console.log(
      `- ${item.spec.label}: ${item.docs.length} rows (fallbackDates=${item.badDates})`
    );
  }

  if (dryRun) {
    console.log('Dry-run complete. No database changes were made.');
    return;
  }

  await connectDatabase();

  for (const { spec, docs } of prepared) {
    await ensureIndexes(spec);

    if (replace) {
      await spec.model.deleteMany({});
    }

    const ops = docs.map((doc) => ({
      updateOne: {
        filter: spec.matchFilter(doc),
        update: { $setOnInsert: doc },
        upsert: true,
      },
    }));

    const result = await spec.model.collection.bulkWrite(ops, {
      ordered: false,
    });
    const inserted = result.upsertedCount || 0;
    const total = await spec.model.countDocuments();
    console.log(
      `${spec.label}: inserted ${inserted}, existing ${docs.length - inserted}, collectionTotal=${total}`
    );
  }

  const techCount = await Technician.countDocuments();
  await Counter.updateOne(
    { _id: 'technician_code_seq' },
    { $max: { seq: techCount } },
    { upsert: true }
  );

  await mongoose.disconnect();
  console.log('Master import complete.');
}

runImport().catch(async (error) => {
  console.error('Saniiro master import failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
