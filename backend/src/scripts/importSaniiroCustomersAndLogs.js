import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { COMPLAINT_STATUSES } from '../models/Complaint.js';
import { Customer, StatusLog } from '../models/index.js';

const BASE_URL = 'http://ujala.saniiro.net';
const IST_OFFSET_MINUTES = 330;
const STATUS_LOG_PAGE_SIZE = 1000;
const BATCH_SIZE = 1000;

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

function parseArgs(argv) {
  const options = {
    dryRun: argv.includes('--dry-run'),
    replace: argv.includes('--replace'),
    customersOnly: argv.includes('--customers-only'),
    logsOnly: argv.includes('--logs-only'),
    username: process.env.SANIIRO_USERNAME || '',
    password: process.env.SANIIRO_PASSWORD || '',
  };

  for (const arg of argv.slice(2)) {
    if (arg.startsWith('--username=')) {
      options.username = arg.slice('--username='.length);
    } else if (arg.startsWith('--password=')) {
      options.password = arg.slice('--password='.length);
    }
  }

  return options;
}

function createCookieJar() {
  const cookies = new Map();

  return {
    capture(headers) {
      const setCookies =
        typeof headers.getSetCookie === 'function'
          ? headers.getSetCookie()
          : [];
      for (const raw of setCookies) {
        const pair = raw.split(';')[0];
        const eqIdx = pair.indexOf('=');
        if (eqIdx > 0) {
          const name = pair.slice(0, eqIdx).trim();
          const val = pair.slice(eqIdx + 1).trim();
          cookies.set(name, val);
        }
      }
    },
    header() {
      return Array.from(cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
    },
  };
}

function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&#x0*27;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanStr(value, maxLen) {
  return String(value ?? '')
    .replace(/[\r\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeTenDigitPhone(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^\d{10}$/.test(digits) ? digits : '';
}

function parseSaniiroDate(raw) {
  const value = String(raw || '').trim();
  const match =
    /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})(?:\s+(AM|PM))?$/i.exec(
      value
    );
  if (!match) return null;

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

async function loginToSaniiro(jar, username, password) {
  const loginPageRes = await fetch(`${BASE_URL}/account/login`, {
    redirect: 'manual',
  });
  jar.capture(loginPageRes.headers);
  const loginHtml = await loginPageRes.text();

  const tokenMatch =
    /<input[^>]+name="__RequestVerificationToken"[^>]+value="([^"]+)"/i.exec(
      loginHtml
    );
  if (!tokenMatch) {
    throw new Error('Could not find __RequestVerificationToken on login page.');
  }

  const form = new URLSearchParams({
    __RequestVerificationToken: tokenMatch[1],
    Username: username,
    Password: password,
  });

  const postRes = await fetch(`${BASE_URL}/account/login`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: jar.header(),
    },
    body: form.toString(),
  });
  jar.capture(postRes.headers);

  const location = postRes.headers.get('location') || '';
  if (postRes.status !== 302 || /\/account\/login/i.test(location)) {
    throw new Error(
      `Saniiro login failed (HTTP ${postRes.status}, redirect=${location || 'none'}). Check credentials.`
    );
  }
}

async function fetchAndParseCustomers(jar) {
  console.log('Fetching /Admin/Customer HTML table...');
  const res = await fetch(`${BASE_URL}/Admin/Customer`, {
    headers: { Cookie: jar.header() },
  });
  if (!res.ok) {
    throw new Error(`GET /Admin/Customer failed with HTTP ${res.status}`);
  }

  const html = await res.text();
  const tbodyMatch = /<tbody[^>]*>([\s\S]*?)<\/tbody>/i.exec(html);
  if (!tbodyMatch) {
    throw new Error('Could not locate <tbody> in /Admin/Customer HTML.');
  }

  const theadMatch = /<thead[^>]*>([\s\S]*?)<\/thead>/i.exec(html);
  const headers = [];
  if (theadMatch) {
    const thRe = /<th[^>]*>([\s\S]*?)<\/th>/gi;
    let th;
    while ((th = thRe.exec(theadMatch[1])) !== null) {
      headers.push(decodeHtmlEntities(th[1]));
    }
  }

  const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;

  const byPhone = new Map();
  let totalHtmlRows = 0;
  let invalidPhoneRows = 0;
  let duplicatePhoneRows = 0;
  let missingNameRows = 0;
  const invalidSamples = [];

  let tr;
  while ((tr = trRe.exec(tbodyMatch[1])) !== null) {
    totalHtmlRows += 1;
    const cells = [];
    tdRe.lastIndex = 0;
    let td;
    while ((td = tdRe.exec(tr[1])) !== null) {
      cells.push(decodeHtmlEntities(td[1]));
    }
    if (cells.length < 7) continue;

    // Columns: Sr.No, Name, Address, District, State, Country, Phone, Email
    const name = cleanStr(cells[1], 150);
    const address = cleanStr(cells[2], 400);
    const district = cleanStr(cells[3], 100);
    const state = cleanStr(cells[4], 80);
    const country = cleanStr(cells[5], 80) || 'India';
    const phoneRaw = cleanStr(cells[6], 40);
    const email = cleanStr(cells[7] || '', 150).toLowerCase();

    if (!name) {
      missingNameRows += 1;
      continue;
    }

    const phone = normalizeTenDigitPhone(phoneRaw);
    if (!phone) {
      invalidPhoneRows += 1;
      if (invalidSamples.length < 5) {
        invalidSamples.push({ name, phoneRaw });
      }
      continue;
    }

    if (byPhone.has(phone)) {
      duplicatePhoneRows += 1;
      continue;
    }

    const now = new Date(Date.now() - byPhone.size * 10);
    byPhone.set(phone, {
      name,
      phone,
      email,
      flatNo: '',
      galiNo: '',
      place: '',
      area: '',
      landmark: '',
      address,
      district,
      state,
      country,
      pincode: '',
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    headers,
    docs: Array.from(byPhone.values()),
    stats: {
      totalHtmlRows,
      uniqueValidCustomers: byPhone.size,
      invalidPhoneRows,
      duplicatePhoneRows,
      missingNameRows,
      invalidSamples,
    },
  };
}

function buildStatusLoggerBody(start, length, draw) {
  const params = new URLSearchParams();
  params.set('draw', String(draw));
  const cols = [
    'SerialNumber',
    'SerialNumber',
    'TicketNumber',
    'Status',
    'CreatedBy',
    'CreatedOn',
    'IpAddress',
  ];
  cols.forEach((col, i) => {
    params.set(`columns[${i}][data]`, col);
    params.set(`columns[${i}][name]`, col);
    params.set(`columns[${i}][searchable]`, 'true');
    params.set(`columns[${i}][orderable]`, 'true');
    params.set(`columns[${i}][search][value]`, '');
    params.set(`columns[${i}][search][regex]`, 'false');
  });
  params.set('order[0][column]', '0');
  params.set('order[0][dir]', 'asc');
  params.set('start', String(start));
  params.set('length', String(length));
  params.set('search[value]', '');
  params.set('search[regex]', 'false');
  params.set('Id', '0');
  return params.toString();
}

async function fetchAllStatusLogs(jar) {
  console.log('Fetching /Admin/AllStatusLogger paginated JSON...');
  const docs = [];
  const statusCounts = {};
  const unknownStatuses = new Map();
  let badDates = 0;
  let skippedMissingTicket = 0;

  let start = 0;
  let draw = 1;
  let recordsTotal = null;
  let recordsFiltered = null;

  while (true) {
    const body = buildStatusLoggerBody(start, STATUS_LOG_PAGE_SIZE, draw);
    const res = await fetch(`${BASE_URL}/Admin/AllStatusLogger`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Cookie: jar.header(),
      },
      body,
    });

    if (!res.ok) {
      throw new Error(
        `POST /Admin/AllStatusLogger failed at start=${start} (HTTP ${res.status})`
      );
    }

    const payload = await res.json();
    if (recordsTotal === null) {
      recordsTotal = Number(payload.recordsTotal || 0);
      recordsFiltered = Number(payload.recordsFiltered || 0);
      console.log(
        `Saniiro StatusLogger reports recordsTotal=${recordsTotal}, recordsFiltered=${recordsFiltered}`
      );
    }

    const rows = Array.isArray(payload.data) ? payload.data : [];
    if (rows.length === 0) break;

    for (const row of rows) {
      const ticketNumber = cleanStr(row.TicketNumber, 40);
      if (!ticketNumber) {
        skippedMissingTicket += 1;
        continue;
      }

      const rawStatus = cleanStr(row.Status, 40);
      const mappedStatus = !rawStatus
        ? 'UPDATED'
        : STATUS_MAP.get(rawStatus.toUpperCase()) ||
          (COMPLAINT_STATUSES.includes(rawStatus.toUpperCase())
            ? rawStatus.toUpperCase()
            : null);

      if (!mappedStatus) {
        unknownStatuses.set(
          rawStatus,
          (unknownStatuses.get(rawStatus) || 0) + 1
        );
        continue;
      }

      const parsedDate = parseSaniiroDate(row.CreatedOn);
      if (!parsedDate) badDates += 1;
      const logDate = parsedDate || new Date();

      statusCounts[mappedStatus] = (statusCounts[mappedStatus] || 0) + 1;

      docs.push({
        ticketNumber,
        serialNumber: cleanStr(row.SerialNumber, 80) || 'N/A',
        status: mappedStatus,
        changedBy: cleanStr(row.CreatedBy, 100) || 'Admin',
        date: logDate,
        ipAddress: cleanStr(row.IpAddress, 64) || '127.0.0.1',
        remarks: '',
        createdAt: logDate,
        updatedAt: logDate,
      });
    }

    start += rows.length;
    draw += 1;
    if (start % 10000 === 0 || rows.length < STATUS_LOG_PAGE_SIZE) {
      console.log(`Fetched ${start} status log rows...`);
    }
    if (recordsFiltered > 0 && start >= recordsFiltered) break;
  }

  return {
    docs,
    stats: {
      recordsTotal,
      recordsFiltered,
      preparedLogs: docs.length,
      badDates,
      skippedMissingTicket,
      statusCounts,
      unknownStatuses: Object.fromEntries(unknownStatuses),
    },
  };
}

async function runImport() {
  const options = parseArgs(process.argv);
  if (!options.username || !options.password) {
    throw new Error(
      'Missing Saniiro credentials. Pass --username=... --password=... or set SANIIRO_USERNAME / SANIIRO_PASSWORD.'
    );
  }

  const jar = createCookieJar();
  await loginToSaniiro(jar, options.username, options.password);
  console.log('Authenticated with Saniiro portal.');

  let customerResult = null;
  let logResult = null;

  if (!options.logsOnly) {
    customerResult = await fetchAndParseCustomers(jar);
    console.log('Customer Headers:', customerResult.headers);
    console.log('Customer Stats:', customerResult.stats);
  }

  if (!options.customersOnly) {
    logResult = await fetchAllStatusLogs(jar);
    console.log('StatusLog Stats:', logResult.stats);
  }

  if (options.dryRun) {
    console.log('Dry-run complete. No database changes were made.');
    return;
  }

  await connectDatabase();

  if (customerResult) {
    if (options.replace) {
      await Customer.deleteMany({});
    }
    let inserted = 0;
    let existing = 0;
    for (let i = 0; i < customerResult.docs.length; i += BATCH_SIZE) {
      const batch = customerResult.docs.slice(i, i + BATCH_SIZE);
      const ops = batch.map((doc) => ({
        updateOne: {
          filter: { phone: doc.phone },
          update: { $setOnInsert: doc },
          upsert: true,
        },
      }));
      const res = await Customer.collection.bulkWrite(ops, { ordered: false });
      const batchInserted = res.upsertedCount || 0;
      inserted += batchInserted;
      existing += batch.length - batchInserted;
    }
    const total = await Customer.countDocuments();
    console.log(
      `Customers import: inserted=${inserted}, alreadyExisted=${existing}, collectionTotal=${total}`
    );
  }

  if (logResult) {
    if (options.replace) {
      await StatusLog.deleteMany({});
    }
    const existingCount = await StatusLog.countDocuments();
    if (existingCount === 0) {
      let inserted = 0;
      for (let i = 0; i < logResult.docs.length; i += BATCH_SIZE) {
        const batch = logResult.docs.slice(i, i + BATCH_SIZE);
        const res = await StatusLog.collection.insertMany(batch, {
          ordered: false,
        });
        inserted += res.insertedCount || batch.length;
        if (inserted % 10000 === 0 || inserted === logResult.docs.length) {
          console.log(`Inserted ${inserted}/${logResult.docs.length} logs...`);
        }
      }
    } else {
      let inserted = 0;
      let existing = 0;
      for (let i = 0; i < logResult.docs.length; i += BATCH_SIZE) {
        const batch = logResult.docs.slice(i, i + BATCH_SIZE);
        const ops = batch.map((doc) => ({
          updateOne: {
            filter: {
              ticketNumber: doc.ticketNumber,
              date: doc.date,
              status: doc.status,
              changedBy: doc.changedBy,
            },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }));
        const res = await StatusLog.collection.bulkWrite(ops, { ordered: false });
        const batchInserted = res.upsertedCount || 0;
        inserted += batchInserted;
        existing += batch.length - batchInserted;
      }
      console.log(
        `StatusLogs upsert: inserted=${inserted}, alreadyExisted=${existing}`
      );
    }
    const totalLogs = await StatusLog.countDocuments();
    console.log(`StatusLogs collectionTotal=${totalLogs}`);
  }

  await mongoose.disconnect();
  console.log('Customers & StatusLogs migration complete.');
}

runImport().catch(async (error) => {
  console.error('Saniiro customers/logs import failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
