import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table';
import { Search, ArrowUpDown } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import AsyncStateWrapper from '../../components/common/AsyncStateWrapper';
import { StatusBadge } from '../../components/common/StatusBadge';

function formatLogDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${dd}-${mm}-${yyyy} ${time}`;
}

export default function StatusLogsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sorting, setSorting] = useState([{ id: 'date', desc: true }]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 100 });
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const dateSortDir =
    sorting.find((s) => s.id === 'date')?.desc === false ? 'asc' : 'desc';

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.pageIndex + 1,
        limit: pagination.pageSize,
        sort: dateSortDir,
      };
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await axiosClient.get('/status-logs', { params });
      setRows(res.data?.data || []);
      setTotalCount(res.data?.pagination?.total || 0);
      setTotalPages(res.data?.pagination?.totalPages || 1);
    } catch (err) {
      setError(err?.message || 'Failed to load status logs.');
    } finally {
      setLoading(false);
    }
  }, [pagination, debouncedSearch, dateSortDir]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns = useMemo(
    () => [
      {
        id: 'srNo',
        header: 'Sr.No',
        enableSorting: false,
        cell: (info) => (
          <span className="text-xs font-semibold text-gray-500">
            {pagination.pageIndex * pagination.pageSize + info.row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: 'serialNumber',
        header: 'Serial Number',
        enableSorting: false,
        cell: (info) => (
          <span className="text-xs font-mono text-gray-800 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      },
      {
        accessorKey: 'ticketNumber',
        header: 'Ticket Number',
        enableSorting: false,
        cell: (info) => (
          <span className="text-xs font-mono font-bold text-[#4d55f5] whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        enableSorting: false,
        cell: (info) => <StatusBadge status={info.getValue()} />,
      },
      {
        accessorKey: 'changedBy',
        header: 'Create By',
        enableSorting: false,
        cell: (info) => (
          <span className="text-xs font-semibold text-gray-900 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      },
      {
        accessorKey: 'date',
        header: 'Date',
        cell: (info) => (
          <span className="text-xs text-gray-600 whitespace-nowrap">
            {formatLogDate(info.getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'ipAddress',
        header: 'Last IP',
        enableSorting: false,
        cell: (info) => (
          <span className="text-xs font-mono text-gray-500 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      },
    ],
    [pagination.pageIndex, pagination.pageSize]
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, pagination },
    manualPagination: true,
    pageCount: totalPages,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const startEntry =
    totalCount === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const endEntry = Math.min(
    (pagination.pageIndex + 1) * pagination.pageSize,
    totalCount
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Status Logger
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Comprehensive list of status.
        </p>
      </div>

      <AsyncStateWrapper
        loading={loading && rows.length === 0}
        error={error}
        onRetry={fetchLogs}
        loadingText="Loading status logs..."
      >
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span>Show</span>
              <select
                value={pagination.pageSize}
                onChange={(e) =>
                  setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })
                }
                className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
              >
                {[100, 150, 250, 500, 1000].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }}
                placeholder="Serial Or Ticket Number"
                className="w-full pl-9 pr-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 border-b border-gray-200">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((header) => (
                      <th
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                        className={`px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap select-none ${
                          header.column.getCanSort() ? 'cursor-pointer' : ''
                        }`}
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
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="py-10 text-center text-sm text-gray-400"
                    >
                      No status logs found.
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/70">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-2.5">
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

          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>
              Showing {startEntry} to {endEntry} of{' '}
              {totalCount.toLocaleString('en-IN')} entries
              {loading && rows.length > 0 ? ' (updating...)' : ''}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={pagination.pageIndex === 0 || loading}
                className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-semibold">
                {pagination.pageIndex + 1} / {Math.max(totalPages, 1)}
              </span>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={pagination.pageIndex + 1 >= totalPages || loading}
                className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </AsyncStateWrapper>
    </div>
  );
}
