import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table';
import { CheckCircle2, ArrowUpDown } from 'lucide-react';

function StatProgressCell({ count, total, barColor }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="min-w-[110px]">
      <div className="flex items-center justify-between text-xs font-semibold text-gray-800 mb-1">
        <span>{count.toLocaleString('en-IN')}</span>
        <span className="text-gray-400">({pct}%)</span>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

/**
 * Matches ujala-management-system's RecentOrdersTable clean white card UI
 * while providing Saniiro's Technician Statistics (Open / Pending / Progress / Closed).
 */
export default function TechnicianStatsTable({ rows, totalClosed }) {
  const [sorting, setSorting] = useState([{ id: 'closed', desc: true }]);

  const columns = useMemo(
    () => [
      {
        accessorKey: 'technician',
        header: 'NAME',
        cell: (info) => (
          <div>
            <div className="font-bold text-gray-900 text-xs sm:text-sm">
              {info.getValue()}
            </div>
            <div className="text-[11px] text-gray-400">
              Station {info.row.original.stationCode}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'open',
        header: 'OPEN',
        cell: (info) => (
          <StatProgressCell
            count={info.getValue()}
            total={info.row.original.rowTotal}
            barColor="#7C3AED"
          />
        ),
      },
      {
        accessorKey: 'pending',
        header: 'PENDING',
        cell: (info) => (
          <StatProgressCell
            count={info.getValue()}
            total={info.row.original.rowTotal}
            barColor="#F59E0B"
          />
        ),
      },
      {
        accessorKey: 'inProgress',
        header: 'PROGRESS',
        cell: (info) => (
          <StatProgressCell
            count={info.getValue()}
            total={info.row.original.rowTotal}
            barColor="#0EA5E9"
          />
        ),
      },
      {
        accessorKey: 'closed',
        header: 'CLOSED',
        cell: (info) => (
          <StatProgressCell
            count={info.getValue()}
            total={info.row.original.rowTotal}
            barColor="#10B981"
          />
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">
            Technician Statistics
          </h3>
          <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{totalClosed.toLocaleString('en-IN')} done till now</span>
          </p>
        </div>
        <span className="text-xs text-gray-400">
          Click column headers to sort workload
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-gray-100 text-gray-400 uppercase text-[11px] font-semibold"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="py-2.5 px-3 cursor-pointer select-none hover:text-gray-700"
                  >
                    <div className="inline-flex items-center gap-1">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      <ArrowUpDown className="w-3 h-3 text-gray-300" />
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-50">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-8 text-center text-sm text-gray-400"
                >
                  No technician statistics match the active filters.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-gray-50/50 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="py-3 px-3">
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
    </div>
  );
}
