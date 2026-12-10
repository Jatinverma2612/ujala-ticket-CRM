import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Generates a printable Job Slip PDF for field technicians and customer handover.
 */
export function downloadJobSlipPdf(complaint) {
  const doc = new jsPDF('p', 'pt', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(91, 24, 155);
  doc.rect(0, 0, pageWidth, 74, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('UJALA CARE CRM — SERVICE JOB SLIP', 36, 34);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Ujala Pump Company | Service Station: ${complaint.serviceStationName || ''} [${complaint.serviceStationCode || ''}]`,
    36,
    54
  );

  // Ticket Info Box
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`Ticket No: ${complaint.ticketNumber}`, 36, 102);
  doc.setFont('helvetica', 'normal');
  doc.text(`Complaint Date: ${complaint.complaintDate || '-'}`, 36, 120);
  doc.text(`Status: ${complaint.status || 'OPEN'}`, 320, 102);
  doc.text(`Priority: ${complaint.priority || 'MEDIUM'}`, 320, 120);

  autoTable(doc, {
    startY: 140,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [91, 24, 155], textColor: 255 },
    head: [['Section', 'Details']],
    body: [
      ['Customer Name', complaint.customerName || '-'],
      ['Mobile Number', complaint.phone || '-'],
      [
        'Full Address',
        [
          complaint.address,
          complaint.area,
          complaint.district,
          complaint.state,
          complaint.pincode,
        ]
          .filter(Boolean)
          .join(', ') || '-',
      ],
      ['Pump Model / Item', `${complaint.itemName || '-'} (${complaint.itemCode || ''})`],
      ['Serial Number', complaint.serialNumber || '-'],
      [
        'Purchase Details',
        `${complaint.purchaseFrom || '-'} | Date: ${complaint.purchaseDate || '-'} | Proof: ${complaint.purchaseProof || '-'}`,
      ],
      [
        'Warranty Status',
        `${complaint.warrantyStatus || 'AUTO'} (${complaint.warrantyMonths || 12} Months${complaint.warrantyExpiryDate ? ` | Valid Till: ${complaint.warrantyExpiryDate}` : ''})`,
      ],
      [
        'Fault Reason(s)',
        complaint.reasons?.length ? complaint.reasons.join(', ') : '-',
      ],
      ['Complaint Description', complaint.description || '-'],
      ['Assigned Technician', complaint.assignedTechnician || 'Unassigned'],
      [
        'Solution / Work Done',
        complaint.solutions?.length ? complaint.solutions.join(', ') : 'Pending Field Visit',
      ],
      [
        'Charges',
        `${complaint.chargeType || 'FOC'} — INR ${Number(complaint.chargeAmount || 0).toFixed(2)}`,
      ],
      ['Remarks', complaint.remarks || '-'],
    ],
  });

  const finalY = doc.lastAutoTable.finalY + 42;
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text('Technician Signature: ________________________', 36, finalY);
  doc.text('Customer Signature: ________________________', 330, finalY);

  const safeTicket = String(complaint.ticketNumber || 'job-slip').replace(
    /[^\w-]/g,
    '_'
  );
  doc.save(`Ujala_JobSlip_${safeTicket}.pdf`);
}
