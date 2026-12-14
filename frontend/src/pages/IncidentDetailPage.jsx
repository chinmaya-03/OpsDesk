import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { fetchIncidentById } from '../api/incidents.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import AssignEngineer from '../components/incidents/AssignEngineer.jsx';
import CommentSection from '../components/incidents/CommentSection.jsx';
import EditIncidentForm from '../components/incidents/EditIncidentForm.jsx';
import IncidentInfo from '../components/incidents/IncidentInfo.jsx';
import StatusActions from '../components/incidents/StatusActions.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useSocketEvent } from '../hooks/useSocketEvent.js';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { canAssignIncident, canEditIncident } from '../utils/incidentPermissions.js';

// 400 means the id in the URL is not a valid id; 404 means there is no such incident
// (or this user may not see it). For the user, both simply mean "not found".
const getLoadErrorMessage = (error) => {
  if (error.response) {
    const status = error.response.status;
    if (status === 400 || status === 404) {
      return 'Incident not found.';
    }
  }
  return getErrorMessage(error);
};

function IncidentDetailPage() {
  const { id } = useParams(); // the :id part of /incidents/:id
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  let pageTitle = 'Incident';
  if (incident) {
    pageTitle = `${incident.incidentNumber}: ${incident.title}`;
  }
  usePageTitle(pageTitle);

  // When someone else changes THIS incident, load it again so the page is up to date.
  // (Our own changes already update the page through handleIncidentUpdated.)
  const [refreshCount, setRefreshCount] = useState(0);
  useSocketEvent('incident:updated', (payload) => {
    const isThisIncident = payload.incident.id === id;
    const isSomeoneElse = payload.actorId !== user._id;
    if (isThisIncident && isSomeoneElse) {
      setRefreshCount((count) => count + 1);
    }
  });

  useEffect(() => {
    let isCancelled = false;

    fetchIncidentById(id)
      .then((loadedIncident) => {
        if (isCancelled) {
          return;
        }
        setIncident(loadedIncident);
        setLoadErrorMessage('');
        setLoadedId(id);
      })
      .catch((error) => {
        if (isCancelled) {
          return;
        }
        setIncident(null);
        setLoadErrorMessage(getLoadErrorMessage(error));
        setLoadedId(id);
      });

    return () => {
      isCancelled = true;
    };
  }, [id, refreshCount]);

  const isLoading = loadedId !== id;

  if (isLoading) {
    return <p className="text-slate-500">Loading incident...</p>;
  }

  // The API answers 404 both for missing incidents and for ones this user may not see.
  if (incident === null) {
    return (
      <div className="space-y-4">
        <ErrorAlert message={loadErrorMessage} />
        <Link to="/incidents" className="text-sm text-blue-700 hover:underline">
          &larr; Back to incidents
        </Link>
      </div>
    );
  }

  // Every action (status, assign, comment, edit) gets the updated incident back from
  // the API and hands it to this function, so the whole page shows the new state.
  const handleIncidentUpdated = (updatedIncident) => {
    setIncident(updatedIncident);
  };

  const showEditButton = canEditIncident(incident, user) && !isEditing;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/incidents" className="text-sm text-blue-700 hover:underline">
          &larr; Back to incidents
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm text-slate-500">{incident.incidentNumber}</p>
            <h1 className="text-2xl font-semibold">{incident.title}</h1>
            <div className="mt-2 flex gap-2">
              <PriorityBadge priority={incident.priority} />
              <StatusBadge status={incident.status} />
            </div>
          </div>
          {showEditButton && (
            <Button variant="secondary" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left, wide column: what happened and the conversation */}
        <div className="space-y-6 lg:col-span-2">
          {isEditing ? (
            <EditIncidentForm incident={incident} onUpdated={handleIncidentUpdated} onClose={() => setIsEditing(false)} />
          ) : (
            <Card title="Description">
              <p className="whitespace-pre-wrap text-sm text-slate-800">{incident.description}</p>
            </Card>
          )}

          <CommentSection incident={incident} onUpdated={handleIncidentUpdated} />
        </div>

        {/* Right, narrow column: facts and actions */}
        <div className="space-y-6">
          <Card title="Actions">
            <div className="space-y-5">
              <StatusActions incident={incident} user={user} onUpdated={handleIncidentUpdated} />
              {canAssignIncident(incident, user) && (
                <AssignEngineer incident={incident} onUpdated={handleIncidentUpdated} />
              )}
            </div>
          </Card>

          <IncidentInfo incident={incident} />
        </div>
      </div>
    </div>
  );
}

export default IncidentDetailPage;
