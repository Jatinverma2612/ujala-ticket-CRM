import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  RotateCcw,
  ArrowUpDown,
  Power,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { useCrmData } from '../../../context/CrmDataContext';
import AsyncStateWrapper from '../../../components/common/AsyncStateWrapper';
import TableExportButtons from '../../../components/common/TableExportButtons';
import ConfirmationModal from '../../../components/common/ConfirmationModal';
import MultiSelectDropdown from '../../../components/common/MultiSelectDropdown';

/**
 * Shared CRUD layout for Management Master tables (Items, Reasons, Solutions,
 * Technicians, Purchase Places, Service Stations) matching Saniiro's inline
 * quick-add form + ujala-management-system's Tailwind table design.
 */
export default function MasterCrudPage({
  title,
  subtitle,
  exportName,
  records,
  setRecords,
  fields,
  extraColumns = [],
  buildNewRecord,
  showStatusColumn = true,
  allowToggleActive = true,
}) {
  const { hasPermission } = useAuth();
  const { dataLoading, dataError, retryLoad } = useCrmData();
  const canEdit = hasPermission('management:edit');

  const getInitialForm = () =>
    fields.reduce((acc, f) => {
      acc[f.name] = f.defaultValue ?? (f.type === 'multiselect' ? [] : '');
      return acc;
    }, {});

  const [form, setForm] = useState(getInitialForm);
  const [editingId, setEditingId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const resetForm = () => {
    setForm(getInitialForm());
    setEditingId(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSaving) return;

    for (const f of fields) {
      if (f.required && !String(form[f.name] ?? '').trim()) {
        toast.error(`${f.label} is required.`);
        return;
      }
    }

    setIsSaving(true);
    try {
      if (editingId) {
        setRecords((prev) =>
          prev.map((item) =>
            item.id === editingId ? { ...item, ...form } : item
          )
        );
        toast.success(`${title} record updated`);
        resetForm();
      } else {
        const created = buildNewRecord
          ? buildNewRecord(form, records)
          : {
              ...form,
              id: `rec-${Date.now()}`,
              active: true,
              createdAt: new Date().toISOString(),
            };
        setRecords((prev) => [created, ...prev]);
        toast.success(`Added to ${title}`);
        resetForm();
      }
    } catch (err) {
      toast.error(err?.message || `Failed to save ${title} record`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditClick = (row) => {
    const next = getInitialForm();
    fields.forEach((f) => {
      next[f.name] = row[f.name] ?? next[f.name];
    });
    setForm(next);
    setEditingId(row.id);
  };

  const toggleActive = (row) => {
    try {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, active: !item.active } : item
        )
      );
      toast.success(
        `${row.name} marked ${row.active ? 'Inactive' : 'Active'}`
      );
    } catch (err) {
      toast.error(err?.message || 'Failed to update status');
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    try {
      setRecords((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) resetForm();
      toast.success(`${deleteTarget.name} removed`);
    } catch (err) {
      toast.error(err?.message || 'Failed to delete record');
    }
  };

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter((rec) =>
      Object.values(rec)
        .flat()
        .filter((v) => typeof v === 'string' || typeof v === 'number')
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [records, searchQuery]);

  const exportRows = useMemo(
    () =>
      filteredData.map((r, idx) => {
        const out = { 'Sr.No': idx + 1 };
        fields.forEach((f) => {
          const val = r[f.name];
          out[f.label] = Array.isArray(val) ? val.join(', ') : val ?? '';
        });
        out.Status = r.active ? 'Active' : 'Inactive';
        return out;
      }),
    [filteredData, fields]
  );

  const columns = useMemo(
    () => [
      {
        id: 'srNo',
        header: 'Sr.No',
        cell: (info) => (
          <span className="text-xs font-semibold text-gray-500">
            {info.row.index + 1}
          </span>
        ),
      },
      ...extraColumns,
      ...(showStatusColumn
        ? [
            {
              accessorKey: 'active',
              header: 'Status',
              cell: (info) => (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    info.getValue()
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-gray-100 text-gray-500 border-gray-200'
                  }`}
                >
                  {info.getValue() ? 'Active' : 'Inactive'}
                </span>
              ),
            },
          ]
        : []),
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: 'Actions',
              cell: (info) => {
                const row = info.row.original;
                return (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditClick(row)}
                      className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                      title="Edit"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {allowToggleActive && (
                      <button
                        type="button"
                        onClick={() => toggleActive(row)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          row.active
                            ? 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                        title={row.active ? 'Deactivate' : 'Activate'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(row)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              },
            },
          ]
        : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canEdit, extraColumns]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
      </div>

      {/* Inline Quick-Add / Edit Form */}
      {canEdit && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            {fields.map((f) => (
              <div
                key={f.name}
                className={f.colSpan === 2 ? 'sm:col-span-2' : ''}
              >
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {f.label}{' '}
                  {f.required && <span className="text-rose-500">*</span>}
                </label>

                {f.type === 'select' ? (
                  <select
                    value={form[f.name]}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [f.name]: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
                  >
                    {(f.options || []).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === 'multiselect' ? (
                  <MultiSelectDropdown
                    options={f.options || []}
                    values={form[f.name] || []}
                    onChange={(vals) =>
                      setForm((prev) => ({ ...prev, [f.name]: vals }))
                    }
                    placeholder={f.placeholder || 'Select...'}
                  />
                ) : (
                  <input
                    type={f.type || 'text'}
                    value={form[f.name]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [f.name]:
                          f.type === 'number'
                            ? Number(e.target.value)
                            : e.target.value,
                      }))
                    }
                    placeholder={f.placeholder || ''}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
                    required={f.required}
                  />
                )}
              </div>
            ))}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : editingId ? 'Update' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-medium cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <AsyncStateWrapper
        loading={dataLoading}
        error={dataError}
        onRetry={retryLoad}
        loadingText={`Loading ${title.toLowerCase()}...`}
      >
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TableExportButtons
            exportName={exportName}
            exportData={exportRows}
          />

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${title}...`}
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
                    className="py-8 text-center text-sm text-gray-400"
                  >
                    No records found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-gray-50/70 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 text-xs text-gray-700">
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
          <span>Total: {filteredData.length} entries</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="font-semibold">
              {table.getState().pagination.pageIndex + 1} /{' '}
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

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Master Record"
        message={`Remove "${deleteTarget?.name}" from ${title}? Historical tickets remain intact.`}
        confirmText="Delete"
      />
    </div>
  );
}
