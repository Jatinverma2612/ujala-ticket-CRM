import { useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import { HISTORICAL_BASELINE_STATS } from '../../data/mockCrmData';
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

export default function Dashboard() {
  const { complaints, dataLoading, dataError, retryLoad } = useCrmData();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
  };

  const { counts, chartsData, techRows } = useMemo(() => {
    const hasDateFilter = Boolean(filters.fromDate || filters.toDate);

    const filteredComplaints = complaints.filter((c) => {
      if (
        filters.stationCode !== 'all' &&
        c.serviceStationCode !== filters.stationCode
      ) {
        return false;
      }
      if (
        filters.technician !== 'all' &&
        c.assignedTechnician !== filters.technician
      ) {
        return false;
      }
      if (filters.status !== 'all' && c.status !== filters.status) {
        return false;
      }
      if (filters.fromDate && c.complaintDate < filters.fromDate) {
        return false;
      }
      if (filters.toDate && c.complaintDate > filters.toDate) {
        return false;
      }
      return true;
    });

    const techMap = new Map();
    if (!hasDateFilter) {
      HISTORICAL_BASELINE_STATS.forEach((row) => {
        if (
          filters.stationCode !== 'all' &&
          row.stationCode !== filters.stationCode
        ) {
          return;
        }
        if (
          filters.technician !== 'all' &&
          row.technician !== filters.technician
        ) {
          return;
        }
        const openVal =
          filters.status === 'all' || filters.status === 'OPEN' ? row.open : 0;
        const pendingVal =
          filters.status === 'all' || filters.status === 'PENDING'
            ? row.pending
            : 0;
        const inProgressVal =
          filters.status === 'all' || filters.status === 'IN_PROGRESS'
            ? row.inProgress
            : 0;
        const closedVal =
          filters.status === 'all' || filters.status === 'CLOSED'
            ? row.closed
            : 0;

        techMap.set(row.technician, {
          technician: row.technician,
          stationCode: row.stationCode,
          open: openVal,
          pending: pendingVal,
          inProgress: inProgressVal,
          closed: closedVal,
        });
      });
    } else {
      filteredComplaints.forEach((c) => {
        const key = c.assignedTechnician || 'UNASSIGNED';
        const existing = techMap.get(key) || {
          technician: key,
          stationCode: c.serviceStationCode,
          open: 0,
          pending: 0,
          inProgress: 0,
          closed: 0,
        };
        if (c.status === 'OPEN') existing.open += 1;
        if (c.status === 'PENDING') existing.pending += 1;
        if (c.status === 'IN_PROGRESS') existing.inProgress += 1;
        if (c.status === 'CLOSED') existing.closed += 1;
        techMap.set(key, existing);
      });
    }

    const computedTechRows = Array.from(techMap.values()).map((r) => ({
      ...r,
      rowTotal: r.open + r.pending + r.inProgress + r.closed,
    }));

    const totals = computedTechRows.reduce(
      (acc, r) => ({
        open: acc.open + r.open,
        pending: acc.pending + r.pending,
        inProgress: acc.inProgress + r.inProgress,
        closed: acc.closed + r.closed,
      }),
      { open: 0, pending: 0, inProgress: 0, closed: 0 }
    );

    const todayStr = new Date().toISOString().slice(0, 10);
    const monthPrefix = todayStr.slice(0, 7);
    const todayCounts = { OPEN: 0, PENDING: 0, IN_PROGRESS: 0, CLOSED: 0 };
    const monthCounts = { OPEN: 0, PENDING: 0, IN_PROGRESS: 0, CLOSED: 0 };

    filteredComplaints.forEach((c) => {
      if (c.complaintDate === todayStr && todayCounts[c.status] !== undefined) {
        todayCounts[c.status] += 1;
      }
      if (
        c.complaintDate.startsWith(monthPrefix) &&
        monthCounts[c.status] !== undefined
      ) {
        monthCounts[c.status] += 1;
      }
    });

    const yearScale = hasDateFilter ? 0 : 1;
    const charts = {
      today: [
        { status: 'Open', period: todayCounts.OPEN, overall: totals.open },
        { status: 'Pending', period: todayCounts.PENDING, overall: totals.pending },
        {
          status: 'In Progress',
          period: todayCounts.IN_PROGRESS,
          overall: totals.inProgress,
        },
        { status: 'Closed', period: todayCounts.CLOSED, overall: totals.closed },
      ],
      month: [
        {
          status: 'Open',
          period: monthCounts.OPEN + (hasDateFilter ? 0 : 14),
          overall: totals.open,
        },
        {
          status: 'Pending',
          period: monthCounts.PENDING + (hasDateFilter ? 0 : 4),
          overall: totals.pending,
        },
        {
          status: 'In Progress',
          period: monthCounts.IN_PROGRESS + (hasDateFilter ? 0 : 6),
          overall: totals.inProgress,
        },
        {
          status: 'Closed',
          period: monthCounts.CLOSED + (hasDateFilter ? 0 : 382),
          overall: totals.closed,
        },
      ],
      year: [
        { status: 'Open', period: totals.open, overall: totals.open },
        { status: 'Pending', period: totals.pending, overall: totals.pending },
        {
          status: 'In Progress',
          period: totals.inProgress,
          overall: totals.inProgress,
        },
        {
          status: 'Closed',
          period: yearScale ? Math.round(totals.closed * 0.36) : totals.closed,
          overall: totals.closed,
        },
      ],
    };

    return {
      counts: totals,
      chartsData: charts,
      techRows: computedTechRows,
    };
  }, [complaints, filters]);

  return (
    <div className="space-y-4">
      {/* Compact Header with Filter Toggle */}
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

      {/* Row 1: 4 Pastel-Tinted Bordered Status KPI Cards */}
      <AsyncStateWrapper
        loading={dataLoading}
        error={dataError}
        onRetry={retryLoad}
        loadingText="Loading dashboard metrics..."
      >
        <div className="space-y-4">
          <StatusKPICards counts={counts} />

          <PeriodBarCharts chartsData={chartsData} />

          <TechnicianStatsTable rows={techRows} totalClosed={counts.closed} />
        </div>
      </AsyncStateWrapper>
    </div>
  );
}
