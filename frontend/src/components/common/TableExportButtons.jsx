import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';

/**
 * Reusable Excel & PDF table export buttons matching ujala-management-system.
 */
export default function TableExportButtons({
  exportName = 'Ujala_Report',
  exportData = [],
  exportHeaders = null,
  pdfOrientation = 'l',
  onExcelExport = null,
}) {
  const handleExcelExport = () => {
    if (!exportData || exportData.length === 0) {
      toast.error('No records available to export.');
      return;
    }
    try {
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Data');
      XLSX.writeFile(wb, `${exportName}.xlsx`);
      toast.success('Exported to Excel');
    } catch {
      toast.error('Failed to export Excel file.');
    }
  };

  const handlePdfExport = () => {
    if (!exportData || exportData.length === 0) {
      toast.error('No records available to export.');
      return;
    }
    try {
      const doc = new jsPDF(pdfOrientation, 'pt', 'a4');
      const head = exportHeaders
        ? [exportHeaders]
        : [Object.keys(exportData[0])];
      const body = exportData.map((row) => Object.values(row));

      autoTable(doc, {
        head,
        body,
        theme: 'grid',
        styles: { fontSize: 7.5 },
        headStyles: { fillColor: [91, 24, 155] },
      });
      doc.save(`${exportName}.pdf`);
      toast.success('Exported to PDF');
    } catch {
      toast.error('Failed to export PDF file.');
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onExcelExport || handleExcelExport}
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        title="Export to Excel"
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>Excel Export</span>
      </button>

      <button
        type="button"
        onClick={handlePdfExport}
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        title="Export to PDF"
      >
        <FileText className="w-4 h-4" />
        <span>PDF</span>
      </button>
    </div>
  );
}
