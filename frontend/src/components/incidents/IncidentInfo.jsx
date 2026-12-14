import Card from '../Card.jsx';
import PriorityBadge from '../PriorityBadge.jsx';
import StatusBadge from '../StatusBadge.jsx';
import { getCategoryLabel } from '../../constants/incidents.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { getAssigneeText, getReporterText } from '../../utils/incidentText.js';

function InfoRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right text-slate-800">{children}</dd>
    </div>
  );
}

// The "Details" box on the right side of the incident page.
function IncidentInfo({ incident }) {
  return (
    <Card title="Details">
      <dl className="divide-y divide-slate-100 text-sm">
        <InfoRow label="Status">
          <StatusBadge status={incident.status} />
        </InfoRow>
        <InfoRow label="Priority">
          <PriorityBadge priority={incident.priority} />
        </InfoRow>
        <InfoRow label="Category">{getCategoryLabel(incident.category)}</InfoRow>
        <InfoRow label="Reported by">{getReporterText(incident)}</InfoRow>
        <InfoRow label="Assigned to">{getAssigneeText(incident)}</InfoRow>
        <InfoRow label="Created">{formatDateTime(incident.createdAt)}</InfoRow>

        {incident.resolvedAt && <InfoRow label="Resolved">{formatDateTime(incident.resolvedAt)}</InfoRow>}
        {incident.closedAt && <InfoRow label="Closed">{formatDateTime(incident.closedAt)}</InfoRow>}
      </dl>
    </Card>
  );
}

export default IncidentInfo;
