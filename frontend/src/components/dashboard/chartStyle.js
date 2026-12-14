// Shared look for every chart, so they all match.
// The bar color was checked with a color validator (contrast and color-blind safety).
export const CHART_COLORS = {
  bar: '#257de0', // the one data color
  grid: '#e2e8f0', // light gray hairlines (Tailwind slate-200)
  axisText: '#64748b', // secondary text (Tailwind slate-500)
  labelText: '#1e293b', // primary text for values (Tailwind slate-800)
};

// Bars stay thin and never fill their whole slot.
export const MAX_BAR_THICKNESS = 24;

export const AXIS_TICK_STYLE = { fill: CHART_COLORS.axisText, fontSize: 12 };
