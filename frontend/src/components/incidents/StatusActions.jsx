import { useState } from 'react';
import { changeIncidentStatus } from '../../api/incidents.js';
import Button from '../Button.jsx';
import ErrorAlert from '../ErrorAlert.jsx';
import { getErrorMessage } from '../../utils/getErrorMessage.js';
import { getAvailableStatusActions } from '../../utils/incidentPermissions.js';

// Tells the user why there are no buttons, instead of showing an empty box.
const getNoActionsMessage = (incident) => {
  if (incident.status === 'closed') {
    return 'This incident is closed.';
  }
  if (incident.status === 'open' && incident.assignedTo === null) {
    return 'Waiting for an engineer to be assigned.';
  }
  return 'There is nothing for you to do here right now.';
};

function StatusActions({ incident, user, onUpdated }) {
  const [errorMessage, setErrorMessage] = useState('');
  // The status we are changing to right now, or null. Used to disable the buttons.
  const [pendingStatus, setPendingStatus] = useState(null);

  const actions = getAvailableStatusActions(incident, user);

  const handleClick = async (newStatus) => {
    setErrorMessage('');
    setPendingStatus(newStatus);

    try {
      const updatedIncident = await changeIncidentStatus(incident._id, newStatus);
      onUpdated(updatedIncident);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
    setPendingStatus(null);
  };

  if (actions.length === 0) {
    return <p className="text-sm text-slate-500">{getNoActionsMessage(incident)}</p>;
  }

  return (
    <div className="space-y-3">
      <ErrorAlert message={errorMessage} />
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.to}
            // "Reopen" is a step backwards, so it gets the quieter style.
            variant={action.label === 'Reopen' ? 'secondary' : 'primary'}
            disabled={pendingStatus !== null}
            onClick={() => handleClick(action.to)}
          >
            {pendingStatus === action.to ? 'Saving...' : action.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export default StatusActions;
