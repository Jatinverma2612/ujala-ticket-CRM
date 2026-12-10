import { RotateCcw, Search } from 'lucide-react';
import { useCrmData } from '../../../context/CrmDataContext';
import SearchableSelect from '../../../components/common/SearchableSelect';
import MultiSelectDropdown from '../../../components/common/MultiSelectDropdown';

export default function ComplaintFilterPanel({
  filters,
  onChange,
  onClear,
  onClose,
}) {
  const {
    items,
    serviceStations,
    technicians,
    purchasePlaces,
    reasons,
    solutions,
  } = useCrmData();

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900">
          Advanced Complaint Filters
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-gray-500 hover:text-gray-700 cursor-pointer"
        >
          Hide Panel
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Category
          </label>
          <SearchableSelect
            options={items.map((i) => ({
              value: i.name,
              label: i.name,
              sublabel: i.code,
            }))}
            value={filters.itemName}
            onChange={(val) => onChange('itemName', val)}
            placeholder="All Categories"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Service Station
          </label>
          <SearchableSelect
            options={serviceStations.map((s) => ({
              value: s.code,
              label: `${s.name} [${s.code}]`,
            }))}
            value={filters.stationCode}
            onChange={(val) => onChange('stationCode', val)}
            placeholder="All Stations"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => onChange('status', e.target.value)}
            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="CLOSED">Closed</option>
            <option value="RE_OPEN">Re-Open</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Technician
          </label>
          <SearchableSelect
            options={technicians.map((t) => ({
              value: t.name,
              label: t.name,
              sublabel: `Stn ${t.stationCode}`,
            }))}
            value={filters.technician}
            onChange={(val) => onChange('technician', val)}
            placeholder="All Technicians"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Purchase Place / Store
          </label>
          <SearchableSelect
            options={purchasePlaces.map((p) => ({
              value: p.name,
              label: p.name,
              sublabel: p.code,
            }))}
            value={filters.purchaseFrom}
            onChange={(val) => onChange('purchaseFrom', val)}
            placeholder="All Purchase Places"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={filters.fromDate}
              onChange={(e) => onChange('fromDate', e.target.value)}
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={filters.toDate}
              onChange={(e) => onChange('toDate', e.target.value)}
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            />
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Reason (Multi-Select)
            </label>
            <MultiSelectDropdown
              options={reasons.map((r) => ({
                value: r.name,
                label: r.name,
                sublabel: r.code,
              }))}
              values={filters.reasons}
              onChange={(vals) => onChange('reasons', vals)}
              placeholder="Select multiple reasons..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Solution (Multi-Select)
            </label>
            <MultiSelectDropdown
              options={solutions.map((s) => ({
                value: s.name,
                label: s.name,
                sublabel: s.code,
              }))}
              values={filters.solutions}
              onChange={(vals) => onChange('solutions', vals)}
              placeholder="Select multiple solutions..."
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-500 text-gray-900 rounded-lg text-xs font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-lg text-xs font-semibold cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
}
