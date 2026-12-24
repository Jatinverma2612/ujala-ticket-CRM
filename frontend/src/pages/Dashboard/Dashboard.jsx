import { useCallback, useEffect, useState } from 'react';
import { Filter } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useCrmData } from '../../context/CrmDataContext';
import AsyncStateWrapper from '../../components/common/AsyncStateWrapper';
import DashboardFilters from './components/DashboardFilters';
import StatusKPICards from './components/StatusKPICards';
import PeriodBarCharts from './components/PeriodBarCharts';
import TechnicianStatsTable from './components/TechnicianStatsTable';

const INITIAL_FILTERS = {
  stationCode: 'all',
  technician: 'all',
  status: 'all',
  fromDate: '',
  toDate: '',
};

const EMPTY_SUMMARY = {
  counts: { open: 0, pending: 0, inProgress: 0, closed: 0 },
  chartsData: {
    today: [
      { status: 'Open', period: 0, overall: 0 },
      { status: 'Pending', period: 0, overall: 0 },
      { status: 'In Progress', period: 0, overall: 0 },
      { status: 'Closed', period: 0, overall: 0 },
    ],
    month: [
      { status: 'Open', period: 0, overall: 0 },
      { status: 'Pending', period: 0, overall: 0 },
      { status: 'In Progress', period: 0, overall: 0 },
      { status: 'Closed', period: 0, overall: 0 },
    ],
    year: [
      { status: 'Open', period: 0, overall: 0 },
      { status: 'Pending', period: 0, overall: 0 },
      { status: 'In Progress', period: 0, overall: 0 },
      { status: 'Closed', period: 0, overall: 0 },
    ],
  },
  techRows: [],
};

export default function Dashboard() {
  const { retryLoad } = useCrmData();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
  };

  const fetchDashboardSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (filters.stationCode !== 'all') params.stationCode = filters.stationCode;
      if (filters.technician !== 'all') params.technician = filters.technician;
      if (filters.status !== 'all') params.status = filters.status;
      if (filters.fromDate) params.fromDate = filters.fromDate;
      if (filters.toDate) params.toDate = filters.toDate;

      const res = await axiosClient.get('/dashboard/summary', { params });
      setSummary({
        counts: res.data?.counts || EMPTY_SUMMARY.counts,
        chartsData: res.data?.chartsData || EMPTY_SUMMARY.chartsData,
        techRows: res.data?.techRows || [],
      });
    } catch (err) {
      setError(err?.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboardSummary();
  }, [fetchDashboardSummary]);

  const handleRetry = () => {
    retryLoad();
    fetchDashboardSummary();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-gray-900 tracking-tight">
          Dashboard
        </h1>

        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
            showFilters
              ? 'bg-[#5b189b] text-white border-[#5b189b]'
              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span>Filters</span>
        </button>
      </div>

      {showFilters && (
        <DashboardFilters
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleReset}
        />
      )}

      <AsyncStateWrapper
        loading={loading}
        error={error}
        onRetry={handleRetry}
        loadingText="Loading dashboard metrics..."
      >
        <div className="space-y-4">
          <StatusKPICards counts={summary.counts} />

          <PeriodBarCharts chartsData={summary.chartsData} />

          <TechnicianStatsTable
            rows={summary.techRows}
            totalClosed={summary.counts.closed}
          />
        </div>
      </AsyncStateWrapper>
    </div>
  );
}
