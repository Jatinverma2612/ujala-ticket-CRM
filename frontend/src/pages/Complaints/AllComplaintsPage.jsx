import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  Plus,
  Filter,
  Search,
  Download,
  Eye,
  MoreHorizontal,
  Info,
  ArrowUpDown,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useCrmData } from '../../context/CrmDataContext';
import AsyncStateWrapper from '../../components/common/AsyncStateWrapper';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import TableExportButtons from '../../components/common/TableExportButtons';
import { downloadJobSlipPdf } from '../../utils/jobSlipPdf';
import ComplaintFilterPanel from './components/ComplaintFilterPanel';
import AdditionalOptionsDrawer from './components/AdditionalOptionsDrawer';
import ComplaintTimelineDrawer from './components/ComplaintTimelineDrawer';

const DEFAULT_FILTERS = {
  itemName: '',
  stationCode: '',
  status: '',
  technician: '',
  purchaseFrom: '',
  reasons: [],
  solutions: [],
  fromDate: '',
  toDate: '',
};

export default function AllComplaintsPage() {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || '';

  const { user, hasPermission } = useAuth();
  const { complaints, dataLoading, dataError, retryLoad } = useCrmData();

  const handleDownloadJobSlip = async (row) => {
    try {
      await downloadJobSlipPdf(row);
    } catch (error) {
      toast.error(error?.message || 'Failed to generate Job Slip PDF.');
    }
  };

  const [showFilters, setShowFilters] = useState(Boolean(initialStatus));
  const [filters, setFilters] = useState({
    ...DEFAULT_FILTERS,
    status: initialStatus,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState([]);
  const [drawerComplaint, setDrawerComplaint] = useState(null);
  const [timelineComplaint, setTimelineComplaint] = useState(null);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchQuery('');
  };

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return complaints.filter((c) => {
      // Role scoping: Technicians see their station/assigned tickets
      if (
        user?.role === 'technician' &&
        c.assignedTechnician &&
        c.assignedTechnician.toLowerCase() !== (user.name || '').toLowerCase()
      ) {
        return false;
      }

      if (filters.itemName && c.itemName !== filters.itemName) return false;
      if (
        filters.stationCode &&
        c.serviceStationCode !== filters.stationCode
      ) {
        return false;
      }
      if (filters.status && c.status !== filters.status) return false;
      if (
        filters.technician &&
        c.assignedTechnician !== filters.technician
      ) {
        return false;
      }
      if (filters.purchaseFrom && c.purchaseFrom !== filters.purchaseFrom) {
        return false;
      }
      if (filters.fromDate && c.complaintDate < filters.fromDate) return false;
      if (filters.toDate && c.complaintDate > filters.toDate) return false;

      if (
        filters.reasons.length > 0 &&
        !filters.reasons.some((r) => (c.reasons || []).includes(r))
      ) {
        return false;
      }

      if (
        filters.solutions.length > 0 &&
        !filters.solutions.some((s) => (c.solutions || []).includes(s))
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          c.ticketNumber,
          c.serialNumber,
          c.customerName,
          c.phone,
          c.email,
          c.address,
          c.area,
          c.district,
          c.pincode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [complaints, filters, searchQuery, user]);

  const exportRows = useMemo(
    () =>
      filteredData.map((c, idx) => ({
        No: idx + 1,
        'Ticket Number': c.ticketNumber,
        'Complaint Date': c.complaintDate,
        'Customer Name': c.customerName,
        Phone: c.phone,
        Category: c.itemName,
        'Serial Number': c.serialNumber,
        'Purchase From': c.purchaseFrom,
        'Purchase Date': c.purchaseDate,
        Address: `${c.address}, ${c.district} ${c.pincode}`.trim(),
        Status: c.status,
        Priority: c.priority,
        'Service Station': c.serviceStationName,
        Reason: (c.reasons || []).join(', '),
        'Assigned To': c.assignedTechnician || 'Unassigned',
        Solution: (c.solutions || []).join(', '),
        'Solution Date': c.solutionDate || '',
        'Charge Type': c.chargeType,
        'Charge Amount': c.chargeAmount,
      })),
    [filteredData]
  );

  const columns = useMemo(
    () => [
      {
        id: 'no',
        header: 'No',
        cell: (info) => (
          <span className="text-xs font-semibold text-gray-500">
            {info.table.getSortedRowModel().flatRows.indexOf(info.row) + 1}
          </span>
        ),
      },
      {
        id: 'opt',
        header: 'Opt',
        cell: (info) => (
          <button
            type="button"
            onClick={() => handleDownloadJobSlip(info.row.original)}
            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors cursor-pointer"
            title="Download PDF Job Slip"
          >
            <Download className="w-4 h-4" />
          </button>
        ),
      },
      {
        accessorKey: 'ticketNumber',
        header: 'Ticket / Complaint Dt',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-[145px]">
              <Link
                to={`/complaints/${row.id}/edit`}
                className="text-xs font-bold text-[#4d55f5] hover:underline font-mono block"
              >
                {row.ticketNumber}
              </Link>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[11px] text-gray-500">
                  {row.complaintDate}
                </span>
                <PriorityBadge priority={row.priority} />
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'customerName',
        header: 'Name / Phone',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-[130px]">
              <div className="text-xs font-semibold text-gray-900">
                {row.customerName}
              </div>
              <div className="text-[11px] text-gray-500 font-mono">
                {row.phone}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'itemName',
        header: 'Category / Serial',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-[135px]">
              <div className="text-xs font-semibold text-gray-800">
                {row.itemName}
              </div>
              <div className="text-[11px] text-gray-500 font-mono">
                {row.serialNumber || 'NIL'}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'purchaseFrom',
        header: 'Purchase From / Dt',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-[130px]">
              <div className="text-xs text-gray-800 font-medium">
                {row.purchaseFrom || '-'}
              </div>
              <div className="text-[11px] text-gray-400">
                {row.purchaseDate || '-'}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'address',
        header: 'Address',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="max-w-[190px] text-xs text-gray-600 line-clamp-2">
              {[row.address, row.district, row.pincode]
                .filter(Boolean)
                .join(', ')}
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: (info) => <StatusBadge status={info.getValue()} />,
      },
      {
        accessorKey: 'serviceStationName',
        header: 'Service St',
        cell: (info) => (
          <span className="text-xs font-semibold text-gray-700 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      },
      {
        id: 'reasons',
        header: 'Reason',
        cell: (info) => (
          <span className="text-xs text-gray-700">
            {info.row.original.reasons?.length
              ? info.row.original.reasons.join(', ')
              : '-'}
          </span>
        ),
      },
      {
        accessorKey: 'assignedTechnician',
        header: 'Assigned To',
        cell: (info) => (
          <span
            className={`text-xs font-semibold whitespace-nowrap ${
              info.getValue() ? 'text-gray-900' : 'text-amber-600'
            }`}
          >
            {info.getValue() || 'Unassigned'}
          </span>
        ),
      },
      {
        id: 'solutions',
        header: 'Solution',
        cell: (info) => (
          <span className="text-xs text-gray-700">
            {info.row.original.solutions?.length
              ? info.row.original.solutions.join(', ')
              : '-'}
          </span>
        ),
      },
      {
        accessorKey: 'solutionDate',
        header: 'Date',
        cell: (info) => (
          <span className="text-xs text-gray-500 whitespace-nowrap">
            {info.getValue() || '-'}
          </span>
        ),
      },
      {
        accessorKey: 'chargeType',
        header: 'Charge Type',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="text-xs whitespace-nowrap">
              <div className="font-semibold text-gray-800">
                {row.chargeType === 'ON_CHARGE' ? 'On Charge' : 'FOC'}
              </div>
              <div className="text-[11px] text-gray-400">
                ₹{Number(row.chargeAmount || 0).toFixed(2)}
              </div>
            </div>
          );
        },
      },
      {
        id: 'view',
        header: 'View',
        cell: (info) => (
          <button
            type="button"
            onClick={() => setTimelineComplaint(info.row.original)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-50 text-[#5b189b] hover:bg-[#5b189b] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            title="View Complaint Timeline"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View</span>
          </button>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        cell: (info) => (
          <button
            type="button"
            onClick={() => setDrawerComplaint(info.row.original)}
            className="p-2 rounded-lg bg-gray-100 hover:bg-[#5b189b] hover:text-white text-gray-700 transition-colors cursor-pointer"
            title="Additional Options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 10 },
    },
  });

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            All Complaints
          </h1>
          <p className="text-sm text-gray-500">
            Manage registered complaints, technician updates, Job Slips &amp;
            exports.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasPermission('complaints:create') && (
            <Link
              to="/complaints/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add New</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
              showFilters
                ? 'bg-[#5b189b] text-white border-[#5b189b]'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      {/* Operational Info Notice matching Saniiro */}
      <div className="bg-purple-50/70 border border-purple-200 rounded-xl px-4 py-3 text-xs text-purple-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#5b189b] flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div>
            1) Search across <strong>Ticket No, Serial No, Address, Mobile, or Email</strong> in real time.
          </div>
          <div>
            2) Click the green <strong>Opt</strong> icon for instant PDF Job Slip download, <strong>View</strong> for full staff/admin status timeline, or <strong>Action (•••)</strong> to update status, technician &amp; charges.
          </div>
        </div>
      </div>

      {/* Collapsible 9-Field Filter Panel */}
      {showFilters && (
        <ComplaintFilterPanel
          filters={filters}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Table Toolbar & Card */}
      <AsyncStateWrapper
        loading={dataLoading}
        error={dataError}
        onRetry={retryLoad}
        loadingText="Loading complaints..."
      >
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span>Show</span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              >
                {[10, 25, 50, 100, 200, 500].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>rows</span>
            </div>

            <TableExportButtons
              exportName="Ujala_Complaints_Export"
              exportData={exportRows}
            />
          </div>

          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ticket No / Serial No / Address / Email / Mobile"
              className="w-full pl-9 pr-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
            />
          </div>
        </div>

        {/* 15-Column Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className="px-3.5 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:text-gray-800"
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {header.column.getCanSort() && (
                          <ArrowUpDown className="w-3 h-3 text-gray-300" />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-10 text-center text-sm text-gray-400"
                  >
                    No complaints match the current search or filters.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-gray-50/70 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3.5 py-3 align-top">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-600">
          <div>
            Showing{' '}
            <span className="font-semibold text-gray-900">
              {filteredData.length === 0
                ? 0
                : table.getState().pagination.pageIndex *
                    table.getState().pagination.pageSize +
                  1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-gray-900">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) *
                  table.getState().pagination.pageSize,
                filteredData.length
              )}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-gray-900">
              {filteredData.length}
            </span>{' '}
            entries
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="px-2 font-semibold text-gray-700">
              Page {table.getState().pagination.pageIndex + 1} of{' '}
              {Math.max(table.getPageCount(), 1)}
            </span>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      </AsyncStateWrapper>

      {/* Additional Option's Slide-Over Drawer */}
      <AdditionalOptionsDrawer
        complaint={drawerComplaint}
        onClose={() => setDrawerComplaint(null)}
      />

      <ComplaintTimelineDrawer
        complaint={timelineComplaint}
        onClose={() => setTimelineComplaint(null)}
      />
    </div>
  );
}
