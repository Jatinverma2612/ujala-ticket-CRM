import { Calendar, MapPin, Wrench, Filter, RotateCcw } from 'lucide-react';
import { useCrmData } from '../../../context/CrmDataContext';

export default function DashboardFilters({ filters, onChange, onReset }) {
  const { serviceStations, technicians } = useCrmData();

  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider pr-1">
          <Filter className="w-4 h-4 text-[#5b189b]" />
          <span>Filters</span>
        </div>

        {/* Service Station */}
        <div className="relative flex-1 min-w-[165px]">
          <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={filters.stationCode}
            onChange={(e) => onChange('stationCode', e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            aria-label="Filter by Service Station"
          >
            <option value="all">All Service Stations</option>
            {serviceStations.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name} [{st.code}]
              </option>
            ))}
          </select>
        </div>

        {/* Technician */}
        <div className="relative flex-1 min-w-[165px]">
          <Wrench className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={filters.technician}
            onChange={(e) => onChange('technician', e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            aria-label="Filter by Technician"
          >
            <option value="all">All Technicians</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="min-w-[140px]">
          <select
            value={filters.status}
            onChange={(e) => onChange('status', e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            aria-label="Filter by Status"
          >
            <option value="all">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        {/* From Date */}
        <div className="relative min-w-[150px]">
          <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => onChange('fromDate', e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            title="From Date"
          />
        </div>

        {/* To Date */}
        <div className="relative min-w-[150px]">
          <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => onChange('toDate', e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            title="To Date"
          />
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-medium transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
