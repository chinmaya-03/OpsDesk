import { useEffect, useState } from 'react';
import { assignIncident } from '../../api/incidents.js';
import { fetchUsers } from '../../api/users.js';
import Button from '../Button.jsx';
import ErrorAlert from '../ErrorAlert.jsx';
import { getErrorMessage } from '../../utils/getErrorMessage.js';

// Admin only: pick an engineer and assign the incident to them.
function AssignEngineer({ incident, onUpdated }) {
  let currentAssigneeId = '';
  if (incident.assignedTo) {
    currentAssigneeId = incident.assignedTo._id;
  }

  const [engineers, setEngineers] = useState([]);
  const [selectedId, setSelectedId] = useState(currentAssigneeId);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Load the list of engineers once, when this box first appears.
  useEffect(() => {
    let isCancelled = false;

    fetchUsers({ role: 'engineer' })
      .then((users) => {
        if (isCancelled) {
          return;
        }
        // The server refuses deactivated engineers, so don't offer them.
        const activeEngineers = users.filter((user) => user.isActive);
        setEngineers(activeEngineers);
      })
      .catch((error) => {
        if (isCancelled) {
          return;
        }
        setErrorMessage(getErrorMessage(error));
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleAssign = async () => {
    setErrorMessage('');
    setIsSaving(true);

    try {
      const updatedIncident = await assignIncident(incident._id, selectedId);
      onUpdated(updatedIncident);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
    setIsSaving(false);
  };

  const hasChosenSomeoneNew = selectedId !== '' && selectedId !== currentAssigneeId;

  return (
    <div className="space-y-3">
      <ErrorAlert message={errorMessage} />

      <label htmlFor="assignee" className="block text-sm font-medium text-slate-700">
        Assigned engineer
      </label>
      <div className="flex gap-2">
        <select
          id="assignee"
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Choose an engineer...</option>
          {engineers.map((engineer) => (
            <option key={engineer._id} value={engineer._id}>
              {engineer.name}
            </option>
          ))}
        </select>
        <Button onClick={handleAssign} disabled={!hasChosenSomeoneNew || isSaving}>
          {isSaving ? 'Saving...' : 'Assign'}
        </Button>
      </div>
    </div>
  );
}

export default AssignEngineer;
