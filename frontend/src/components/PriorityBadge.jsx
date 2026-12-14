const PRIORITY_COLORS = {
  P1: 'bg-red-600 text-white',
  P2: 'bg-orange-100 text-orange-800',
  P3: 'bg-yellow-100 text-yellow-800',
  P4: 'bg-slate-100 text-slate-700',
};

function PriorityBadge({ priority }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${PRIORITY_COLORS[priority]}`}>
      {priority}
    </span>
  );
}

export default PriorityBadge;
