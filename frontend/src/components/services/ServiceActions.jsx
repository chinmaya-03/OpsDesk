import { useState } from 'react';
import { deleteService, runServiceCheck, updateService } from '../../api/services.js';
import { getErrorMessage } from '../../utils/getErrorMessage.js';

const LINK_BUTTON = 'text-blue-700 hover:underline disabled:text-slate-400 disabled:no-underline';

// Admin only: the "Check now / Pause / Delete" links in one row of the services table.
function ServiceActions({ service, onChanged, onDeleted }) {
  // Which action is running right now ('check', 'pause', 'delete'), or null.
  const [runningAction, setRunningAction] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Runs one action, and handles the "busy" state and errors the same way for all of them.
  const runAction = async (actionName, doAction) => {
    setErrorMessage('');
    setRunningAction(actionName);
    try {
      await doAction();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
    setRunningAction(null);
  };

  const handleCheck = async () => {
    await runAction('check', async () => {
      const updatedService = await runServiceCheck(service._id);
      onChanged(updatedService);
    });
  };

  const handleToggleMonitoring = async () => {
    await runAction('pause', async () => {
      const updatedService = await updateService(service._id, { isMonitored: !service.isMonitored });
      onChanged(updatedService);
    });
  };

  const handleDelete = async () => {
    const isConfirmed = window.confirm(`Delete "${service.name}"? OpsDesk will stop watching it.`);
    if (!isConfirmed) {
      return;
    }
    await runAction('delete', async () => {
      await deleteService(service._id);
      onDeleted(service._id);
    });
  };

  const isBusy = runningAction !== null;

  return (
    <div className="text-right">
      <div className="flex justify-end gap-3 whitespace-nowrap">
        <button type="button" onClick={handleCheck} disabled={isBusy} className={LINK_BUTTON}>
          {runningAction === 'check' ? 'Checking...' : 'Check now'}
        </button>
        <button type="button" onClick={handleToggleMonitoring} disabled={isBusy} className={LINK_BUTTON}>
          {service.isMonitored ? 'Pause' : 'Resume'}
        </button>
        <button type="button" onClick={handleDelete} disabled={isBusy} className="text-red-600 hover:underline disabled:text-slate-400">
          Delete
        </button>
      </div>
      {errorMessage && <p className="mt-1 text-xs text-red-600">{errorMessage}</p>}
    </div>
  );
}

export default ServiceActions;
