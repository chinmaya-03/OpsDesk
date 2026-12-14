import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartDataTable from './ChartDataTable.jsx';
import ChartTooltip from './ChartTooltip.jsx';
import { AXIS_TICK_STYLE, CHART_COLORS, MAX_BAR_THICKNESS } from './chartStyle.js';

const shortDayFormatter = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

// '2026-12-14' -> '14 Dec'. Adding T00:00 makes the browser read it as a local date.
const formatDay = (isoDate) => {
  return shortDayFormatter.format(new Date(`${isoDate}T00:00:00`));
};

const describeColumn = (count, dayLabel) => {
  if (count === 1) {
    return `1 incident on ${dayLabel}`;
  }
  return `${count} incidents on ${dayLabel}`;
};

// One column per day. No number on every column (that gets noisy); hover shows the exact count.
// days: [{ date: '2026-12-14', count: 3 }, ...] oldest first
function DailyIncidentsChart({ days }) {
  const data = days.map((day) => ({
    day: formatDay(day.date),
    count: day.count,
  }));

  return (
    <div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis dataKey="day" tick={AXIS_TICK_STYLE} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis allowDecimals={false} width={32} tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: '#f1f5f9' }} content={<ChartTooltip describe={describeColumn} />} />
          {/* radius: 4px round at the top, square at the bottom (the baseline) */}
          <Bar dataKey="count" fill={CHART_COLORS.bar} maxBarSize={MAX_BAR_THICKNESS} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      <ChartDataTable
        caption="New incidents per day, last 14 days"
        labelHeading="Day"
        valueHeading="New incidents"
        rows={data.map((item) => ({ label: item.day, value: item.count }))}
      />
    </div>
  );
}

export default DailyIncidentsChart;
