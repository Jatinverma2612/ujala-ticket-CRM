import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

let cachedLogo = null;

function formatReportDate(value) {
  if (!value) return '';
  const str = String(value).trim();
  if (!str) return '';

  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoDateMatch) {
    return `${isoDateMatch[3]}/${isoDateMatch[2]}/${isoDateMatch[1]}`;
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;

  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatChargeType(complaint) {
  const raw = String(complaint.chargeType || '').trim();
  const upper = raw.toUpperCase();
  let label = raw || 'FOC';

  if (upper === 'CHARGEABLE' || upper === 'ON_CHARGE') {
    label = 'On Charge Basis';
  } else if (upper === 'FOC') {
    label = 'FOC';
  }

  const amount = Number(complaint.chargeAmount || 0);
  return amount > 0 ? `${label} (INR ${amount.toFixed(2)})` : label;
}

function formatAddress(complaint) {
  const baseStreet = (
    complaint.address ||
    [complaint.flatNo, complaint.galiNo, complaint.place]
      .filter(Boolean)
      .join(', ')
  ).trim();
  const baseLower = baseStreet.toLowerCase();

  const extraParts = [
    complaint.area,
    complaint.landmark,
    complaint.district,
    complaint.state,
    complaint.pincode,
    complaint.country || 'India',
  ]
    .map((p) => (p ? String(p).trim() : ''))
    .filter((p) => p && !baseLower.includes(p.toLowerCase()));

  return [baseStreet, ...extraParts].filter(Boolean).join(', ');
}

function loadLogoImage() {
  if (cachedLogo) return Promise.resolve(cachedLogo);

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          cachedLogo = {
            dataUrl: canvas.toDataURL('image/png'),
            width: canvas.width,
            height: canvas.height,
          };
          resolve(cachedLogo);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = '/Ujala_template_logo.png';
    } catch {
      resolve(null);
    }
  });
}

export async function downloadJobSlipPdf(complaint) {
  if (!complaint || !complaint.ticketNumber) {
    throw new Error('Ticket details are missing for Job Slip generation.');
  }

  const logo = await loadLogoImage();
  const doc = new jsPDF('p', 'pt', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;

  if (logo?.dataUrl && logo.width && logo.height) {
    const maxW = 122;
    const maxH = 64;
    const scale = Math.min(maxW / logo.width, maxH / logo.height);
    const drawW = logo.width * scale;
    const drawH = logo.height * scale;
    doc.addImage(logo.dataUrl, 'PNG', marginX + 18, 28, drawW, drawH);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(210, 32, 39);
    doc.text('UJALA', marginX + 18, 62);
  }

  const rightX = pageWidth - marginX;
  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('UJALA', rightX, 42, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text('GST No:08AEBFS0722C1ZK,', rightX, 55, { align: 'right' });
  doc.text(
    'F-40, ROAD NO. 2, VKIA, SIKAR ROAD, Jaipur, Rajasthan',
    rightX,
    67,
    { align: 'right' }
  );
  doc.text('Phone: +91-7688989019 (M)', rightX, 79, { align: 'right' });
  doc.text('E-mail: superpowerenergy20@gmail.com', rightX, 91, {
    align: 'right',
  });

  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('DETAILED ISSUE COMPLAINT REPORT', pageWidth / 2, 122, {
    align: 'center',
  });

  const complaintDt = formatReportDate(complaint.complaintDate);
  const purchaseDt = formatReportDate(complaint.purchaseDate);
  const creationDt = complaintDt || formatReportDate(new Date());
  const reasonsText = complaint.reasons?.length
    ? complaint.reasons.join(', ')
    : '';
  const solutionText = complaint.solutions?.length
    ? complaint.solutions.join(', ')
    : '';

  autoTable(doc, {
    startY: 136,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [31, 41, 55],
      fillColor: [255, 255, 255],
      lineColor: [209, 213, 219],
      lineWidth: 0.6,
      cellPadding: { top: 5, right: 6, bottom: 5, left: 6 },
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 110, textColor: [55, 65, 81] },
      1: { cellWidth: 165 },
      2: { cellWidth: 95, textColor: [55, 65, 81] },
      3: { cellWidth: pageWidth - marginX * 2 - 370 },
    },
    body: [
      [
        'Transaction No.',
        complaint.ticketNumber || '',
        'Complaint Date',
        complaintDt,
      ],
      [
        'Serial No.',
        complaint.serialNumber || '',
        'Purchase Date',
        purchaseDt,
      ],
      [
        {
          content: 'Customer Name',
          rowSpan: 2,
          styles: { valign: 'middle' },
        },
        {
          content: complaint.customerName || '',
          rowSpan: 2,
          styles: { valign: 'middle' },
        },
        'Contact No',
        complaint.phone || '',
      ],
      ['Email', complaint.email || ''],
      [
        'Item/Model Name',
        complaint.itemName || '',
        'Purchase Place',
        complaint.purchaseFrom || '',
      ],
      [
        'Charge Type',
        formatChargeType(complaint),
        'Proof',
        complaint.purchaseProof || '',
      ],
      [
        'Address',
        {
          content: formatAddress(complaint),
          colSpan: 3,
        },
      ],
      [
        {
          content: `Description:${complaint.description ? ` ${complaint.description}` : ''}`,
          colSpan: 4,
          styles: { minCellHeight: 24, valign: 'middle' },
        },
      ],
      [
        {
          content: `Reasons:${reasonsText ? ` ${reasonsText}` : ''}`,
          colSpan: 4,
          styles: { minCellHeight: 24, valign: 'middle' },
        },
      ],
      [
        {
          content: `Solution:${solutionText ? ` ${solutionText}` : ''}`,
          colSpan: 4,
          styles: { minCellHeight: 24, valign: 'middle' },
        },
      ],
      [
        {
          content: '',
          colSpan: 4,
          styles: { minCellHeight: 118 },
        },
      ],
    ],
    didDrawCell: (data) => {
      const isTermsRow = data.row.index === 10 && data.column.index === 0;
      if (!isTermsRow) return;

      const { x, y, width, height } = data.cell;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(31, 41, 55);
      doc.text('Terms and Conditions:', x + 6, y + 14);
      doc.text(`Creation date: ${creationDt}`, x + 6, y + height - 8);
      doc.text("Client's Sign (with Seal)", x + width - 6, y + height - 8, {
        align: 'right',
      });
    },
  });

  const finalY = doc.lastAutoTable.finalY + 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(55, 65, 81);
  doc.text(
    'This is a computer generated copy therefore no signature required.',
    pageWidth / 2,
    finalY,
    { align: 'center' }
  );

  const safeTicket = String(complaint.ticketNumber).replace(/[^\w-]/g, '_');
  doc.save(`Ujala_JobSlip_${safeTicket}.pdf`);
}
