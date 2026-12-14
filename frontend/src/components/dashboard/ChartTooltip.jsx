// What appears when the mouse is over a bar. Recharts passes in:
//   active  - true while hovering a bar
//   payload - the hovered bar's data (payload[0].value is the number)
//   label   - the bar's name on the axis
// describe(value, label) returns the sentence to show, e.g. "3 incidents on 14 Dec".
function ChartTooltip({ active, payload, label, describe }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-md">
      {describe(payload[0].value, label)}
    </div>
  );
}

export default ChartTooltip;
