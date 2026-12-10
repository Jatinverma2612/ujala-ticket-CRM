import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1.5 border border-gray-800">
      <p className="font-bold text-gray-300 border-b border-gray-700 pb-1">
        {label}
      </p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <span className="text-blue-300 font-medium">{entry.name}:</span>
          <span className="font-bold text-white">
            {Number(entry.value || 0).toLocaleString('en-IN')}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Matches ujala-management-system's SalesTrendChart white card UI
 * while rendering Saniiro's 3 period comparisons (Today's, This Month, This Year).
 */
function PeriodChartCard({ title, subtitle, badgeText, badgeClasses, barColor, data }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeClasses}`}
        >
          {badgeText}
        </span>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#f1f5f9"
            />
            <XAxis
              dataKey="status"
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => Number(v).toLocaleString('en-IN')}
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar
              name="Period Count"
              dataKey="period"
              fill={barColor}
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
            />
            <Bar
              name="Overall Total"
              dataKey="overall"
              fill="#e2e8f0"
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function PeriodBarCharts({ chartsData }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PeriodChartCard
        title="Today's Complaints"
        subtitle="Today vs overall volume"
        badgeText="Today's"
        badgeClasses="bg-rose-50 text-rose-600 border-rose-100"
        barColor="#EF4444"
        data={chartsData.today}
      />
      <PeriodChartCard
        title="This Month"
        subtitle="Monthly vs overall volume"
        badgeText="Monthly"
        badgeClasses="bg-sky-50 text-sky-600 border-sky-100"
        barColor="#0EA5E9"
        data={chartsData.month}
      />
      <PeriodChartCard
        title="This Year"
        subtitle="Yearly vs overall volume"
        badgeText="Yearly"
        badgeClasses="bg-purple-50 text-[#5b189b] border-purple-100"
        barColor="#7C3AED"
        data={chartsData.year}
      />
    </div>
  );
}
