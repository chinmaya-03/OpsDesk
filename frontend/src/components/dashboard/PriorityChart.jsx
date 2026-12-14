import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { INCIDENT_PRIORITIES } from '../../constants/incidents.js';
import ChartDataTable from './ChartDataTable.jsx';
import ChartTooltip from './ChartTooltip.jsx';
import { AXIS_TICK_STYLE, CHART_COLORS, MAX_BAR_THICKNESS } from './chartStyle.js';

const describeBar = (count, priorityLabel) => {
  if (count === 1) {
    return `1 active ${priorityLabel} incident`;
  }
  return `${count} active ${priorityLabel} incidents`;
};

// Horizontal bars: one per priority, kept in P1 -> P4 order (the order means something).
// countsByPriority: { P1: 2, P2: 0, P3: 5, P4: 1 }
function PriorityChart({ countsByPriority }) {
  const data = INCIDENT_PRIORITIES.map((priority) => ({
    priority: priority.value,
    count: countsByPriority[priority.value],
  }));

  return (
    <div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} />
          <XAxis type="number" allowDecimals={false} tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="priority" width={36} tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: '#f1f5f9' }} content={<ChartTooltip describe={describeBar} />} />
          {/* radius: square where the bar starts (left), 4px round at its end (right) */}
          <Bar dataKey="count" fill={CHART_COLORS.bar} maxBarSize={MAX_BAR_THICKNESS} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="count" position="right" fill={CHART_COLORS.labelText} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <ChartDataTable
        caption="Active incidents by priority"
        labelHeading="Priority"
        valueHeading="Active incidents"
        rows={data.map((item) => ({ label: item.priority, value: item.count }))}
      />
    </div>
  );
}

export default PriorityChart;
