import { useEffect, useMemo, useState } from 'react';
import { X, Clock, UserCheck, ShieldCheck, Calendar, MapPin } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { StatusBadge } from '../../../components/common/StatusBadge';

function formatTimelineDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${dd}-${mm}-${yyyy}, ${time}`;
}

function formatShortDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatDurationBetween(startStr, endStr) {
  if (!startStr || !endStr) return '';
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '';

  const diffMins = Math.floor((end - start) / 60000);
  if (diffMins < 1) return 'Just after';
  if (diffMins < 60) return `${diffMins} min(s) later`;
  const hours = Math.floor(diffMins / 60);
  if (hours < 24) {
    const mins = diffMins % 60;
    return mins > 0 ? `${hours}h ${mins}m later` : `${hours}h later`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h later` : `${days} day(s) later`;
}

const DOT_COLORS = {
  OPEN: 'bg-blue-500 ring-blue-100',
  PENDING: 'bg-amber-500 ring-amber-100',
  IN_PROGRESS: 'bg-sky-500 ring-sky-100',
  CLOSED: 'bg-emerald-500 ring-emerald-100',
  RE_OPEN: 'bg-rose-500 ring-rose-100',
  UPDATED: 'bg-gray-400 ring-gray-100',
};

export default function ComplaintTimelineDrawer({ complaint, onClose }) {
  const [serverLogs, setServerLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const ticketNumber = complaint?.ticketNumber || '';

  useEffect(() => {
    if (!ticketNumber) {
      setServerLogs([]);
      return undefined;
    }

    let cancelled = false;
    setLogsLoading(true);
    axiosClient
      .get('/status-logs', {
        params: { ticketNumber, sort: 'asc', limit: 100 },
      })
      .then((res) => {
        if (!cancelled) {
          setServerLogs(res.data?.data || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerLogs([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLogsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ticketNumber]);

  const timelineEvents = useMemo(() => {
    if (!complaint) return [];

    if (serverLogs.length > 0) {
      return serverLogs
        .slice()
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }

    // Fallback timeline for legacy/seeded tickets that do not yet have log entries
    const events = [
      {
        id: `fallback-open-${complaint.id}`,
        ticketNumber: complaint.ticketNumber,
        serialNumber: complaint.serialNumber,
        status: complaint.resolvedAt ? 'OPEN' : complaint.status || 'OPEN',
        changedBy: complaint.createdBy || 'Staff',
        date: complaint.createdAt || complaint.complaintDate,
        ipAddress: '-',
        remarks: 'Complaint registered in system.',
      },
    ];

    if (complaint.resolvedAt && complaint.status === 'CLOSED') {
      events.push({
        id: `fallback-close-${complaint.id}`,
        ticketNumber: complaint.ticketNumber,
        serialNumber: complaint.serialNumber,
        status: 'CLOSED',
        changedBy: complaint.assignedTechnician || 'Admin',
        date: complaint.resolvedAt,
        ipAddress: '-',
        remarks:
          complaint.solutions?.length
            ? `Resolved: ${complaint.solutions.join(', ')}`
            : complaint.remarks || 'Complaint closed.',
      });
    }

    return events;
  }, [complaint, serverLogs]);

  if (!complaint) return null;

  const firstEvent = timelineEvents[0];
  const latestEvent = timelineEvents[timelineEvents.length - 1];
  const isClosed = complaint.status === 'CLOSED';

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-end">
      <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col">
        <div className="px-6 py-4 bg-[#5b189b] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>Complaint Activity Timeline</span>
            </h3>
            <p className="text-xs text-white/85 font-mono mt-0.5">
              {complaint.ticketNumber} • {complaint.customerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            aria-label="Close timeline"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 bg-purple-50/60 border-b border-purple-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {complaint.itemName} • S/N: {complaint.serialNumber || '-'}
              </div>
              <div className="text-sm font-bold text-gray-900 mt-0.5">
                {complaint.customerName} ({complaint.phone})
              </div>
            </div>
            <StatusBadge status={complaint.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="bg-white rounded-xl p-3 border border-purple-100">
              <div className="text-[11px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#5b189b]" />
                <span>Date Span</span>
              </div>
              <div className="font-semibold text-gray-800 mt-1">
                From {formatShortDate(firstEvent?.date || complaint.complaintDate)}{' '}
                to{' '}
                {isClosed
                  ? formatShortDate(latestEvent?.date || complaint.resolvedAt)
                  : `${formatShortDate(latestEvent?.date)} (Active)`}
              </div>
            </div>

            <div className="bg-white rounded-xl p-3 border border-purple-100">
              <div className="text-[11px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-[#4d55f5]" />
                <span>Registered / Latest By</span>
              </div>
              <div className="font-semibold text-gray-800 mt-1 truncate">
                {firstEvent?.changedBy || 'Staff'} →{' '}
                {latestEvent?.changedBy || 'Admin'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
              Station: <strong>{complaint.serviceStationName}</strong>
            </span>
            <span>•</span>
            <span>
              Technician:{' '}
              <strong>{complaint.assignedTechnician || 'Unassigned'}</strong>
            </span>
            <span>•</span>
            <span>
              Total Updates: <strong>{timelineEvents.length}</strong>
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {logsLoading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading ticket timeline...
            </div>
          ) : timelineEvents.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">
              No timeline history recorded for this ticket yet.
            </div>
          ) : (
            <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
              {timelineEvents.map((ev, index) => {
                const prevEv = index > 0 ? timelineEvents[index - 1] : null;
                const dotClass = DOT_COLORS[ev.status] || DOT_COLORS.OPEN;
                const isAdminActor = /admin/i.test(ev.changedBy || '');
                const elapsedLabel = prevEv
                  ? formatDurationBetween(prevEv.date, ev.date)
                  : '';

                return (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-6 top-1.5 w-4 h-4 rounded-full ring-4 ${dotClass}`}
                    />

                    <div className="bg-white rounded-xl border border-gray-200/80 p-4 shadow-2xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={ev.status} />
                          <span className="text-[11px] font-semibold text-gray-400">
                            Step {index + 1}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-gray-600">
                          {formatTimelineDateTime(ev.date)}
                        </span>
                      </div>

                      {prevEv && (
                        <div className="text-[11px] text-indigo-700 bg-indigo-50/70 px-2.5 py-1 rounded-md inline-flex flex-wrap items-center gap-1.5 font-medium">
                          <span>
                            From {formatTimelineDateTime(prevEv.date)} to{' '}
                            {formatTimelineDateTime(ev.date)}
                          </span>
                          {elapsedLabel && (
                            <span className="text-indigo-500">
                              ({elapsedLabel})
                            </span>
                          )}
                        </div>
                      )}

                      <p className="text-xs sm:text-sm text-gray-800 leading-relaxed">
                        {ev.remarks || `Status updated to ${ev.status}.`}
                      </p>

                      <div className="pt-1 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                            isAdminActor
                              ? 'bg-purple-50 text-[#5b189b] border border-purple-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {isAdminActor ? (
                            <ShieldCheck className="w-3 h-3" />
                          ) : (
                            <UserCheck className="w-3 h-3" />
                          )}
                          <span>
                            {index === 0 ? 'Registered by' : 'Updated by'}{' '}
                            {ev.changedBy || 'Staff'}
                          </span>
                        </span>

                        {ev.ipAddress && ev.ipAddress !== '-' && (
                          <span className="font-mono text-gray-400">
                            IP: {ev.ipAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-lg text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
