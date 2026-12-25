import * as XLSX from 'xlsx';
import { FileSpreadsheet } from 'lucide-react';
import { toast } from 'react-hot-toast';

/**
 * Reusable Excel table export button shared across Complaint, Customer, and Master tables.
 */
export default function TableExportButtons({
  exportName = 'Ujala_Report',
  exportData = [],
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
    </div>
  );
}
