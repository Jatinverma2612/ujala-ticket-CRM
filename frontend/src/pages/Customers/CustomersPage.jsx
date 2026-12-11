import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import { Search, ArrowUpDown } from 'lucide-react';
import { useCrmData } from '../../context/CrmDataContext';
import AsyncStateWrapper from '../../components/common/AsyncStateWrapper';
import TableExportButtons from '../../components/common/TableExportButtons';
import CustomerHistoryDrawer from './components/CustomerHistoryDrawer';

/**
 * Customer Master using ujala-management-system's UI layout & styling
 * with ujala.saniiro.net's 8-column UX (plus fast search, pagination & history).
 */
export default function CustomersPage() {
  const { customers, complaints, dataLoading, dataError, retryLoad } = useCrmData();

  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState([]);
  const [historyCustomer, setHistoryCustomer] = useState(null);

  const enrichedCustomers = useMemo(() => {
    return customers.map((cust) => {
      const linked = complaints.filter(
        (c) => c.phone.replace(/\D/g, '') === cust.phone.replace(/\D/g, '')
      );
      return {
        ...cust,
        linkedComplaints: linked,
      };
    });
  }, [customers, complaints]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return enrichedCustomers;
    return enrichedCustomers.filter((cust) =>
      [
        cust.name,
        cust.phone,
        cust.email,
        cust.address,
        cust.area,
        cust.district,
        cust.state,
        cust.country,
        cust.pincode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [enrichedCustomers, searchQuery]);

  const exportRows = useMemo(
    () =>
      filteredData.map((c, idx) => ({
        'Sr.No': idx + 1,
        Name: c.name,
        Address: [c.address, c.area, c.pincode].filter(Boolean).join(', '),
        District: c.district || '',
        State: c.state || '',
        Country: c.country || 'India',
        Phone: c.phone,
        Email: c.email || '',
      })),
    [filteredData]
  );

  const columns = useMemo(
    () => [
      {
        id: 'srNo',
        header: 'Sr.No',
        cell: (info) => (
          <span className="text-xs font-semibold text-gray-500">
            {info.table.getSortedRowModel().flatRows.indexOf(info.row) + 1}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Name',
        cell: (info) => (
          <button
            type="button"
            onClick={() => setHistoryCustomer(info.row.original)}
            className="text-xs font-bold text-[#4d55f5] hover:underline text-left whitespace-nowrap cursor-pointer"
            title="View customer complaint history"
          >
            {info.getValue()}
          </button>
        ),
      },
      {
        accessorKey: 'address',
        header: 'Address',
        cell: (info) => {
          const full = [
            info.getValue(),
            info.row.original.area,
            info.row.original.pincode,
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <div
              className="max-w-[230px] truncate text-xs text-gray-600"
              title={full}
            >
              {full || '-'}
            </div>
          );
        },
      },
      {
        accessorKey: 'district',
        header: 'District',
        cell: (info) => (
          <span className="text-xs text-gray-700 whitespace-nowrap">
            {info.getValue() || '-'}
          </span>
        ),
      },
      {
        accessorKey: 'state',
        header: 'State',
        cell: (info) => (
          <span className="text-xs text-gray-700 whitespace-nowrap">
            {info.getValue() || '-'}
          </span>
        ),
      },
      {
        accessorKey: 'country',
        header: 'Country',
        cell: (info) => (
          <span className="text-xs text-gray-700 whitespace-nowrap">
            {info.getValue() || 'India'}
          </span>
        ),
      },
      {
        accessorKey: 'phone',
        header: 'Phone',
        cell: (info) => (
          <span className="text-xs font-mono font-semibold text-gray-800 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: (info) => (
          <span className="text-xs text-gray-500 whitespace-nowrap">
            {info.getValue() || '-'}
          </span>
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
    initialState: { pagination: { pageSize: 25 } },
  });

  return (
    <div className="space-y-5">
      {/* Left-aligned Header matching ujala-management-system */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Customer Master
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Comprehensive list of customers, mobile numbers &amp; addresses
          (click any name for complaint history).
        </p>
      </div>

      {/* Table Card */}
      <AsyncStateWrapper
        loading={dataLoading}
        error={dataError}
        onRetry={retryLoad}
        loadingText="Loading customer master..."
      >
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span>Show</span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
              >
                {[25, 50, 100, 250].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>

            <TableExportButtons
              exportName="Ujala_Customer_Master"
              exportData={exportRows}
            />
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Name / Phone / Address / District..."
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
                      className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap cursor-pointer select-none"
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
                    No customers match your search.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-gray-50/70 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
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
            customers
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

      <CustomerHistoryDrawer
        customer={historyCustomer}
        complaints={historyCustomer?.linkedComplaints || []}
        onClose={() => setHistoryCustomer(null)}
      />
    </div>
  );
}
