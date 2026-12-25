import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPLAINT_STATUSES } from '../models/index.js';
import {
  escapeRegex,
  parseIsoDateString,
  sanitizeString,
} from '../utils/validation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_LOGO_PATH = path.resolve(
  __dirname,
  '../../../frontend/public/Ujala_template_logo.png'
);

export function applyRoleScopeFilter(filter, user) {
  if (!user) return;
  if (user.role === 'station_lead' && user.stationCode) {
    filter.serviceStationCode = user.stationCode;
  } else if (user.role === 'technician') {
    filter.assignedTechnician = user.name;
  }
}

export function assertRoleCanAccessComplaint(complaint, user) {
  if (!user) return false;
  if (user.role === 'station_lead' && user.stationCode) {
    return complaint.serviceStationCode === user.stationCode;
  }
  if (user.role === 'technician') {
    return complaint.assignedTechnician === user.name;
  }
  return true;
}

/**
 * Builds an allow-listed Mongo filter for complaint queries, exports, and dashboard analytics.
 */
export function buildComplaintFilter(query = {}, user = null) {
  const filter = {};
  applyRoleScopeFilter(filter, user);

  const rawStatus = sanitizeString(query.status, 30);
  if (rawStatus && rawStatus !== 'all' && COMPLAINT_STATUSES.includes(rawStatus)) {
    filter.status = rawStatus;
  }

  const stationCode = sanitizeString(query.stationCode, 20);
  if (stationCode && stationCode !== 'all' && !filter.serviceStationCode) {
    filter.serviceStationCode = stationCode;
  }

  const itemName = sanitizeString(query.itemName, 150);
  if (itemName) filter.itemName = itemName;

  const technician = sanitizeString(query.technician, 120);
  if (technician && technician !== 'all' && !filter.assignedTechnician) {
    filter.assignedTechnician = technician;
  }

  const purchaseFrom = sanitizeString(query.purchaseFrom, 150);
  if (purchaseFrom) filter.purchaseFrom = purchaseFrom;

  if (typeof query.reasons === 'string' && query.reasons.trim()) {
    const reasonList = query.reasons
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);
    if (reasonList.length > 0) filter.reasons = { $in: reasonList };
  }

  if (typeof query.solutions === 'string' && query.solutions.trim()) {
    const solutionList = query.solutions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (solutionList.length > 0) filter.solutions = { $in: solutionList };
  }

  const fromDate = parseIsoDateString(query.fromDate);
  const toDate = parseIsoDateString(query.toDate);
  if (fromDate || toDate) {
    filter.complaintDate = {};
    if (fromDate) filter.complaintDate.$gte = fromDate;
    if (toDate) filter.complaintDate.$lte = toDate;
  }

  const search = sanitizeString(query.search, 100);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { ticketNumber: pattern },
      { serialNumber: pattern },
      { customerName: pattern },
      { phone: pattern },
      { email: pattern },
      { address: pattern },
      { area: pattern },
      { district: pattern },
      { pincode: pattern },
    ];
  }

  return filter;
}

function formatReportDate(value) {
  if (!value) return '';
  const str = String(value).trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return `${String(d.getDate()).padStart(2, '0')}/${String(
    d.getMonth() + 1
  ).padStart(2, '0')}/${d.getFullYear()}`;
}

function formatReportAddress(complaint) {
  const baseStreet = (
    complaint.address ||
    [complaint.flatNo, complaint.galiNo, complaint.place]
      .filter(Boolean)
      .join(', ')
  ).trim();
  const baseLower = baseStreet.toLowerCase();

  const extra = [
    complaint.area,
    complaint.landmark,
    complaint.district,
    complaint.state,
    complaint.pincode,
    complaint.country || 'India',
  ]
    .map((p) => (p ? String(p).trim() : ''))
    .filter((p) => p && !baseLower.includes(p.toLowerCase()));

  return [baseStreet, ...extra].filter(Boolean).join(', ');
}

function formatChargeLabel(complaint) {
  const label =
    complaint.chargeType === 'ON_CHARGE' ? 'On Charge Basis' : 'FOC';
  const amount = Number(complaint.chargeAmount || 0);
  return amount > 0 ? `${label} (INR ${amount.toFixed(2)})` : label;
}

/**
 * Prevents Excel CSV/formula injection by prefixing formula trigger characters.
 */
function sanitizeSpreadsheetCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export async function generateJobSlipPdfBuffer(complaint) {
  const { default: PDFDocument } = await import('pdfkit');
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width;
      const marginX = 40;
      const contentWidth = pageWidth - marginX * 2;

      if (fs.existsSync(STATIC_LOGO_PATH)) {
        doc.image(STATIC_LOGO_PATH, marginX + 14, 28, {
          fit: [120, 62],
        });
      } else {
        doc
          .font('Helvetica-Bold')
          .fontSize(22)
          .fillColor('#d22027')
          .text('UJALA', marginX + 14, 42);
      }

      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor('#111827')
        .text('UJALA', marginX, 34, { width: contentWidth, align: 'right' });

      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#374151')
        .text('GST No:08AEBFS0722C1ZK,', marginX, 51, {
          width: contentWidth,
          align: 'right',
        })
        .text(
          'F-40, ROAD NO. 2, VKIA, SIKAR ROAD, Jaipur, Rajasthan',
          marginX,
          63,
          { width: contentWidth, align: 'right' }
        )
        .text('Phone: +91-7688989019 (M)', marginX, 75, {
          width: contentWidth,
          align: 'right',
        })
        .text('E-mail: superpowerenergy20@gmail.com', marginX, 87, {
          width: contentWidth,
          align: 'right',
        });

      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#111827')
        .text('DETAILED ISSUE COMPLAINT REPORT', marginX, 118, {
          width: contentWidth,
          align: 'center',
        });

      const col1 = 105;
      const col2 = 165;
      const col3 = 95;
      const col4 = contentWidth - col1 - col2 - col3;
      const x0 = marginX;
      const x1 = x0 + col1;
      const x2 = x1 + col2;
      const x3 = x2 + col3;
      let y = 138;

      const drawCell = (x, top, w, h, text, opts = {}) => {
        doc
          .lineWidth(0.6)
          .strokeColor('#d1d5db')
          .rect(x, top, w, h)
          .stroke();
        if (text) {
          doc
            .font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(8.5)
            .fillColor(opts.color || '#1f2937')
            .text(text, x + 6, top + (opts.padTop ?? 7), {
              width: w - 12,
              align: opts.align || 'left',
            });
        }
      };

      const drawPairRow = (l1, v1, l2, v2, h = 24) => {
        drawCell(x0, y, col1, h, l1, { color: '#374151' });
        drawCell(x1, y, col2, h, v1);
        drawCell(x2, y, col3, h, l2, { color: '#374151' });
        drawCell(x3, y, col4, h, v2);
        y += h;
      };

      const complaintDt = formatReportDate(complaint.complaintDate);
      const purchaseDt = formatReportDate(complaint.purchaseDate);
      const creationDt = complaintDt || formatReportDate(new Date());

      drawPairRow(
        'Transaction No.',
        complaint.ticketNumber || '',
        'Complaint Date',
        complaintDt
      );
      drawPairRow(
        'Serial No.',
        complaint.serialNumber || '',
        'Purchase Date',
        purchaseDt
      );

      // Customer Name spans 2 rows paired with Contact No and Email
      const dualRowH = 44;
      drawCell(x0, y, col1, dualRowH, 'Customer Name', {
        color: '#374151',
        padTop: 16,
      });
      drawCell(x1, y, col2, dualRowH, complaint.customerName || '', {
        padTop: 16,
      });
      drawCell(x2, y, col3, 22, 'Contact No', { color: '#374151', padTop: 6 });
      drawCell(x3, y, col4, 22, complaint.phone || '', { padTop: 6 });
      drawCell(x2, y + 22, col3, 22, 'Email', { color: '#374151', padTop: 6 });
      drawCell(x3, y + 22, col4, 22, complaint.email || '', { padTop: 6 });
      y += dualRowH;

      drawPairRow(
        'Item/Model Name',
        complaint.itemName || '',
        'Purchase Place',
        complaint.purchaseFrom || ''
      );
      drawPairRow(
        'Charge Type',
        formatChargeLabel(complaint),
        'Proof',
        complaint.purchaseProof || ''
      );

      const fullAddr = formatReportAddress(complaint);
      const addrHeight = Math.max(
        26,
        doc.heightOfString(fullAddr || '-', { width: col2 + col3 + col4 - 12 }) +
          14
      );
      drawCell(x0, y, col1, addrHeight, 'Address', { color: '#374151' });
      drawCell(x1, y, col2 + col3 + col4, addrHeight, fullAddr);
      y += addrHeight;

      const fullRows = [
        `Description:${complaint.description ? ` ${complaint.description}` : ''}`,
        `Reasons:${complaint.reasons?.length ? ` ${complaint.reasons.join(', ')}` : ''}`,
        `Solution:${complaint.solutions?.length ? ` ${complaint.solutions.join(', ')}` : ''}`,
      ];

      for (const text of fullRows) {
        const rowH = Math.max(
          26,
          doc.heightOfString(text, { width: contentWidth - 12 }) + 14
        );
        drawCell(x0, y, contentWidth, rowH, text);
        y += rowH;
      }

      const termsHeight = 115;
      drawCell(x0, y, contentWidth, termsHeight, '');
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#1f2937')
        .text('Terms and Conditions:', x0 + 6, y + 8)
        .text(`Creation date: ${creationDt}`, x0 + 6, y + termsHeight - 16)
        .text("Client's Sign (with Seal)", x0, y + termsHeight - 16, {
          width: contentWidth - 6,
          align: 'right',
        });
      y += termsHeight;

      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#374151')
        .text(
          'This is a computer generated copy therefore no signature required.',
          marginX,
          y + 12,
          { width: contentWidth, align: 'center' }
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export async function generateComplaintsWorkbookBuffer(complaints) {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Ujala Care CRM';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Complaints');
  sheet.columns = [
    { header: 'No', key: 'no', width: 8 },
    { header: 'Ticket No', key: 'ticketNumber', width: 22 },
    { header: 'Complaint Dt', key: 'complaintDate', width: 14 },
    { header: 'Customer Name', key: 'customerName', width: 22 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'Category / Item', key: 'itemName', width: 22 },
    { header: 'Serial No', key: 'serialNumber', width: 18 },
    { header: 'Purchase From', key: 'purchaseFrom', width: 22 },
    { header: 'Purchase Dt', key: 'purchaseDate', width: 14 },
    { header: 'Address', key: 'address', width: 32 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Service Station', key: 'serviceStationName', width: 18 },
    { header: 'Reasons', key: 'reasons', width: 26 },
    { header: 'Assigned To', key: 'assignedTechnician', width: 18 },
    { header: 'Solutions', key: 'solutions', width: 26 },
    { header: 'Solution Date', key: 'solutionDate', width: 14 },
    { header: 'Charge Type', key: 'chargeType', width: 14 },
    { header: 'Charge Amount', key: 'chargeAmount', width: 14 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF5B189B' },
  };

  complaints.forEach((c, idx) => {
    sheet.addRow({
      no: idx + 1,
      ticketNumber: sanitizeSpreadsheetCell(c.ticketNumber),
      complaintDate: sanitizeSpreadsheetCell(c.complaintDate),
      customerName: sanitizeSpreadsheetCell(c.customerName),
      phone: sanitizeSpreadsheetCell(c.phone),
      itemName: sanitizeSpreadsheetCell(c.itemName),
      serialNumber: sanitizeSpreadsheetCell(c.serialNumber),
      purchaseFrom: sanitizeSpreadsheetCell(c.purchaseFrom),
      purchaseDate: sanitizeSpreadsheetCell(c.purchaseDate),
      address: sanitizeSpreadsheetCell(
        [c.address, c.district, c.pincode].filter(Boolean).join(', ')
      ),
      status: sanitizeSpreadsheetCell(c.status),
      serviceStationName: sanitizeSpreadsheetCell(c.serviceStationName),
      reasons: sanitizeSpreadsheetCell((c.reasons || []).join(', ')),
      assignedTechnician: sanitizeSpreadsheetCell(
        c.assignedTechnician || 'Unassigned'
      ),
      solutions: sanitizeSpreadsheetCell((c.solutions || []).join(', ')),
      solutionDate: sanitizeSpreadsheetCell(c.solutionDate),
      chargeType: sanitizeSpreadsheetCell(c.chargeType || 'FOC'),
      chargeAmount: Number(c.chargeAmount || 0),
    });
  });

  return workbook.xlsx.writeBuffer();
}
