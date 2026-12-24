import { Complaint } from '../models/index.js';
import { buildComplaintFilter } from '../services/exportService.js';

function getIstDateStrings() {
  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  return {
    todayStr,
    monthPrefix: todayStr.slice(0, 7),
    yearPrefix: todayStr.slice(0, 4),
  };
}

function mapStatusCounts(rows = []) {
  const counts = {
    OPEN: 0,
    PENDING: 0,
    IN_PROGRESS: 0,
    CLOSED: 0,
  };
  for (const row of rows) {
    if (!row?._id) continue;
    const key = row._id === 'RE_OPEN' ? 'OPEN' : row._id;
    if (Object.prototype.hasOwnProperty.call(counts, key)) {
      counts[key] += row.count || 0;
    }
  }
  return counts;
}

function buildChartSeries(periodCounts, overallTotals) {
  return [
    { status: 'Open', period: periodCounts.OPEN, overall: overallTotals.open },
    {
      status: 'Pending',
      period: periodCounts.PENDING,
      overall: overallTotals.pending,
    },
    {
      status: 'In Progress',
      period: periodCounts.IN_PROGRESS,
      overall: overallTotals.inProgress,
    },
    {
      status: 'Closed',
      period: periodCounts.CLOSED,
      overall: overallTotals.closed,
    },
  ];
}

export async function getDashboardSummary(req, res, next) {
  try {
    const matchFilter = buildComplaintFilter(req.query, req.user);
    const { todayStr, monthPrefix, yearPrefix } = getIstDateStrings();

    const [result] = await Complaint.aggregate([
      { $match: matchFilter },
      {
        $facet: {
          overallByStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ],
          todayByStatus: [
            { $match: { complaintDate: todayStr } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ],
          monthByStatus: [
            { $match: { complaintDate: { $regex: `^${monthPrefix}` } } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ],
          yearByStatus: [
            { $match: { complaintDate: { $regex: `^${yearPrefix}` } } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ],
          byTechnician: [
            {
              $group: {
                _id: {
                  technician: {
                    $cond: [
                      {
                        $or: [
                          { $eq: ['$assignedTechnician', ''] },
                          { $eq: ['$assignedTechnician', null] },
                        ],
                      },
                      'UNASSIGNED',
                      '$assignedTechnician',
                    ],
                  },
                  stationCode: '$serviceStationCode',
                },
                open: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['OPEN', 'RE_OPEN']] }, 1, 0],
                  },
                },
                pending: {
                  $sum: { $cond: [{ $eq: ['$status', 'PENDING'] }, 1, 0] },
                },
                inProgress: {
                  $sum: { $cond: [{ $eq: ['$status', 'IN_PROGRESS'] }, 1, 0] },
                },
                closed: {
                  $sum: { $cond: [{ $eq: ['$status', 'CLOSED'] }, 1, 0] },
                },
              },
            },
            { $sort: { closed: -1, '_id.technician': 1 } },
          ],
        },
      },
    ]);

    const overall = mapStatusCounts(result?.overallByStatus);
    const counts = {
      open: overall.OPEN,
      pending: overall.PENDING,
      inProgress: overall.IN_PROGRESS,
      closed: overall.CLOSED,
    };

    const today = mapStatusCounts(result?.todayByStatus);
    const month = mapStatusCounts(result?.monthByStatus);
    const year = mapStatusCounts(result?.yearByStatus);

    const chartsData = {
      today: buildChartSeries(today, counts),
      month: buildChartSeries(month, counts),
      year: buildChartSeries(year, counts),
    };

    const techRows = (result?.byTechnician || []).map((row) => {
      const open = row.open || 0;
      const pending = row.pending || 0;
      const inProgress = row.inProgress || 0;
      const closed = row.closed || 0;
      return {
        technician: row._id?.technician || 'UNASSIGNED',
        stationCode: row._id?.stationCode || '-',
        open,
        pending,
        inProgress,
        closed,
        rowTotal: open + pending + inProgress + closed,
      };
    });

    return res.json({
      success: true,
      counts,
      chartsData,
      techRows,
    });
  } catch (error) {
    return next(error);
  }
}
