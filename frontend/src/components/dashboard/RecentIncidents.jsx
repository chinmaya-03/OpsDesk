import { Link } from 'react-router';
import PriorityBadge from '../PriorityBadge.jsx';
import StatusBadge from '../StatusBadge.jsx';
import { formatDateTime } from '../../utils/formatDate.js';

function RecentIncidents({ incidents }) {
  if (incidents.length === 0) {
    return <p className="text-sm text-slate-500">No incidents yet.</p>;
  }

  return (
    <ul className="divide-y divide-slate-100">
      {incidents.map((incident) => (
        <li key={incident._id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <Link to={`/incidents/${incident._id}`} className="block truncate text-sm font-medium text-slate-900 hover:text-blue-700 hover:underline">
              {incident.title}
            </Link>
            <p className="text-xs text-slate-500">
              {incident.incidentNumber} · {formatDateTime(incident.createdAt)}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <PriorityBadge priority={incident.priority} />
            <StatusBadge status={incident.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default RecentIncidents;
