import { Link } from 'react-router';

// One headline number. Clicking it opens the page with the matching list.
// isAlert: draws attention (red) when the number needs action, e.g. services that are down.
function StatTile({ label, value, linkTo, isAlert = false }) {
  const showAlert = isAlert && value > 0;

  return (
    <Link
      to={linkTo}
      className={`block rounded-lg border bg-white p-4 shadow-sm hover:border-blue-300 ${showAlert ? 'border-red-300' : 'border-slate-200'}`}
    >
      <p className="text-sm text-slate-600">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${showAlert ? 'text-red-600' : 'text-slate-900'}`}>{value}</p>
      {/* The words carry the warning too, so it never depends on seeing red. */}
      {showAlert && <p className="mt-1 text-xs font-medium text-red-600">Needs attention</p>}
    </Link>
  );
}

export default StatTile;
