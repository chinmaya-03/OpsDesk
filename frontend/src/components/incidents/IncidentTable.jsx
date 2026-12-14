import PriorityBadge from '../PriorityBadge.jsx';
import StatusBadge from '../StatusBadge.jsx';
import { formatDateTime } from '../../utils/formatDate.js';

// Monitoring incidents have no person as reporter, so we show the failed service instead.
const getReporterText = (incident) => {
  if (incident.source === 'monitoring') {
    if (incident.service) {
      return `Monitoring: ${incident.service.name}`;
    }
    return 'Monitoring';
  }

  if (incident.reportedBy) {
    return incident.reportedBy.name;
  }
  return 'Unknown';
};

function IncidentTable({ incidents }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Incident</th>
            <th className="px-4 py-3">Priority</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Reported by</th>
            <th className="px-4 py-3">Assigned to</th>
            <th className="px-4 py-3">Created</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {incidents.map((incident) => (
            <tr key={incident._id} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <div className="font-mono text-xs text-slate-500">{incident.incidentNumber}</div>
                <div className="font-medium text-slate-900">{incident.title}</div>
              </td>
              <td className="px-4 py-3">
                <PriorityBadge priority={incident.priority} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={incident.status} />
              </td>
              <td className="px-4 py-3 text-slate-700">{getReporterText(incident)}</td>
              <td className="px-4 py-3 text-slate-700">
                {incident.assignedTo ? incident.assignedTo.name : <span className="text-slate-400">Unassigned</span>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(incident.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default IncidentTable;
