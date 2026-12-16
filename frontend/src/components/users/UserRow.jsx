import { useState } from 'react';
import { changeUserRole, changeUserStatus } from '../../api/users.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { getErrorMessage } from '../../utils/getErrorMessage.js';

const ROLES = ['user', 'engineer', 'admin'];

// One row of the users table. Changes are saved as soon as the admin makes them.
function UserRow({ user, isCurrentUser, onChanged }) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const save = async (doSave) => {
    setErrorMessage('');
    setIsSaving(true);
    try {
      const updatedUser = await doSave();
      onChanged(updatedUser);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
    setIsSaving(false);
  };

  const handleRoleChange = async (newRole) => {
    await save(() => changeUserRole(user._id, newRole));
  };

  const handleToggleActive = async () => {
    await save(() => changeUserStatus(user._id, !user.isActive));
  };

  // The server blocks admins from changing their own role or status (so they can't lock
  // themselves out). We disable those controls here so it's clear before they try.
  const isLocked = isCurrentUser || isSaving;

  return (
    <tr className={user.isActive ? '' : 'bg-slate-50 text-slate-500'}>
      <td className="px-4 py-3">
        <span className="font-medium text-slate-900">{user.name}</span>
        {isCurrentUser && <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700">You</span>}
        {errorMessage && <p className="mt-1 text-xs text-red-600">{errorMessage}</p>}
      </td>
      <td className="px-4 py-3 text-slate-600">{user.email}</td>
      <td className="px-4 py-3">
        <select
          aria-label={`Role for ${user.name}`}
          value={user.role}
          disabled={isLocked}
          onChange={(event) => handleRoleChange(event.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm capitalize disabled:bg-slate-100"
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3">
        {user.isActive ? (
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Active</span>
        ) : (
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">Deactivated</span>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(user.createdAt)}</td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          disabled={isLocked}
          onClick={handleToggleActive}
          className={user.isActive ? 'text-red-600 hover:underline disabled:text-slate-400' : 'text-blue-700 hover:underline disabled:text-slate-400'}
        >
          {user.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </td>
    </tr>
  );
}

export default UserRow;
